-- ValeRANK — liberar o mesmo MC em mais de um lado
-- 08_mc_repetido_edicao.sql
--
-- O que faz:
--   1. Remove a trava que impedia o mesmo MC em dois lados da edição.
--   2. Recria public.salvar_edicao sem essa checagem.
--
-- O ranking conta apenas a melhor campanha do MC (js/core/pontuacao.js).
--
-- Pré-requisito: 07_edicoes_confrontos.sql já rodado.
-- Como rodar: SQL Editor > apague tudo > cole este arquivo inteiro >
-- Ctrl+A para selecionar todo o conteúdo > Run.
-- É seguro rodar mais de uma vez.

begin;

alter table public.edicao_lado_mcs
  drop constraint if exists edicao_lado_mcs_mc_unico;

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

  v_numero := private.json_inteiro(p_payload, 'numero', 'o número da edição');

  if v_numero < 1 then
    raise exception 'O número da edição precisa ser maior que zero.'
      using errcode = '22023';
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

  if exists (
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
      regras_snapshot, versao, criado_por, atualizado_por
    ) values (
      v_edicao_id, p_batalha_id, v_temporada_id, v_numero, v_data, v_tamanho_lado,
      v_lados_por_confronto, v_rounds, v_tamanho_chave, v_formato,
      v_conta_pontos, v_especial, v_especial_nome, v_especial_efeito,
      v_especial_multiplicador, v_especial_bonus, v_especial_afeta_twolala,
      v_wo_ausente_pontua, v_wo_como_twolala, v_mvp, 'rascunho',
      v_snapshot, 1, (select auth.uid()), (select auth.uid())
    );
  else
    update public.edicoes set
      temporada_id = v_temporada_id,
      numero = v_numero,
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

revoke all on function public.salvar_edicao(uuid, uuid, integer, jsonb) from public, anon;
grant execute on function public.salvar_edicao(uuid, uuid, integer, jsonb) to authenticated;

select
  not exists (
    select 1
    from pg_constraint
    where conname = 'edicao_lado_mcs_mc_unico'
      and conrelid = 'public.edicao_lado_mcs'::regclass
  ) as constraint_removida,
  to_regprocedure('public.salvar_edicao(uuid,uuid,integer,jsonb)') is not null as salvar_edicao;

commit;
