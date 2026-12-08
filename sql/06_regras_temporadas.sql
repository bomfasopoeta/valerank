-- ValeRANK — etapa 4
-- 06_regras_temporadas.sql
--
-- O que faz:
--   1. Cria public.regras (uma por batalha): pontos por twolala,
--      twolala na pré-fase e ordem de desempate.
--   2. Cria public.regras_fases: pontos de colocação final por chave
--      (8 e 16 MCs) e por fase.
--   3. Cria public.temporadas, com no máximo uma aberta por batalha.
--   4. Cria as funções de salvar regras, ver o checklist da batalha e
--      criar, renomear, encerrar e reabrir temporadas.
--   5. Ativa o RLS, os grants e a auditoria.
--
-- Modo único: colocação final (decisão de Arthur em 08/12/2026).
-- Não há valores iniciais: o organizador preenche todos os pontos.
-- Pré-fase não tem pontos; só o aviso de twolala na pré-fase.
-- Rounds, formato, WO e bônus de participação ficam para o registro da edição.
--
-- Pré-requisitos: 01, 02, 03, 04 e 05 já rodados.
-- Como rodar: SQL Editor > apague tudo > cole este arquivo inteiro >
-- Ctrl+A para selecionar todo o conteúdo > Run.
-- Confira que a seleção começa em "-- ValeRANK" e termina no select de conferência.

-- ---------------------------------------------------------------
-- Pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.batalhas') is null then
    raise exception 'A tabela public.batalhas não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;

  if to_regprocedure('private.eh_equipe(uuid)') is null then
    raise exception 'A função private.eh_equipe(uuid) não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Funções internas de validação
-- ---------------------------------------------------------------

-- A ordem de desempate precisa ter os cinco critérios, sem repetir.
create or replace function private.desempate_valido(p_ordem text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    p_ordem is not null
    and array_length(p_ordem, 1) = 5
    and p_ordem <@ array['pontos', 'twolalas', 'titulos', 'vices', 'participacoes']
    and (
      select count(distinct x)
      from unnest(p_ordem) as t(x)
    ) = 5,
    false
  );
$$;

-- Valida e normaliza a lista de fases de uma chave.
-- A entrada é um JSON assim: [{"fase":"primeira","pontos":1}, ...].
-- Devolve sempre todas as fases da chave, na ordem em que vieram.
create or replace function private.normalizar_regras_chave(
  p_chave integer,
  p_json jsonb
)
returns table (fase text, pontos integer)
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_esperadas text[];
  v_fases text[] := '{}';
  v_pontos integer[] := '{}';
  v_elem jsonb;
  v_fase text;
  v_pontos_elem integer;
begin
  if p_chave = 8 then
    v_esperadas := array['primeira', 'semifinal', 'vice', 'campeao'];
  elsif p_chave = 16 then
    v_esperadas := array['primeira', 'segunda', 'semifinal', 'vice', 'campeao'];
  else
    raise exception 'Chave inválida: use 8 ou 16.'
      using errcode = '22023';
  end if;

  if p_json is null or jsonb_typeof(p_json) <> 'array' then
    raise exception 'Os pontos da chave de % precisam ser uma lista.', p_chave
      using errcode = '22023';
  end if;

  for v_elem in select * from jsonb_array_elements(p_json) loop
    if jsonb_typeof(v_elem) <> 'object' then
      raise exception 'Cada fase da chave de % precisa ter fase e pontos.', p_chave
        using errcode = '22023';
    end if;

    v_fase := v_elem ->> 'fase';

    if v_fase is null or not (v_fase = any(v_esperadas)) then
      raise exception 'Fase inválida na chave de %: %.', p_chave, coalesce(v_fase, '(vazia)')
        using errcode = '22023';
    end if;

    if v_fase = any(v_fases) then
      raise exception 'A fase % está repetida na chave de %.', v_fase, p_chave
        using errcode = '22023';
    end if;

    if not (v_elem ? 'pontos')
      or jsonb_typeof(v_elem -> 'pontos') <> 'number'
      or (v_elem ->> 'pontos') !~ '^[0-9]+$' then
      raise exception 'Informe os pontos da fase % na chave de % como número inteiro.', v_fase, p_chave
        using errcode = '22023';
    end if;

    v_pontos_elem := (v_elem ->> 'pontos')::integer;

    if v_pontos_elem < 0 then
      raise exception 'Os pontos da fase % não podem ser negativos.', v_fase
        using errcode = '22023';
    end if;

    v_fases := array_append(v_fases, v_fase);
    v_pontos := array_append(v_pontos, v_pontos_elem);
  end loop;

  if array_length(v_fases, 1) is distinct from array_length(v_esperadas, 1) then
    raise exception 'Preencha todas as fases da chave de %. Faltam: %.',
      p_chave,
      array_to_string(
        array(
          select unnest(v_esperadas)
          except
          select unnest(v_fases)
        ),
        ', '
      )
      using errcode = '22023';
  end if;

  return query
    select f.fase, f.pontos
    from unnest(v_fases, v_pontos) as f(fase, pontos);
