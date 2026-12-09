-- 10_vinculos_mc.sql
-- Vínculo entre a conta de MC e os nomes registrados nas edições.
--
-- O que este script faz:
--   1. Adiciona `public.mcs.usuario_id`: o nome da batalha passa a apontar
--      para a conta de MC aprovada, quando o organizador confirma o vínculo.
--   2. Cria `public.mc_reivindicacoes`, a fila de pedidos de vínculo, com o
--      histórico de pedidos pendentes, aprovados, recusados e cancelados.
--   3. Cria o helper `private.eh_organizador_da_batalha`, que aceita só o
--      responsável e os co-organizadores (o administrador não decide vínculo).
--   4. Cria as funções da área do MC: buscar nomes publicados, solicitar,
--      cancelar e listar os próprios pedidos.
--   5. Cria as funções da fila do organizador: listar, aprovar e recusar.
--   6. Ativa o RLS e os grants explícitos.
--
-- Pré-requisito: 01 a 09 já rodados, inclusive o 09_contas_mc.sql.
--
-- Como conferir: o select no fim mostra `true` nas conferências e a contagem
-- de pedidos por situação.
--
-- Reversão: remova as funções e a tabela antes de retirar a coluna:
--   drop function if exists public.recusar_vinculo_mc(uuid, text);
--   drop function if exists public.aprovar_vinculo_mc(uuid);
--   drop function if exists public.listar_reivindicacoes_batalha(uuid);
--   drop function if exists public.listar_minhas_reivindicacoes_mc();
--   drop function if exists public.cancelar_reivindicacao_mc(uuid);
--   drop function if exists public.solicitar_vinculo_mc(uuid);
--   drop function if exists public.buscar_nomes_mc(text, integer);
--   drop table if exists public.mc_reivindicacoes;
--   drop function if exists private.eh_organizador_da_batalha(uuid);
--   drop function if exists private.eh_conta_mc();
--   drop index if exists public.mcs_usuario_idx;
--   alter table public.mcs drop column if exists usuario_id;

-- ---------------------------------------------------------------
-- Conferência de pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.mcs') is null then
    raise exception 'A tabela public.mcs não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if to_regclass('public.batalha_coorganizadores') is null then
    raise exception 'A tabela public.batalha_coorganizadores não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;

  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'perfis'
      and column_name = 'tipo_conta'
  ) then
    raise exception 'A coluna public.perfis.tipo_conta não existe. Rode 09_contas_mc.sql antes.';
  end if;

  if to_regprocedure('private.eh_organizador()') is null then
    raise exception 'A função private.eh_organizador() não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;

  if to_regprocedure('private.eh_equipe(uuid)') is null then
    raise exception 'A função private.eh_equipe(uuid) não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Vínculo no nome do MC
-- ---------------------------------------------------------------
alter table public.mcs
  add column if not exists usuario_id uuid references public.perfis (id) on delete set null;

create index if not exists mcs_usuario_idx
  on public.mcs (usuario_id)
  where usuario_id is not null;

comment on column public.mcs.usuario_id is
  'Conta de MC aprovada que o organizador confirmou para este nome.';

-- ---------------------------------------------------------------
-- Pedidos de vínculo
-- ---------------------------------------------------------------
create table if not exists public.mc_reivindicacoes (
  id uuid primary key default gen_random_uuid(),
  mc_id uuid not null,
  batalha_id uuid not null,
  usuario_id uuid not null references public.perfis (id) on delete cascade,
  status text not null default 'pendente',
  motivo text,
  criado_em timestamptz not null default now(),
  decidido_em timestamptz,
  decidido_por uuid references public.perfis (id) on delete set null,
  constraint mc_reivindicacoes_mc_batalha_fk
    foreign key (mc_id, batalha_id)
    references public.mcs (id, batalha_id)
    on delete cascade,
  constraint mc_reivindicacoes_status_valido
    check (status in ('pendente', 'aprovada', 'recusada', 'cancelada')),
  constraint mc_reivindicacoes_motivo_tamanho
    check (motivo is null or char_length(btrim(motivo)) between 2 and 300)
);

