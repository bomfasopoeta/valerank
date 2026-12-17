-- ===============================================================
-- ValeRANK — Etapa 11: edição avulsa, ranking anual e títulos em destaque do MC
-- ===============================================================
-- O que faz:
--   1. `public.edicoes` ganha `avulsa`, `rotulo` e `sorteio_fases`; na avulsa,
--      temporada e número ficam nulos. Edição normal continua exigindo
--      temporada aberta e número único.
--   2. Recria `public.salvar_edicao` (aceita avulsa sem temporada, guarda
--      `rotulo` e `sorteio_fases`) e `public.publicar_edicao` (avulsa não exige
--      temporada aberta; no sorteio em todas as fases, todo vencedor precisa
--      aparecer na fase seguinte).
--   3. Cria `public.destaques_mc` (títulos escolhidos pelo próprio MC) e as RPCs
--      `listar_titulos_do_mc`, `salvar_destaques_mc` e
--      `listar_destaques_do_mc_publico`.
--
-- Decisões:
--   - Avulsa tem um único campo livre "Edição" (1 a 80 caracteres).
--   - `conta_pontos` na avulsa é o checkbox "Conta pontos no ranking anual":
--     marcada entra só no ranking anual; desmarcada fica fora dos rankings, mas
--     mantém estatísticas e histórico.
--   - Destaques valem para edições campeãs publicadas (inclusive avulsas) e para
--     títulos do histórico importado ativos; o MC só destaca títulos dele.
--   - `sorteio_fases` marca o sorteio em todas as fases: cada vaga das fases
--     seguintes recebe um vencedor da fase anterior, sem repetir, e todos os
--     vencedores precisam ser usados; `publicar_edicao` confere isso no banco.
--
-- Pré-requisito: SQL 01 a 19 aplicados.
-- Como rodar: SQL Editor > apague tudo > cole este arquivo inteiro >
-- Ctrl+A para selecionar todo o conteúdo > Run.
-- É seguro rodar mais de uma vez.

begin;

-- ---------------------------------------------------------------
-- 1. Edições avulsas
-- ---------------------------------------------------------------
alter table public.edicoes
  alter column temporada_id drop not null,
  alter column numero drop not null;

alter table public.edicoes
  add column if not exists avulsa boolean not null default false,
  add column if not exists rotulo text,
  add column if not exists sorteio_fases boolean not null default false;

alter table public.edicoes
  drop constraint if exists edicoes_numero_positivo;

alter table public.edicoes
  drop constraint if exists edicoes_tipo_coerente;

alter table public.edicoes
  add constraint edicoes_tipo_coerente check (
    (
      not avulsa
      and temporada_id is not null
      and numero is not null
      and numero >= 1
      and rotulo is null
    )
    or (
      avulsa
      and temporada_id is null
      and numero is null
      and rotulo is not null
      and char_length(rotulo) between 1 and 80
      and rotulo = btrim(rotulo)
    )
  );

create index if not exists edicoes_avulsa_idx
  on public.edicoes (batalha_id)
  where avulsa;