end;
$$;

revoke all on function private.desempate_valido(text[]) from public;
revoke all on function private.normalizar_regras_chave(integer, jsonb) from public;

-- ---------------------------------------------------------------
-- Regras da batalha (uma linha por batalha)
-- ---------------------------------------------------------------
create table if not exists public.regras (
  batalha_id uuid primary key references public.batalhas (id) on delete cascade,
  pontos_twolala integer not null,
  twolala_pre_fase boolean not null,
  desempate text[] not null,
  criado_por uuid references public.perfis (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_por uuid references public.perfis (id) on delete set null,
  atualizado_em timestamptz not null default now(),
  constraint regras_twolala_nao_negativo check (pontos_twolala >= 0),
  constraint regras_desempate_valido check (private.desempate_valido(desempate))
);

drop trigger if exists regras_atualizado_em on public.regras;
create trigger regras_atualizado_em
  before update on public.regras
  for each row execute function private.atualizar_carimbo();

-- ---------------------------------------------------------------
-- Pontos por fase e por chave
-- ---------------------------------------------------------------
create table if not exists public.regras_fases (
  batalha_id uuid not null references public.regras (batalha_id) on delete cascade,
  chave integer not null,
  fase text not null,
  pontos integer not null,
  primary key (batalha_id, chave, fase),
  constraint regras_fases_chave_valida check (chave in (8, 16)),
  constraint regras_fases_fase_valida check (
    (chave = 8 and fase in ('primeira', 'semifinal', 'vice', 'campeao'))
    or (chave = 16 and fase in ('primeira', 'segunda', 'semifinal', 'vice', 'campeao'))
  ),
  constraint regras_fases_pontos_nao_negativos check (pontos >= 0)
);

-- ---------------------------------------------------------------
-- Temporadas
-- ---------------------------------------------------------------
create table if not exists public.temporadas (
  id uuid primary key default gen_random_uuid(),
  batalha_id uuid not null references public.batalhas (id) on delete cascade,
  nome text not null,
  encerrada_em timestamptz,
  criado_por uuid references public.perfis (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_por uuid references public.perfis (id) on delete set null,
  atualizado_em timestamptz not null default now(),
  constraint temporadas_nome_tamanho check (char_length(nome) between 2 and 80)
);

create index if not exists temporadas_batalha_idx
  on public.temporadas (batalha_id);

create unique index if not exists temporadas_uma_aberta
  on public.temporadas (batalha_id)
  where encerrada_em is null;

drop trigger if exists temporadas_atualizado_em on public.temporadas;
create trigger temporadas_atualizado_em
  before update on public.temporadas
  for each row execute function private.atualizar_carimbo();

-- ---------------------------------------------------------------
-- RLS e grants
-- ---------------------------------------------------------------
alter table public.regras enable row level security;
revoke all on table public.regras from anon, authenticated;
grant select on table public.regras to authenticated;

drop policy if exists regras_equipe on public.regras;
create policy regras_equipe
  on public.regras
  for select
  to authenticated
  using ((select private.eh_equipe(batalha_id)));

alter table public.regras_fases enable row level security;
revoke all on table public.regras_fases from anon, authenticated;
grant select on table public.regras_fases to authenticated;

drop policy if exists regras_fases_equipe on public.regras_fases;
create policy regras_fases_equipe
  on public.regras_fases
  for select
  to authenticated
  using ((select private.eh_equipe(batalha_id)));

alter table public.temporadas enable row level security;
revoke all on table public.temporadas from anon, authenticated;
grant select on table public.temporadas to anon, authenticated;

drop policy if exists temporadas_publicas on public.temporadas;
create policy temporadas_publicas
  on public.temporadas
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.batalhas b
      where b.id = temporadas.batalha_id
        and b.ativa
        and b.excluida_em is null
    )
  );