-- Vários MCs podem pedir o mesmo nome; o organizador escolhe qual conta
-- confere. O mesmo nome não fica vinculado a duas contas ao mesmo tempo
-- porque a aprovação grava `mcs.usuario_id` e as outras funções conferem.
drop index if exists public.mc_reivindicacoes_pendente_unica;

-- A mesma conta não pede o mesmo nome duas vezes enquanto o pedido vale.
create unique index if not exists mc_reivindicacoes_usuario_unica
  on public.mc_reivindicacoes (usuario_id, mc_id)
  where status in ('pendente', 'aprovada');

create index if not exists mc_reivindicacoes_mc_idx
  on public.mc_reivindicacoes (mc_id, status);

create index if not exists mc_reivindicacoes_batalha_idx
  on public.mc_reivindicacoes (batalha_id, status, criado_em);

create index if not exists mc_reivindicacoes_usuario_idx
  on public.mc_reivindicacoes (usuario_id, status, criado_em);

-- ---------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------
-- A pessoa logada é responsável ou co-organizadora desta batalha?
-- De propósito, o administrador não entra: quem confirma o vínculo é quem
-- organiza a batalha.
create or replace function private.eh_organizador_da_batalha(p_batalha_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.batalhas b
    where b.id = p_batalha_id
      and b.excluida_em is null
      and (
        b.responsavel_id = (select auth.uid())
        or exists (
          select 1
          from public.batalha_coorganizadores c
          where c.batalha_id = b.id
            and c.usuario_id = (select auth.uid())
        )
      )
  );
$$;

-- A pessoa logada tem uma conta de MC (aprovada ou ainda pendente)?
create or replace function private.eh_conta_mc()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.perfis p
    where p.id = (select auth.uid())
      and p.tipo_conta = 'mc'
  );
$$;

revoke all on function private.eh_organizador_da_batalha(uuid) from public;
revoke all on function private.eh_conta_mc() from public;
grant execute on function private.eh_organizador_da_batalha(uuid) to authenticated;

-- ---------------------------------------------------------------
-- RLS e grants
-- ---------------------------------------------------------------
alter table public.mc_reivindicacoes enable row level security;
revoke all on table public.mc_reivindicacoes from anon, authenticated;
grant select on table public.mc_reivindicacoes to authenticated;

drop policy if exists mc_reivindicacoes_proprias on public.mc_reivindicacoes;
create policy mc_reivindicacoes_proprias
  on public.mc_reivindicacoes
  for select
  to authenticated
  using (usuario_id = (select auth.uid()));

drop policy if exists mc_reivindicacoes_equipe on public.mc_reivindicacoes;
create policy mc_reivindicacoes_equipe
  on public.mc_reivindicacoes
  for select
  to authenticated
  using ((select private.eh_organizador_da_batalha(batalha_id)));

drop policy if exists mc_reivindicacoes_admin on public.mc_reivindicacoes;
create policy mc_reivindicacoes_admin
  on public.mc_reivindicacoes
  for select
  to authenticated
  using ((select private.eh_admin()));

