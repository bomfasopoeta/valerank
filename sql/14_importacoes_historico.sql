-- ===============================================================
-- ValeRANK — Etapa 8: importação de histórico
-- ===============================================================
-- Cria as tabelas de importação, o parser não vive aqui: o cliente envia o
-- resultado já revisado e este script grava em transação, com desfazer.
--
-- Regras que este SQL garante:
--   - só responsável/co-organizador importa e desfaz (admin só acompanha);
--   - o ranking importado nunca soma no ranking calculado;
--   - reimportar substitui por métrica, preservando as métricas ausentes;
--   - edição especial é sempre a marcação manual enviada na revisão;
--   - o texto original e o hash ficam guardados;
--   - desfazer desativa a importação e reativa a versão anterior da lista.
--
-- Pré-requisitos: SQL 01 a 13 aplicados.
--
-- Para desfazer tudo (só em ambiente de teste, com autorização):
--   drop function if exists public.listar_historico_publico(uuid);
--   drop function if exists public.listar_importacoes_batalha(uuid);
--   drop function if exists public.desfazer_importacao(uuid);
--   drop function if exists public.importar_historico(uuid, jsonb);
--   drop function if exists private.resolver_mc_importado(uuid, text, uuid);
--   drop function if exists private.garantir_mc_importado(uuid, text);
--   drop table if exists public.titulo_mcs;
--   drop table if exists public.titulos_historicos;
--   drop table if exists public.ranking_itens;
--   drop table if exists public.ranking_listas;
--   drop table if exists public.rankings_importados;
--   drop table if exists public.importacoes;
-- ===============================================================

-- ---------------------------------------------------------------
-- Conferência de pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.batalhas') is null then
    raise exception 'A tabela public.batalhas não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;

  if to_regclass('public.temporadas') is null then
    raise exception 'A tabela public.temporadas não existe. Rode 06_regras_temporadas.sql antes.';
  end if;

  if to_regclass('public.mcs') is null then
    raise exception 'A tabela public.mcs não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if to_regprocedure('private.eh_equipe(uuid)') is null then
    raise exception 'A função private.eh_equipe(uuid) não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;

  if to_regprocedure('private.eh_organizador_da_batalha(uuid)') is null then
    raise exception 'A função private.eh_organizador_da_batalha(uuid) não existe. Rode 10_vinculos_mc.sql antes.';
  end if;

  if to_regprocedure('private.normalizar_nome_mc(text)') is null then
    raise exception 'A função private.normalizar_nome_mc(text) não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'mcs_id_batalha_unico'
      and conrelid = 'public.mcs'::regclass
  ) then
    raise exception 'A restrição mcs_id_batalha_unico não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'temporadas_id_batalha_unico'
      and conrelid = 'public.temporadas'::regclass
  ) then
    alter table public.temporadas
      add constraint temporadas_id_batalha_unico unique (id, batalha_id);
  end if;
end $$;

-- ---------------------------------------------------------------
-- Importações
-- ---------------------------------------------------------------
create table if not exists public.importacoes (
  id uuid primary key default gen_random_uuid(),
  batalha_id uuid not null references public.batalhas (id) on delete cascade,
  usuario_id uuid references public.perfis (id) on delete set null,
  texto_original text not null,
  hash_texto text not null,
  status text not null default 'importada',
  resumo jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  desfeita_em timestamptz,
  desfeita_por uuid references public.perfis (id) on delete set null,
  constraint importacoes_status_valido check (status in ('importada', 'desfeita')),
  constraint importacoes_texto_tamanho check (char_length(texto_original) between 1 and 200000),
  constraint importacoes_hash_tamanho check (char_length(hash_texto) = 32)
);

create index if not exists importacoes_batalha_idx
  on public.importacoes (batalha_id, criado_em desc);

create index if not exists importacoes_hash_idx
  on public.importacoes (batalha_id, hash_texto)
  where status = 'importada';

-- ---------------------------------------------------------------
-- Rankings importados
-- ---------------------------------------------------------------
create table if not exists public.rankings_importados (
  id uuid primary key default gen_random_uuid(),
  batalha_id uuid not null references public.batalhas (id) on delete cascade,
  importacao_id uuid not null references public.importacoes (id) on delete cascade,
  escopo text not null,
  ano integer not null,
  temporada_id uuid references public.temporadas (id) on delete set null,
  rotulo text not null,
  ordem integer,
  inicio date,
  fim date,
  encerrada boolean,
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint rankings_importados_escopo_valido check (escopo in ('anual', 'temporada')),
  constraint rankings_importados_ano_valido check (ano between 1900 and 2100),
  constraint rankings_importados_rotulo_tamanho check (char_length(btrim(rotulo)) between 1 and 80),
  constraint rankings_importados_ordem_valida check (ordem is null or ordem between 1 and 999),
  constraint rankings_importados_observacoes_tamanho check (
    observacoes is null or char_length(observacoes) <= 1000
  )
);