drop policy if exists temporadas_equipe on public.temporadas;
create policy temporadas_equipe
  on public.temporadas
  for select
  to authenticated
  using ((select private.eh_equipe(batalha_id)));

-- ---------------------------------------------------------------
-- Salvar as regras da batalha
-- ---------------------------------------------------------------
-- p_chave8 e p_chave16 são listas de {"fase":"...","pontos":N}.
-- Envie null para uma chave que a batalha não usa: as fases dela são
-- apagadas. A chave enviada precisa ter todas as fases. É preciso enviar
-- pelo menos uma chave.
create or replace function public.salvar_regras(
  p_batalha_id uuid,
  p_pontos_twolala integer,
  p_twolala_pre_fase boolean,
  p_desempate text[],
  p_chave8 jsonb default null,
  p_chave16 jsonb default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.regras%rowtype;
  v_batalha public.batalhas%rowtype;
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
    raise exception 'Batalha não encontrada.';
  end if;

  if p_pontos_twolala is null or p_pontos_twolala < 0 then
    raise exception 'Informe os pontos por twolala (zero ou mais).'
      using errcode = '22023';
  end if;

  if p_twolala_pre_fase is null then
    raise exception 'Diga se os twolalas da pré-fase contam.'
      using errcode = '22023';
  end if;

  if not private.desempate_valido(p_desempate) then
    raise exception 'Ordene os cinco critérios de desempate, sem repetir.'
      using errcode = '22023';
  end if;

  if p_chave8 is null and p_chave16 is null then
    raise exception 'Preencha os pontos de pelo menos uma chave (8 ou 16).'
      using errcode = '22023';
  end if;

  select * into v_antes
  from public.regras
  where batalha_id = p_batalha_id;

  insert into public.regras (
    batalha_id, pontos_twolala, twolala_pre_fase, desempate,
    criado_por, atualizado_por
  )
  values (
    p_batalha_id, p_pontos_twolala, p_twolala_pre_fase, p_desempate,
    (select auth.uid()), (select auth.uid())
  )
  on conflict (batalha_id) do update
    set pontos_twolala = excluded.pontos_twolala,
        twolala_pre_fase = excluded.twolala_pre_fase,
        desempate = excluded.desempate,
        atualizado_por = (select auth.uid());

  if p_chave8 is not null then
    delete from public.regras_fases
    where batalha_id = p_batalha_id
      and chave = 8;

    insert into public.regras_fases (batalha_id, chave, fase, pontos)
    select p_batalha_id, 8, n.fase, n.pontos
    from private.normalizar_regras_chave(8, p_chave8) n;
  else
    delete from public.regras_fases
    where batalha_id = p_batalha_id
      and chave = 8;
  end if;

  if p_chave16 is not null then
    delete from public.regras_fases
    where batalha_id = p_batalha_id
      and chave = 16;

    insert into public.regras_fases (batalha_id, chave, fase, pontos)
    select p_batalha_id, 16, n.fase, n.pontos
    from private.normalizar_regras_chave(16, p_chave16) n;
  else
    delete from public.regras_fases
    where batalha_id = p_batalha_id
      and chave = 16;
  end if;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'regras', p_batalha_id, p_batalha_id, 'salvar_regras',
    case when v_antes.batalha_id is null then null else to_jsonb(v_antes) end,
    jsonb_build_object(
      'pontos_twolala', p_pontos_twolala,
      'twolala_pre_fase', p_twolala_pre_fase,
      'desempate', p_desempate,
      'chave8', p_chave8,
      'chave16', p_chave16
    ),
    (select auth.uid())
  );
end;
$$;