-- ---------------------------------------------------------------
-- 2. Salvar e publicar edição (com avulsa)
-- ---------------------------------------------------------------
create or replace function public.salvar_edicao(
  p_batalha_id uuid,
  p_edicao_id uuid,
  p_versao integer,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_batalha public.batalhas%rowtype;
  v_temporada public.temporadas%rowtype;
  v_avulsa boolean;
  v_rotulo text;
  v_sorteio_fases boolean;
  v_antes public.edicoes%rowtype;
  v_edicao_id uuid;
  v_nova_versao integer;
  v_numero integer;
  v_data date;
  v_temporada_id uuid;
  v_tamanho_lado integer;
  v_lados_por_confronto integer;
  v_rounds integer;
  v_tamanho_chave integer;
  v_formato text;
  v_conta_pontos boolean;
  v_especial boolean;
  v_especial_nome text;
  v_especial_efeito text;
  v_especial_multiplicador integer;
  v_especial_bonus integer;
  v_especial_afeta_twolala boolean;
  v_wo_ausente_pontua boolean;
  v_wo_como_twolala boolean;
  v_mvp uuid;
  v_snapshot jsonb;
  v_lados jsonb;
  v_confrontos jsonb;
  v_qtd_lados integer;
  v_qtd_confrontos integer;
  v_lado jsonb;
  v_confronto jsonb;
  v_lado_id uuid;
  v_confronto_id uuid;
  v_lado_ids uuid[] := '{}';
  v_ordens_lado integer[] := '{}';
  v_confronto_ids uuid[] := '{}';
  v_chaves_fase_ordem text[] := '{}';
  v_integrante jsonb;
  v_mc_id uuid;
  v_ordem integer;
  v_nome text;
  v_fase text;
  v_repescagem boolean;
  v_lados_confronto jsonb;
  v_lado1 uuid;
  v_lado2 uuid;
  v_lado3 uuid;
  v_vencedor uuid;
  v_ausente uuid;
  v_rounds_confronto integer;
  v_placar jsonb;
  v_wo boolean;
  v_twolala boolean;
  v_status_confronto text;
  v_chave_fase_ordem text;
  v_fases_pontos text[];
  v_fase_ponto text;
  v_nome_fase text;
  v_ordem_fase integer;
begin
  if not private.eh_equipe(p_batalha_id) then
    raise exception 'Você não tem acesso a esta batalha.'
      using errcode = '42501';
  end if;

  select * into v_batalha
  from public.batalhas
  where id = p_batalha_id;

  if not found or v_batalha.excluida_em is not null then
    raise exception 'Batalha não encontrada.'
      using errcode = '22023';
  end if;

  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Envie os dados da edição.'
      using errcode = '22023';
  end if;

  v_avulsa := case
    when p_payload ? 'avulsa' then private.json_booleano(p_payload, 'avulsa', 'se a edição é avulsa')
    else false
  end;

  if v_avulsa then
    v_numero := null;

    if not (p_payload ? 'rotulo')
      or jsonb_typeof(p_payload -> 'rotulo') <> 'string' then
      raise exception 'Informe o nome da edição avulsa.'
        using errcode = '22023';
    end if;

    v_rotulo := btrim(regexp_replace(p_payload ->> 'rotulo', '\s+', ' ', 'g'));

    if char_length(v_rotulo) < 1 or char_length(v_rotulo) > 80 then
      raise exception 'O nome da edição avulsa precisa ter de 1 a 80 caracteres.'
        using errcode = '22023';
    end if;
  else
    v_rotulo := null;
    v_numero := private.json_inteiro(p_payload, 'numero', 'o número da edição');

    if v_numero < 1 then
      raise exception 'O número da edição precisa ser maior que zero.'
        using errcode = '22023';
    end if;
  end if;

  if not (p_payload ? 'data')
    or jsonb_typeof(p_payload -> 'data') <> 'string'
    or (p_payload ->> 'data') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception 'Informe a data da edição.'
      using errcode = '22023';
  end if;

  begin
    v_data := (p_payload ->> 'data')::date;
  exception
    when others then
      raise exception 'Informe uma data válida.'
        using errcode = '22023';
  end;

  if not v_avulsa then
    if not (p_payload ? 'temporada_id')
      or jsonb_typeof(p_payload -> 'temporada_id') <> 'string'
      or not private.uuid_valido(p_payload ->> 'temporada_id') then
      raise exception 'Escolha a temporada.'
        using errcode = '22023';
    end if;

    v_temporada_id := (p_payload ->> 'temporada_id')::uuid;

    select * into v_temporada
    from public.temporadas
    where id = v_temporada_id
      and batalha_id = p_batalha_id
    for update;

    if not found then
      raise exception 'Temporada não encontrada nesta batalha.'
        using errcode = '22023';
    end if;

    if v_temporada.encerrada_em is not null then
      raise exception 'A temporada está encerrada. Reabra antes de salvar a edição.'
        using errcode = '22023';
    end if;
  else
    v_temporada_id := null;
  end if;

  -- Trava a batalha depois da temporada, na mesma ordem de reabrir_temporada.
  perform 1
  from public.batalhas
  where id = p_batalha_id
    and excluida_em is null
  for update;

  if not found then
    raise exception 'Batalha não encontrada.'
      using errcode = '22023';
  end if;

  v_tamanho_lado := private.json_inteiro(p_payload, 'tamanho_lado', 'o formato do lado');

  if v_tamanho_lado < 1 or v_tamanho_lado > 5 then
    raise exception 'Escolha o formato do lado: 1 a 5 MCs.'
      using errcode = '22023';
  end if;

  v_lados_por_confronto := private.json_inteiro(p_payload, 'lados_por_confronto', 'os lados por confronto');

  if v_lados_por_confronto not in (2, 3) then
    raise exception 'Escolha 2 ou 3 lados por confronto.'
      using errcode = '22023';
  end if;

  if v_lados_por_confronto = 3 then
    raise exception 'O chaveamento de 3 lados por confronto ainda não está disponível.'
      using errcode = '22023';
  end if;

  v_rounds := private.json_inteiro(p_payload, 'rounds', 'os rounds');

  if v_rounds not in (3, 5) then
    raise exception 'Escolha 3 ou 5 rounds.'
      using errcode = '22023';
  end if;

  v_tamanho_chave := private.json_inteiro(p_payload, 'tamanho_chave', 'o tamanho da chave');

  if v_tamanho_chave not in (8, 16) then
    raise exception 'Escolha a chave de 8 ou 16 lados.'
      using errcode = '22023';
  end if;

  if not (p_payload ? 'formato_chave')
    or jsonb_typeof(p_payload -> 'formato_chave') <> 'string'
    or (p_payload ->> 'formato_chave') not in ('direta', 'pre-fase', 'repescagem') then
    raise exception 'Escolha o formato do chaveamento.'
      using errcode = '22023';
  end if;

  v_formato := p_payload ->> 'formato_chave';

  v_conta_pontos := private.json_booleano(p_payload, 'conta_pontos', 'se a edição conta pontos');

  v_sorteio_fases := case
    when p_payload ? 'sorteio_fases' then private.json_booleano(
      p_payload, 'sorteio_fases', 'se o sorteio vale em todas as fases'
    )
    else false
  end;

  v_especial := private.json_booleano(p_payload, 'especial', 'se a edição é especial');

  if v_especial then
    if not (p_payload ? 'especial_nome')
      or jsonb_typeof(p_payload -> 'especial_nome') <> 'string' then
      raise exception 'Informe o nome da edição especial.'
        using errcode = '22023';
    end if;

    v_especial_nome := btrim(regexp_replace(p_payload ->> 'especial_nome', '\s+', ' ', 'g'));

    if char_length(v_especial_nome) < 2 or char_length(v_especial_nome) > 80 then
      raise exception 'O nome da edição especial precisa ter de 2 a 80 caracteres.'
        using errcode = '22023';
    end if;

    if not (p_payload ? 'especial_efeito')
      or jsonb_typeof(p_payload -> 'especial_efeito') <> 'string'
      or (p_payload ->> 'especial_efeito') not in ('multiplicador', 'bonus') then
      raise exception 'Escolha o efeito da edição especial.'
        using errcode = '22023';
    end if;

    v_especial_efeito := p_payload ->> 'especial_efeito';

    if v_especial_efeito = 'multiplicador' then
      v_especial_multiplicador := private.json_inteiro(
        p_payload, 'especial_multiplicador', 'o multiplicador'
      );

      if v_especial_multiplicador < 1 then
        raise exception 'O multiplicador precisa ser 1 ou mais.'
          using errcode = '22023';
      end if;

      v_especial_bonus := null;
      v_especial_afeta_twolala := private.json_booleano(
        p_payload, 'especial_afeta_twolala', 'se o multiplicador vale para o twolala'
      );
    else
      v_especial_bonus := private.json_inteiro(p_payload, 'especial_bonus', 'o bônus');

      if v_especial_bonus < 0 then
        raise exception 'O bônus precisa ser zero ou mais.'
          using errcode = '22023';
      end if;

      v_especial_multiplicador := null;
      v_especial_afeta_twolala := false;
    end if;
  else
    v_especial_nome := null;
    v_especial_efeito := null;
    v_especial_multiplicador := null;
    v_especial_bonus := null;
    v_especial_afeta_twolala := false;
  end if;

  if p_payload ? 'wo_ausente_pontua'
    and jsonb_typeof(p_payload -> 'wo_ausente_pontua') <> 'null' then
    v_wo_ausente_pontua := private.json_booleano(
      p_payload, 'wo_ausente_pontua', 'se o ausente em WO pontua'
    );
  else
    v_wo_ausente_pontua := null;
  end if;

  if p_payload ? 'wo_como_twolala'
    and jsonb_typeof(p_payload -> 'wo_como_twolala') <> 'null' then
    v_wo_como_twolala := private.json_booleano(
      p_payload, 'wo_como_twolala', 'se o WO conta como twolala'
    );
  else
    v_wo_como_twolala := false;
  end if;

  if p_payload ? 'mvp_mc_id'
    and jsonb_typeof(p_payload -> 'mvp_mc_id') <> 'null' then
    if jsonb_typeof(p_payload -> 'mvp_mc_id') <> 'string'
      or not private.uuid_valido(p_payload ->> 'mvp_mc_id') then
      raise exception 'O MVP precisa ser um MC desta batalha.'
        using errcode = '22023';
    end if;

    v_mvp := (p_payload ->> 'mvp_mc_id')::uuid;

    if not exists (
      select 1 from public.mcs
      where id = v_mvp and batalha_id = p_batalha_id
    ) then
      raise exception 'O MVP precisa ser um MC desta batalha.'
        using errcode = '22023';
    end if;
  else
    v_mvp := null;
  end if;

  v_snapshot := p_payload -> 'regras_snapshot';
  perform private.validar_snapshot_edicao(v_tamanho_chave, v_snapshot);

  if not (p_payload ? 'lados') or jsonb_typeof(p_payload -> 'lados') <> 'array' then
    raise exception 'Envie a lista de lados da edição.'
      using errcode = '22023';
  end if;

  if not (p_payload ? 'confrontos') or jsonb_typeof(p_payload -> 'confrontos') <> 'array' then
    raise exception 'Envie a lista de confrontos da edição.'
      using errcode = '22023';
  end if;

  v_lados := p_payload -> 'lados';
  v_confrontos := p_payload -> 'confrontos';
  v_qtd_lados := jsonb_array_length(v_lados);
  v_qtd_confrontos := jsonb_array_length(v_confrontos);

  if v_qtd_lados = 0 and v_qtd_confrontos > 0 then
    -- A estrutura inicial da chave pode ser salva sem lados: os espaços
    -- ficam nulos até o organizador digitar os MCs. Se algum confronto já
    -- trouxer um lado, aí sim os lados precisam existir.
    if exists (
      select 1
      from jsonb_array_elements(v_confrontos) as c(elem)
      where jsonb_typeof(elem -> 'lados') = 'array'
        and (
          jsonb_typeof(elem -> 'lados' -> 0) is distinct from 'null'
          or jsonb_typeof(elem -> 'lados' -> 1) is distinct from 'null'
        )
    ) then
      raise exception 'Monte os lados antes dos confrontos.'
        using errcode = '22023';
    end if;
  end if;

  if v_qtd_confrontos > 0 then
    perform private.validar_qtd_lados_edicao(v_formato, v_tamanho_chave, v_qtd_lados);
  end if;

  if p_edicao_id is null then
    v_edicao_id := gen_random_uuid();
    v_nova_versao := 1;
  else
    select * into v_antes
    from public.edicoes
    where id = p_edicao_id
    for update;

    if not found or v_antes.batalha_id <> p_batalha_id then
      raise exception 'Edição não encontrada nesta batalha.'
        using errcode = '22023';
    end if;

    if v_antes.status <> 'rascunho' then
      raise exception 'Esta edição já foi publicada. Reabra a temporada e use a correção para alterá-la.'
        using errcode = '22023';
    end if;

    if p_versao is null or p_versao <> v_antes.versao then
      raise exception 'A edição foi alterada por outra pessoa. Recarregue antes de salvar.'
        using errcode = '40001';
    end if;

    v_edicao_id := p_edicao_id;
    v_nova_versao := v_antes.versao + 1;
  end if;

  if not v_avulsa and exists (
    select 1
    from public.edicoes
    where batalha_id = p_batalha_id
      and numero = v_numero
      and id is distinct from p_edicao_id
  ) then
    raise exception 'Já existe uma edição com o número % nesta batalha.', v_numero
      using errcode = '23505';
  end if;

  if p_edicao_id is null then
    insert into public.edicoes (
      id, batalha_id, temporada_id, numero, data, tamanho_lado,
      lados_por_confronto, rounds, tamanho_chave, formato_chave,
      conta_pontos, especial, especial_nome, especial_efeito,
      especial_multiplicador, especial_bonus, especial_afeta_twolala,
      wo_ausente_pontua, wo_como_twolala, mvp_mc_id, status,
      regras_snapshot, versao, criado_por, atualizado_por, avulsa, rotulo, sorteio_fases
    ) values (
      v_edicao_id, p_batalha_id, v_temporada_id, v_numero, v_data, v_tamanho_lado,
      v_lados_por_confronto, v_rounds, v_tamanho_chave, v_formato,
      v_conta_pontos, v_especial, v_especial_nome, v_especial_efeito,
      v_especial_multiplicador, v_especial_bonus, v_especial_afeta_twolala,
      v_wo_ausente_pontua, v_wo_como_twolala, v_mvp, 'rascunho',
      v_snapshot, 1, (select auth.uid()), (select auth.uid()), v_avulsa, v_rotulo, v_sorteio_fases
    );
  else
    update public.edicoes set
      temporada_id = v_temporada_id,
      numero = v_numero,
      avulsa = v_avulsa,
      rotulo = v_rotulo,
      sorteio_fases = v_sorteio_fases,
      data = v_data,
      tamanho_lado = v_tamanho_lado,
      lados_por_confronto = v_lados_por_confronto,
      rounds = v_rounds,
      tamanho_chave = v_tamanho_chave,
      formato_chave = v_formato,
      conta_pontos = v_conta_pontos,
      especial = v_especial,
      especial_nome = v_especial_nome,
      especial_efeito = v_especial_efeito,
      especial_multiplicador = v_especial_multiplicador,
      especial_bonus = v_especial_bonus,
      especial_afeta_twolala = v_especial_afeta_twolala,
      wo_ausente_pontua = v_wo_ausente_pontua,
      wo_como_twolala = v_wo_como_twolala,
      mvp_mc_id = v_mvp,
      regras_snapshot = v_snapshot,
      versao = v_nova_versao,
      atualizado_por = (select auth.uid())
    where id = v_edicao_id;
  end if;

  delete from public.confrontos
  where edicao_id = v_edicao_id;

  delete from public.edicao_lado_mcs
  where edicao_id = v_edicao_id;

  delete from public.edicao_lados
  where edicao_id = v_edicao_id;

  delete from public.edicao_fases
  where edicao_id = v_edicao_id;

  if v_formato = 'pre-fase' then
    insert into public.edicao_fases (
      edicao_id, batalha_id, chave, fase, nome, ordem, pontos, tipo
    ) values (
      v_edicao_id, p_batalha_id, v_tamanho_chave, 'pre', 'Pré-fase', 0, 0, 'pre'
    );
  end if;

  v_fases_pontos := case
    when v_tamanho_chave = 8 then array['primeira', 'semifinal', 'vice', 'campeao']
    else array['primeira', 'segunda', 'semifinal', 'vice', 'campeao']
  end;

  v_ordem_fase := 1;

  foreach v_fase_ponto in array v_fases_pontos loop
    v_nome_fase := case v_fase_ponto
      when 'primeira' then 'Primeira fase'
      when 'segunda' then 'Segunda fase'
      when 'semifinal' then 'Semifinal'
      when 'vice' then 'Vice-campeão'
      when 'campeao' then 'Campeão'
      else v_fase_ponto
    end;

    insert into public.edicao_fases (
      edicao_id, batalha_id, chave, fase, nome, ordem, pontos, tipo
    ) values (
      v_edicao_id,
      p_batalha_id,
      v_tamanho_chave,
      v_fase_ponto,
      v_nome_fase,
      v_ordem_fase,
      (v_snapshot -> 'pontosPorFase' ->> v_fase_ponto)::integer,
      'principal'
    );

    v_ordem_fase := v_ordem_fase + 1;
  end loop;

  for v_lado in select elem from jsonb_array_elements(v_lados) as t(elem) loop
    if jsonb_typeof(v_lado) <> 'object' then
      raise exception 'Cada lado precisa ser um objeto.'
        using errcode = '22023';
    end if;

    if not (v_lado ? 'id')
      or jsonb_typeof(v_lado -> 'id') <> 'string'
      or not private.uuid_valido(v_lado ->> 'id') then
      raise exception 'Todo lado precisa de um id válido.'
        using errcode = '22023';
    end if;

    v_lado_id := (v_lado ->> 'id')::uuid;

    if v_lado_id = any(v_lado_ids) then
      raise exception 'Há lado repetido na edição.'
        using errcode = '22023';
    end if;

    v_lado_ids := array_append(v_lado_ids, v_lado_id);

    v_ordem := private.json_inteiro(v_lado, 'ordem', 'a ordem do lado');

    if v_ordem < 1 then
      raise exception 'A ordem do lado precisa ser maior que zero.'
        using errcode = '22023';
    end if;

    if v_ordem = any(v_ordens_lado) then
      raise exception 'Há dois lados com a mesma ordem.'
        using errcode = '22023';
    end if;

    v_ordens_lado := array_append(v_ordens_lado, v_ordem);

    if v_lado ? 'nome' and jsonb_typeof(v_lado -> 'nome') <> 'null' then
      if jsonb_typeof(v_lado -> 'nome') <> 'string' then
        raise exception 'O nome do lado precisa ser texto.'
          using errcode = '22023';
      end if;

      v_nome := btrim(regexp_replace(v_lado ->> 'nome', '\s+', ' ', 'g'));

      if char_length(v_nome) < 1 or char_length(v_nome) > 80 then
        raise exception 'O nome do lado precisa ter de 1 a 80 caracteres.'
          using errcode = '22023';
      end if;
    else
      v_nome := null;
    end if;

    if not (v_lado ? 'integrantes')
      or jsonb_typeof(v_lado -> 'integrantes') <> 'array' then
      raise exception 'Cada lado precisa de uma lista de MCs.'
        using errcode = '22023';
    end if;

    if jsonb_array_length(v_lado -> 'integrantes') <> v_tamanho_lado then
      raise exception 'O lado % precisa de % MC(s).', v_ordem, v_tamanho_lado
        using errcode = '22023';
    end if;

    insert into public.edicao_lados (
      id, edicao_id, batalha_id, nome, ordem
    ) values (
      v_lado_id, v_edicao_id, p_batalha_id, v_nome, v_ordem
    );

    for v_integrante in select elem from jsonb_array_elements(v_lado -> 'integrantes') as t(elem) loop
      if jsonb_typeof(v_integrante) <> 'string'
        or not private.uuid_valido(v_integrante #>> '{}') then
        raise exception 'Todo MC do lado % precisa de um id válido.', v_ordem
          using errcode = '22023';
      end if;

      v_mc_id := (v_integrante #>> '{}')::uuid;

      if not exists (
        select 1
        from public.mcs m
        where m.id = v_mc_id
          and m.batalha_id = p_batalha_id
      ) then
        raise exception 'Há MC que não pertence a esta batalha.'
          using errcode = '22023';
      end if;

      insert into public.edicao_lado_mcs (
        edicao_id, batalha_id, lado_id, mc_id
      ) values (
        v_edicao_id, p_batalha_id, v_lado_id, v_mc_id
      );
    end loop;
  end loop;

  for v_confronto in select elem from jsonb_array_elements(v_confrontos) as t(elem) loop
    if jsonb_typeof(v_confronto) <> 'object' then
      raise exception 'Cada confronto precisa ser um objeto.'
        using errcode = '22023';
    end if;

    if not (v_confronto ? 'id')
      or jsonb_typeof(v_confronto -> 'id') <> 'string'
      or not private.uuid_valido(v_confronto ->> 'id') then
      raise exception 'Todo confronto precisa de um id válido.'
        using errcode = '22023';
    end if;

    v_confronto_id := (v_confronto ->> 'id')::uuid;

    if v_confronto_id = any(v_confronto_ids) then
      raise exception 'Há confronto repetido na edição.'
        using errcode = '22023';
    end if;

    v_confronto_ids := array_append(v_confronto_ids, v_confronto_id);

    if not (v_confronto ? 'fase')
      or jsonb_typeof(v_confronto -> 'fase') <> 'string' then
      raise exception 'Todo confronto precisa de uma fase.'
        using errcode = '22023';
    end if;

    v_fase := v_confronto ->> 'fase';

    if v_fase not in ('pre', 'primeira', 'segunda', 'semifinal', 'final') then
      raise exception 'Fase inválida no confronto: %.', v_fase
        using errcode = '22023';
    end if;

    if v_fase = 'pre' and v_formato <> 'pre-fase' then
      raise exception 'Só uma edição com pré-fase pode ter confrontos de pré-fase.'
        using errcode = '22023';
    end if;

    if v_fase = 'segunda' and v_tamanho_chave <> 16 then
      raise exception 'A segunda fase só existe na chave de 16.'
        using errcode = '22023';
    end if;

    v_ordem := private.json_inteiro(v_confronto, 'ordem', 'a ordem do confronto');

    if v_ordem < 1 then
      raise exception 'A ordem do confronto precisa ser maior que zero.'
        using errcode = '22023';
    end if;

    v_chave_fase_ordem := v_fase || ':' || v_ordem::text;

    if v_chave_fase_ordem = any(v_chaves_fase_ordem) then
      raise exception 'Há dois confrontos com a mesma fase e ordem.'
        using errcode = '22023';
    end if;

    v_chaves_fase_ordem := array_append(v_chaves_fase_ordem, v_chave_fase_ordem);

    if v_confronto ? 'repescagem'
      and jsonb_typeof(v_confronto -> 'repescagem') <> 'null' then
      v_repescagem := private.json_booleano(
        v_confronto, 'repescagem', 'se o confronto tem repescagem'
      );
    else
      v_repescagem := false;
    end if;

    if v_repescagem and (v_formato <> 'repescagem' or v_fase <> 'primeira') then
      raise exception 'A repescagem só vale na primeira fase de uma edição com repescagem.'
        using errcode = '22023';
    end if;

    if not (v_confronto ? 'lados')
      or jsonb_typeof(v_confronto -> 'lados') <> 'array'
      or jsonb_array_length(v_confronto -> 'lados') <> 2 then
      raise exception 'Cada confronto precisa de 2 lados.'
        using errcode = '22023';
    end if;

    v_lados_confronto := v_confronto -> 'lados';
    v_lado1 := null;
    v_lado2 := null;
    v_lado3 := null;

    if jsonb_typeof(v_lados_confronto -> 0) <> 'null' then
      if jsonb_typeof(v_lados_confronto -> 0) <> 'string'
        or not private.uuid_valido(v_lados_confronto ->> 0) then
        raise exception 'O primeiro lado do confronto precisa de um id válido.'
          using errcode = '22023';
      end if;

      v_lado1 := (v_lados_confronto ->> 0)::uuid;

      if not (v_lado1 = any(v_lado_ids)) then
        raise exception 'O lado % não está na edição.', v_lado1
          using errcode = '22023';
      end if;
    end if;

    if jsonb_typeof(v_lados_confronto -> 1) <> 'null' then
      if jsonb_typeof(v_lados_confronto -> 1) <> 'string'
        or not private.uuid_valido(v_lados_confronto ->> 1) then
        raise exception 'O segundo lado do confronto precisa de um id válido.'
          using errcode = '22023';
      end if;

      v_lado2 := (v_lados_confronto ->> 1)::uuid;

      if not (v_lado2 = any(v_lado_ids)) then
        raise exception 'O lado % não está na edição.', v_lado2
          using errcode = '22023';
      end if;
    end if;

    if v_lado1 is not null and v_lado2 is not null and v_lado1 = v_lado2 then
      raise exception 'O confronto tem o mesmo lado duas vezes.'
        using errcode = '22023';
    end if;

    -- Rascunho pode ter vaga aberta em qualquer confronto: o vencedor da fase
    -- anterior ainda não foi decidido. Publicar é que exige tudo preenchido.
    if v_confronto ? 'vencedor'
      and jsonb_typeof(v_confronto -> 'vencedor') <> 'null' then
      if jsonb_typeof(v_confronto -> 'vencedor') <> 'string'
        or not private.uuid_valido(v_confronto ->> 'vencedor') then
        raise exception 'O vencedor do confronto precisa de um id válido.'
          using errcode = '22023';
      end if;

      v_vencedor := (v_confronto ->> 'vencedor')::uuid;

      if v_vencedor is distinct from v_lado1
        and v_vencedor is distinct from v_lado2 then
        raise exception 'O vencedor do confronto precisa ser um dos lados.'
          using errcode = '22023';
      end if;
    else
      v_vencedor := null;
    end if;

    if (v_lado1 is null or v_lado2 is null) and v_vencedor is not null then
      raise exception 'Um confronto com vaga aberta não pode ter vencedor.'
        using errcode = '22023';
    end if;

    if v_confronto ? 'wo' and jsonb_typeof(v_confronto -> 'wo') <> 'null' then
      v_wo := private.json_booleano(v_confronto, 'wo', 'se o confronto é WO');
    else
      v_wo := false;
    end if;

    if v_confronto ? 'ausente'
      and jsonb_typeof(v_confronto -> 'ausente') <> 'null' then
      if jsonb_typeof(v_confronto -> 'ausente') <> 'string'
        or not private.uuid_valido(v_confronto ->> 'ausente') then
        raise exception 'O ausente do confronto precisa de um id válido.'
          using errcode = '22023';
      end if;

      v_ausente := (v_confronto ->> 'ausente')::uuid;

      if v_ausente is distinct from v_lado1
        and v_ausente is distinct from v_lado2 then
        raise exception 'O ausente do confronto precisa ser um dos lados.'
          using errcode = '22023';
      end if;
    else
      v_ausente := null;
    end if;

    if v_wo then
      if v_lado1 is null or v_lado2 is null then
        raise exception 'Um WO precisa dos dois lados.'
          using errcode = '22023';
      end if;

      if v_ausente is null then
        raise exception 'Diga quem faltou no WO.'
          using errcode = '22023';
      end if;

      if v_vencedor is not null and v_vencedor = v_ausente then
        raise exception 'O ausente não pode ser o vencedor do WO.'
          using errcode = '22023';
      end if;
    elsif v_ausente is not null then
      raise exception 'Só um confronto WO pode ter ausente.'
        using errcode = '22023';
    end if;

    if v_confronto ? 'rounds'
      and jsonb_typeof(v_confronto -> 'rounds') <> 'null' then
      v_rounds_confronto := private.json_inteiro(
        v_confronto, 'rounds', 'os rounds do confronto'
      );
    else
      v_rounds_confronto := v_rounds;
    end if;

    if v_rounds_confronto not in (3, 5) then
      raise exception 'Os rounds do confronto só podem ser 3 ou 5.'
        using errcode = '22023';
    end if;

    if v_confronto ? 'placar'
      and jsonb_typeof(v_confronto -> 'placar') <> 'null' then
      if jsonb_typeof(v_confronto -> 'placar') <> 'object' then
        raise exception 'O placar do confronto precisa ser um objeto.'
          using errcode = '22023';
      end if;

      v_placar := v_confronto -> 'placar';
    else
      v_placar := '{}'::jsonb;
    end if;

    if exists (
      select 1
      from jsonb_each(v_placar) as p(chave, valor)
      where not private.uuid_valido(p.chave)
        or (
          lower(p.chave) is distinct from v_lado1::text
          and lower(p.chave) is distinct from v_lado2::text
          and lower(p.chave) is distinct from v_lado3::text
        )
        or jsonb_typeof(p.valor) <> 'number'
        or (p.valor #>> '{}') !~ '^[0-9]+$'
    ) then
      raise exception 'O placar do confronto tem lado ou valor inválido.'
        using errcode = '22023';
    end if;

    if v_confronto ? 'twolala'
      and jsonb_typeof(v_confronto -> 'twolala') <> 'null' then
      v_twolala := private.json_booleano(
        v_confronto, 'twolala', 'se o confronto é twolala'
      );
    else
      v_twolala := null;
    end if;

    v_status_confronto := case
      when v_vencedor is null then 'pendente'
      else 'concluido'
    end;

    insert into public.confrontos (
      id, edicao_id, batalha_id, fase, ordem, repescagem,
      lado_1_id, lado_2_id, lado_3_id, rounds, placar, vencedor_id,
      wo, ausente_id, twolala, status
    ) values (
      v_confronto_id, v_edicao_id, p_batalha_id, v_fase, v_ordem, v_repescagem,
      v_lado1, v_lado2, v_lado3, v_rounds_confronto, v_placar, v_vencedor,
      v_wo, v_ausente, v_twolala, v_status_confronto
    );
  end loop;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'edicoes',
    p_batalha_id,
    v_edicao_id,
    case when p_edicao_id is null then 'criar_edicao' else 'salvar_edicao' end,
    case when p_edicao_id is null then null else to_jsonb(v_antes) end,
    jsonb_build_object(
      'numero', v_numero,
      'avulsa', v_avulsa,
      'rotulo', v_rotulo,
      'sorteio_fases', v_sorteio_fases,
      'data', v_data,
      'temporada_id', v_temporada_id,
      'tamanho_chave', v_tamanho_chave,
      'formato_chave', v_formato,
      'qtd_lados', v_qtd_lados,
      'qtd_confrontos', v_qtd_confrontos,
      'versao', v_nova_versao
    ),
    (select auth.uid())
  );

  return jsonb_build_object(
    'id', v_edicao_id,
    'versao', v_nova_versao,
    'status', 'rascunho'
  );
end;
$$;

-- ---------------------------------------------------------------
-- Publicar edição (avulsa não depende de temporada)
-- ---------------------------------------------------------------
create or replace function public.publicar_edicao(
  p_edicao_id uuid,
  p_versao integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_edicao public.edicoes%rowtype;
  v_temporada public.temporadas%rowtype;
  v_qtd_lados integer;
  v_qtd_confrontos integer;
  v_esperados integer;
  v_qtd_fase integer;
  v_repescagem_esperada integer;
  v_repescagem_contada integer;
  v_tem_wo boolean;
  v_nova_versao integer;
begin
  select * into v_edicao
  from public.edicoes
  where id = p_edicao_id
  for update;

  if not found then
    raise exception 'Edição não encontrada.'
      using errcode = '22023';
  end if;

  if not private.eh_equipe(v_edicao.batalha_id) then
    raise exception 'Você não tem acesso a esta edição.'
      using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.batalhas b
    where b.id = v_edicao.batalha_id
      and b.excluida_em is not null
  ) then
    raise exception 'Esta batalha está excluída.'
      using errcode = '22023';
  end if;

  if v_edicao.status = 'publicada' then
    return jsonb_build_object(
      'id', v_edicao.id,
      'versao', v_edicao.versao,
      'status', 'publicada'
    );
  end if;

  if p_versao is null or p_versao <> v_edicao.versao then
    raise exception 'A edição foi alterada por outra pessoa. Recarregue antes de publicar.'
      using errcode = '40001';
  end if;

  if not v_edicao.avulsa then
    select * into v_temporada
    from public.temporadas
    where id = v_edicao.temporada_id
      and batalha_id = v_edicao.batalha_id;

    if not found then
      raise exception 'Temporada não encontrada nesta batalha.'
        using errcode = '22023';
    end if;

    if v_temporada.encerrada_em is not null then
      raise exception 'A temporada está encerrada. Reabra antes de publicar.'
        using errcode = '22023';
    end if;
  end if;

  perform private.validar_snapshot_edicao(v_edicao.tamanho_chave, v_edicao.regras_snapshot);

  select count(*) into v_qtd_lados
  from public.edicao_lados
  where edicao_id = p_edicao_id;

  if v_qtd_lados = 0 then
    raise exception 'A edição não tem participantes.'
      using errcode = '22023';
  end if;

  perform private.validar_qtd_lados_edicao(
    v_edicao.formato_chave, v_edicao.tamanho_chave, v_qtd_lados
  );

  select count(*) into v_qtd_confrontos
  from public.confrontos
  where edicao_id = p_edicao_id;

  if v_qtd_confrontos = 0 then
    raise exception 'A edição não tem confrontos.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.confrontos c
    where c.edicao_id = p_edicao_id
      and (
        c.lado_1_id is null
        or c.lado_2_id is null
        or (v_edicao.lados_por_confronto = 3 and c.lado_3_id is null)
      )
  ) then
    raise exception 'Faltam lados em algum confronto. Preencha a repescagem e as vagas abertas.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.confrontos c
    where c.edicao_id = p_edicao_id
      and c.vencedor_id is null
  ) then
    raise exception 'Há confronto sem vencedor.'
      using errcode = '22023';
  end if;

  select count(*) into v_qtd_fase
  from public.confrontos
  where edicao_id = p_edicao_id
    and fase = 'final';

  if v_qtd_fase <> 1 then
    raise exception 'A edição precisa ter exatamente uma final.'
      using errcode = '22023';
  end if;

  if v_edicao.formato_chave = 'pre-fase' then
    v_esperados := v_qtd_lados - 1;
  else
    v_esperados := v_edicao.tamanho_chave - 1;
  end if;

  if v_qtd_confrontos <> v_esperados then
    raise exception 'A edição tem % confrontos, mas deveria ter %.',
      v_qtd_confrontos, v_esperados
      using errcode = '22023';
  end if;

  select count(*) into v_qtd_fase
  from public.confrontos
  where edicao_id = p_edicao_id
    and fase = 'primeira';

  if v_qtd_fase <> v_edicao.tamanho_chave / 2 then
    raise exception 'A primeira fase deveria ter % confrontos, mas tem %.',
      v_edicao.tamanho_chave / 2, v_qtd_fase
      using errcode = '22023';
  end if;

  select count(*) into v_qtd_fase
  from public.confrontos
  where edicao_id = p_edicao_id
    and fase = 'pre';

  if v_edicao.formato_chave = 'pre-fase' then
    if v_qtd_fase <> v_qtd_lados - v_edicao.tamanho_chave then
      raise exception 'A pré-fase deveria ter % confrontos, mas tem %.',
        v_qtd_lados - v_edicao.tamanho_chave, v_qtd_fase
        using errcode = '22023';
    end if;
  elsif v_qtd_fase <> 0 then
    raise exception 'Esta edição não tem pré-fase.'
      using errcode = '22023';
  end if;

  select count(*) into v_qtd_fase
  from public.confrontos
  where edicao_id = p_edicao_id
    and fase = 'segunda';

  if v_edicao.tamanho_chave = 16 then
    if v_qtd_fase <> 4 then
      raise exception 'A segunda fase deveria ter 4 confrontos, mas tem %.', v_qtd_fase
        using errcode = '22023';
    end if;
  elsif v_qtd_fase <> 0 then
    raise exception 'A segunda fase só existe na chave de 16.'
      using errcode = '22023';
  end if;

  select count(*) into v_qtd_fase
  from public.confrontos
  where edicao_id = p_edicao_id
    and fase = 'semifinal';

  if v_qtd_fase <> 2 then
    raise exception 'A semifinal deveria ter 2 confrontos, mas tem %.', v_qtd_fase
      using errcode = '22023';
  end if;

  select count(*) into v_repescagem_contada
  from public.confrontos
  where edicao_id = p_edicao_id
    and repescagem;

  if v_edicao.formato_chave = 'repescagem' then
    v_repescagem_esperada := ceil(
      (v_edicao.tamanho_chave - v_qtd_lados)::numeric / 2
    )::integer;

    if v_repescagem_contada <> v_repescagem_esperada then
      raise exception 'A repescagem deveria ter % confrontos marcados, mas tem %.',
        v_repescagem_esperada, v_repescagem_contada
        using errcode = '22023';
    end if;
  elsif v_repescagem_contada <> 0 then
    raise exception 'Esta edição não tem repescagem.'
      using errcode = '22023';
  end if;

  select exists (
    select 1
    from public.confrontos
    where edicao_id = p_edicao_id
      and wo
  ) into v_tem_wo;

  if v_tem_wo and v_edicao.wo_ausente_pontua is null then
    raise exception 'Diga se o ausente em WO recebe os pontos da fase.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.edicao_lados l
    where l.edicao_id = p_edicao_id
      and not exists (
        select 1
        from public.confrontos c
        where c.edicao_id = p_edicao_id
          and (
            c.lado_1_id = l.id
            or c.lado_2_id = l.id
            or c.lado_3_id = l.id
          )
      )
  ) then
    raise exception 'Há lado que não entrou em nenhum confronto.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.edicao_lados l
    where l.edicao_id = p_edicao_id
      and not exists (
        select 1
        from public.confrontos c
        where c.edicao_id = p_edicao_id
          and c.fase in ('pre', 'primeira')
          and (
            c.lado_1_id = l.id
            or c.lado_2_id = l.id
            or c.lado_3_id = l.id
          )
      )
  ) then
    raise exception 'Há lado que não entrou na primeira fase.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.confrontos c
    cross join lateral (
      values (c.lado_1_id), (c.lado_2_id), (c.lado_3_id)
    ) as s(lado_id)
    where c.edicao_id = p_edicao_id
      and c.fase in ('segunda', 'semifinal', 'final')
      and s.lado_id is not null
      and not exists (
        select 1
        from public.confrontos a
        where a.edicao_id = c.edicao_id
          and a.vencedor_id = s.lado_id
          and a.fase = case
            when c.fase = 'segunda' then 'primeira'
            when c.fase = 'semifinal' and v_edicao.tamanho_chave = 16 then 'segunda'
            when c.fase = 'semifinal' then 'primeira'
            when c.fase = 'final' then 'semifinal'
          end
      )
  ) then
    raise exception 'Há lado em uma fase seguinte sem ter vencido a fase anterior.'
      using errcode = '22023';
  end if;

  if v_edicao.sorteio_fases and exists (
    select 1
    from public.confrontos a
    where a.edicao_id = p_edicao_id
      and a.fase in ('primeira', 'segunda', 'semifinal')
      and a.vencedor_id is not null
      and not exists (
        select 1
        from public.confrontos n
        cross join lateral (
          values (n.lado_1_id), (n.lado_2_id), (n.lado_3_id)
        ) as s(lado_id)
        where n.edicao_id = p_edicao_id
          and n.fase = case
            when a.fase = 'primeira' and v_edicao.tamanho_chave = 16 then 'segunda'
            when a.fase = 'primeira' then 'semifinal'
            when a.fase = 'segunda' then 'semifinal'
            when a.fase = 'semifinal' then 'final'
          end
          and s.lado_id = a.vencedor_id
      )
  ) then
    raise exception 'No sorteio em todas as fases, todo vencedor precisa aparecer na fase seguinte.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from (
      select c.fase, s.lado_id, count(*) as qtd
      from public.confrontos c
      cross join lateral (
        values (c.lado_1_id), (c.lado_2_id), (c.lado_3_id)
      ) as s(lado_id)
      where c.edicao_id = p_edicao_id
        and s.lado_id is not null
        and not (
          c.fase = 'primeira'
          and v_edicao.formato_chave = 'repescagem'
        )
      group by c.fase, s.lado_id
      having count(*) > 1
    ) x
  ) then
    raise exception 'Há lado repetido em confrontos da mesma fase.'
      using errcode = '22023';
  end if;

  if v_edicao.formato_chave = 'repescagem' and exists (
    select 1
    from (
      select s.lado_id, c.repescagem, count(*) as qtd
      from public.confrontos c
      cross join lateral (
        values (c.lado_1_id), (c.lado_2_id), (c.lado_3_id)
      ) as s(lado_id)
      where c.edicao_id = p_edicao_id
        and c.fase = 'primeira'
        and s.lado_id is not null
      group by s.lado_id, c.repescagem
      having count(*) > 1
    ) x
  ) then
    raise exception 'Há lado repetido no mesmo tipo de confronto da primeira fase.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.confrontos
    where edicao_id = p_edicao_id
      and lado_3_id is not null
  ) then
    raise exception 'O chaveamento de 3 lados por confronto ainda não está disponível.'
      using errcode = '22023';
  end if;

  update public.edicoes
  set status = 'publicada',
      publicada_em = now(),
      publicada_por = (select auth.uid()),
      versao = versao + 1,
      atualizado_por = (select auth.uid())
  where id = p_edicao_id
  returning versao into v_nova_versao;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'edicoes',
    v_edicao.batalha_id,
    p_edicao_id,
    'publicar_edicao',
    jsonb_build_object('status', 'rascunho', 'versao', v_edicao.versao),
    jsonb_build_object('status', 'publicada', 'versao', v_nova_versao),
    (select auth.uid())
  );

  return jsonb_build_object(
    'id', p_edicao_id,
    'versao', v_nova_versao,
    'status', 'publicada'
  );
