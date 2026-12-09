-- 09_contas_mc.sql
-- Conta de MC: tipo de conta, papéis de aprovação e funções do administrador.
--
-- O que este script faz:
--   1. Cria `public.perfis.tipo_conta` ('organizador', 'mc' ou 'publico').
--      Uma conta é só de um tipo; para ter mais de um, a pessoa usa outro
--      e-mail. A conta pública já nasce ativa; organizador e MC aguardam o
--      administrador.
--   2. Libera os papéis `mc_pendente` (aguardando o administrador) e `mc`
--      (aprovado) na tabela `public.perfis`.
--   3. Atualiza o trigger de cadastro para ler `tipo_conta` dos metadados.
--      Cadastro de MC nasce com `papel = 'mc_pendente'` e sem batalha; o
--      cadastro público nasce ativo com `papel = 'publico'` e sem batalha.
--   4. Recria `aprovar_organizador` e `recusar_organizador` para não aceitarem
--      conta de MC por engano; a aprovação de organizador também promove uma
--      conta pública ao tipo `organizador`.
--   5. Cria `aprovar_conta_mc`, `recusar_conta_mc` e `revogar_conta_mc`,
--      todas exclusivas do administrador e registradas na auditoria.
--
-- Pré-requisito: 01_utilidades.sql, 02_perfis_papeis.sql, 03_funcoes_admin.sql,
-- 04_garantir_perfis.sql e 05_batalhas_equipe.sql já rodados.
--
-- Como conferir: o select no fim mostra `true` nas conferências e a contagem
-- de contas por tipo e papel.
--
-- Se rodar o 03_funcoes_admin.sql de novo depois deste, rode este 09 de novo
-- em seguida: o 03 recria as funções sem a proteção contra conta de MC.
--
-- Reversão: só depois de tratar as contas de MC. Rode 02, 03 e 04 de novo e
-- depois remova a coluna:
--   alter table public.perfis drop constraint if exists perfis_tipo_papel_coerente;
--   alter table public.perfis drop constraint if exists perfis_tipo_conta_valido;
--   alter table public.perfis drop column if exists tipo_conta;

-- ---------------------------------------------------------------
-- Conferência de pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.perfis') is null then
    raise exception 'A tabela public.perfis não existe. Rode 02_perfis_papeis.sql antes.';
  end if;

  if to_regprocedure('public.criar_perfil_novo_usuario()') is null then
    raise exception 'A função public.criar_perfil_novo_usuario() não existe. Rode 04_garantir_perfis.sql antes.';
  end if;

  if to_regprocedure('public.aprovar_organizador(uuid)') is null then
    raise exception 'A função public.aprovar_organizador(uuid) não existe. Rode 03_funcoes_admin.sql antes.';
  end if;

  if to_regprocedure('private.eh_admin()') is null then
    raise exception 'A função private.eh_admin() não existe. Rode 02_perfis_papeis.sql antes.';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Tipo de conta
-- ---------------------------------------------------------------
-- Adiciona sem `not null` para não falhar se a coluna já existir vazia.
alter table public.perfis
  add column if not exists tipo_conta text;

update public.perfis
set tipo_conta = 'organizador'
where tipo_conta is null;

alter table public.perfis
  alter column tipo_conta set default 'organizador';

alter table public.perfis
  alter column tipo_conta set not null;

alter table public.perfis
  drop constraint if exists perfis_tipo_conta_valido;

alter table public.perfis
  add constraint perfis_tipo_conta_valido
  check (tipo_conta in ('organizador', 'mc', 'publico'));

create index if not exists perfis_tipo_papel_idx
  on public.perfis (tipo_conta, papel);

-- ---------------------------------------------------------------
-- Papéis de MC
-- ---------------------------------------------------------------
alter table public.perfis
  drop constraint if exists perfis_papel_valido;

alter table public.perfis
  add constraint perfis_papel_valido
  check (papel in (
    'pendente',
    'publico',
    'organizador',
    'admin',
    'mc_pendente',
    'mc'
  ));

-- A conta de MC só pode ficar pendente, aprovada ou recusada (pública).
-- A conta pública é sempre `publico`. A conta de organizador segue com os
-- papéis antigos (inclusive `publico`, quando é recusada ou revogada).
alter table public.perfis
  drop constraint if exists perfis_tipo_papel_coerente;

alter table public.perfis
  add constraint perfis_tipo_papel_coerente
  check (
    (
      tipo_conta = 'mc'
      and papel in ('mc_pendente', 'mc', 'publico')
    )
    or (
      tipo_conta = 'publico'
      and papel = 'publico'
    )
    or (
      tipo_conta = 'organizador'
      and papel in ('pendente', 'publico', 'organizador', 'admin')
    )
  );

