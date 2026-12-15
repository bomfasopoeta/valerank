-- 13_ajustes_mc.sql
-- Ajustes manuais (bônus e punição) por temporada e MC.
--
-- O que este script faz:
--   1. Cria public.ajustes_mc: cada ajuste pertence a uma temporada e a um
--      MC da mesma batalha, com tipo (bonus ou punicao), valor inteiro de 1
--      a 999, motivo de 2 a 300 caracteres, autor e carimbos de criação e
--      atualização.
--   2. Cria as RPCs:
--      - listar_ajustes_mc_publicos: o público vê só id, temporada, MC, tipo,
--        valor e criado_em, de batalha ativa e não excluída (nunca o motivo
--        nem o autor);
--      - listar_ajustes_mc_batalha: a equipe vê tudo, inclusive motivo, autor
--        e se a temporada está encerrada (o admin só acompanha);
--      - criar_ajuste_mc, editar_ajuste_mc e excluir_ajuste_mc: só o
--        responsável ou um co-organizador da batalha, apenas com a temporada
--        aberta. Editar muda só tipo, valor e motivo (temporada e MC fixos).
--   3. Libera ao público o nome e os apelidos de MCs que tenham ajuste em
--      batalha ativa, mesmo sem edição publicada (política mcs_ajustes_publicos
--      na tabela mcs, usando a RPC pública acima).
--   4. Redefine unir_mcs_da_batalha (do SQL 12) para mover os ajustes do nome
--      duplicado para o nome que fica antes de apagar o duplicado.
--   5. Ativa o RLS sem grants diretos em ajustes_mc (o acesso é só pelas
--      RPCs), registra criar/editar/excluir na auditoria e recarrega o schema
--      da API.
--
-- Pré-requisitos: 01 a 12 já rodados, inclusive 12_aba_mcs.sql.
--
-- Como conferir: o select no fim mostra `tabela_ajustes_mc`,
-- `funcoes_ajustes_mc`, `anon_le_ajustes_publicos`, `anon_nao_cria_ajuste`,
-- `authenticated_gerencia_ajustes` e a contagem de ajustes cadastrados.
--
-- Reversão:
--   drop policy if exists mcs_ajustes_publicos on public.mcs;
--   drop function if exists public.excluir_ajuste_mc(uuid);
--   drop function if exists public.editar_ajuste_mc(uuid, text, integer, text);
--   drop function if exists public.criar_ajuste_mc(uuid, uuid, text, integer, text);
--   drop function if exists public.listar_ajustes_mc_batalha(uuid);
--   drop function if exists public.listar_ajustes_mc_publicos(uuid);
--   drop table if exists public.ajustes_mc;
--   (depois de reverter, rode 12_aba_mcs.sql de novo para a união voltar a
--   funcionar sem a tabela de ajustes)

-- ---------------------------------------------------------------
-- Conferência de pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.temporadas') is null then
    raise exception 'A tabela public.temporadas não existe. Rode 06_regras_temporadas.sql antes.';
  end if;

  if to_regclass('public.mcs') is null then
    raise exception 'A tabela public.mcs não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'mcs_id_batalha_unico'
      and conrelid = 'public.mcs'::regclass
  ) then
    raise exception 'A trava mcs_id_batalha_unico não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if to_regprocedure('private.atualizar_carimbo()') is null then
    raise exception 'A função private.atualizar_carimbo() não existe. Rode 01_utilidades.sql antes.';
  end if;

  if to_regprocedure('private.eh_equipe(uuid)') is null then
    raise exception 'A função private.eh_equipe(uuid) não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;

  if to_regprocedure('private.eh_organizador_da_batalha(uuid)') is null then
    raise exception 'A função private.eh_organizador_da_batalha(uuid) não existe. Rode 10_vinculos_mc.sql antes.';
  end if;
end;
$$;