end;
$$;

revoke all on function public.salvar_edicao(uuid, uuid, integer, jsonb) from public, anon;
grant execute on function public.salvar_edicao(uuid, uuid, integer, jsonb) to authenticated;
revoke all on function public.publicar_edicao(uuid, integer) from public, anon;
grant execute on function public.publicar_edicao(uuid, integer) to authenticated;

-- ---------------------------------------------------------------
-- 3. Títulos em destaque do MC
-- ---------------------------------------------------------------
create table if not exists public.destaques_mc (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.perfis (id) on delete cascade,
  edicao_id uuid references public.edicoes (id) on delete cascade,
  titulo_historico_id uuid references public.titulos_historicos (id) on delete cascade,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  constraint destaques_mc_alvo_valido check (
    (edicao_id is not null and titulo_historico_id is null)
    or (titulo_historico_id is not null and edicao_id is null)
  ),
  constraint destaques_mc_ordem_valida check (ordem between 0 and 999)
);

create unique index if not exists destaques_mc_edicao_unico
  on public.destaques_mc (usuario_id, edicao_id)
  where edicao_id is not null;

create unique index if not exists destaques_mc_titulo_unico
  on public.destaques_mc (usuario_id, titulo_historico_id)
  where titulo_historico_id is not null;

create index if not exists destaques_mc_usuario_idx
  on public.destaques_mc (usuario_id);