create index if not exists rankings_importados_batalha_idx
  on public.rankings_importados (batalha_id, escopo, ano desc);

create unique index if not exists rankings_importados_anual_unico
  on public.rankings_importados (batalha_id, ano)
  where escopo = 'anual';

create unique index if not exists rankings_importados_temporada_unico
  on public.rankings_importados (batalha_id, temporada_id)
  where escopo = 'temporada' and temporada_id is not null;

create unique index if not exists rankings_importados_temporada_rotulo_unico
  on public.rankings_importados (batalha_id, ano, lower(rotulo))
  where escopo = 'temporada' and temporada_id is null;

-- ---------------------------------------------------------------
-- Listas e itens do ranking importado
-- ---------------------------------------------------------------
create table if not exists public.ranking_listas (
  id uuid primary key default gen_random_uuid(),
  ranking_id uuid not null references public.rankings_importados (id) on delete cascade,
  batalha_id uuid not null references public.batalhas (id) on delete cascade,
  importacao_id uuid not null references public.importacoes (id) on delete cascade,
  metrica text not null,
  completa boolean not null default false,
  ordem integer not null default 1,
  ativo boolean not null default true,
  substitui_id uuid references public.ranking_listas (id) on delete set null,
  criado_em timestamptz not null default now(),
  constraint ranking_listas_metrica_valida check (metrica in ('pontos', 'twolalas', 'titulos')),
  constraint ranking_listas_ordem_valida check (ordem between 1 and 999)
);

create index if not exists ranking_listas_ranking_idx
  on public.ranking_listas (ranking_id, metrica, ativo);

create unique index if not exists ranking_listas_ativa_unica
  on public.ranking_listas (ranking_id, metrica)
  where ativo;

create table if not exists public.ranking_itens (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.ranking_listas (id) on delete cascade,
  batalha_id uuid not null references public.batalhas (id) on delete cascade,
  posicao integer,
  posicao_derivada boolean not null default false,
  mc_id uuid references public.mcs (id) on delete set null,
  nome_texto text not null,
  valor integer,
  ordem integer not null,
  criado_em timestamptz not null default now(),
  constraint ranking_itens_posicao_valida check (posicao is null or posicao between 1 and 9999),
  constraint ranking_itens_valor_valido check (valor is null or valor >= 0),
  constraint ranking_itens_ordem_valida check (ordem between 1 and 9999),
  constraint ranking_itens_nome_tamanho check (char_length(btrim(nome_texto)) between 1 and 120)
);

create index if not exists ranking_itens_lista_idx
  on public.ranking_itens (lista_id, ordem);

create index if not exists ranking_itens_mc_idx
  on public.ranking_itens (mc_id)
  where mc_id is not null;

-- ---------------------------------------------------------------
-- Títulos históricos
-- ---------------------------------------------------------------
create table if not exists public.titulos_historicos (
  id uuid primary key default gen_random_uuid(),
  batalha_id uuid not null references public.batalhas (id) on delete cascade,
  importacao_id uuid not null references public.importacoes (id) on delete cascade,
  numero integer,
  ano integer not null,
  data date,
  temporada_id uuid references public.temporadas (id) on delete set null,
  nome_evento text,
  etiqueta text,
  especial boolean not null default false,
  cancelada boolean not null default false,
  sem_resultado boolean not null default false,
  ativo boolean not null default true,
  -- Reimportar um ano desativa o conjunto anterior e guarda quem o substituiu,
  -- para o desfazer conseguir reativar a versão anterior.
  substituido_por uuid references public.importacoes (id) on delete set null,
  ordem integer not null default 1,
  criado_em timestamptz not null default now(),
  constraint titulos_historicos_ano_valido check (ano between 1900 and 2100),
  constraint titulos_historicos_numero_valido check (numero is null or numero between 1 and 9999),
  constraint titulos_historicos_ordem_valida check (ordem between 1 and 99999),
  constraint titulos_historicos_evento_check check (
    numero is not null
    or (nome_evento is not null and char_length(btrim(nome_evento)) between 1 and 120)
  ),
  constraint titulos_historicos_nome_evento_tamanho check (
    nome_evento is null or char_length(nome_evento) <= 120
  ),
  constraint titulos_historicos_etiqueta_tamanho check (
    etiqueta is null or char_length(etiqueta) <= 80
  )
);