-- ---------------------------------------------------------------
-- Trigger de cadastro
-- ---------------------------------------------------------------
-- O cadastro de MC manda `tipo_conta = 'mc'` nos metadados. A pessoa não
-- consegue escolher o papel: o trigger só cria `mc_pendente` ou `pendente`,
-- e o administrador aprova depois.
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text;
  v_batalha text;
  v_tipo text;
  v_papel text;
begin
  v_nome := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'nome', '')), '');
  v_tipo := lower(btrim(coalesce(new.raw_user_meta_data ->> 'tipo_conta', 'organizador')));

  if v_tipo not in ('organizador', 'mc', 'publico') then
    v_tipo := 'organizador';
  end if;

  if v_tipo = 'mc' then
    -- MC não pertence a uma batalha só; a batalha vem dos vínculos.
    v_batalha := null;
    v_papel := 'mc_pendente';
  elsif v_tipo = 'publico' then
    -- Conta pública já nasce ativa: serve para acompanhar o site, sem
    -- organizar batalhas nem reivindicar nome de MC.
    v_batalha := null;
    v_papel := 'publico';
  else
    v_batalha := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'batalha_pretendida', '')), '');
    v_papel := 'pendente';
  end if;

  if v_nome is null or char_length(v_nome) < 2 then
    v_nome := nullif(split_part(coalesce(new.email, ''), '@', 1), '');
  end if;

  if v_nome is null or char_length(v_nome) < 2 then
    v_nome := 'Conta';
  end if;

  if char_length(v_nome) > 80 then
    v_nome := left(v_nome, 80);
  end if;

  if v_batalha is not null and char_length(v_batalha) < 2 then
    v_batalha := null;
  end if;

  if v_batalha is not null and char_length(v_batalha) > 80 then
    v_batalha := left(v_batalha, 80);
  end if;

  insert into public.perfis (id, nome, email, batalha_pretendida, papel, tipo_conta)
  values (new.id, v_nome, new.email, v_batalha, v_papel, v_tipo)
  on conflict (id) do nothing;

  return new;
end;
$$;

