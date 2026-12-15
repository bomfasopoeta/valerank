-- 12_aba_mcs.sql
-- Aba completa de MCs do organizador: listar, desvincular conta e unir nomes
-- duplicados.
--
-- O que este script faz:
--   1. Cria `listar_mcs_da_batalha`: devolve todos os nomes da batalha com a
--      conta vinculada (nome e cidade), a situação da conta, quantas edições
--      e lados usam o nome e quantos pedidos estão pendentes.
--   2. Cria `desvincular_mc_da_batalha`: tira a conta do nome e marca o pedido
--      aprovado como cancelado, mantendo o histórico.
--   3. Cria `unir_mcs_da_batalha`: escolhe o nome que fica e o que some; move
--      participações, apelidos, MVP e pedidos, e apaga o nome duplicado.
--      Bloqueia quando os dois nomes têm contas diferentes ou estão no mesmo
--      lado de uma edição.
--
-- Pré-requisito: 01 a 11 já rodados, inclusive 10_vinculos_mc.sql e
-- 11_cidade_mc_chaveamento.sql.
--
-- Como conferir: o select no fim mostra `funcoes_aba_mcs`,
-- `authenticated_pode_executar` e a contagem de nomes por batalha.
--
-- Reversão:
--   drop function if exists public.unir_mcs_da_batalha(uuid, uuid);
--   drop function if exists public.desvincular_mc_da_batalha(uuid);
--   drop function if exists public.listar_mcs_da_batalha(uuid);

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

  if to_regclass('public.edicao_lado_mcs') is null then
    raise exception 'A tabela public.edicao_lado_mcs não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if to_regprocedure('private.eh_equipe(uuid)') is null then
    raise exception 'A função private.eh_equipe(uuid) não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;

  if to_regprocedure('private.eh_organizador_da_batalha(uuid)') is null then
    raise exception 'A função private.eh_organizador_da_batalha(uuid) não existe. Rode 10_vinculos_mc.sql antes.';
  end if;

  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'perfis'
      and column_name = 'cidade'
  ) then
    raise exception 'A coluna public.perfis.cidade não existe. Rode 11_cidade_mc_chaveamento.sql antes.';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Leitura: todos os MCs da batalha