alter table public.destaques_mc enable row level security;
revoke all on table public.destaques_mc from public, anon, authenticated;

-- Títulos que a conta de MC logada pode destacar (campeãs do sistema e histórico importado).
create or replace function public.listar_titulos_do_mc()
returns table (
  tipo text,
  edicao_id uuid,
  titulo_historico_id uuid,
  chave text,
  titulo text,
  batalha_id uuid,
  batalha_nome text,
  batalha_slug text,
  ano integer,
  data date,
  etiqueta text,
  destaque boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_usuario_id uuid := (select auth.uid());
begin
  if v_usuario_id is null then
    raise exception 'Entre como MC para escolher seus títulos.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.perfis p
    where p.id = v_usuario_id
      and p.tipo_conta = 'mc'
      and p.papel = 'mc'
  ) then
    raise exception 'Só uma conta de MC aprovada pode escolher títulos em destaque.'
      using errcode = '42501';
  end if;

  return query
  select
    t.tipo,
    t.edicao_id,
    t.titulo_historico_id,
    t.chave,
    t.titulo,
    t.batalha_id,
    t.batalha_nome,
    t.batalha_slug,
    t.ano,
    t.data,
    t.etiqueta,
    t.destaque
  from (
    select
      'edicao'::text as tipo,
      e.id as edicao_id,
      null::uuid as titulo_historico_id,
      'edicao:' || e.id::text as chave,
      case when e.avulsa then e.rotulo else 'Edição ' || e.numero::text end as titulo,
      b.id as batalha_id,
      b.nome as batalha_nome,
      b.slug as batalha_slug,
      extract(year from e.data)::integer as ano,
      e.data as data,
      null::text as etiqueta,
      exists (
        select 1
        from public.destaques_mc d
        where d.usuario_id = v_usuario_id
          and d.edicao_id = e.id
      ) as destaque
    from public.edicoes e
    join public.batalhas b on b.id = e.batalha_id
    join public.confrontos cf
      on cf.edicao_id = e.id
     and cf.fase = 'final'
    join public.edicao_lado_mcs lm
      on lm.edicao_id = e.id
     and lm.lado_id = cf.vencedor_id
    join public.mcs m
      on m.id = lm.mc_id
     and m.batalha_id = e.batalha_id
    where b.ativa
      and b.excluida_em is null
      and e.status = 'publicada'
      and m.usuario_id = v_usuario_id
    group by e.id, b.id

    union all

    select
      'titulo_historico'::text,
      null::uuid,
      th.id,
      'titulo:' || th.id::text,
      case
        when th.numero is not null then 'Edição ' || th.numero::text
        else coalesce(nullif(btrim(th.nome_evento), ''), 'Título')
      end,
      b.id,
      b.nome,
      b.slug,
      th.ano,
      th.data,
      nullif(btrim(th.etiqueta), ''),
      exists (
        select 1
        from public.destaques_mc d
        where d.usuario_id = v_usuario_id
          and d.titulo_historico_id = th.id
      )
    from public.titulos_historicos th
    join public.batalhas b on b.id = th.batalha_id
    join public.titulo_mcs tm
      on tm.titulo_id = th.id
     and tm.batalha_id = th.batalha_id
    join public.mcs m
      on m.id = tm.mc_id
     and m.batalha_id = th.batalha_id
    where b.ativa
      and b.excluida_em is null
      and th.ativo
      and not th.cancelada
      and not th.sem_resultado
      and m.usuario_id = v_usuario_id
    group by th.id, b.id
  ) t
  order by t.destaque desc, t.ano desc nulls last, t.data desc nulls last, t.titulo, t.batalha_nome;
