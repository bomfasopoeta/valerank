-- ===============================================================
-- ValeRANK — Etapa 9: restauração de backup
-- ===============================================================
-- Cria:
--   private.array_texto_backup(jsonb)
--   private.validar_batalha_backup(jsonb)
--   private.validar_backup(jsonb)
--   private.slug_restaurado(text, text[])
--   private.restaurar_batalha_backup(jsonb, uuid)
--   public.previa_restauracao_backup(jsonb)
--   public.restaurar_backup(jsonb, text)
--
-- Regras:
--   - só o administrador restaura;
--   - a restauração cria cópias novas, com slug próprio;
--   - nada existente é apagado nem alterado;
--   - contas de login, vínculos de conta e a foto não são restaurados;
--   - a confirmação digitada precisa ser a palavra RESTAURAR.
--
-- Pré-requisitos: SQL 01 a 15 aplicados.
--
-- Para desfazer tudo (só em ambiente de teste, com autorização):
--   drop function if exists public.restaurar_backup(jsonb, text);
--   drop function if exists public.previa_restauracao_backup(jsonb);
--   drop function if exists private.restaurar_batalha_backup(jsonb, uuid);
--   drop function if exists private.slug_restaurado(text, text[]);
--   drop function if exists private.validar_backup(jsonb);
--   drop function if exists private.validar_batalha_backup(jsonb);
--   drop function if exists private.array_texto_backup(jsonb);
-- ===============================================================

-- ---------------------------------------------------------------
-- Conferência de pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regprocedure('public.exportar_batalha(uuid)') is null then
    raise exception 'A função public.exportar_batalha(uuid) não existe. Rode 15_backup_exportacao.sql antes.';
  end if;

  if to_regclass('public.importacoes') is null then
    raise exception 'A tabela public.importacoes não existe. Rode 14_importacoes_historico.sql antes.';
  end if;

  if to_regclass('public.ajustes_mc') is null then
    raise exception 'A tabela public.ajustes_mc não existe. Rode 13_ajustes_mc.sql antes.';
  end if;

  if to_regprocedure('private.eh_admin()') is null then
    raise exception 'A função private.eh_admin() não existe. Rode 02_perfis_papeis.sql antes.';
  end if;
end $$;

-- ---------------------------------------------------------------
-- Lê um array de texto do JSON sem quebrar quando o campo falta
-- ---------------------------------------------------------------
create or replace function private.array_texto_backup(p_json jsonb)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(array_agg(x.valor order by x.ordem), '{}'::text[])
  from jsonb_array_elements_text(
    case
      when jsonb_typeof(p_json) = 'array' then p_json
      else '[]'::jsonb
    end
  ) with ordinality as x(valor, ordem);
$$;

