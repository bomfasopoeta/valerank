-- 11_cidade_mc_chaveamento.sql
-- Cidade do MC, busca de contas no chaveamento e vínculo automático.
--
-- O que este script faz:
--   1. Cria `public.perfis.cidade` (texto opcional, 2 a 80 caracteres).
--      É a cidade/UF que o MC informa no próprio perfil, por exemplo
--      "Jacareí, SP".
--   2. Cria `salvar_minha_cidade`, que deixa a conta de MC (aprovada ou
--      pendente) gravar ou limpar a própria cidade.
--   3. Cria `buscar_mcs_cadastrados`, usada pelo organizador no chaveamento:
--      procura contas de MC aprovadas por nome ou cidade e devolve nome e
--      cidade para reconhecer a pessoa.
--   4. Cria `vincular_mc_na_batalha`: o organizador escolhe uma conta de MC
--      na chave e o vínculo com o nome da batalha é gravado na hora, sem
--      pedido nem aprovação do MC. Se o nome já estiver vinculado a outra
--      conta na mesma batalha, a função bloqueia com uma mensagem clara.
--   5. Cria as leituras de cidade usadas na chave (`cidades_mcs_da_batalha`,
--      só para a equipe) e no site público (`cidades_mcs_publicas`, só de
--      batalhas ativas e contas de MC aprovadas).
--
-- Pré-requisito: 01 a 10 já rodados, inclusive o 10_vinculos_mc.sql.
--
-- Como conferir: o select no fim mostra `coluna_cidade`, `funcoes_cidade`,
-- `anon_le_cidade_publica` e a contagem de MCs com cidade.
--
-- Reversão: remova as funções e a coluna:
--   drop function if exists public.cidades_mcs_publicas(uuid);
--   drop function if exists public.cidades_mcs_da_batalha(uuid);
--   drop function if exists public.vincular_mc_na_batalha(uuid, uuid);
--   drop function if exists public.buscar_mcs_cadastrados(text);
--   drop function if exists public.salvar_minha_cidade(text);
--   alter table public.perfis drop constraint if exists perfis_cidade_tamanho;
--   alter table public.perfis drop column if exists cidade;
--
-- Se rodar o 10_vinculos_mc.sql de novo depois deste, rode este 11 de novo:
-- o 10 recria as funções de vínculo sem a cidade e sem o vínculo automático.

-- ---------------------------------------------------------------
-- Conferência de pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.mcs') is null then
    raise exception 'A tabela public.mcs não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if to_regclass('public.mc_reivindicacoes') is null then
    raise exception 'A tabela public.mc_reivindicacoes não existe. Rode 10_vinculos_mc.sql antes.';
  end if;

  if to_regprocedure('private.normalizar_nome_mc(text)') is null then
    raise exception 'A função private.normalizar_nome_mc(text) não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if to_regprocedure('private.eh_equipe(uuid)') is null then
    raise exception 'A função private.eh_equipe(uuid) não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Cidade no perfil
-- ---------------------------------------------------------------
alter table public.perfis
  add column if not exists cidade text;

alter table public.perfis
  drop constraint if exists perfis_cidade_tamanho;

alter table public.perfis
  add constraint perfis_cidade_tamanho
  check (
    cidade is null
    or char_length(btrim(cidade)) between 2 and 80
  );

comment on column public.perfis.cidade is
  'Cidade e UF informadas pelo MC, por exemplo "Jacareí, SP". Opcional.';