end;
$$;

-- Substitui o conjunto de destaques da conta logada.
create or replace function public.salvar_destaques_mc(
  p_edicoes uuid[],
  p_titulos uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario_id uuid := (select auth.uid());
  v_edicoes uuid[];
  v_titulos uuid[];
  v_qtd_edicoes integer;
  v_qtd_titulos integer;
  v_validas integer;
begin
  if v_usuario_id is null then
    raise exception 'Entre como MC para escolher seus títulos.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.perfis p
    where p.id = v_usuario_id
      and p.tipo_conta = 'mc'
      and p.papel = 'mc'
  ) then
    raise exception 'Só uma conta de MC aprovada pode escolher títulos em destaque.'
      using errcode = '42501';
  end if;

  if exists (
    select 1 from unnest(coalesce(p_edicoes, '{}'::uuid[])) as u(x) where u.x is null
  ) or exists (
    select 1 from unnest(coalesce(p_titulos, '{}'::uuid[])) as u(x) where u.x is null
  ) then
    raise exception 'Título em destaque inválido.'
      using errcode = '22023';
  end if;

  select coalesce(array_agg(x order by ord), '{}'::uuid[])
    into v_edicoes
  from (
    select distinct on (u.x) u.x, u.ord
    from unnest(coalesce(p_edicoes, '{}'::uuid[])) with ordinality as u(x, ord)
    order by u.x, u.ord
  ) s;

  select coalesce(array_agg(x order by ord), '{}'::uuid[])
    into v_titulos
  from (
    select distinct on (u.x) u.x, u.ord
    from unnest(coalesce(p_titulos, '{}'::uuid[])) with ordinality as u(x, ord)
    order by u.x, u.ord
  ) s;

  v_qtd_edicoes := coalesce(array_length(v_edicoes, 1), 0);
  v_qtd_titulos := coalesce(array_length(v_titulos, 1), 0);

  if v_qtd_edicoes + v_qtd_titulos > 999 then
    raise exception 'Escolha menos títulos em destaque.'
      using errcode = '22023';
  end if;

  select count(distinct e.id)
    into v_validas
  from public.edicoes e
  join public.batalhas b on b.id = e.batalha_id
  join public.confrontos cf
    on cf.edicao_id = e.id
   and cf.fase = 'final'
  join public.edicao_lado_mcs lm
    on lm.edicao_id = e.id
   and lm.lado_id = cf.vencedor_id
  join public.mcs m
    on m.id = lm.mc_id
   and m.batalha_id = e.batalha_id
  where e.id = any(v_edicoes)
    and e.status = 'publicada'
    and b.ativa
    and b.excluida_em is null
    and m.usuario_id = v_usuario_id;

  if v_validas <> v_qtd_edicoes then
    raise exception 'Só é possível destacar títulos do próprio MC.'
      using errcode = '42501';
  end if;

  select count(distinct th.id)
    into v_validas
  from public.titulos_historicos th
  join public.batalhas b on b.id = th.batalha_id
  join public.titulo_mcs tm
    on tm.titulo_id = th.id
   and tm.batalha_id = th.batalha_id
  join public.mcs m
    on m.id = tm.mc_id
   and m.batalha_id = th.batalha_id
  where th.id = any(v_titulos)
    and th.ativo
    and not th.cancelada
    and not th.sem_resultado
    and b.ativa
    and b.excluida_em is null
    and m.usuario_id = v_usuario_id;

  if v_validas <> v_qtd_titulos then
    raise exception 'Só é possível destacar títulos do próprio MC.'
      using errcode = '42501';
  end if;

  delete from public.destaques_mc
  where usuario_id = v_usuario_id;

  if v_qtd_edicoes > 0 then
    insert into public.destaques_mc (usuario_id, edicao_id, ordem)
    select v_usuario_id, u.x, (u.ord - 1)::integer
    from unnest(v_edicoes) with ordinality as u(x, ord);
  end if;

  if v_qtd_titulos > 0 then
    insert into public.destaques_mc (usuario_id, titulo_historico_id, ordem)
    select v_usuario_id, u.x, (v_qtd_edicoes + u.ord - 1)::integer
    from unnest(v_titulos) with ordinality as u(x, ord);
  end if;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'destaques_mc',
    v_usuario_id,
    'salvar_destaques_mc',
    null,
    jsonb_build_object('edicoes', v_qtd_edicoes, 'titulos', v_qtd_titulos),
    v_usuario_id
  );

  return jsonb_build_object(
    'edicoes', v_qtd_edicoes,
    'titulos', v_qtd_titulos
  );