revoke all on function private.array_texto_backup(jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Validação de uma batalha do backup
-- ---------------------------------------------------------------
create or replace function private.validar_batalha_backup(p_batalha jsonb)
returns void
language plpgsql
immutable
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_nome text;
  v_normalizado text;
  v_numero integer;
  v_rotulo text;
  v_temporadas text[] := '{}'::text[];
  v_mcs text[] := '{}'::text[];
  v_numeros integer[] := '{}'::integer[];
  v_abertas integer := 0;
begin
  if p_batalha is null or jsonb_typeof(p_batalha) <> 'object' then
    raise exception 'Backup inválido: a batalha não é um objeto.'
      using errcode = '22023';
  end if;

  if coalesce(btrim(p_batalha->>'slug'), '') = '' then
    raise exception 'Backup inválido: a batalha está sem slug.'
      using errcode = '22023';
  end if;

  if coalesce(btrim(p_batalha->>'nome'), '') = '' then
    raise exception 'Backup inválido: a batalha está sem nome.'
      using errcode = '22023';
  end if;

  if coalesce(btrim(p_batalha->>'cidade'), '') = '' then
    raise exception 'Backup inválido: a batalha está sem cidade.'
      using errcode = '22023';
  end if;

  if coalesce(btrim(p_batalha->>'endereco'), '') = '' then
    raise exception 'Backup inválido: a batalha está sem endereço.'
      using errcode = '22023';
  end if;

  if coalesce(p_batalha->>'frequencia', '') not in ('semanal', 'quinzenal', 'mensal', 'outra') then
    raise exception 'Backup inválido: a frequência da batalha é desconhecida.'
      using errcode = '22023';
  end if;

  if jsonb_typeof(p_batalha->'temporadas') is distinct from 'array' then
    raise exception 'Backup inválido: a lista de temporadas está faltando.'
      using errcode = '22023';
  end if;

  if jsonb_typeof(p_batalha->'mcs') is distinct from 'array' then
    raise exception 'Backup inválido: a lista de MCs está faltando.'
      using errcode = '22023';
  end if;

  if jsonb_typeof(p_batalha->'edicoes') is distinct from 'array' then
    raise exception 'Backup inválido: a lista de edições está faltando.'
      using errcode = '22023';
  end if;

  if jsonb_typeof(p_batalha->'ajustes') is distinct from 'array' then
    raise exception 'Backup inválido: a lista de ajustes está faltando.'
      using errcode = '22023';
  end if;

  if jsonb_typeof(p_batalha->'importacoes') is distinct from 'array' then
    raise exception 'Backup inválido: a lista de importações está faltando.'
      using errcode = '22023';
  end if;

  if p_batalha ? 'regras' and jsonb_typeof(p_batalha->'regras') <> 'null' then
    if jsonb_typeof(p_batalha->'regras') <> 'object' then
      raise exception 'Backup inválido: as regras da batalha não são um objeto.'
        using errcode = '22023';
    end if;

    if jsonb_typeof(p_batalha->'regras'->'desempate') is distinct from 'array' then
      raise exception 'Backup inválido: os critérios de desempate estão faltando.'
        using errcode = '22023';
    end if;

    if jsonb_typeof(p_batalha->'regras'->'fases') is distinct from 'array' then
      raise exception 'Backup inválido: os pontos por fase estão faltando.'
        using errcode = '22023';
    end if;
  end if;

  -- Temporadas: nomes únicos e no máximo uma aberta.
  for v_item in
    select value from jsonb_array_elements(p_batalha->'temporadas')
  loop
    v_nome := btrim(coalesce(v_item->>'nome', ''));

    if char_length(v_nome) < 2 or char_length(v_nome) > 80 then
      raise exception 'Backup inválido: nome de temporada fora do tamanho permitido.'
        using errcode = '22023';
    end if;

    if v_nome = any(v_temporadas) then
      raise exception 'Backup inválido: a temporada "%" aparece mais de uma vez.', v_nome
        using errcode = '22023';
    end if;

    v_temporadas := array_append(v_temporadas, v_nome);

    if (v_item->>'encerrada_em') is null then
      v_abertas := v_abertas + 1;
    end if;
  end loop;

  if v_abertas > 1 then
    raise exception 'Backup inválido: há mais de uma temporada aberta.'
      using errcode = '22023';
  end if;

  -- MCs: nomes normalizados únicos.
  for v_item in
    select value from jsonb_array_elements(p_batalha->'mcs')
  loop
    v_nome := btrim(coalesce(v_item->>'nome', ''));

    if char_length(v_nome) < 2 or char_length(v_nome) > 80 then
      raise exception 'Backup inválido: nome de MC fora do tamanho permitido.'
        using errcode = '22023';
    end if;

    v_normalizado := private.normalizar_nome_mc(v_nome);

    if char_length(v_normalizado) < 2 then
      raise exception 'Backup inválido: o MC "%" não tem nome válido.', v_nome
        using errcode = '22023';
    end if;

    if v_normalizado = any(v_mcs) then
      raise exception 'Backup inválido: o MC "%" aparece mais de uma vez.', v_nome
        using errcode = '22023';
    end if;

    v_mcs := array_append(v_mcs, v_normalizado);
  end loop;

  -- Edições: normais com número positivo/único e temporada existente; avulsas com rótulo.
  for v_item in
    select value from jsonb_array_elements(p_batalha->'edicoes')
  loop
    if coalesce(v_item->>'avulsa', 'false') = 'true' then
      v_rotulo := btrim(regexp_replace(coalesce(v_item->>'rotulo', ''), '\s+', ' ', 'g'));

      if char_length(v_rotulo) < 1 or char_length(v_rotulo) > 80 then
        raise exception 'Backup inválido: edição avulsa sem rótulo válido.'
          using errcode = '22023';
      end if;

      if nullif(v_item->>'numero', '') is not null or nullif(v_item->>'temporada', '') is not null then
        raise exception 'Backup inválido: a edição avulsa "%" não pode ter número nem temporada.', v_rotulo
          using errcode = '22023';
      end if;
    else
      if coalesce(v_item->>'numero', '') !~ '^[0-9]+$' then
        raise exception 'Backup inválido: edição sem número.'
          using errcode = '22023';
      end if;

      v_numero := (v_item->>'numero')::integer;

      if v_numero < 1 then
        raise exception 'Backup inválido: edição com número menor que 1.'
          using errcode = '22023';
      end if;

      if v_numero = any(v_numeros) then
        raise exception 'Backup inválido: a edição % aparece mais de uma vez.', v_numero
          using errcode = '22023';
      end if;

      v_numeros := array_append(v_numeros, v_numero);

      if not (coalesce(v_item->>'temporada', '') = any(v_temporadas)) then
        raise exception 'Backup inválido: a edição % aponta para uma temporada que não está no arquivo.', v_numero
          using errcode = '22023';
      end if;
    end if;

    if jsonb_typeof(v_item->'fases') is distinct from 'array' then
      raise exception 'Backup inválido: as fases da edição % estão faltando.',
        coalesce(v_numero::text, v_rotulo, '?')
        using errcode = '22023';
    end if;

    if jsonb_typeof(v_item->'lados') is distinct from 'array' then
      raise exception 'Backup inválido: os lados da edição % estão faltando.',
        coalesce(v_numero::text, v_rotulo, '?')
        using errcode = '22023';
    end if;

    if jsonb_typeof(v_item->'confrontos') is distinct from 'array' then
      raise exception 'Backup inválido: os confrontos da edição % estão faltando.',
        coalesce(v_numero::text, v_rotulo, '?')
        using errcode = '22023';
    end if;
  end loop;
end $$;

revoke all on function private.validar_batalha_backup(jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Validação do backup inteiro
-- ---------------------------------------------------------------
create or replace function private.validar_backup(p_backup jsonb)
returns void
language plpgsql
immutable
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
begin
  if p_backup is null or jsonb_typeof(p_backup) <> 'object' then
    raise exception 'Este arquivo não é um backup do ValeRANK.'
      using errcode = '22023';
  end if;

  if p_backup->>'formato' is distinct from 'valerank-backup' then
    raise exception 'Este arquivo não é um backup do ValeRANK.'
      using errcode = '22023';
  end if;

  if p_backup->>'versao' is distinct from '1' then
    raise exception 'A versão deste backup não é suportada pelo site.'
      using errcode = '22023';
  end if;

  if p_backup->>'tipo' = 'batalha' then
    if jsonb_typeof(p_backup->'batalha') is distinct from 'object' then
      raise exception 'Backup inválido: os dados da batalha estão faltando.'
        using errcode = '22023';
    end if;

    perform private.validar_batalha_backup(p_backup->'batalha');
    return;
  end if;

  if p_backup->>'tipo' = 'geral' then
    if jsonb_typeof(p_backup->'batalhas') is distinct from 'array' then
      raise exception 'Backup inválido: a lista de batalhas está faltando.'
        using errcode = '22023';
    end if;

    if jsonb_array_length(p_backup->'batalhas') = 0 then
      raise exception 'Backup inválido: não há nenhuma batalha para restaurar.'
        using errcode = '22023';
    end if;

    for v_item in
      select value from jsonb_array_elements(p_backup->'batalhas')
    loop
      perform private.validar_batalha_backup(v_item);
    end loop;

    return;
  end if;

  raise exception 'Backup inválido: o tipo do arquivo é desconhecido.'
    using errcode = '22023';
end $$;

revoke all on function private.validar_backup(jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Gera um slug livre para a cópia restaurada
-- ---------------------------------------------------------------
create or replace function private.slug_restaurado(
  p_slug text,
  p_usados text[] default '{}'::text[]
)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_base text;
  v_slug text;
  v_tentativa integer := 1;
begin
  v_base := lower(btrim(coalesce(p_slug, '')));
  v_base := regexp_replace(v_base, '[^a-z0-9-]+', '-', 'g');
  v_base := regexp_replace(v_base, '-{2,}', '-', 'g');
  v_base := btrim(v_base, '-');

  if v_base = '' then
    v_base := 'batalha';
  end if;

  v_base := left(v_base, 60);
  v_slug := v_base || '-restaurado';

  while exists (select 1 from public.batalhas b where b.slug = v_slug)
     or v_slug = any(coalesce(p_usados, '{}'::text[]))
  loop
    v_tentativa := v_tentativa + 1;
    v_slug := left(v_base, 60) || '-restaurado-' || v_tentativa;
  end loop;

  return v_slug;
end $$;

revoke all on function private.slug_restaurado(text, text[]) from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Restaura uma batalha (sem checar permissão; quem chama checa)
-- ---------------------------------------------------------------
create or replace function private.restaurar_batalha_backup(
  p_batalha jsonb,
  p_usuario uuid
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_batalha_id uuid;
  v_slug text;
  v_regras jsonb;
  v_temporada_id uuid;
  v_temporada_nome text;
  v_mc_id uuid;
  v_mvp_id uuid;
  v_edicao_id uuid;
  v_lado_id uuid;
  v_importacao_id uuid;
  v_importacao_lista_id uuid;
  v_ranking_id uuid;
  v_lista_id uuid;
  v_titulo_id uuid;
  v_nome text;
  v_normalizado text;
  v_indice integer;
  v_indice_lista integer;
  v_lista_atual integer;
  v_placar jsonb;
  v_map_temporadas jsonb := '{}'::jsonb;
  v_map_mcs jsonb := '{}'::jsonb;
  v_map_lados jsonb;
  v_lista_ids uuid[];
  v_importacao_ids uuid[] := '{}'::uuid[];
  v_titulos_pendentes uuid[] := '{}'::uuid[];
  v_titulos_indices integer[] := '{}'::integer[];

  v_temporada jsonb;
  v_mc jsonb;
  v_edicao jsonb;
  v_fase jsonb;
  v_lado jsonb;
  v_confronto jsonb;
  v_ajuste jsonb;
  v_importacao jsonb;
  v_ranking jsonb;
  v_lista jsonb;
  v_item_lista jsonb;
  v_titulo jsonb;
  v_titulo_mc jsonb;
begin
  -- Batalha: a cópia pertence a quem está restaurando.
  v_slug := private.slug_restaurado(p_batalha->>'slug', '{}'::text[]);

  insert into public.batalhas (
    slug, nome, cidade, endereco, dia_semana, frequencia, frequencia_detalhe,
    descricao, foto_path, responsavel_id, ativa, demo, criado_por, atualizado_por
  ) values (
    v_slug,
    btrim(p_batalha->>'nome'),
    btrim(p_batalha->>'cidade'),
    btrim(p_batalha->>'endereco'),
    nullif(p_batalha->>'dia_semana', ''),
    p_batalha->>'frequencia',
    nullif(p_batalha->>'frequencia_detalhe', ''),
    nullif(p_batalha->>'descricao', ''),
    null,
    p_usuario,
    coalesce((p_batalha->>'ativa')::boolean, true),
    coalesce((p_batalha->>'demo')::boolean, false),
    p_usuario,
    p_usuario
  )
  returning id into v_batalha_id;

  -- Regras (uma batalha pode existir sem regras salvas).
  v_regras := p_batalha->'regras';

  if v_regras is not null and jsonb_typeof(v_regras) = 'object' then
    insert into public.regras (
      batalha_id, pontos_twolala, twolala_pre_fase, desempate,
      criado_por, atualizado_por
    ) values (
      v_batalha_id,
      (v_regras->>'pontos_twolala')::integer,
      coalesce((v_regras->>'twolala_pre_fase')::boolean, false),
      private.array_texto_backup(v_regras->'desempate'),
      p_usuario,
      p_usuario
    );

    for v_fase in
      select value from jsonb_array_elements(coalesce(v_regras->'fases', '[]'::jsonb))
    loop
      insert into public.regras_fases (batalha_id, chave, fase, pontos)
      values (
        v_batalha_id,
        (v_fase->>'chave')::integer,
        v_fase->>'fase',
        (v_fase->>'pontos')::integer
      );
    end loop;
  end if;

  -- Temporadas.
  for v_temporada in
    select value from jsonb_array_elements(p_batalha->'temporadas')
  loop
    v_nome := btrim(v_temporada->>'nome');

    insert into public.temporadas (
      batalha_id, nome, encerrada_em, criado_por, criado_em,
      atualizado_por
    ) values (
      v_batalha_id,
      v_nome,
      (v_temporada->>'encerrada_em')::timestamptz,
      p_usuario,
      coalesce((v_temporada->>'criado_em')::timestamptz, now()),
      p_usuario
    )
    returning id into v_temporada_id;

    v_map_temporadas := v_map_temporadas || jsonb_build_object(v_nome, v_temporada_id);
  end loop;

  -- MCs.
  for v_mc in
    select value from jsonb_array_elements(p_batalha->'mcs')
  loop
    v_nome := btrim(v_mc->>'nome');
    v_normalizado := private.normalizar_nome_mc(v_nome);

    insert into public.mcs (
      batalha_id, nome, nome_normalizado, apelidos, criado_por, atualizado_por
    ) values (
      v_batalha_id,
      v_nome,
      v_normalizado,
      private.array_texto_backup(v_mc->'apelidos'),
      p_usuario,
      p_usuario
    )
    returning id into v_mc_id;

    v_map_mcs := v_map_mcs || jsonb_build_object(v_normalizado, v_mc_id);
  end loop;

  -- Edições, fases, lados e confrontos.
  for v_edicao in
    select value from jsonb_array_elements(p_batalha->'edicoes')
  loop
    if coalesce(v_edicao->>'avulsa', 'false') = 'true' then
      v_temporada_nome := null;
      v_temporada_id := null;
    else
      v_temporada_nome := v_edicao->>'temporada';
      v_temporada_id := (v_map_temporadas->>v_temporada_nome)::uuid;

      if v_temporada_id is null then
        raise exception 'A edição % aponta para a temporada "%", que não existe no backup.',
          v_edicao->>'numero', v_temporada_nome
          using errcode = '22023';
      end if;
    end if;

    v_mvp_id := null;

    if nullif(v_edicao->>'mvp', '') is not null then
      v_mvp_id := (v_map_mcs->>private.normalizar_nome_mc(v_edicao->>'mvp'))::uuid;

      if v_mvp_id is null then
        raise exception 'A edição % aponta para o MVP "%", que não existe no backup.',
          v_edicao->>'numero', v_edicao->>'mvp'
          using errcode = '22023';
      end if;
    end if;

    insert into public.edicoes (
      batalha_id, temporada_id, numero, data, tamanho_lado, lados_por_confronto,
      rounds, tamanho_chave, formato_chave, conta_pontos, especial, especial_nome,
      especial_efeito, especial_multiplicador, especial_bonus, especial_afeta_twolala,
      wo_ausente_pontua, wo_como_twolala, mvp_mc_id, status, regras_snapshot,
      versao, publicada_em, publicada_por, criado_por, atualizado_por,
      avulsa, rotulo, sorteio_fases
    ) values (
      v_batalha_id,
      v_temporada_id,
      (v_edicao->>'numero')::integer,
      (v_edicao->>'data')::date,
      (v_edicao->>'tamanho_lado')::integer,
      coalesce((v_edicao->>'lados_por_confronto')::integer, 2),
      coalesce((v_edicao->>'rounds')::integer, 3),
      (v_edicao->>'tamanho_chave')::integer,
      v_edicao->>'formato_chave',
      coalesce((v_edicao->>'conta_pontos')::boolean, true),
      coalesce((v_edicao->>'especial')::boolean, false),
      nullif(v_edicao->>'especial_nome', ''),
      nullif(v_edicao->>'especial_efeito', ''),
      (v_edicao->>'especial_multiplicador')::integer,
      (v_edicao->>'especial_bonus')::integer,
      coalesce((v_edicao->>'especial_afeta_twolala')::boolean, false),
      (v_edicao->>'wo_ausente_pontua')::boolean,
      coalesce((v_edicao->>'wo_como_twolala')::boolean, false),
      v_mvp_id,
      coalesce(v_edicao->>'status', 'rascunho'),
      case
        when jsonb_typeof(v_edicao->'regras_snapshot') = 'object' then v_edicao->'regras_snapshot'
        else '{}'::jsonb
      end,
      coalesce((v_edicao->>'versao')::integer, 1),
      (v_edicao->>'publicada_em')::timestamptz,
      case when (v_edicao->>'publicada_em') is not null then p_usuario else null end,
      p_usuario,
      p_usuario,
      coalesce(v_edicao->>'avulsa', 'false') = 'true',
      case
        when coalesce(v_edicao->>'avulsa', 'false') = 'true' then
          btrim(regexp_replace(coalesce(v_edicao->>'rotulo', ''), '\s+', ' ', 'g'))
        else null
      end,
      coalesce((v_edicao->>'sorteio_fases')::boolean, false)
    )
    returning id into v_edicao_id;

    for v_fase in
      select value from jsonb_array_elements(coalesce(v_edicao->'fases', '[]'::jsonb))
    loop
      insert into public.edicao_fases (
        edicao_id, batalha_id, chave, fase, nome, ordem, pontos, tipo
      ) values (
        v_edicao_id,
        v_batalha_id,
        (v_fase->>'chave')::integer,
        v_fase->>'fase',
        v_fase->>'nome',
        (v_fase->>'ordem')::integer,
        coalesce((v_fase->>'pontos')::integer, 0),
        coalesce(v_fase->>'tipo', 'principal')
      );
    end loop;

    v_map_lados := '{}'::jsonb;

    for v_lado in
      select value from jsonb_array_elements(coalesce(v_edicao->'lados', '[]'::jsonb))
    loop
      insert into public.edicao_lados (
        edicao_id, batalha_id, nome, ordem
      ) values (
        v_edicao_id,
        v_batalha_id,
        nullif(v_lado->>'nome', ''),
        (v_lado->>'ordem')::integer
      )
      returning id into v_lado_id;

      v_map_lados := v_map_lados || jsonb_build_object((v_lado->>'ordem'), v_lado_id);

      for v_nome in
        select jsonb_array_elements_text(coalesce(v_lado->'mcs', '[]'::jsonb))
      loop
        v_mc_id := (v_map_mcs->>private.normalizar_nome_mc(v_nome))::uuid;

        if v_mc_id is null then
          raise exception 'O lado % da edição % aponta para o MC "%", que não existe no backup.',
            v_lado->>'ordem', v_edicao->>'numero', v_nome
            using errcode = '22023';
        end if;

        insert into public.edicao_lado_mcs (
          edicao_id, batalha_id, lado_id, mc_id
        ) values (
          v_edicao_id, v_batalha_id, v_lado_id, v_mc_id
        );
      end loop;
    end loop;

    for v_confronto in
      select value from jsonb_array_elements(coalesce(v_edicao->'confrontos', '[]'::jsonb))
    loop
      if jsonb_typeof(v_confronto->'placar') = 'object'
         and exists (
           select 1
           from jsonb_object_keys(v_confronto->'placar') as k(chave)
           where not (v_map_lados ? k.chave)
         ) then
        raise exception 'O placar da edição % tem um lado que não existe no backup.',
          v_edicao->>'numero'
          using errcode = '22023';
      end if;

      select coalesce(jsonb_object_agg(v_map_lados->>p.chave, p.valor::integer), '{}'::jsonb)
        into v_placar
      from jsonb_each_text(
        case
          when jsonb_typeof(v_confronto->'placar') = 'object' then v_confronto->'placar'
          else '{}'::jsonb
        end
      ) as p(chave, valor);

      insert into public.confrontos (
        edicao_id, batalha_id, fase, ordem, repescagem,
        lado_1_id, lado_2_id, lado_3_id, rounds, placar,
        vencedor_id, wo, ausente_id, twolala, status
      ) values (
        v_edicao_id,
        v_batalha_id,
        v_confronto->>'fase',
        (v_confronto->>'ordem')::integer,
        coalesce((v_confronto->>'repescagem')::boolean, false),
        (v_map_lados->>(v_confronto->>'lado_1'))::uuid,
        (v_map_lados->>(v_confronto->>'lado_2'))::uuid,
        (v_map_lados->>(v_confronto->>'lado_3'))::uuid,
        coalesce((v_confronto->>'rounds')::integer, 3),
        v_placar,
        (v_map_lados->>(v_confronto->>'vencedor'))::uuid,
        coalesce((v_confronto->>'wo')::boolean, false),
        (v_map_lados->>(v_confronto->>'ausente'))::uuid,
        (v_confronto->>'twolala')::boolean,
        coalesce(v_confronto->>'status', 'pendente')
      );
    end loop;
  end loop;

  -- Ajustes manuais.
  for v_ajuste in
    select value from jsonb_array_elements(p_batalha->'ajustes')
  loop
    v_temporada_id := (v_map_temporadas->>(v_ajuste->>'temporada'))::uuid;

    if v_temporada_id is null then
      raise exception 'O ajuste aponta para a temporada "%", que não existe no backup.',
        v_ajuste->>'temporada'
        using errcode = '22023';
    end if;

    v_mc_id := (v_map_mcs->>private.normalizar_nome_mc(v_ajuste->>'mc'))::uuid;

    if v_mc_id is null then
      raise exception 'O ajuste aponta para o MC "%", que não existe no backup.',
        v_ajuste->>'mc'
        using errcode = '22023';
    end if;

    insert into public.ajustes_mc (
      batalha_id, temporada_id, mc_id, tipo, valor, motivo,
      criado_por, criado_em, atualizado_por
    ) values (
      v_batalha_id,
      v_temporada_id,
      v_mc_id,
      v_ajuste->>'tipo',
      (v_ajuste->>'valor')::integer,
      v_ajuste->>'motivo',
      p_usuario,
      coalesce((v_ajuste->>'criado_em')::timestamptz, now()),
      p_usuario
    );
  end loop;

  -- Importações, rankings, listas, itens e títulos.
  for v_importacao in
    select value from jsonb_array_elements(p_batalha->'importacoes')
  loop
    insert into public.importacoes (
      batalha_id, usuario_id, texto_original, hash_texto, status, resumo,
      criado_em, desfeita_em
    ) values (
      v_batalha_id,
      p_usuario,
      v_importacao->>'texto_original',
      v_importacao->>'hash_texto',
      coalesce(v_importacao->>'status', 'importada'),
      case
        when jsonb_typeof(v_importacao->'resumo') = 'object' then v_importacao->'resumo'
        else '{}'::jsonb
      end,
      coalesce((v_importacao->>'criado_em')::timestamptz, now()),
      (v_importacao->>'desfeita_em')::timestamptz
    )
    returning id into v_importacao_id;

    v_importacao_ids := array_append(v_importacao_ids, v_importacao_id);

    for v_ranking in
      select value from jsonb_array_elements(coalesce(v_importacao->'rankings', '[]'::jsonb))
    loop
      v_temporada_id := null;

      if nullif(v_ranking->>'temporada', '') is not null then
        v_temporada_id := (v_map_temporadas->>(v_ranking->>'temporada'))::uuid;

        if v_temporada_id is null then
          raise exception 'O ranking "%" aponta para a temporada "%", que não existe no backup.',
            v_ranking->>'rotulo', v_ranking->>'temporada'
            using errcode = '22023';
        end if;
      end if;

      insert into public.rankings_importados (
        batalha_id, importacao_id, escopo, ano, temporada_id, rotulo, ordem,
        inicio, fim, encerrada, observacoes
      ) values (
        v_batalha_id,
        v_importacao_id,
        v_ranking->>'escopo',
        (v_ranking->>'ano')::integer,
        v_temporada_id,
        v_ranking->>'rotulo',
        (v_ranking->>'ordem')::integer,
        (v_ranking->>'inicio')::date,
        (v_ranking->>'fim')::date,
        (v_ranking->>'encerrada')::boolean,
        v_ranking->>'observacoes'
      )
      returning id into v_ranking_id;

      -- Primeira passada: cria todas as listas e guarda os ids na ordem do JSON.
      v_lista_ids := '{}'::uuid[];

      for v_lista in
        select value from jsonb_array_elements(coalesce(v_ranking->'listas', '[]'::jsonb))
      loop
        v_indice_lista := coalesce((v_lista->>'importacao_indice')::integer, 0);

        if v_indice_lista < 1
           or v_indice_lista > coalesce(array_length(v_importacao_ids, 1), 0) then
          raise exception 'O backup aponta para uma importação que não existe.'
            using errcode = '22023';
        end if;

        v_importacao_lista_id := v_importacao_ids[v_indice_lista];

        insert into public.ranking_listas (
          ranking_id, batalha_id, importacao_id, metrica, completa, ordem, ativo
        ) values (
          v_ranking_id,
          v_batalha_id,
          v_importacao_lista_id,
          v_lista->>'metrica',
          coalesce((v_lista->>'completa')::boolean, false),
          coalesce((v_lista->>'ordem')::integer, 1),
          coalesce((v_lista->>'ativo')::boolean, true)
        )
        returning id into v_lista_id;

        v_lista_ids := array_append(v_lista_ids, v_lista_id);
      end loop;

      -- Segunda passada: liga a lista substituída e grava os itens.
      v_lista_atual := 0;

      for v_lista in
        select value from jsonb_array_elements(coalesce(v_ranking->'listas', '[]'::jsonb))
      loop
        v_lista_atual := v_lista_atual + 1;
        v_lista_id := v_lista_ids[v_lista_atual];

        if nullif(v_lista->>'substitui_indice', '') is not null then
          v_indice_lista := (v_lista->>'substitui_indice')::integer;

          if v_indice_lista < 1 or v_indice_lista > array_length(v_lista_ids, 1) then
            raise exception 'O backup aponta para uma lista anterior que não existe.'
              using errcode = '22023';
          end if;

          update public.ranking_listas
          set substitui_id = v_lista_ids[v_indice_lista]
          where id = v_lista_id;
        end if;

        for v_item_lista in
          select value from jsonb_array_elements(coalesce(v_lista->'itens', '[]'::jsonb))
        loop
          v_mc_id := null;

          if nullif(v_item_lista->>'mc', '') is not null then
            v_mc_id := (v_map_mcs->>private.normalizar_nome_mc(v_item_lista->>'mc'))::uuid;

            if v_mc_id is null then
              raise exception 'O item "%" do ranking aponta para um MC que não existe no backup.',
                v_item_lista->>'nome_texto'
                using errcode = '22023';
            end if;
          end if;

          insert into public.ranking_itens (
            lista_id, batalha_id, posicao, posicao_derivada, mc_id,
            nome_texto, valor, ordem
          ) values (
            v_lista_id,
            v_batalha_id,
            (v_item_lista->>'posicao')::integer,
            coalesce((v_item_lista->>'posicao_derivada')::boolean, false),
            v_mc_id,
            v_item_lista->>'nome_texto',
            (v_item_lista->>'valor')::integer,
            (v_item_lista->>'ordem')::integer
          );
        end loop;
      end loop;
    end loop;

    for v_titulo in
      select value from jsonb_array_elements(coalesce(v_importacao->'titulos', '[]'::jsonb))
    loop
      v_temporada_id := null;

      if nullif(v_titulo->>'temporada', '') is not null then
        v_temporada_id := (v_map_temporadas->>(v_titulo->>'temporada'))::uuid;

        if v_temporada_id is null then
          raise exception 'O título da edição % aponta para a temporada "%", que não existe no backup.',
            coalesce(v_titulo->>'numero', v_titulo->>'nome_evento'), v_titulo->>'temporada'
            using errcode = '22023';
        end if;
      end if;

      insert into public.titulos_historicos (
        batalha_id, importacao_id, numero, ano, data, temporada_id,
        nome_evento, etiqueta, especial, cancelada, sem_resultado, ativo, ordem
      ) values (
        v_batalha_id,
        v_importacao_id,
        (v_titulo->>'numero')::integer,
        (v_titulo->>'ano')::integer,
        (v_titulo->>'data')::date,
        v_temporada_id,
        v_titulo->>'nome_evento',
        v_titulo->>'etiqueta',
        coalesce((v_titulo->>'especial')::boolean, false),
        coalesce((v_titulo->>'cancelada')::boolean, false),
        coalesce((v_titulo->>'sem_resultado')::boolean, false),
        coalesce((v_titulo->>'ativo')::boolean, true),
        coalesce((v_titulo->>'ordem')::integer, 1)
      )
      returning id into v_titulo_id;

      if nullif(v_titulo->>'substituido_por_indice', '') is not null then
        v_titulos_pendentes := array_append(v_titulos_pendentes, v_titulo_id);
        v_titulos_indices := array_append(
          v_titulos_indices,
          (v_titulo->>'substituido_por_indice')::integer
        );
      end if;

      for v_titulo_mc in
        select value from jsonb_array_elements(coalesce(v_titulo->'mcs', '[]'::jsonb))
      loop
        v_mc_id := null;

        if nullif(v_titulo_mc->>'mc', '') is not null then
          v_mc_id := (v_map_mcs->>private.normalizar_nome_mc(v_titulo_mc->>'mc'))::uuid;

          if v_mc_id is null then
            raise exception 'O título % aponta para o MC "%", que não existe no backup.',
              coalesce(v_titulo->>'numero', v_titulo->>'nome_evento'), v_titulo_mc->>'mc'
              using errcode = '22023';
          end if;
        end if;

        insert into public.titulo_mcs (
          titulo_id, batalha_id, mc_id, nome_texto, ordem
        ) values (
          v_titulo_id,
          v_batalha_id,
          v_mc_id,
          v_titulo_mc->>'nome_texto',
          (v_titulo_mc->>'ordem')::integer
        );
      end loop;
    end loop;
  end loop;

  -- Liga os títulos à importação que os substituiu (pode ser posterior).
  if array_length(v_titulos_pendentes, 1) is not null then
    for v_indice in 1..array_length(v_titulos_pendentes, 1) loop
      v_indice_lista := v_titulos_indices[v_indice];

      if v_indice_lista < 1
         or v_indice_lista > coalesce(array_length(v_importacao_ids, 1), 0) then
        raise exception 'O backup aponta para uma importação que não existe.'
          using errcode = '22023';
      end if;

      update public.titulos_historicos
      set substituido_por = v_importacao_ids[v_indice_lista]
      where id = v_titulos_pendentes[v_indice];
    end loop;
  end if;

  return v_batalha_id;
end $$;

revoke all on function private.restaurar_batalha_backup(jsonb, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Prévia da restauração (admin)
-- ---------------------------------------------------------------
create or replace function public.previa_restauracao_backup(p_backup jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tipo text;
  v_batalhas jsonb;
  v_lista jsonb := '[]'::jsonb;
  v_batalha jsonb;
  v_slugs text[] := '{}'::text[];
  v_slug text;
  v_total integer := 0;
  v_perfis integer := 0;
begin
  if not private.eh_admin() then
    raise exception 'Só o administrador pode restaurar backup.'
      using errcode = '42501';
  end if;

  perform private.validar_backup(p_backup);

  v_tipo := p_backup->>'tipo';

  if v_tipo = 'batalha' then
    v_batalhas := jsonb_build_array(p_backup->'batalha');
  else
    v_batalhas := p_backup->'batalhas';
    v_perfis := coalesce(jsonb_array_length(p_backup->'perfis'), 0);
  end if;

  for v_batalha in
    select value from jsonb_array_elements(v_batalhas)
  loop
    v_slug := private.slug_restaurado(v_batalha->>'slug', v_slugs);
    v_slugs := array_append(v_slugs, v_slug);
    v_total := v_total + 1;

    v_lista := v_lista || jsonb_build_array(jsonb_build_object(
      'nome', v_batalha->>'nome',
      'cidade', v_batalha->>'cidade',
      'slug_original', v_batalha->>'slug',
      'slug_novo', v_slug,
      'temporadas', coalesce(jsonb_array_length(v_batalha->'temporadas'), 0),
      'mcs', coalesce(jsonb_array_length(v_batalha->'mcs'), 0),
      'edicoes', coalesce(jsonb_array_length(v_batalha->'edicoes'), 0),
      'ajustes', coalesce(jsonb_array_length(v_batalha->'ajustes'), 0),
      'importacoes', coalesce(jsonb_array_length(v_batalha->'importacoes'), 0),
      'tinha_foto', nullif(v_batalha->>'foto_path', '') is not null
    ));
  end loop;

  return jsonb_build_object(
    'ok', true,
    'tipo', v_tipo,
    'gerado_em', p_backup->>'gerado_em',
    'total_batalhas', v_total,
    'total_perfis_ignorados', v_perfis,
    'batalhas', v_lista,
    'avisos', jsonb_build_array(
      'A restauração cria cópias novas; nada existente é apagado.',
      'As contas de login, a equipe da batalha e os vínculos de conta dos MCs não são restaurados.',
      'A foto da batalha não entra no backup; a cópia fica sem foto.'
    ) || case
      when v_tipo = 'geral' then jsonb_build_array(
        'Os nomes e e-mails dos perfis servem só como registro e são ignorados.'
      )
      else '[]'::jsonb
    end
  );
end $$;

revoke all on function public.previa_restauracao_backup(jsonb) from public, anon;
grant execute on function public.previa_restauracao_backup(jsonb) to authenticated;

-- ---------------------------------------------------------------
-- Restauração (admin), com confirmação digitada
-- ---------------------------------------------------------------
create or replace function public.restaurar_backup(
  p_backup jsonb,
  p_confirmacao text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_tipo text;
  v_batalhas jsonb;
  v_batalha jsonb;
  v_ids uuid[] := '{}'::uuid[];
  v_id uuid;
  v_nome text;
  v_slug text;
begin
  if not private.eh_admin() then
    raise exception 'Só o administrador pode restaurar backup.'
      using errcode = '42501';
  end if;

  if upper(btrim(coalesce(p_confirmacao, ''))) is distinct from 'RESTAURAR' then
    raise exception 'Digite RESTAURAR para confirmar a restauração.'
      using errcode = '22023';
  end if;

  perform private.validar_backup(p_backup);

  v_tipo := p_backup->>'tipo';
  v_batalhas := case
    when v_tipo = 'batalha' then jsonb_build_array(p_backup->'batalha')
    else p_backup->'batalhas'
  end;

  for v_batalha in
    select value from jsonb_array_elements(v_batalhas)
  loop
    v_nome := v_batalha->>'nome';

    begin
      v_id := private.restaurar_batalha_backup(v_batalha, (select auth.uid()));
    exception when others then
      raise exception 'Não foi possível restaurar "%": %', v_nome, sqlerrm
        using errcode = '22023';
    end;

    select slug into v_slug
    from public.batalhas
    where id = v_id;

    v_ids := array_append(v_ids, v_id);

    insert into public.auditoria (
      batalha_id, tabela, registro_id, acao, dados_depois, usuario_id
    ) values (
      v_id,
      'batalhas',
      v_id,
      'restaurar_backup',
      jsonb_build_object(
        'slug_original', v_batalha->>'slug',
        'slug_novo', v_slug,
        'temporadas', coalesce(jsonb_array_length(v_batalha->'temporadas'), 0),
        'mcs', coalesce(jsonb_array_length(v_batalha->'mcs'), 0),
        'edicoes', coalesce(jsonb_array_length(v_batalha->'edicoes'), 0),
        'ajustes', coalesce(jsonb_array_length(v_batalha->'ajustes'), 0),
        'importacoes', coalesce(jsonb_array_length(v_batalha->'importacoes'), 0)
      ),
      (select auth.uid())
    );
  end loop;

  return jsonb_build_object(
    'ok', true,
    'tipo', v_tipo,
    'total', array_length(v_ids, 1),
    'batalhas', (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', b.id, 'slug', b.slug, 'nome', b.nome)
        order by b.criado_em, b.id
      ), '[]'::jsonb)
      from public.batalhas b
      where b.id = any(v_ids)
    )
  );
end $$;

revoke all on function public.restaurar_backup(jsonb, text) from public, anon;
grant execute on function public.restaurar_backup(jsonb, text) to authenticated;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  to_regprocedure('private.array_texto_backup(jsonb)') as array_texto_backup,
  to_regprocedure('private.validar_batalha_backup(jsonb)') as validar_batalha_backup,
  to_regprocedure('private.validar_backup(jsonb)') as validar_backup,
  to_regprocedure('private.slug_restaurado(text, text[])') as slug_restaurado,
  to_regprocedure('private.restaurar_batalha_backup(jsonb, uuid)') as restaurar_batalha_backup,
  to_regprocedure('public.previa_restauracao_backup(jsonb)') as previa_restauracao_backup,
  to_regprocedure('public.restaurar_backup(jsonb, text)') as restaurar_backup;