-- A tabela de ajustes usa chave estrangeira composta (temporada, batalha) para
-- garantir que a temporada e o MC sejam da mesma batalha do ajuste.
do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'temporadas_id_batalha_unico'
      and conrelid = 'public.temporadas'::regclass
  ) then
    alter table public.temporadas
      add constraint temporadas_id_batalha_unico unique (id, batalha_id);
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Tabela de ajustes manuais
-- ---------------------------------------------------------------
create table if not exists public.ajustes_mc (
  id uuid primary key default gen_random_uuid(),
  batalha_id uuid not null references public.batalhas (id) on delete cascade,
  temporada_id uuid not null,
  mc_id uuid not null,
  tipo text not null,
  valor integer not null,
  motivo text not null,
  criado_por uuid references public.perfis (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_por uuid references public.perfis (id) on delete set null,
  atualizado_em timestamptz not null default now(),
  constraint ajustes_mc_temporada_batalha_fk
    foreign key (temporada_id, batalha_id)
    references public.temporadas (id, batalha_id) on delete cascade,
  constraint ajustes_mc_mc_batalha_fk
    foreign key (mc_id, batalha_id)
    references public.mcs (id, batalha_id) on delete cascade,
  constraint ajustes_mc_tipo_valido
    check (tipo in ('bonus', 'punicao')),
  constraint ajustes_mc_valor_valido
    check (valor between 1 and 999),
  constraint ajustes_mc_motivo_tamanho
    check (char_length(btrim(motivo)) between 2 and 300)
);

create index if not exists ajustes_mc_batalha_idx
  on public.ajustes_mc (batalha_id);

create index if not exists ajustes_mc_temporada_idx
  on public.ajustes_mc (temporada_id);

create index if not exists ajustes_mc_mc_idx
  on public.ajustes_mc (mc_id);

drop trigger if exists ajustes_mc_atualizado_em on public.ajustes_mc;
create trigger ajustes_mc_atualizado_em
  before update on public.ajustes_mc
  for each row execute function private.atualizar_carimbo();

alter table public.ajustes_mc enable row level security;
revoke all on table public.ajustes_mc from public, anon, authenticated;

-- Não há policy nem grant direto em ajustes_mc: a leitura pública passa pela
-- RPC listar_ajustes_mc_publicos (sem motivo nem autor) e a leitura completa
-- e a escrita passam pelas RPCs da equipe abaixo.

-- ---------------------------------------------------------------
-- Leitura pública: valor e origem, sem motivo nem autor
-- ---------------------------------------------------------------
create or replace function public.listar_ajustes_mc_publicos(p_batalha_id uuid)
returns table (
  id uuid,
  temporada_id uuid,
  mc_id uuid,
  tipo text,
  valor integer,
  criado_em timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return query
  select
    a.id,
    a.temporada_id,
    a.mc_id,
    a.tipo,
    a.valor,
    a.criado_em
  from public.ajustes_mc a
  join public.batalhas b
    on b.id = a.batalha_id
   and b.ativa
   and b.excluida_em is null
  where a.batalha_id = p_batalha_id
  order by a.criado_em, a.id;
end;
$$;

-- O nome de um MC com ajuste precisa aparecer no ranking e no detalhe mesmo
-- quando ele ainda não tem edição publicada. A política abaixo usa a RPC
-- pública (que só devolve ajustes de batalha ativa e não excluída).
drop policy if exists mcs_ajustes_publicos on public.mcs;
create policy mcs_ajustes_publicos
  on public.mcs
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.listar_ajustes_mc_publicos(mcs.batalha_id) as a
      where a.mc_id = mcs.id
    )
  );