-- ---------------------------------------------------------------
-- O MC grava a própria cidade
-- ---------------------------------------------------------------
create or replace function public.salvar_minha_cidade(p_cidade text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.perfis%rowtype;
  v_cidade text;
begin
  select * into v_antes
  from public.perfis
  where id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Conta não encontrada.'
      using errcode = '42501';
  end if;

  if v_antes.tipo_conta <> 'mc' then
    raise exception 'Só a conta de MC tem cidade.'
      using errcode = '42501';
  end if;

  if v_antes.papel not in ('mc_pendente', 'mc') then
    raise exception 'Sua conta de MC não está ativa.'
      using errcode = '42501';
  end if;

  v_cidade := btrim(regexp_replace(coalesce(p_cidade, ''), '\s+', ' ', 'g'));

  if v_cidade = '' then
    v_cidade := null;
  end if;

  if v_cidade is not null and (char_length(v_cidade) < 2 or char_length(v_cidade) > 80) then
    raise exception 'A cidade precisa ter de 2 a 80 caracteres.'
      using errcode = '22023';
  end if;

  update public.perfis
  set cidade = v_cidade
  where id = v_antes.id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('perfis', v_antes.id, 'atualizar_cidade_mc',
     jsonb_build_object('cidade', v_antes.cidade),
     jsonb_build_object('cidade', v_cidade),
     (select auth.uid()));
end;
$$;

-- ---------------------------------------------------------------
-- Busca de contas de MC no chaveamento
-- ---------------------------------------------------------------
create or replace function public.buscar_mcs_cadastrados(p_termo text)
returns table (
  id uuid,
  nome text,
  cidade text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_termo text;
begin
  if not private.eh_organizador() then
    raise exception 'Apenas organizador pode buscar MCs cadastrados.'
      using errcode = '42501';
  end if;

  v_termo := private.normalizar_nome_mc(p_termo);

  if char_length(v_termo) < 2 then
    return;
  end if;

  return query
  select
    p.id,
    p.nome,
    p.cidade
  from public.perfis p
  where p.tipo_conta = 'mc'
    and p.papel = 'mc'
    and (
      position(v_termo in private.normalizar_nome_mc(p.nome)) > 0
      or position(v_termo in private.normalizar_nome_mc(coalesce(p.cidade, ''))) > 0
    )
  order by
    (position(v_termo in private.normalizar_nome_mc(p.nome)) = 1) desc,
    p.nome
  limit 12;
end;
$$;

-- ---------------------------------------------------------------
-- Vínculo automático ao escolher a conta no chaveamento
-- ---------------------------------------------------------------
create or replace function public.vincular_mc_na_batalha(
  p_batalha_id uuid,
  p_usuario_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_batalha public.batalhas%rowtype;
  v_conta public.perfis%rowtype;
  v_mc public.mcs%rowtype;
  v_antes jsonb;
  v_id uuid;
  v_normalizado text;
  v_reivindicacao public.mc_reivindicacoes%rowtype;
  v_outra public.mc_reivindicacoes%rowtype;
begin
  if not private.eh_equipe(p_batalha_id) then
    raise exception 'Você não tem acesso a esta batalha.'
      using errcode = '42501';
  end if;

  select * into v_batalha
  from public.batalhas
  where id = p_batalha_id
  for update;

  if not found or v_batalha.excluida_em is not null then
    raise exception 'Batalha não encontrada.'
      using errcode = '22023';
  end if;

  select * into v_conta
  from public.perfis
  where id = p_usuario_id;

  if not found or v_conta.tipo_conta <> 'mc' or v_conta.papel <> 'mc' then
    raise exception 'A conta de MC não está aprovada.'
      using errcode = '22023';
  end if;

  v_normalizado := private.normalizar_nome_mc(v_conta.nome);

  if char_length(v_normalizado) < 2 then
    raise exception 'O nome do MC precisa ter pelo menos 2 letras ou números.'
      using errcode = '22023';
  end if;

  select * into v_mc
  from public.mcs
  where batalha_id = p_batalha_id
    and nome_normalizado = v_normalizado
  for update;

  if found then
    if v_mc.usuario_id = p_usuario_id then
      v_id := v_mc.id;
      v_antes := null;
    elsif v_mc.usuario_id is not null then
      raise exception 'Este nome já está vinculado a outra conta nesta batalha.'
        using errcode = '23505';
    else
      v_antes := to_jsonb(v_mc);
      v_id := v_mc.id;

      update public.mcs
      set usuario_id = p_usuario_id,
          atualizado_por = (select auth.uid())
      where id = v_id;
    end if;
  else
    insert into public.mcs (
      batalha_id, nome, nome_normalizado, apelidos,
      usuario_id, criado_por, atualizado_por
    ) values (
      p_batalha_id, v_conta.nome, v_normalizado, '{}',
      p_usuario_id, (select auth.uid()), (select auth.uid())
    )
    returning id into v_id;

    v_antes := null;
  end if;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('mcs', p_batalha_id, v_id, 'vincular_mc_chaveamento', v_antes,
     jsonb_build_object('nome', v_conta.nome, 'usuario_id', p_usuario_id),
     (select auth.uid()));

  -- O vínculo aparece na área do MC como um pedido aprovado, para o resumo
  -- por batalha funcionar sem o MC precisar pedir de novo.
  select * into v_reivindicacao
  from public.mc_reivindicacoes
  where mc_id = v_id
    and usuario_id = p_usuario_id
    and status in ('pendente', 'aprovada')
  for update;

  if found then
    if v_reivindicacao.status = 'pendente' then
      update public.mc_reivindicacoes
      set status = 'aprovada',
          decidido_em = now(),
          decidido_por = (select auth.uid()),
          motivo = 'Vinculado pelo organizador no chaveamento.'
      where id = v_reivindicacao.id;
    end if;
  else
    insert into public.mc_reivindicacoes (
      mc_id, batalha_id, usuario_id, status, motivo, decidido_em, decidido_por
    ) values (
      v_id, p_batalha_id, p_usuario_id, 'aprovada',
      'Vinculado pelo organizador no chaveamento.',
      now(), (select auth.uid())
    );
  end if;

  -- Se outra pessoa tinha pedido esse nome, o pedido dela é recusado.
  for v_outra in
    select *
    from public.mc_reivindicacoes
    where mc_id = v_id
      and usuario_id <> p_usuario_id
      and status = 'pendente'
    for update
  loop
    update public.mc_reivindicacoes
    set status = 'recusada',
        motivo = 'Outro pedido foi aprovado antes para este nome.',
        decidido_em = now(),
        decidido_por = (select auth.uid())
    where id = v_outra.id;
  end loop;

  return jsonb_build_object(
    'mc_id', v_id,
    'nome', v_conta.nome,
    'cidade', v_conta.cidade
  );
exception
  when unique_violation then
    raise exception 'Este nome já está vinculado a outra conta nesta batalha.'
      using errcode = '23505';
end;
$$;

-- ---------------------------------------------------------------
-- Leitura da cidade na chave (equipe) e no site público
-- ---------------------------------------------------------------
create or replace function public.cidades_mcs_da_batalha(p_batalha_id uuid)
returns table (
  mc_id uuid,
  cidade text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.eh_equipe(p_batalha_id) then
    raise exception 'Você não tem acesso a esta batalha.'
      using errcode = '42501';
  end if;

  return query
  select m.id, p.cidade
  from public.mcs m
  join public.perfis p on p.id = m.usuario_id
  where m.batalha_id = p_batalha_id
    and p.cidade is not null;
end;
$$;

create or replace function public.cidades_mcs_publicas(p_batalha_id uuid)
returns table (
  mc_id uuid,
  cidade text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return query
  select m.id, p.cidade
  from public.mcs m
  join public.batalhas b on b.id = m.batalha_id
  join public.perfis p on p.id = m.usuario_id
  where m.batalha_id = p_batalha_id
    and b.ativa
    and b.excluida_em is null
    and p.tipo_conta = 'mc'
    and p.papel = 'mc'
    and p.cidade is not null;
end;
$$;

-- ---------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------
revoke all on function public.salvar_minha_cidade(text) from public, anon;
revoke all on function public.buscar_mcs_cadastrados(text) from public, anon;
revoke all on function public.vincular_mc_na_batalha(uuid, uuid) from public, anon;
revoke all on function public.cidades_mcs_da_batalha(uuid) from public, anon;
revoke all on function public.cidades_mcs_publicas(uuid) from public, anon;

grant execute on function public.salvar_minha_cidade(text) to authenticated;
grant execute on function public.buscar_mcs_cadastrados(text) to authenticated;
grant execute on function public.vincular_mc_na_batalha(uuid, uuid) to authenticated;
grant execute on function public.cidades_mcs_da_batalha(uuid) to authenticated;
grant execute on function public.cidades_mcs_publicas(uuid) to anon, authenticated;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'perfis'
      and column_name = 'cidade'
  ) as coluna_cidade,
  (
    select count(*) = 5
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'salvar_minha_cidade',
        'buscar_mcs_cadastrados',
        'vincular_mc_na_batalha',
        'cidades_mcs_da_batalha',
        'cidades_mcs_publicas'
      )
  ) as funcoes_cidade,
  has_function_privilege(
    'anon',
    'public.cidades_mcs_publicas(uuid)',
    'execute'
  ) as anon_le_cidade_publica,
  (
    select count(*)
    from public.perfis
    where tipo_conta = 'mc'
      and cidade is not null
  ) as mcs_com_cidade;

notify pgrst, 'reload schema';