create index if not exists titulos_historicos_batalha_idx
  on public.titulos_historicos (batalha_id, ano desc, numero nulls last, ordem);

create index if not exists titulos_historicos_importacao_idx
  on public.titulos_historicos (importacao_id)
  where ativo;

alter table public.titulos_historicos
  add column if not exists substituido_por uuid
    references public.importacoes (id) on delete set null;

create index if not exists titulos_historicos_substituido_idx
  on public.titulos_historicos (substituido_por)
  where substituido_por is not null;

create table if not exists public.titulo_mcs (
  titulo_id uuid not null references public.titulos_historicos (id) on delete cascade,
  batalha_id uuid not null references public.batalhas (id) on delete cascade,
  mc_id uuid references public.mcs (id) on delete set null,
  nome_texto text not null,
  ordem integer not null,
  criado_em timestamptz not null default now(),
  primary key (titulo_id, ordem),
  constraint titulo_mcs_ordem_valida check (ordem between 1 and 999),
  constraint titulo_mcs_nome_tamanho check (char_length(btrim(nome_texto)) between 1 and 120)
);

create index if not exists titulo_mcs_mc_idx
  on public.titulo_mcs (mc_id)
  where mc_id is not null;

-- ---------------------------------------------------------------
-- RLS: as tabelas não são lidas nem escritas direto pelo site.
-- Todo acesso passa pelas funções abaixo.
-- ---------------------------------------------------------------
alter table public.importacoes enable row level security;
alter table public.rankings_importados enable row level security;
alter table public.ranking_listas enable row level security;
alter table public.ranking_itens enable row level security;
alter table public.titulos_historicos enable row level security;
alter table public.titulo_mcs enable row level security;

revoke all on table public.importacoes from public, anon, authenticated;
revoke all on table public.rankings_importados from public, anon, authenticated;
revoke all on table public.ranking_listas from public, anon, authenticated;
revoke all on table public.ranking_itens from public, anon, authenticated;
revoke all on table public.titulos_historicos from public, anon, authenticated;
revoke all on table public.titulo_mcs from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Resolver nome de MC: usa o id confirmado ou cria/reaproveita pelo nome.
-- ---------------------------------------------------------------
create or replace function private.garantir_mc_importado(
  p_batalha_id uuid,
  p_nome text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text;
  v_normalizado text;
  v_id uuid;
begin
  if not private.eh_organizador_da_batalha(p_batalha_id) then
    raise exception 'Você não tem acesso a esta batalha.'
      using errcode = '42501';
  end if;

  v_nome := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));

  if char_length(v_nome) < 2 or char_length(v_nome) > 80 then
    raise exception 'O nome do MC precisa ter de 2 a 80 caracteres.'
      using errcode = '22023';
  end if;

  v_normalizado := private.normalizar_nome_mc(v_nome);

  if char_length(v_normalizado) < 2 then
    raise exception 'O nome do MC precisa ter pelo menos 2 letras ou números.'
      using errcode = '22023';
  end if;

  select id into v_id
  from public.mcs
  where batalha_id = p_batalha_id
    and nome_normalizado = v_normalizado
  limit 1;

  if v_id is not null then
    return v_id;
  end if;

  begin
    insert into public.mcs (
      batalha_id, nome, nome_normalizado, apelidos, criado_por, atualizado_por
    ) values (
      p_batalha_id, v_nome, v_normalizado, '{}',
      (select auth.uid()), (select auth.uid())
    )
    returning id into v_id;
  exception when unique_violation then
    select id into v_id
    from public.mcs
    where batalha_id = p_batalha_id
      and nome_normalizado = v_normalizado
    limit 1;
  end;

  return v_id;
end $$;