-- ---------------------------------------------------------------
-- Checklist da batalha (foto e pontos)
-- ---------------------------------------------------------------
create or replace function public.status_batalha(p_batalha_id uuid)
returns table (
  tem_foto boolean,
  pontos_ok boolean,
  chaves_completas integer[]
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
    select
      b.foto_path is not null,
      coalesce(array_length(c.chaves, 1), 0) > 0,
      coalesce(c.chaves, '{}'::integer[])
    from public.batalhas b
    left join lateral (
      select array_agg(x.chave order by x.chave) as chaves
      from (
        select rf.chave
        from public.regras_fases rf
        where rf.batalha_id = b.id
        group by rf.chave
        having count(*) = case rf.chave
          when 8 then 4
          when 16 then 5
          else 0
        end
      ) x
    ) c on true
    where b.id = p_batalha_id;
end;
$$;

-- ---------------------------------------------------------------
-- Temporadas: criar e renomear
-- ---------------------------------------------------------------
create or replace function public.criar_temporada(
  p_batalha_id uuid,
  p_nome text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_batalha public.batalhas%rowtype;
  v_nome text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  v_id uuid;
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
    raise exception 'Batalha não encontrada.';
  end if;

  if char_length(v_nome) < 2 then
    raise exception 'Informe o nome da temporada com pelo menos 2 caracteres.'
      using errcode = '22023';
  end if;

  if char_length(v_nome) > 80 then
    raise exception 'O nome da temporada pode ter no máximo 80 caracteres.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.temporadas t
    where t.batalha_id = p_batalha_id
      and t.encerrada_em is null
  ) then
    raise exception 'Já existe uma temporada aberta nesta batalha. Encerre-a antes de criar outra.'
      using errcode = '22023';
  end if;

  insert into public.temporadas (batalha_id, nome, criado_por, atualizado_por)
  values (p_batalha_id, v_nome, (select auth.uid()), (select auth.uid()))
  returning id into v_id;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'temporadas', p_batalha_id, v_id, 'criar_temporada', null,
    jsonb_build_object('nome', v_nome),
    (select auth.uid())
  );

  return v_id;
end;
$$;

create or replace function public.renomear_temporada(
  p_temporada_id uuid,
  p_nome text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_temporada public.temporadas%rowtype;
  v_nome text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
begin
  select * into v_temporada
  from public.temporadas
  where id = p_temporada_id
  for update;

  if not found then
    raise exception 'Temporada não encontrada.';
  end if;

  if not private.eh_equipe(v_temporada.batalha_id) then
    raise exception 'Você não tem acesso a esta temporada.'
      using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.batalhas b
    where b.id = v_temporada.batalha_id
      and b.excluida_em is not null
  ) then
    raise exception 'Esta batalha está excluída.'
      using errcode = '22023';
  end if;

  if v_temporada.encerrada_em is not null then
    raise exception 'Reabra a temporada antes de renomear.'
      using errcode = '22023';
  end if;

  if char_length(v_nome) < 2 then
    raise exception 'Informe o nome da temporada com pelo menos 2 caracteres.'
      using errcode = '22023';
  end if;

  if char_length(v_nome) > 80 then
    raise exception 'O nome da temporada pode ter no máximo 80 caracteres.'
      using errcode = '22023';
  end if;

  update public.temporadas
  set nome = v_nome,
      atualizado_por = (select auth.uid())
  where id = p_temporada_id;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'temporadas', v_temporada.batalha_id, p_temporada_id, 'renomear_temporada',
    jsonb_build_object('nome', v_temporada.nome),
    jsonb_build_object('nome', v_nome),
    (select auth.uid())
  );
end;
$$;

-- ---------------------------------------------------------------
-- Temporadas: encerrar e reabrir
-- ---------------------------------------------------------------
create or replace function public.encerrar_temporada(p_temporada_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_temporada public.temporadas%rowtype;
begin
  select * into v_temporada
  from public.temporadas
  where id = p_temporada_id
  for update;

  if not found then
    raise exception 'Temporada não encontrada.';
  end if;

  if not private.eh_equipe(v_temporada.batalha_id) then
    raise exception 'Você não tem acesso a esta temporada.'
      using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.batalhas b
    where b.id = v_temporada.batalha_id
      and b.excluida_em is not null
  ) then
    raise exception 'Esta batalha está excluída.'
      using errcode = '22023';
  end if;

  if v_temporada.encerrada_em is not null then
    raise exception 'Esta temporada já está encerrada.'
      using errcode = '22023';
  end if;

  -- Na etapa 6, bloquear aqui se houver rascunho de edição pendente.

  update public.temporadas
  set encerrada_em = now(),
      atualizado_por = (select auth.uid())
  where id = p_temporada_id;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'temporadas', v_temporada.batalha_id, p_temporada_id, 'encerrar_temporada',
    jsonb_build_object('encerrada_em', null),
    jsonb_build_object('encerrada_em', now()),
    (select auth.uid())
  );