-- ---------------------------------------------------------------
create or replace function public.listar_mcs_da_batalha(p_batalha_id uuid)
returns table (
  mc_id uuid,
  nome text,
  apelidos text[],
  usuario_id uuid,
  conta_nome text,
  conta_cidade text,
  conta_aprovada boolean,
  edicoes_total integer,
  edicoes_publicadas integer,
  lados_total integer,
  pedidos_pendentes integer,
  pode_gerenciar boolean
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
    m.id,
    m.nome,
    coalesce(m.apelidos, '{}'),
    m.usuario_id,
    p.nome as conta_nome,
    p.cidade as conta_cidade,
    (p.id is not null and p.tipo_conta = 'mc' and p.papel = 'mc') as conta_aprovada,
    (
      select count(distinct elm.edicao_id)::integer
      from public.edicao_lado_mcs elm
      where elm.mc_id = m.id
    ) as edicoes_total,
    (
      select count(distinct elm.edicao_id)::integer
      from public.edicao_lado_mcs elm
      join public.edicoes e on e.id = elm.edicao_id
      where elm.mc_id = m.id
        and e.status = 'publicada'
    ) as edicoes_publicadas,
    (
      select count(*)::integer
      from public.edicao_lado_mcs elm
      where elm.mc_id = m.id
    ) as lados_total,
    (
      select count(*)::integer
      from public.mc_reivindicacoes r
      where r.mc_id = m.id
        and r.status = 'pendente'
    ) as pedidos_pendentes,
    private.eh_organizador_da_batalha(p_batalha_id) as pode_gerenciar
  from public.mcs m
  left join public.perfis p on p.id = m.usuario_id
  where m.batalha_id = p_batalha_id
  order by m.nome;
end;
$$;

-- ---------------------------------------------------------------
-- Desvincular a conta do nome
-- ---------------------------------------------------------------
create or replace function public.desvincular_mc_da_batalha(p_mc_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mc public.mcs%rowtype;
  v_conta uuid;
  v_antes jsonb;
begin
  select * into v_mc
  from public.mcs
  where id = p_mc_id
  for update;

  if not found then
    raise exception 'MC não encontrado.'
      using errcode = '22023';
  end if;

  if not private.eh_organizador_da_batalha(v_mc.batalha_id) then
    raise exception 'Só o responsável ou um co-organizador desta batalha pode desvincular a conta.'
      using errcode = '42501';
  end if;

  v_conta := v_mc.usuario_id;

  if v_conta is null then
    raise exception 'Este nome não está vinculado a uma conta.'
      using errcode = '22023';
  end if;

  v_antes := to_jsonb(v_mc);

  update public.mcs
  set usuario_id = null,
      atualizado_por = (select auth.uid())
  where id = p_mc_id;

  -- O pedido aprovado vira cancelado para o histórico do MC não continuar
  -- dizendo que o nome está vinculado.
  update public.mc_reivindicacoes
  set status = 'cancelada',
      motivo = 'Desvinculado pelo organizador no gerenciamento de MCs.',
      decidido_em = now(),
      decidido_por = (select auth.uid())
  where mc_id = p_mc_id
    and usuario_id = v_conta
    and status = 'aprovada';

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('mcs', v_mc.batalha_id, p_mc_id, 'desvincular_mc', v_antes,
     jsonb_build_object('nome', v_mc.nome, 'usuario_id', null),
     (select auth.uid()));

  return jsonb_build_object(
    'mc_id', p_mc_id,
    'nome', v_mc.nome
  );
end;
$$;

-- ---------------------------------------------------------------
-- Unir nomes duplicados
-- ---------------------------------------------------------------
create or replace function public.unir_mcs_da_batalha(
  p_principal_id uuid,
  p_duplicado_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_principal public.mcs%rowtype;
  v_duplicado public.mcs%rowtype;
  v_apelidos text[];
  v_antes jsonb;
  v_depois jsonb;
  v_lados integer := 0;
  v_edicoes integer := 0;
  v_edicoes_repetidas integer := 0;
  v_pedidos integer := 0;
  v_cancelados integer := 0;
  v_conta_final uuid;
begin
  if p_principal_id = p_duplicado_id then
    raise exception 'Escolha dois nomes diferentes para unir.'
      using errcode = '22023';
  end if;

  select * into v_principal
  from public.mcs
  where id = p_principal_id
  for update;

  if not found then
    raise exception 'O nome principal não existe.'
      using errcode = '22023';
  end if;

  select * into v_duplicado
  from public.mcs
  where id = p_duplicado_id
  for update;

  if not found then
    raise exception 'O nome duplicado não existe.'
      using errcode = '22023';
  end if;

  if v_principal.batalha_id <> v_duplicado.batalha_id then
    raise exception 'Os dois nomes precisam ser da mesma batalha.'
      using errcode = '22023';
  end if;

  if not private.eh_organizador_da_batalha(v_principal.batalha_id) then
    raise exception 'Só o responsável ou um co-organizador desta batalha pode unir nomes.'
      using errcode = '42501';
  end if;

  if v_principal.usuario_id is not null
    and v_duplicado.usuario_id is not null
    and v_principal.usuario_id <> v_duplicado.usuario_id
  then
    raise exception 'Os dois nomes estão vinculados a contas diferentes. Desvincule uma delas antes de unir.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.edicao_lado_mcs d
    join public.edicao_lado_mcs p on p.lado_id = d.lado_id
    where d.mc_id = p_duplicado_id
      and p.mc_id = p_principal_id
  ) then
    raise exception 'Os dois nomes estão no mesmo lado de uma edição. Corrija essa edição antes de unir.'
      using errcode = '22023';
  end if;

  -- Se a trava antiga de MC repetido por edição ainda existir (o SQL 08 não
  -- foi rodado), a união falharia com um erro de chave duplicada. Confere
  -- antes e explica o que fazer.
  if exists (
    select 1
    from pg_catalog.pg_constraint c
    where c.conname = 'edicao_lado_mcs_mc_unico'
      and c.conrelid = 'public.edicao_lado_mcs'::regclass
  ) and exists (
    select 1
    from public.edicao_lado_mcs d
    join public.edicao_lado_mcs p on p.edicao_id = d.edicao_id
    where d.mc_id = p_duplicado_id
      and p.mc_id = p_principal_id
  ) then
    raise exception 'Os dois nomes estão na mesma edição e a trava antiga de MC repetido ainda existe. Rode 08_mc_repetido_edicao.sql antes de unir.'
      using errcode = '22023';
  end if;

  v_antes := to_jsonb(v_duplicado);

  -- Apelidos: soma os dois, sem repetir e sem vazios.
  select coalesce(array_agg(distinct apelido order by apelido), '{}')
  into v_apelidos
  from unnest(coalesce(v_principal.apelidos, '{}') || coalesce(v_duplicado.apelidos, '{}')) as apelido
  where btrim(apelido) <> '';

  update public.mcs
  set apelidos = v_apelidos,
      usuario_id = coalesce(v_principal.usuario_id, v_duplicado.usuario_id),
      atualizado_por = (select auth.uid())
  where id = p_principal_id;

  select usuario_id into v_conta_final
  from public.mcs
  where id = p_principal_id;

  -- Se o duplicado era MVP de alguma edição, o MVP passa para o nome que fica.
  update public.edicoes
  set mvp_mc_id = p_principal_id
  where mvp_mc_id = p_duplicado_id;

  -- Participações: move os lados do duplicado para o principal. O conflito
  -- (mesmo lado) foi bloqueado acima; o `do nothing` cobre dados antigos.
  with movidos as (
    insert into public.edicao_lado_mcs (edicao_id, batalha_id, lado_id, mc_id)
    select edicao_id, batalha_id, lado_id, p_principal_id
    from public.edicao_lado_mcs
    where mc_id = p_duplicado_id
    on conflict (lado_id, mc_id) do nothing
    returning 1
  )
  select count(*) into v_lados from movidos;

  select count(distinct edicao_id)::integer into v_edicoes
  from public.edicao_lado_mcs
  where mc_id = p_duplicado_id;

  delete from public.edicao_lado_mcs
  where mc_id = p_duplicado_id;

  -- Aviso de edições repetidas: o cliente bloqueia o mesmo MC em dois lados,
  -- mas dados antigos ou importados podem ter isso. Conta só para avisar.
  select count(*)::integer into v_edicoes_repetidas
  from (
    select elm.edicao_id
    from public.edicao_lado_mcs elm
    where elm.mc_id = p_principal_id
    group by elm.edicao_id
    having count(distinct elm.lado_id) > 1
  ) repetidas;

  -- Pedidos: quando o principal já tem pedido ativo da mesma conta, o pedido
  -- do duplicado é cancelado para não duplicar o vínculo.
  with cancelados as (
    update public.mc_reivindicacoes r
    set status = 'cancelada',
        motivo = 'Unido ao nome principal.',
        decidido_em = now(),
        decidido_por = (select auth.uid())
    where r.mc_id = p_duplicado_id
      and r.status in ('pendente', 'aprovada')
      and exists (
        select 1
        from public.mc_reivindicacoes rp
        where rp.mc_id = p_principal_id
          and rp.usuario_id = r.usuario_id
          and rp.status in ('pendente', 'aprovada')
      )
    returning 1
  )
  select count(*) into v_cancelados from cancelados;

  with movidos as (
    update public.mc_reivindicacoes
    set mc_id = p_principal_id
    where mc_id = p_duplicado_id
    returning 1
  )
  select count(*) into v_pedidos from movidos;

  -- Mantém no máximo um pedido aprovado por nome: se veio um pedido aprovado
  -- de outra conta junto na união, ele é cancelado para o histórico não dizer
  -- que o nome está ligado a duas contas.
  if v_conta_final is not null then
    update public.mc_reivindicacoes
    set status = 'cancelada',
        motivo = 'O nome foi unido e ficou vinculado a outra conta.',
        decidido_em = now(),
        decidido_por = (select auth.uid())
    where mc_id = p_principal_id
      and usuario_id <> v_conta_final
      and status = 'aprovada';
  end if;

  -- Garante o pedido aprovado da conta que ficou no nome principal, para o
  -- resumo da área do MC continuar aparecendo.
  if v_conta_final is not null then
    update public.mc_reivindicacoes
    set status = 'aprovada',
        decidido_em = coalesce(decidido_em, now()),
        decidido_por = coalesce(decidido_por, (select auth.uid())),
        motivo = coalesce(motivo, 'Vinculado ao unir nomes.')
    where mc_id = p_principal_id
      and usuario_id = v_conta_final
      and status = 'pendente';

    if not exists (
      select 1
      from public.mc_reivindicacoes
      where mc_id = p_principal_id
        and usuario_id = v_conta_final
        and status = 'aprovada'
    ) then
      insert into public.mc_reivindicacoes (
        mc_id, batalha_id, usuario_id, status, motivo, decidido_em, decidido_por
      ) values (
        p_principal_id, v_principal.batalha_id, v_conta_final, 'aprovada',
        'Vinculado ao unir nomes.', now(), (select auth.uid())
      );
    end if;
  end if;

  delete from public.mcs
  where id = p_duplicado_id;

  select to_jsonb(m) into v_depois
  from public.mcs m
  where m.id = p_principal_id;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('mcs', v_principal.batalha_id, p_principal_id, 'unir_mcs',
     jsonb_build_object('principal', to_jsonb(v_principal), 'duplicado', v_antes),
     jsonb_build_object(
       'principal', v_depois,
       'lados_movidos', v_lados,
       'edicoes_repetidas', v_edicoes_repetidas,
       'pedidos_movidos', v_pedidos,
       'pedidos_cancelados', v_cancelados
     ),
     (select auth.uid()));

  return jsonb_build_object(
    'principal_id', p_principal_id,
    'principal_nome', v_principal.nome,
    'duplicado_nome', v_duplicado.nome,
    'lados', v_lados,
    'edicoes', v_edicoes,
    'edicoes_repetidas', v_edicoes_repetidas,
    'pedidos', v_pedidos,
    'pedidos_cancelados', v_cancelados,
    'apelidos', v_apelidos
  );
end;
$$;

-- ---------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------
revoke all on function public.listar_mcs_da_batalha(uuid) from public, anon;
revoke all on function public.desvincular_mc_da_batalha(uuid) from public, anon;
revoke all on function public.unir_mcs_da_batalha(uuid, uuid) from public, anon;

grant execute on function public.listar_mcs_da_batalha(uuid) to authenticated;
grant execute on function public.desvincular_mc_da_batalha(uuid) to authenticated;
grant execute on function public.unir_mcs_da_batalha(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  (
    select count(*) = 3
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'listar_mcs_da_batalha',
        'desvincular_mc_da_batalha',
        'unir_mcs_da_batalha'
      )
  ) as funcoes_aba_mcs,
  has_function_privilege(
    'authenticated',
    'public.listar_mcs_da_batalha(uuid)',
    'execute'
  ) as authenticated_pode_executar,
  (
    select count(*)::integer
    from public.mcs
  ) as nomes_de_mc;

notify pgrst, 'reload schema';