-- A função é só de trigger: ninguém precisa chamá-la pela API.
revoke all on function public.criar_perfil_novo_usuario() from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Aprovação de organizador não aceita conta de MC
-- ---------------------------------------------------------------
-- A conta pública pode ser promovida a organizadora pelo administrador:
-- a aprovação troca o tipo para `organizador` junto com o papel.
create or replace function public.aprovar_organizador(p_usuario_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.perfis%rowtype;
begin
  if not private.eh_admin() then
    raise exception 'Apenas o administrador pode aprovar contas.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.perfis
  where id = p_usuario_id
  for update;

  if not found then
    raise exception 'Conta não encontrada.';
  end if;

  if v_antes.tipo_conta not in ('organizador', 'publico') then
    raise exception 'Esta conta é de MC. Aprove pela aba MCs do painel.';
  end if;

  if v_antes.papel not in ('pendente', 'publico') then
    raise exception 'Esta conta não pode ser liberada agora (papel atual: %).', v_antes.papel;
  end if;

  update public.perfis
  set papel = 'organizador',
      tipo_conta = 'organizador'
  where id = p_usuario_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('perfis', p_usuario_id, 'aprovar_organizador', to_jsonb(v_antes),
     jsonb_build_object('papel', 'organizador', 'tipo_conta', 'organizador'), auth.uid());
end;
$$;

create or replace function public.recusar_organizador(p_usuario_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.perfis%rowtype;
begin
  if not private.eh_admin() then
    raise exception 'Apenas o administrador pode recusar contas.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.perfis
  where id = p_usuario_id
  for update;

  if not found then
    raise exception 'Conta não encontrada.';
  end if;

  if v_antes.tipo_conta <> 'organizador' then
    raise exception 'Esta conta é de MC. Use a aba MCs para recusar.';
  end if;

  if v_antes.papel <> 'pendente' then
    raise exception 'Esta conta não está pendente.';
  end if;

  update public.perfis
  set papel = 'publico'
  where id = p_usuario_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('perfis', p_usuario_id, 'recusar_organizador', to_jsonb(v_antes),
     jsonb_build_object('papel', 'publico'), auth.uid());
end;
$$;

-- ---------------------------------------------------------------
-- Funções de administração da conta de MC
-- ---------------------------------------------------------------
create or replace function public.aprovar_conta_mc(p_usuario_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.perfis%rowtype;
begin
  if not private.eh_admin() then
    raise exception 'Apenas o administrador pode aprovar contas de MC.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.perfis
  where id = p_usuario_id
  for update;

  if not found then
    raise exception 'Conta não encontrada.';
  end if;

  if v_antes.tipo_conta <> 'mc' then
    raise exception 'Esta conta não é de MC.';
  end if;

  if v_antes.papel not in ('mc_pendente', 'publico') then
    raise exception 'Esta conta não pode ser liberada agora (papel atual: %).', v_antes.papel;
  end if;

  update public.perfis
  set papel = 'mc'
  where id = p_usuario_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('perfis', p_usuario_id, 'aprovar_conta_mc', to_jsonb(v_antes),
     jsonb_build_object('papel', 'mc'), auth.uid());
end;
$$;

create or replace function public.recusar_conta_mc(p_usuario_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.perfis%rowtype;
begin
  if not private.eh_admin() then
    raise exception 'Apenas o administrador pode recusar contas de MC.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.perfis
  where id = p_usuario_id
  for update;

  if not found then
    raise exception 'Conta não encontrada.';
  end if;

  if v_antes.tipo_conta <> 'mc' then
    raise exception 'Esta conta não é de MC.';
  end if;

  if v_antes.papel <> 'mc_pendente' then
    raise exception 'Esta conta de MC não está pendente.';
  end if;

  update public.perfis
  set papel = 'publico'
  where id = p_usuario_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('perfis', p_usuario_id, 'recusar_conta_mc', to_jsonb(v_antes),
     jsonb_build_object('papel', 'publico'), auth.uid());
end;
$$;

create or replace function public.revogar_conta_mc(p_usuario_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.perfis%rowtype;
begin
  if not private.eh_admin() then
    raise exception 'Apenas o administrador pode revogar contas de MC.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.perfis
  where id = p_usuario_id
  for update;

  if not found then
    raise exception 'Conta não encontrada.';
  end if;

  if v_antes.tipo_conta <> 'mc' then
    raise exception 'Esta conta não é de MC.';
  end if;

  if v_antes.papel <> 'mc' then
    raise exception 'Esta conta de MC não está aprovada.';
  end if;

  -- Os vínculos com nomes de batalha são mantidos: a identidade continua
  -- registrada, mas a pessoa perde o acesso à área do MC até ser aprovada
  -- de novo. O administrador pode aprovar outra vez pela aba MCs.
  update public.perfis
  set papel = 'publico'
  where id = p_usuario_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('perfis', p_usuario_id, 'revogar_conta_mc', to_jsonb(v_antes),
     jsonb_build_object('papel', 'publico'), auth.uid());
end;
$$;

-- ---------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------
revoke all on function public.aprovar_organizador(uuid) from public, anon;
revoke all on function public.recusar_organizador(uuid) from public, anon;
revoke all on function public.aprovar_conta_mc(uuid) from public, anon;
revoke all on function public.recusar_conta_mc(uuid) from public, anon;
revoke all on function public.revogar_conta_mc(uuid) from public, anon;

grant execute on function public.aprovar_organizador(uuid) to authenticated;
grant execute on function public.recusar_organizador(uuid) to authenticated;
grant execute on function public.aprovar_conta_mc(uuid) to authenticated;
grant execute on function public.recusar_conta_mc(uuid) to authenticated;
grant execute on function public.revogar_conta_mc(uuid) to authenticated;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  (
    select pg_get_constraintdef(c.oid) like '%mc_pendente%'
    from pg_constraint c
    where c.conname = 'perfis_papel_valido'
      and c.conrelid = 'public.perfis'::regclass
  ) as papel_mc_aceito,
  (
    select pg_get_constraintdef(c.oid) like '%mc%'
      and pg_get_constraintdef(c.oid) like '%publico%'
    from pg_constraint c
    where c.conname = 'perfis_tipo_conta_valido'
      and c.conrelid = 'public.perfis'::regclass
  ) as tipo_conta_valido,
  (
    select count(*) = 1
    from pg_constraint c
    where c.conname = 'perfis_tipo_papel_coerente'
      and c.conrelid = 'public.perfis'::regclass
  ) as tipo_e_papel_coerentes,
  (
    select exists (
      select 1
      from pg_trigger t
      where t.tgname = 'ao_criar_usuario'
        and t.tgrelid = 'auth.users'::regclass
    )
  ) as trigger_cadastro,
  (
    select count(*) = 3
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('aprovar_conta_mc', 'recusar_conta_mc', 'revogar_conta_mc')
  ) as funcoes_mc,
  (
    select count(*)
    from public.perfis
    where tipo_conta = 'mc'
      and papel = 'mc_pendente'
  ) as mcs_pendentes,
  (
    select count(*)
    from public.perfis
    where tipo_conta = 'mc'
      and papel = 'mc'
  ) as mcs_aprovados,
  (
    select count(*)
    from public.perfis
    where tipo_conta = 'organizador'
      and papel = 'pendente'
  ) as organizadores_pendentes;

notify pgrst, 'reload schema';