create or replace function private.resolver_mc_importado(
  p_batalha_id uuid,
  p_nome text,
  p_mc_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_nome text;
begin
  v_nome := btrim(coalesce(p_nome, ''));

  if p_mc_id is not null then
    select id into v_id
    from public.mcs
    where id = p_mc_id
      and batalha_id = p_batalha_id;

    if v_id is null then
      raise exception 'O MC escolhido não pertence a esta batalha.'
        using errcode = '22023';
    end if;

    return v_id;
  end if;

  return private.garantir_mc_importado(p_batalha_id, v_nome);
end $$;

revoke all on function private.garantir_mc_importado(uuid, text) from public, anon, authenticated;
revoke all on function private.resolver_mc_importado(uuid, text, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Importar histórico
-- ---------------------------------------------------------------
create or replace function public.importar_historico(
  p_batalha_id uuid,
  p_dados jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_batalha public.batalhas%rowtype;
  v_texto text;
  v_hash text;
  v_blocos jsonb;
  v_bloco jsonb;
  v_tipo text;
  v_importacao_id uuid;
  v_repetida uuid;
  v_confirmar boolean;

  v_ano_bloco integer;
  v_item jsonb;
  v_tipo_item text;
  v_numero integer;
  v_ano integer;
  v_data date;
  v_temporada_id uuid;
  v_nome_evento text;
  v_etiqueta text;
  v_especial boolean;
  v_cancelada boolean;
  v_sem_resultado boolean;
  v_campeoes jsonb;
  v_campeao jsonb;
  v_campeao_nome text;
  v_campeao_mc uuid;
  v_ordem integer;
  v_titulos integer := 0;
  v_titulo_id uuid;

  v_ranking jsonb;
  v_escopo text;
  v_rotulo text;
  v_ordem_temporada integer;
  v_inicio date;
  v_fim date;
  v_encerrada boolean;
  v_criar_temporada boolean;
  v_ranking_id uuid;
  v_lista jsonb;
  v_metrica text;
  v_completa boolean;
  v_ordem_lista integer;
  v_lista_id uuid;
  v_lista_anterior uuid;
  v_itens jsonb;
  v_item_lista jsonb;
  v_item_nome text;
  v_item_mc uuid;
  v_posicao integer;
  v_posicao_derivada boolean;
  v_valor integer;
  v_ordem_item integer;
  v_rankings integer := 0;
  v_listas integer := 0;
  v_itens_total integer := 0;
  v_contador_lista integer;
  v_contador_item integer;
begin
  if not private.eh_organizador_da_batalha(p_batalha_id) then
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

  if p_dados is null or jsonb_typeof(p_dados) <> 'object' then
    raise exception 'Os dados da importação estão inválidos.'
      using errcode = '22023';
  end if;

  v_texto := btrim(coalesce(p_dados->>'texto_original', ''));
  if char_length(v_texto) < 1 or char_length(v_texto) > 200000 then
    raise exception 'O texto original precisa ter de 1 a 200.000 caracteres.'
      using errcode = '22023';
  end if;

  v_blocos := coalesce(p_dados->'blocos', '[]'::jsonb);
  if jsonb_typeof(v_blocos) <> 'array' or jsonb_array_length(v_blocos) = 0 then
    raise exception 'Escolha pelo menos um bloco para importar.'
      using errcode = '22023';
  end if;

  v_confirmar := coalesce((p_dados->>'confirmar_repetida')::boolean, false);
  v_hash := md5(v_texto);

  select id into v_repetida
  from public.importacoes
  where batalha_id = p_batalha_id
    and hash_texto = v_hash
    and status = 'importada'
  order by criado_em desc
  limit 1;

  if v_repetida is not null and not v_confirmar then
    raise exception 'Este texto já foi importado nesta batalha. Confirme para importar de novo.'
      using errcode = 'P0001';
  end if;

  insert into public.importacoes (
    batalha_id, usuario_id, texto_original, hash_texto, status, resumo
  ) values (
    p_batalha_id, (select auth.uid()), v_texto, v_hash, 'importada', '{}'::jsonb
  )
  returning id into v_importacao_id;

  for v_bloco in select value from jsonb_array_elements(v_blocos)
  loop
    v_tipo := coalesce(v_bloco->>'tipo', '');

    if v_tipo = 'titulos' then
      v_ano_bloco := nullif(v_bloco->>'ano', '')::integer;
      v_ordem := 0;

      if v_ano_bloco is null then
        raise exception 'Informe o ano do bloco de títulos históricos.'
          using errcode = '22023';
      end if;

      -- Reimportar um ano substitui o conjunto anterior daquele ano, sem
      -- somar. O vínculo com esta importação permite desfazer e reativar.
      update public.titulos_historicos
      set ativo = false,
          substituido_por = v_importacao_id
      where batalha_id = p_batalha_id
        and ano = v_ano_bloco
        and ativo
        and importacao_id <> v_importacao_id;

      for v_item in select value from jsonb_array_elements(
        coalesce(v_bloco->'itens', '[]'::jsonb)
      )
      loop
        v_tipo_item := coalesce(v_item->>'tipo', 'edicao');
        v_numero := nullif(v_item->>'numero', '')::integer;
        v_ano := coalesce(nullif(v_item->>'ano', '')::integer, v_ano_bloco);
        v_data := nullif(v_item->>'data', '')::date;
        v_temporada_id := nullif(v_item->>'temporada_id', '')::uuid;
        v_nome_evento := nullif(btrim(v_item->>'nomeEvento'), '');
        v_etiqueta := nullif(btrim(v_item->>'etiqueta'), '');
        v_especial := coalesce((v_item->>'especial')::boolean, false);
        v_cancelada := coalesce((v_item->>'cancelada')::boolean, false);
        v_sem_resultado := coalesce((v_item->>'semResultado')::boolean, false);
        v_campeoes := coalesce(v_item->'campeoes', '[]'::jsonb);

        if v_ano is null then
          raise exception 'Informe o ano das edições históricas.'
            using errcode = '22023';
        end if;

        if v_temporada_id is not null and not exists (
          select 1
          from public.temporadas
          where id = v_temporada_id
            and batalha_id = p_batalha_id
        ) then
          raise exception 'A temporada escolhida não pertence a esta batalha.'
            using errcode = '22023';
        end if;

        v_ordem := v_ordem + 1;

        insert into public.titulos_historicos (
          batalha_id, importacao_id, numero, ano, data, temporada_id,
          nome_evento, etiqueta, especial, cancelada, sem_resultado, ordem
        ) values (
          p_batalha_id, v_importacao_id, v_numero, v_ano, v_data, v_temporada_id,
          v_nome_evento, v_etiqueta, v_especial, v_cancelada, v_sem_resultado, v_ordem
        )
        returning id into v_titulo_id;

        if not v_cancelada and not v_sem_resultado then
          for v_campeao in select value from jsonb_array_elements(v_campeoes)
          loop
            if jsonb_typeof(v_campeao) = 'string' then
              v_campeao_nome := btrim(v_campeao #>> '{}');
              v_campeao_mc := null;
            else
              v_campeao_nome := btrim(coalesce(v_campeao->>'nome', ''));
              v_campeao_mc := nullif(v_campeao->>'mc_id', '')::uuid;
            end if;

            if char_length(v_campeao_nome) > 0 then
              v_campeao_mc := private.resolver_mc_importado(
                p_batalha_id, v_campeao_nome, v_campeao_mc
              );

              insert into public.titulo_mcs (
                titulo_id, batalha_id, mc_id, nome_texto, ordem
              ) values (
                v_titulo_id, p_batalha_id, v_campeao_mc, v_campeao_nome,
                (select coalesce(max(ordem), 0) + 1 from public.titulo_mcs where titulo_id = v_titulo_id)
              );
            end if;
          end loop;
        end if;

        v_titulos := v_titulos + 1;
      end loop;

    elsif v_tipo in ('anual', 'temporada') then
      v_ranking := v_bloco->'ranking';
      if v_ranking is null or jsonb_typeof(v_ranking) <> 'object' then
        raise exception 'O bloco % não tem os dados do ranking.', v_tipo
          using errcode = '22023';
      end if;

      v_escopo := coalesce(nullif(v_ranking->>'escopo', ''), v_tipo);
      if v_escopo not in ('anual', 'temporada') then
        raise exception 'Escopo de ranking inválido.'
          using errcode = '22023';
      end if;

      v_ano := nullif(v_ranking->>'ano', '')::integer;
      if v_ano is null then
        raise exception 'Informe o ano do ranking importado.'
          using errcode = '22023';
      end if;

      v_rotulo := btrim(coalesce(
        v_ranking->>'rotulo',
        case when v_escopo = 'anual' then 'Anual' else 'Temporada' end
      ));
      if char_length(v_rotulo) < 1 or char_length(v_rotulo) > 80 then
        raise exception 'O rótulo do ranking precisa ter de 1 a 80 caracteres.'
          using errcode = '22023';
      end if;

      v_temporada_id := nullif(v_ranking->>'temporada_id', '')::uuid;
      v_ordem_temporada := nullif(v_ranking->>'ordem', '')::integer;
      v_inicio := nullif(v_ranking->>'inicio', '')::date;
      v_fim := nullif(v_ranking->>'fim', '')::date;
      v_encerrada := nullif(v_ranking->>'encerrada', '')::boolean;
      v_criar_temporada := coalesce((v_ranking->>'criar_temporada')::boolean, false);

      if v_temporada_id is not null and not exists (
        select 1
        from public.temporadas
        where id = v_temporada_id
          and batalha_id = p_batalha_id
      ) then
        raise exception 'A temporada escolhida não pertence a esta batalha.'
          using errcode = '22023';
      end if;

      if v_escopo = 'temporada' and v_temporada_id is null and v_criar_temporada then
        if v_encerrada is distinct from true then
          raise exception 'Para criar uma temporada histórica, confirme que ela está encerrada.'
            using errcode = '22023';
        end if;

        insert into public.temporadas (
          batalha_id, nome, encerrada_em, criado_por, atualizado_por
        ) values (
          p_batalha_id,
          v_rotulo,
          coalesce(v_fim::timestamptz, now()),
          (select auth.uid()),
          (select auth.uid())
        )
        returning id into v_temporada_id;
      end if;

      v_ranking_id := null;

      if v_escopo = 'anual' then
        select id into v_ranking_id
        from public.rankings_importados
        where batalha_id = p_batalha_id
          and escopo = 'anual'
          and ano = v_ano
        for update;
      elsif v_temporada_id is not null then
        select id into v_ranking_id
        from public.rankings_importados
        where batalha_id = p_batalha_id
          and escopo = 'temporada'
          and temporada_id = v_temporada_id
        for update;
      else
        select id into v_ranking_id
        from public.rankings_importados
        where batalha_id = p_batalha_id
          and escopo = 'temporada'
          and temporada_id is null
          and ano = v_ano
          and lower(rotulo) = lower(v_rotulo)
        for update;
      end if;

      if v_ranking_id is null then
        insert into public.rankings_importados (
          batalha_id, importacao_id, escopo, ano, temporada_id, rotulo,
          ordem, inicio, fim, encerrada
        ) values (
          p_batalha_id, v_importacao_id, v_escopo, v_ano, v_temporada_id, v_rotulo,
          v_ordem_temporada, v_inicio, v_fim, v_encerrada
        )
        returning id into v_ranking_id;
      else
        update public.rankings_importados
        set importacao_id = v_importacao_id,
            temporada_id = v_temporada_id,
            rotulo = v_rotulo,
            ordem = v_ordem_temporada,
            inicio = v_inicio,
            fim = v_fim,
            encerrada = v_encerrada,
            atualizado_em = now()
        where id = v_ranking_id;
      end if;

      v_contador_lista := 0;

      for v_lista in select value from jsonb_array_elements(
        coalesce(v_ranking->'listas', '[]'::jsonb)
      )
      loop
        v_metrica := v_lista->>'metrica';
        if v_metrica not in ('pontos', 'twolalas', 'titulos') then
          raise exception 'Métrica inválida no ranking importado: %.', v_metrica
            using errcode = '22023';
        end if;

        v_completa := coalesce((v_lista->>'completa')::boolean, false);
        v_contador_lista := v_contador_lista + 1;
        v_ordem_lista := coalesce(nullif(v_lista->>'ordem', '')::integer, v_contador_lista);

        select id into v_lista_anterior
        from public.ranking_listas
        where ranking_id = v_ranking_id
          and metrica = v_metrica
          and ativo
        for update;

        if v_lista_anterior is not null then
          update public.ranking_listas
          set ativo = false
          where id = v_lista_anterior;
        end if;

        insert into public.ranking_listas (
          ranking_id, batalha_id, importacao_id, metrica, completa, ordem, ativo, substitui_id
        ) values (
          v_ranking_id, p_batalha_id, v_importacao_id, v_metrica, v_completa,
          v_ordem_lista, true, v_lista_anterior
        )
        returning id into v_lista_id;

        v_contador_item := 0;

        for v_item_lista in select value from jsonb_array_elements(
          coalesce(v_lista->'itens', '[]'::jsonb)
        )
        loop
          v_item_nome := btrim(coalesce(v_item_lista->>'nome', ''));
          if char_length(v_item_nome) < 1 or char_length(v_item_nome) > 120 then
            raise exception 'O nome do item precisa ter de 1 a 120 caracteres.'
              using errcode = '22023';
          end if;

          v_item_mc := nullif(v_item_lista->>'mc_id', '')::uuid;
          v_item_mc := private.resolver_mc_importado(
            p_batalha_id, v_item_nome, v_item_mc
          );

          v_posicao := nullif(v_item_lista->>'posicao', '')::integer;
          v_posicao_derivada := coalesce((v_item_lista->>'posicao_derivada')::boolean, false);
          v_valor := nullif(v_item_lista->>'valor', '')::integer;
          v_contador_item := v_contador_item + 1;
          v_ordem_item := coalesce(nullif(v_item_lista->>'ordem', '')::integer, v_contador_item);

          insert into public.ranking_itens (
            lista_id, batalha_id, posicao, posicao_derivada, mc_id,
            nome_texto, valor, ordem
          ) values (
            v_lista_id, p_batalha_id, v_posicao, v_posicao_derivada, v_item_mc,
            v_item_nome, v_valor, v_ordem_item
          );

          v_itens_total := v_itens_total + 1;
        end loop;

        v_listas := v_listas + 1;
      end loop;

      v_rankings := v_rankings + 1;

    else
      raise exception 'Tipo de bloco desconhecido: %.', v_tipo
        using errcode = '22023';
    end if;
  end loop;

  update public.importacoes
  set resumo = jsonb_build_object(
    'rankings', v_rankings,
    'listas', v_listas,
    'itens', v_itens_total,
    'titulos', v_titulos
  )
  where id = v_importacao_id;

  insert into public.auditoria (
    tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id
  ) values (
    'importacoes', p_batalha_id, v_importacao_id, 'importar_historico', null,
    jsonb_build_object(
      'rankings', v_rankings,
      'listas', v_listas,
      'itens', v_itens_total,
      'titulos', v_titulos
    ),
    (select auth.uid())
  );

  return jsonb_build_object(
    'importacao_id', v_importacao_id,
    'rankings', v_rankings,
    'listas', v_listas,
    'itens', v_itens_total,
    'titulos', v_titulos
  );
end $$;

-- ---------------------------------------------------------------
-- Desfazer importação
-- ---------------------------------------------------------------
create or replace function public.desfazer_importacao(p_importacao_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_importacao public.importacoes%rowtype;
  v_lista public.ranking_listas%rowtype;
  v_anterior public.ranking_listas%rowtype;
  v_listas integer := 0;
  v_titulos integer := 0;
  v_titulos_ano integer := 0;
  v_ano_titulo integer;
begin
  select * into v_importacao
  from public.importacoes
  where id = p_importacao_id
  for update;

  if not found then
    raise exception 'Importação não encontrada.'
      using errcode = '22023';
  end if;

  if not private.eh_organizador_da_batalha(v_importacao.batalha_id) then
    raise exception 'Você não tem acesso a esta batalha.'
      using errcode = '42501';
  end if;

  if v_importacao.status = 'desfeita' then
    return jsonb_build_object(
      'importacao_id', p_importacao_id,
      'listas', 0,
      'titulos', 0,
      'ja_desfeita', true
    );
  end if;

  for v_lista in
    select *
    from public.ranking_listas
    where importacao_id = p_importacao_id
      and ativo
    for update
  loop
    update public.ranking_listas
    set ativo = false
    where id = v_lista.id;

    v_listas := v_listas + 1;

    if v_lista.substitui_id is not null then
      select * into v_anterior
      from public.ranking_listas
      where id = v_lista.substitui_id;

      if found
        and not v_anterior.ativo
        and exists (
          select 1
          from public.importacoes i
          where i.id = v_anterior.importacao_id
            and i.status = 'importada'
        )
        and not exists (
          select 1
          from public.ranking_listas l
          where l.ranking_id = v_lista.ranking_id
            and l.metrica = v_lista.metrica
            and l.ativo
        )
      then
        update public.ranking_listas
        set ativo = true
        where id = v_anterior.id;
      end if;
    end if;
  end loop;

  -- Títulos: desfaz só os anos em que esta importação ainda é a versão ativa.
  -- Se um ano já foi substituído por outra importação, mexer nele apagaria a
  -- versão atual por engano.
  for v_ano_titulo in
    select distinct ano
    from public.titulos_historicos
    where importacao_id = p_importacao_id
      and ativo
  loop
    update public.titulos_historicos
    set ativo = false,
        substituido_por = null
    where importacao_id = p_importacao_id
      and ano = v_ano_titulo
      and ativo;

    get diagnostics v_titulos_ano = row_count;
    v_titulos := v_titulos + v_titulos_ano;

    update public.titulos_historicos t
    set ativo = true,
        substituido_por = null
    where t.substituido_por = p_importacao_id
      and t.ano = v_ano_titulo
      and not t.ativo
      and exists (
        select 1
        from public.importacoes i
        where i.id = t.importacao_id
          and i.status = 'importada'
      );
  end loop;

  update public.importacoes
  set status = 'desfeita',
      desfeita_em = now(),
      desfeita_por = (select auth.uid())
  where id = p_importacao_id;

  insert into public.auditoria (
    tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id
  ) values (
    'importacoes', v_importacao.batalha_id, p_importacao_id, 'desfazer_importacao',
    jsonb_build_object('status', 'importada'),
    jsonb_build_object('status', 'desfeita', 'listas', v_listas, 'titulos', v_titulos),
    (select auth.uid())
  );

  return jsonb_build_object(
    'importacao_id', p_importacao_id,
    'listas', v_listas,
    'titulos', v_titulos,
    'ja_desfeita', false
  );
end $$;

-- ---------------------------------------------------------------
-- Leitura da equipe: importações recentes
-- ---------------------------------------------------------------
create or replace function public.listar_importacoes_batalha(p_batalha_id uuid)
returns table (
  id uuid,
  status text,
  resumo jsonb,
  texto_trecho text,
  criado_em timestamptz,
  desfeita_em timestamptz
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
    i.id,
    i.status,
    i.resumo,
    left(regexp_replace(i.texto_original, '\s+', ' ', 'g'), 160),
    i.criado_em,
    i.desfeita_em
  from public.importacoes i
  where i.batalha_id = p_batalha_id
  order by i.criado_em desc
  limit 20;
end $$;

-- ---------------------------------------------------------------
-- Leitura pública: rankings e títulos ativos
-- ---------------------------------------------------------------
create or replace function public.listar_historico_publico(p_batalha_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not exists (
      select 1
      from public.batalhas b
      where b.id = p_batalha_id
        and b.ativa
        and b.excluida_em is null
    ) then null
    else jsonb_build_object(
      'rankings', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', r.id,
            'escopo', r.escopo,
            'ano', r.ano,
            'rotulo', r.rotulo,
            'temporada_id', r.temporada_id,
            'ordem', r.ordem,
            'inicio', r.inicio,
            'fim', r.fim,
            'encerrada', r.encerrada,
            'listas', coalesce((
              select jsonb_agg(
                jsonb_build_object(
                  'id', l.id,
                  'metrica', l.metrica,
                  'completa', l.completa,
                  'ordem', l.ordem,
                  'itens', coalesce((
                    select jsonb_agg(
                      jsonb_build_object(
                        'posicao', i.posicao,
                        'posicao_derivada', i.posicao_derivada,
                        'mc_id', i.mc_id,
                        'nome', i.nome_texto,
                        'valor', i.valor,
                        'ordem', i.ordem
                      )
                      order by i.ordem
                    )
                    from public.ranking_itens i
                    where i.lista_id = l.id
                  ), '[]'::jsonb)
                )
                order by l.ordem
              )
              from public.ranking_listas l
              where l.ranking_id = r.id
                and l.ativo
            ), '[]'::jsonb)
          )
          order by r.ano desc, r.ordem nulls first, r.rotulo
        )
        from public.rankings_importados r
        where r.batalha_id = p_batalha_id
          and exists (
            select 1
            from public.ranking_listas l
            where l.ranking_id = r.id
              and l.ativo
          )
      ), '[]'::jsonb),
      'titulos', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', t.id,
            'numero', t.numero,
            'ano', t.ano,
            'data', t.data,
            'temporada_id', t.temporada_id,
            'nome_evento', t.nome_evento,
            'etiqueta', t.etiqueta,
            'especial', t.especial,
            'cancelada', t.cancelada,
            'sem_resultado', t.sem_resultado,
            'mcs', coalesce((
              select jsonb_agg(
                jsonb_build_object('mc_id', tm.mc_id, 'nome', tm.nome_texto)
                order by tm.ordem
              )
              from public.titulo_mcs tm
              where tm.titulo_id = t.id
            ), '[]'::jsonb)
          )
          order by t.ano desc, t.numero nulls last, t.ordem
        )
        from public.titulos_historicos t
        where t.batalha_id = p_batalha_id
          and t.ativo
      ), '[]'::jsonb)
    )
  end;