-- ---------------------------------------------------------------
-- Área do MC: busca de nomes publicados
-- ---------------------------------------------------------------
create or replace function public.buscar_nomes_mc(
  p_termo text,
  p_limite integer default 30
)
returns table (
  mc_id uuid,
  batalha_id uuid,
  batalha_nome text,
  batalha_slug text,
  mc_nome text,
  apelidos text[],
  edicoes_publicadas integer,
  vinculado boolean,
  vinculado_a_mim boolean,
  minha_reivindicacao text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_termo text;
  v_limite integer;
begin
  if not private.eh_conta_mc() then
    raise exception 'A área de MC é só para contas de MC.'
      using errcode = '42501';
  end if;

  v_termo := private.normalizar_nome_mc(p_termo);
  if char_length(v_termo) < 2 then
    return;
  end if;

  v_limite := least(greatest(coalesce(p_limite, 30), 1), 50);

  return query
  select
    m.id as mc_id,
    b.id as batalha_id,
    b.nome as batalha_nome,
    b.slug as batalha_slug,
    m.nome as mc_nome,
    m.apelidos,
    (
      select count(distinct e.id)::integer
      from public.edicao_lado_mcs elm
      join public.edicoes e on e.id = elm.edicao_id
      where elm.mc_id = m.id
        and e.status = 'publicada'
    ) as edicoes_publicadas,
    (m.usuario_id is not null) as vinculado,
    (m.usuario_id = (select auth.uid())) as vinculado_a_mim,
    (
      select r.status
      from public.mc_reivindicacoes r
      where r.mc_id = m.id
        and r.usuario_id = (select auth.uid())
      order by r.criado_em desc
      limit 1
    ) as minha_reivindicacao
  from public.mcs m
  join public.batalhas b on b.id = m.batalha_id
  where b.ativa
    and b.excluida_em is null
    and exists (
      select 1
      from public.edicao_lado_mcs elm
      join public.edicoes e on e.id = elm.edicao_id
      where elm.mc_id = m.id
        and e.status = 'publicada'
    )
    and (
      position(v_termo in m.nome_normalizado) > 0
      or exists (
        select 1
        from unnest(m.apelidos) as a(valor)
        where position(v_termo in private.normalizar_nome_mc(a.valor)) > 0
      )
    )
  order by b.nome, m.nome
  limit v_limite;
end;
$$;

-- ---------------------------------------------------------------
-- Área do MC: solicitar, cancelar e listar pedidos
-- ---------------------------------------------------------------
create or replace function public.solicitar_vinculo_mc(p_mc_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conta public.perfis%rowtype;
  v_mc public.mcs%rowtype;
  v_batalha public.batalhas%rowtype;
  v_id uuid;
begin
  select * into v_conta
  from public.perfis
  where id = (select auth.uid());

  if not found or v_conta.tipo_conta <> 'mc' then
    raise exception 'A área de MC é só para contas de MC.'
      using errcode = '42501';
  end if;

  if v_conta.papel = 'mc_pendente' then
    raise exception 'Sua conta de MC ainda aguarda aprovação do administrador.'
      using errcode = '42501';
  end if;

  if v_conta.papel <> 'mc' then
    raise exception 'Sua conta de MC não está aprovada.'
      using errcode = '42501';
  end if;

  select * into v_mc
  from public.mcs
  where id = p_mc_id
  for update;

  if not found then
    raise exception 'Este nome não foi encontrado.';
  end if;

  select * into v_batalha
  from public.batalhas
  where id = v_mc.batalha_id;

  if not found or not v_batalha.ativa or v_batalha.excluida_em is not null then
    raise exception 'Esta batalha não está disponível para novos pedidos.';
  end if;

  if not exists (
    select 1
    from public.edicao_lado_mcs elm
    join public.edicoes e on e.id = elm.edicao_id
    where elm.mc_id = v_mc.id
      and e.status = 'publicada'
  ) then
    raise exception 'Este nome ainda não aparece em nenhuma edição publicada.';
  end if;

  if v_mc.usuario_id is not null then
    if v_mc.usuario_id = v_conta.id then
      raise exception 'Este nome já está vinculado à sua conta.';
    end if;
    raise exception 'Este nome já está vinculado a outra conta de MC.';
  end if;

  if exists (
    select 1
    from public.mc_reivindicacoes r
    where r.mc_id = v_mc.id
      and r.usuario_id = v_conta.id
      and r.status = 'pendente'
  ) then
    raise exception 'Você já tem um pedido pendente para este nome. Aguarde a resposta do organizador.';
  end if;

  if exists (
    select 1
    from public.mc_reivindicacoes r
    where r.mc_id = v_mc.id
      and r.usuario_id = v_conta.id
      and r.status = 'aprovada'
  ) then
    raise exception 'Este nome já está vinculado à sua conta.';
  end if;

  insert into public.mc_reivindicacoes (mc_id, batalha_id, usuario_id)
  values (v_mc.id, v_mc.batalha_id, v_conta.id)
  returning id into v_id;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('mc_reivindicacoes', v_mc.batalha_id, v_id, 'solicitar_vinculo_mc', null,
     jsonb_build_object('mc_id', v_mc.id, 'usuario_id', v_conta.id, 'status', 'pendente'),
     v_conta.id);

  return v_id;
end;
$$;

create or replace function public.cancelar_reivindicacao_mc(p_reivindicacao_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.mc_reivindicacoes%rowtype;
begin
  if not private.eh_conta_mc() then
    raise exception 'A área de MC é só para contas de MC.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.mc_reivindicacoes
  where id = p_reivindicacao_id
    and usuario_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Pedido não encontrado.';
  end if;

  if v_antes.status <> 'pendente' then
    raise exception 'Este pedido já foi decidido e não pode ser cancelado.';
  end if;

  update public.mc_reivindicacoes
  set status = 'cancelada',
      decidido_em = now(),
      decidido_por = (select auth.uid())
  where id = v_antes.id;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('mc_reivindicacoes', v_antes.batalha_id, v_antes.id, 'cancelar_reivindicacao_mc',
     to_jsonb(v_antes), jsonb_build_object('status', 'cancelada'), (select auth.uid()));
end;
$$;

create or replace function public.listar_minhas_reivindicacoes_mc()
returns table (
  id uuid,
  mc_id uuid,
  batalha_id uuid,
  batalha_nome text,
  batalha_slug text,
  mc_nome text,
  status text,
  motivo text,
  criado_em timestamptz,
  decidido_em timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.eh_conta_mc() then
    raise exception 'A área de MC é só para contas de MC.'
      using errcode = '42501';
  end if;

  return query
  select
    r.id,
    r.mc_id,
    r.batalha_id,
    b.nome as batalha_nome,
    b.slug as batalha_slug,
    m.nome as mc_nome,
    r.status,
    r.motivo,
    r.criado_em,
    r.decidido_em
  from public.mc_reivindicacoes r
  join public.mcs m on m.id = r.mc_id
  join public.batalhas b on b.id = r.batalha_id
  where r.usuario_id = (select auth.uid())
  order by
    case r.status when 'pendente' then 0 else 1 end,
    r.criado_em desc;
end;
$$;

-- ---------------------------------------------------------------
-- Fila do organizador
-- ---------------------------------------------------------------
create or replace function public.listar_reivindicacoes_batalha(p_batalha_id uuid)
returns table (
  id uuid,
  mc_id uuid,
  mc_nome text,
  conta_id uuid,
  conta_nome text,
  conta_aprovada boolean,
  status text,
  motivo text,
  criado_em timestamptz,
  decidido_em timestamptz,
  mc_vinculado boolean,
  vinculado_conta_nome text,
  pode_decidir boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.eh_equipe(p_batalha_id) then
    raise exception 'Você não faz parte da equipe desta batalha.'
      using errcode = '42501';
  end if;

  return query
  select
    r.id,
    r.mc_id,
    m.nome as mc_nome,
    r.usuario_id as conta_id,
    coalesce(p.nome, 'Conta removida') as conta_nome,
    (p.id is not null and p.tipo_conta = 'mc' and p.papel = 'mc') as conta_aprovada,
    r.status,
    r.motivo,
    r.criado_em,
    r.decidido_em,
    (m.usuario_id is not null) as mc_vinculado,
    (
      select vp.nome
      from public.perfis vp
      where vp.id = m.usuario_id
    ) as vinculado_conta_nome,
    private.eh_organizador_da_batalha(p_batalha_id) as pode_decidir
  from public.mc_reivindicacoes r
  join public.mcs m on m.id = r.mc_id
  left join public.perfis p on p.id = r.usuario_id
  where r.batalha_id = p_batalha_id
  order by
    case r.status when 'pendente' then 0 else 1 end,
    r.criado_em desc;
end;
$$;

create or replace function public.aprovar_vinculo_mc(p_reivindicacao_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.mc_reivindicacoes%rowtype;
  v_mc public.mcs%rowtype;
  v_conta public.perfis%rowtype;
  v_outra public.mc_reivindicacoes%rowtype;
begin
  select * into v_antes
  from public.mc_reivindicacoes
  where id = p_reivindicacao_id
  for update;

  if not found then
    raise exception 'Pedido não encontrado.';
  end if;

  if not private.eh_organizador_da_batalha(v_antes.batalha_id) then
    raise exception 'Só o responsável ou um co-organizador desta batalha pode aprovar o vínculo.'
      using errcode = '42501';
  end if;

  if v_antes.status <> 'pendente' then
    raise exception 'Este pedido já foi decidido.';
  end if;

  select * into v_mc
  from public.mcs
  where id = v_antes.mc_id
  for update;

  if not found then
    raise exception 'O nome não existe mais.';
  end if;

  if v_mc.batalha_id <> v_antes.batalha_id then
    raise exception 'Este pedido está inconsistente com a batalha do nome.';
  end if;

  if v_mc.usuario_id is not null then
    if v_mc.usuario_id = v_antes.usuario_id then
      raise exception 'Este nome já está vinculado a esta conta.';
    end if;
    raise exception 'Este nome já está vinculado a outra conta de MC.';
  end if;

  select * into v_conta
  from public.perfis
  where id = v_antes.usuario_id;

  if not found
    or v_conta.tipo_conta <> 'mc'
    or v_conta.papel <> 'mc'
  then
    raise exception 'A conta de MC não está aprovada. Recuse o pedido ou peça ao administrador para aprovar a conta.';
  end if;

  update public.mcs
  set usuario_id = v_antes.usuario_id,
      atualizado_por = (select auth.uid()),
      atualizado_em = now()
  where id = v_mc.id;

  update public.mc_reivindicacoes
  set status = 'aprovada',
      decidido_em = now(),
      decidido_por = (select auth.uid()),
      motivo = null
  where id = v_antes.id;

  -- Se outra pessoa também tinha pedido o mesmo nome, o pedido dela é
  -- recusado com um motivo claro para não ficar pendente para sempre.
  for v_outra in
    select *
    from public.mc_reivindicacoes
    where mc_id = v_mc.id
      and id <> v_antes.id
      and status = 'pendente'
    for update
  loop
    update public.mc_reivindicacoes
    set status = 'recusada',
        motivo = 'Outro pedido foi aprovado antes para este nome.',
        decidido_em = now(),
        decidido_por = (select auth.uid())
    where id = v_outra.id;

    insert into public.auditoria
      (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
    values
      ('mc_reivindicacoes', v_outra.batalha_id, v_outra.id, 'recusar_vinculo_mc',
       to_jsonb(v_outra),
       jsonb_build_object('status', 'recusada',
         'motivo', 'Outro pedido foi aprovado antes para este nome.'),
       (select auth.uid()));
  end loop;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('mc_reivindicacoes', v_antes.batalha_id, v_antes.id, 'aprovar_vinculo_mc',
     to_jsonb(v_antes),
     jsonb_build_object('status', 'aprovada', 'mc_id', v_mc.id,
       'usuario_id', v_antes.usuario_id),
     (select auth.uid()));
end;
$$;

create or replace function public.recusar_vinculo_mc(
  p_reivindicacao_id uuid,
  p_motivo text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.mc_reivindicacoes%rowtype;
  v_motivo text;
begin
  select * into v_antes
  from public.mc_reivindicacoes
  where id = p_reivindicacao_id
  for update;

  if not found then
    raise exception 'Pedido não encontrado.';
  end if;

  if not private.eh_organizador_da_batalha(v_antes.batalha_id) then
    raise exception 'Só o responsável ou um co-organizador desta batalha pode recusar o vínculo.'
      using errcode = '42501';
  end if;

  if v_antes.status <> 'pendente' then
    raise exception 'Este pedido já foi decidido.';
  end if;

  v_motivo := nullif(btrim(coalesce(p_motivo, '')), '');

  if v_motivo is not null and char_length(v_motivo) > 300 then
    raise exception 'O motivo pode ter no máximo 300 caracteres.'
      using errcode = '22023';
  end if;

  if v_motivo is not null and char_length(v_motivo) < 2 then
    v_motivo := null;
  end if;

  update public.mc_reivindicacoes
  set status = 'recusada',
      motivo = v_motivo,
      decidido_em = now(),
      decidido_por = (select auth.uid())
  where id = v_antes.id;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('mc_reivindicacoes', v_antes.batalha_id, v_antes.id, 'recusar_vinculo_mc',
     to_jsonb(v_antes),
     jsonb_build_object('status', 'recusada', 'motivo', v_motivo),
     (select auth.uid()));
end;
$$;

-- ---------------------------------------------------------------
-- Grants das funções públicas
-- ---------------------------------------------------------------
revoke all on function public.buscar_nomes_mc(text, integer) from public, anon;
revoke all on function public.solicitar_vinculo_mc(uuid) from public, anon;
revoke all on function public.cancelar_reivindicacao_mc(uuid) from public, anon;
revoke all on function public.listar_minhas_reivindicacoes_mc() from public, anon;
revoke all on function public.listar_reivindicacoes_batalha(uuid) from public, anon;
revoke all on function public.aprovar_vinculo_mc(uuid) from public, anon;
revoke all on function public.recusar_vinculo_mc(uuid, text) from public, anon;

grant execute on function public.buscar_nomes_mc(text, integer) to authenticated;
grant execute on function public.solicitar_vinculo_mc(uuid) to authenticated;
grant execute on function public.cancelar_reivindicacao_mc(uuid) to authenticated;
grant execute on function public.listar_minhas_reivindicacoes_mc() to authenticated;
grant execute on function public.listar_reivindicacoes_batalha(uuid) to authenticated;
grant execute on function public.aprovar_vinculo_mc(uuid) to authenticated;
grant execute on function public.recusar_vinculo_mc(uuid, text) to authenticated;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  (
    select exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'mcs'
        and column_name = 'usuario_id'
    )
  ) as mcs_com_usuario,
  (
    select c.relrowsecurity
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'mc_reivindicacoes'
  ) as reivindicacoes_com_rls,
  (
    select count(*) = 7
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'buscar_nomes_mc',
        'solicitar_vinculo_mc',
        'cancelar_reivindicacao_mc',
        'listar_minhas_reivindicacoes_mc',
        'listar_reivindicacoes_batalha',
        'aprovar_vinculo_mc',
        'recusar_vinculo_mc'
      )
  ) as funcoes_de_vinculo,
  (
    select count(*) = 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.proname = 'eh_organizador_da_batalha'
  ) as helper_do_organizador,
  (
    select count(*)
    from public.mc_reivindicacoes
    where status = 'pendente'
  ) as pedidos_pendentes,
  (
    select count(*)
    from public.mc_reivindicacoes
    where status = 'aprovada'
  ) as pedidos_aprovados,
  (
    select count(*)
    from public.mcs
    where usuario_id is not null
  ) as nomes_vinculados;

notify pgrst, 'reload schema';