end;
$$;

create or replace function public.reabrir_temporada(p_temporada_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_temporada public.temporadas%rowtype;
begin
  select * into v_temporada
  from public.temporadas
  where id = p_temporada_id
  for update;

  if not found then
    raise exception 'Temporada não encontrada.';
  end if;

  if not private.eh_equipe(v_temporada.batalha_id) then
    raise exception 'Você não tem acesso a esta temporada.'
      using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.batalhas b
    where b.id = v_temporada.batalha_id
      and b.excluida_em is not null
  ) then
    raise exception 'Esta batalha está excluída.'
      using errcode = '22023';
  end if;

  if v_temporada.encerrada_em is null then
    raise exception 'Esta temporada já está aberta.'
      using errcode = '22023';
  end if;

  -- Trava a batalha para duas reaberturas não passarem juntas.
  perform 1
  from public.batalhas
  where id = v_temporada.batalha_id
  for update;

  if exists (
    select 1
    from public.temporadas t
    where t.batalha_id = v_temporada.batalha_id
      and t.encerrada_em is null
      and t.id <> p_temporada_id
  ) then
    raise exception 'Já existe outra temporada aberta nesta batalha. Encerre-a antes de reabrir esta.'
      using errcode = '22023';
  end if;

  update public.temporadas
  set encerrada_em = null,
      atualizado_por = (select auth.uid())
  where id = p_temporada_id;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'temporadas', v_temporada.batalha_id, p_temporada_id, 'reabrir_temporada',
    jsonb_build_object('encerrada_em', v_temporada.encerrada_em),
    jsonb_build_object('encerrada_em', null),
    (select auth.uid())
  );
end;
$$;

-- ---------------------------------------------------------------
-- Grants das funções públicas
-- ---------------------------------------------------------------
revoke all on function public.salvar_regras(uuid, integer, boolean, text[], jsonb, jsonb) from public, anon;
revoke all on function public.status_batalha(uuid) from public, anon;
revoke all on function public.criar_temporada(uuid, text) from public, anon;
revoke all on function public.renomear_temporada(uuid, text) from public, anon;
revoke all on function public.encerrar_temporada(uuid) from public, anon;
revoke all on function public.reabrir_temporada(uuid) from public, anon;

grant execute on function public.salvar_regras(uuid, integer, boolean, text[], jsonb, jsonb) to authenticated;
grant execute on function public.status_batalha(uuid) to authenticated;
grant execute on function public.criar_temporada(uuid, text) to authenticated;
grant execute on function public.renomear_temporada(uuid, text) to authenticated;
grant execute on function public.encerrar_temporada(uuid) to authenticated;
grant execute on function public.reabrir_temporada(uuid) to authenticated;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
-- Faz a API (PostgREST) enxergar as tabelas e funções novas na hora.
notify pgrst, 'reload schema';

select
  (select count(*)
     from information_schema.tables
    where table_schema = 'public'
      and table_name in ('regras', 'regras_fases', 'temporadas')) as tabelas,
  (select count(*)
     from pg_policies
    where schemaname = 'public'
      and tablename in ('regras', 'regras_fases', 'temporadas')) as politicas,
  (select count(*)
     from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'salvar_regras', 'status_batalha', 'criar_temporada',
        'renomear_temporada', 'encerrar_temporada', 'reabrir_temporada'
      )) as funcoes,
  (select count(*)
     from pg_indexes
    where schemaname = 'public'
      and indexname = 'temporadas_uma_aberta') as indice_uma_aberta,
  (select count(*)
     from pg_trigger
    where tgname = 'temporadas_atualizado_em'
      and tgrelid = to_regclass('public.temporadas')) as trigger_temporadas;