end;
$$;

-- Destaques públicos da conta resolvida pelo nome de MC informado.
create or replace function public.listar_destaques_do_mc_publico(p_mc_id uuid)
returns table (
  tipo text,
  edicao_id uuid,
  titulo_historico_id uuid,
  chave text,
  titulo text,
  batalha_id uuid,
  batalha_nome text,
  batalha_slug text,
  ano integer,
  data date,
  etiqueta text,
  ordem integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_usuario_id uuid;
begin
  select m.usuario_id
    into v_usuario_id
  from public.mcs m
  join public.batalhas b on b.id = m.batalha_id
  where m.id = p_mc_id
    and b.ativa
    and b.excluida_em is null;

  if v_usuario_id is null then
    return;
  end if;

  if not exists (
    select 1
    from public.perfis p
    where p.id = v_usuario_id
      and p.tipo_conta = 'mc'
      and p.papel = 'mc'
  ) then
    return;
  end if;

  return query
  select
    case when d.edicao_id is not null then 'edicao' else 'titulo_historico' end,
    d.edicao_id,
    d.titulo_historico_id,
    case
      when d.edicao_id is not null then 'edicao:' || d.edicao_id::text
      else 'titulo:' || d.titulo_historico_id::text
    end,
    case
      when d.edicao_id is not null then
        case when e.avulsa then e.rotulo else 'Edição ' || e.numero::text end
      else
        case
          when th.numero is not null then 'Edição ' || th.numero::text
          else coalesce(nullif(btrim(th.nome_evento), ''), 'Título')
        end
    end,
    b.id,
    b.nome,
    b.slug,
    case when d.edicao_id is not null then extract(year from e.data)::integer else th.ano end,
    case when d.edicao_id is not null then e.data else th.data end,
    nullif(btrim(th.etiqueta), ''),
    d.ordem
  from public.destaques_mc d
  left join public.edicoes e on e.id = d.edicao_id
  left join public.titulos_historicos th on th.id = d.titulo_historico_id
  join public.batalhas b on b.id = coalesce(e.batalha_id, th.batalha_id)
  where d.usuario_id = v_usuario_id
    and b.ativa
    and b.excluida_em is null
    and (
      (
        d.edicao_id is not null
        and e.status = 'publicada'
        and exists (
          select 1
          from public.confrontos cf
          join public.edicao_lado_mcs lm
            on lm.edicao_id = cf.edicao_id
           and lm.lado_id = cf.vencedor_id
          join public.mcs m
            on m.id = lm.mc_id
           and m.batalha_id = cf.batalha_id
          where cf.edicao_id = e.id
            and cf.fase = 'final'
            and m.usuario_id = v_usuario_id
        )
      )
      or (
        d.titulo_historico_id is not null
        and th.ativo
        and not th.cancelada
        and not th.sem_resultado
        and exists (
          select 1
          from public.titulo_mcs tm
          join public.mcs m
            on m.id = tm.mc_id
           and m.batalha_id = th.batalha_id
          where tm.titulo_id = th.id
            and tm.batalha_id = th.batalha_id
            and m.usuario_id = v_usuario_id
        )
      )
    )
  order by d.ordem, d.criado_em;
end;
$$;

revoke all on function public.listar_titulos_do_mc() from public, anon;
grant execute on function public.listar_titulos_do_mc() to authenticated;
revoke all on function public.salvar_destaques_mc(uuid[], uuid[]) from public, anon;
grant execute on function public.salvar_destaques_mc(uuid[], uuid[]) to authenticated;
revoke all on function public.listar_destaques_do_mc_publico(uuid) from public, anon;
grant execute on function public.listar_destaques_do_mc_publico(uuid) to anon, authenticated;

commit;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'edicoes'
      and column_name = 'avulsa'
  ) as coluna_avulsa,
  exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'edicoes'
      and column_name = 'rotulo'
  ) as coluna_rotulo,
  exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'edicoes'
      and column_name = 'sorteio_fases'
  ) as coluna_sorteio_fases,
  to_regprocedure('public.salvar_edicao(uuid,uuid,integer,jsonb)') is not null as salvar_edicao,
  to_regprocedure('public.publicar_edicao(uuid,integer)') is not null as publicar_edicao,
  to_regclass('public.destaques_mc') is not null as tabela_destaques,
  to_regprocedure('public.listar_titulos_do_mc()') is not null as listar_titulos_mc,
  to_regprocedure('public.salvar_destaques_mc(uuid[],uuid[])') is not null as salvar_destaques_mc,
  to_regprocedure('public.listar_destaques_do_mc_publico(uuid)') is not null as destaques_publicos,
  has_function_privilege('anon', 'public.listar_destaques_do_mc_publico(uuid)', 'execute') as anon_le_destaques,
  has_function_privilege('anon', 'public.listar_titulos_do_mc()', 'execute') as anon_lista_titulos;

notify pgrst, 'reload schema';