-- ---------------------------------------------------------------
-- Leitura da equipe: inclui motivo, autor e situação da temporada
-- ---------------------------------------------------------------
create or replace function public.listar_ajustes_mc_batalha(p_batalha_id uuid)
returns table (
  id uuid,
  batalha_id uuid,
  temporada_id uuid,
  temporada_nome text,
  temporada_encerrada_em timestamptz,
  mc_id uuid,
  mc_nome text,
  tipo text,
  valor integer,
  motivo text,
  autor_nome text,
  criado_em timestamptz,
  atualizado_em timestamptz,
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
    a.id,
    a.batalha_id,
    a.temporada_id,
    t.nome as temporada_nome,
    t.encerrada_em as temporada_encerrada_em,
    a.mc_id,
    m.nome as mc_nome,
    a.tipo,
    a.valor,
    a.motivo,
    p.nome as autor_nome,
    a.criado_em,
    a.atualizado_em,
    private.eh_organizador_da_batalha(p_batalha_id) as pode_gerenciar
  from public.ajustes_mc a
  join public.temporadas t
    on t.id = a.temporada_id
   and t.batalha_id = a.batalha_id
  join public.mcs m
    on m.id = a.mc_id
   and m.batalha_id = a.batalha_id
  left join public.perfis p on p.id = a.criado_por
  where a.batalha_id = p_batalha_id
  order by a.criado_em desc, a.id;
end;
$$;

-- ---------------------------------------------------------------
-- Criar ajuste manual
-- ---------------------------------------------------------------
create or replace function public.criar_ajuste_mc(
  p_temporada_id uuid,
  p_mc_id uuid,
  p_tipo text,
  p_valor integer,
  p_motivo text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_temporada public.temporadas%rowtype;
  v_mc public.mcs%rowtype;
  v_tipo text;
  v_motivo text;
  v_novo public.ajustes_mc%rowtype;
begin
  select * into v_temporada
  from public.temporadas
  where id = p_temporada_id
  for share;

  if not found then
    raise exception 'Temporada não encontrada.'
      using errcode = '22023';
  end if;

  if not private.eh_organizador_da_batalha(v_temporada.batalha_id) then
    raise exception 'Só o responsável ou um co-organizador desta batalha pode lançar ajustes manuais.'
      using errcode = '42501';
  end if;

  if v_temporada.encerrada_em is not null then
    raise exception 'A temporada está encerrada. Reabra a temporada para lançar ajustes manuais.'
      using errcode = '22023';
  end if;

  v_tipo := btrim(coalesce(p_tipo, ''));
  v_motivo := btrim(regexp_replace(coalesce(p_motivo, ''), '\s+', ' ', 'g'));

  if v_tipo not in ('bonus', 'punicao') then
    raise exception 'Escolha se o ajuste é bônus ou punição.'
      using errcode = '22023';
  end if;

  if p_valor is null or p_valor < 1 or p_valor > 999 then
    raise exception 'Informe um valor inteiro de 1 a 999.'
      using errcode = '22023';
  end if;

  if char_length(v_motivo) < 2 or char_length(v_motivo) > 300 then
    raise exception 'Informe o motivo com 2 a 300 caracteres.'
      using errcode = '22023';
  end if;

  select * into v_mc
  from public.mcs
  where id = p_mc_id;

  if not found then
    raise exception 'MC não encontrado.'
      using errcode = '22023';
  end if;

  if v_mc.batalha_id <> v_temporada.batalha_id then
    raise exception 'O MC precisa ser da mesma batalha da temporada.'
      using errcode = '22023';
  end if;

  insert into public.ajustes_mc (
    batalha_id, temporada_id, mc_id, tipo, valor, motivo,
    criado_por, atualizado_por
  )
  values (
    v_temporada.batalha_id, p_temporada_id, p_mc_id, v_tipo, p_valor, v_motivo,
    (select auth.uid()), (select auth.uid())
  )
  returning * into v_novo;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('ajustes_mc', v_novo.batalha_id, v_novo.id, 'criar_ajuste_mc', null,
     to_jsonb(v_novo), (select auth.uid()));

  return jsonb_build_object(
    'id', v_novo.id,
    'batalha_id', v_novo.batalha_id,
    'temporada_id', v_novo.temporada_id,
    'mc_id', v_novo.mc_id,
    'tipo', v_novo.tipo,
    'valor', v_novo.valor
  );
end;
$$;

-- ---------------------------------------------------------------
-- Editar ajuste manual (só tipo, valor e motivo; temporada e MC fixos)
-- ---------------------------------------------------------------
create or replace function public.editar_ajuste_mc(
  p_ajuste_id uuid,
  p_tipo text,
  p_valor integer,
  p_motivo text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.ajustes_mc%rowtype;
  v_novo public.ajustes_mc%rowtype;
  v_temporada public.temporadas%rowtype;
  v_tipo text;
  v_motivo text;
begin
  select * into v_antes
  from public.ajustes_mc
  where id = p_ajuste_id
  for update;

  if not found then
    raise exception 'Ajuste manual não encontrado.'
      using errcode = '22023';
  end if;

  if not private.eh_organizador_da_batalha(v_antes.batalha_id) then
    raise exception 'Só o responsável ou um co-organizador desta batalha pode editar ajustes manuais.'
      using errcode = '42501';
  end if;

  select * into v_temporada
  from public.temporadas
  where id = v_antes.temporada_id
    and batalha_id = v_antes.batalha_id
  for share;

  if not found then
    raise exception 'Temporada não encontrada.'
      using errcode = '22023';
  end if;

  if v_temporada.encerrada_em is not null then
    raise exception 'A temporada está encerrada. Reabra a temporada para editar ou excluir este ajuste.'
      using errcode = '22023';
  end if;

  v_tipo := btrim(coalesce(p_tipo, ''));
  v_motivo := btrim(regexp_replace(coalesce(p_motivo, ''), '\s+', ' ', 'g'));

  if v_tipo not in ('bonus', 'punicao') then
    raise exception 'Escolha se o ajuste é bônus ou punição.'
      using errcode = '22023';
  end if;

  if p_valor is null or p_valor < 1 or p_valor > 999 then
    raise exception 'Informe um valor inteiro de 1 a 999.'
      using errcode = '22023';
  end if;

  if char_length(v_motivo) < 2 or char_length(v_motivo) > 300 then
    raise exception 'Informe o motivo com 2 a 300 caracteres.'
      using errcode = '22023';
  end if;

  update public.ajustes_mc
  set tipo = v_tipo,
      valor = p_valor,
      motivo = v_motivo,
      atualizado_por = (select auth.uid())
  where id = p_ajuste_id
  returning * into v_novo;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('ajustes_mc', v_novo.batalha_id, v_novo.id, 'editar_ajuste_mc',
     to_jsonb(v_antes), to_jsonb(v_novo), (select auth.uid()));

  return jsonb_build_object(
    'id', v_novo.id,
    'batalha_id', v_novo.batalha_id,
    'temporada_id', v_novo.temporada_id,
    'mc_id', v_novo.mc_id,
    'tipo', v_novo.tipo,
    'valor', v_novo.valor
  );
end;
$$;

-- ---------------------------------------------------------------
-- Excluir ajuste manual
-- ---------------------------------------------------------------
create or replace function public.excluir_ajuste_mc(p_ajuste_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.ajustes_mc%rowtype;
  v_temporada public.temporadas%rowtype;
begin
  select * into v_antes
  from public.ajustes_mc
  where id = p_ajuste_id
  for update;

  if not found then
    raise exception 'Ajuste manual não encontrado.'
      using errcode = '22023';
  end if;

  if not private.eh_organizador_da_batalha(v_antes.batalha_id) then
    raise exception 'Só o responsável ou um co-organizador desta batalha pode excluir ajustes manuais.'
      using errcode = '42501';
  end if;

  select * into v_temporada
  from public.temporadas
  where id = v_antes.temporada_id
    and batalha_id = v_antes.batalha_id
  for share;

  if not found then
    raise exception 'Temporada não encontrada.'
      using errcode = '22023';
  end if;

  if v_temporada.encerrada_em is not null then
    raise exception 'A temporada está encerrada. Reabra a temporada para excluir este ajuste.'
      using errcode = '22023';
  end if;

  delete from public.ajustes_mc
  where id = p_ajuste_id;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('ajustes_mc', v_antes.batalha_id, p_ajuste_id, 'excluir_ajuste_mc',
     to_jsonb(v_antes), null, (select auth.uid()));

  return jsonb_build_object(
    'id', p_ajuste_id,
    'batalha_id', v_antes.batalha_id
  );
end;
$$;

-- ---------------------------------------------------------------
-- Unir nomes duplicados (redefinição do SQL 12 com os ajustes manuais)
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
  v_ajustes integer := 0;
  v_rankings integer := 0;
  v_titulos integer := 0;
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

  -- Ajustes manuais: os lançados no nome duplicado passam para o nome que fica.
  with movidos as (
    update public.ajustes_mc
    set mc_id = p_principal_id,
        atualizado_por = (select auth.uid())
    where mc_id = p_duplicado_id
    returning 1
  )
  select count(*) into v_ajustes from movidos;

  -- Histórico importado: os itens de ranking e os títulos do nome duplicado
  -- passam para o nome que fica. As tabelas só existem depois do SQL 14; o
  -- teste com to_regclass mantém este script reaplicável em bancos antigos.
  if to_regclass('public.ranking_itens') is not null then
    execute 'update public.ranking_itens set mc_id = $1 where mc_id = $2'
      using p_principal_id, p_duplicado_id;
    get diagnostics v_rankings = row_count;

    execute 'update public.titulo_mcs set mc_id = $1 where mc_id = $2'
      using p_principal_id, p_duplicado_id;
    get diagnostics v_titulos = row_count;
  end if;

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
       'pedidos_cancelados', v_cancelados,
       'ajustes_movidos', v_ajustes,
       'rankings_movidos', v_rankings,
       'titulos_movidos', v_titulos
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
    'ajustes', v_ajustes,
    'rankings', v_rankings,
    'titulos', v_titulos,
    'apelidos', v_apelidos
  );
end;
$$;

-- ---------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------
revoke all on function public.listar_ajustes_mc_publicos(uuid) from public, anon, authenticated;
revoke all on function public.listar_ajustes_mc_batalha(uuid) from public, anon;
revoke all on function public.criar_ajuste_mc(uuid, uuid, text, integer, text) from public, anon;
revoke all on function public.editar_ajuste_mc(uuid, text, integer, text) from public, anon;
revoke all on function public.excluir_ajuste_mc(uuid) from public, anon;
revoke all on function public.unir_mcs_da_batalha(uuid, uuid) from public, anon;

grant execute on function public.listar_ajustes_mc_publicos(uuid) to anon, authenticated;
grant execute on function public.listar_ajustes_mc_batalha(uuid) to authenticated;
grant execute on function public.criar_ajuste_mc(uuid, uuid, text, integer, text) to authenticated;
grant execute on function public.editar_ajuste_mc(uuid, text, integer, text) to authenticated;
grant execute on function public.excluir_ajuste_mc(uuid) to authenticated;
grant execute on function public.unir_mcs_da_batalha(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  to_regclass('public.ajustes_mc') is not null as tabela_ajustes_mc,
  (
    select count(*) = 5
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'listar_ajustes_mc_publicos',
        'listar_ajustes_mc_batalha',
        'criar_ajuste_mc',
        'editar_ajuste_mc',
        'excluir_ajuste_mc'
      )
  ) as funcoes_ajustes_mc,
  has_function_privilege(
    'anon',
    'public.listar_ajustes_mc_publicos(uuid)',
    'execute'
  ) as anon_le_ajustes_publicos,
  has_function_privilege(
    'anon',
    'public.criar_ajuste_mc(uuid, uuid, text, integer, text)',
    'execute'
  ) = false as anon_nao_cria_ajuste,
  has_function_privilege(
    'authenticated',
    'public.criar_ajuste_mc(uuid, uuid, text, integer, text)',
    'execute'
  ) as authenticated_gerencia_ajustes,
  (
    select count(*)::integer
    from public.ajustes_mc
  ) as ajustes_cadastrados;

notify pgrst, 'reload schema';