$$;

-- ---------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------
revoke all on function public.importar_historico(uuid, jsonb) from public, anon;
revoke all on function public.desfazer_importacao(uuid) from public, anon;
revoke all on function public.listar_importacoes_batalha(uuid) from public, anon;
revoke all on function public.listar_historico_publico(uuid) from public;

grant execute on function public.importar_historico(uuid, jsonb) to authenticated;
grant execute on function public.desfazer_importacao(uuid) to authenticated;
grant execute on function public.listar_importacoes_batalha(uuid) to authenticated;
grant execute on function public.listar_historico_publico(uuid) to anon, authenticated;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  to_regclass('public.importacoes') as importacoes,
  to_regclass('public.rankings_importados') as rankings_importados,
  to_regclass('public.ranking_listas') as ranking_listas,
  to_regclass('public.ranking_itens') as ranking_itens,
  to_regclass('public.titulos_historicos') as titulos_historicos,
  to_regclass('public.titulo_mcs') as titulo_mcs,
  to_regprocedure('public.importar_historico(uuid, jsonb)') as importar_historico,
  to_regprocedure('public.desfazer_importacao(uuid)') as desfazer_importacao,
  to_regprocedure('public.listar_importacoes_batalha(uuid)') as listar_importacoes_batalha,
  to_regprocedure('public.listar_historico_publico(uuid)') as listar_historico_publico;
