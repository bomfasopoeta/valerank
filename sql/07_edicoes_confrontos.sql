-- ValeRANK — etapa 6
-- 07_edicoes_confrontos.sql
--
-- O que faz:
--   1. Cria public.mcs (MCs da batalha, com nome normalizado único).
--   2. Cria public.edicoes (cabeçalho, edição especial, WO, snapshot das regras).
--   3. Cria public.edicao_fases, public.edicao_lados, public.edicao_lado_mcs e
--      public.confrontos.
--   4. Cria as funções salvar_mc, salvar_edicao, publicar_edicao e excluir_edicao.
--   5. Ativa RLS, grants, índices e auditoria.
--
-- Regras desta versão (08/12/2026):
--   - Chave principal explícita de 8 ou 16 lados.
--   - Formato direta, pré-fase ou repescagem.
--   - 2 lados por confronto; 3 lados fica para o modo livre (a função recusa).
--   - Edição especial com multiplicador ou bônus (tabela própria fica para depois).
--   - Rascunho pode ficar incompleto; publicar exige a chave completa.
--
-- Pré-requisitos: 01, 02, 03, 04, 05 e 06 já rodados.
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

  if to_regclass('public.temporadas') is null then
    raise exception 'A tabela public.temporadas não existe. Rode 06_regras_temporadas.sql antes.';
  end if;

  if to_regprocedure('private.eh_equipe(uuid)') is null then
    raise exception 'A função private.eh_equipe(uuid) não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;

  if to_regprocedure('private.desempate_valido(text[])') is null then
    raise exception 'A função private.desempate_valido(text[]) não existe. Rode 06_regras_temporadas.sql antes.';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Funções internas de validação
-- ---------------------------------------------------------------

-- Confere se o texto tem formato de UUID (qualquer versão).
create or replace function private.uuid_valido(p_texto text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    p_texto ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
    false
  );
$$;

-- Nome do MC sem acentos, em minúsculas e com espaços simples.
-- Serve só para impedir duplicados exatos; a sugestão de parecidos fica na tela.
create or replace function private.normalizar_nome_mc(p_nome text)
returns text
language sql
immutable
set search_path = ''
as $$
  select btrim(
    regexp_replace(
      translate(
        lower(coalesce(p_nome, '')),
        'áàâãäéèêëíìîïóòôõöúùûüçñ',
        'aaaaaeeeeiiiiooooouuuucn'
      ),
      '\s+', ' ', 'g'
    )
  );
$$;

-- Lê um campo inteiro não negativo do JSON, com mensagem amigável.
create or replace function private.json_inteiro(
  p_json jsonb,
  p_campo text,
  p_rotulo text
)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_texto text;
begin
  if p_json is null
    or not (p_json ? p_campo)
    or jsonb_typeof(p_json -> p_campo) <> 'number' then
    raise exception 'Informe %.', p_rotulo
      using errcode = '22023';
  end if;

  v_texto := p_json ->> p_campo;

  if v_texto !~ '^[0-9]+$' then
    raise exception 'Informe % como número inteiro.', p_rotulo
      using errcode = '22023';
  end if;

  return v_texto::integer;
end;
$$;

-- Lê um campo booleano do JSON, com mensagem amigável.
create or replace function private.json_booleano(
  p_json jsonb,
  p_campo text,
  p_rotulo text
)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_json is null
    or not (p_json ? p_campo)
    or jsonb_typeof(p_json -> p_campo) <> 'boolean' then
    raise exception 'Informe %.', p_rotulo
      using errcode = '22023';
  end if;

  return (p_json ->> p_campo)::boolean;
end;
$$;

-- Valida o snapshot das regras usado pela edição.
-- Formato esperado:
-- {
--   "pontosPorFase": {"primeira":1,"semifinal":2,"vice":3,"campeao":5},
--   "pontosTwolala": 1,
--   "twolalaPreFase": false,
--   "desempate": ["pontos","twolalas","titulos","vices","participacoes"]
-- }
create or replace function private.validar_snapshot_edicao(
  p_chave integer,
  p_snapshot jsonb
)
returns void
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_fases text[];
  v_fase text;
  v_pontos jsonb;
  v_texto text;
  v_desempate text[];
begin
  if p_snapshot is null or jsonb_typeof(p_snapshot) <> 'object' then
    raise exception 'Envie as regras usadas na edição.'
      using errcode = '22023';
  end if;

  if jsonb_typeof(p_snapshot -> 'pontosPorFase') is distinct from 'object' then
    raise exception 'Envie os pontos por fase da edição.'
      using errcode = '22023';
  end if;

  if p_chave = 8 then
    v_fases := array['primeira', 'semifinal', 'vice', 'campeao'];
  elsif p_chave = 16 then
    v_fases := array['primeira', 'segunda', 'semifinal', 'vice', 'campeao'];
  else
    raise exception 'Chave inválida: use 8 ou 16.'
      using errcode = '22023';
  end if;

  foreach v_fase in array v_fases loop
    v_pontos := p_snapshot -> 'pontosPorFase' -> v_fase;

    if v_pontos is null or jsonb_typeof(v_pontos) <> 'number' then
      raise exception 'Faltam os pontos da fase %.', v_fase
        using errcode = '22023';
    end if;

    v_texto := v_pontos #>> '{}';

    if v_texto !~ '^[0-9]+$' then
      raise exception 'Os pontos da fase % precisam ser um número inteiro.', v_fase
        using errcode = '22023';
    end if;
  end loop;

  v_pontos := p_snapshot -> 'pontosTwolala';

  if v_pontos is null
    or jsonb_typeof(v_pontos) <> 'number'
    or (v_pontos #>> '{}') !~ '^[0-9]+$' then
    raise exception 'Informe os pontos por twolala.'
      using errcode = '22023';
  end if;

  if jsonb_typeof(p_snapshot -> 'twolalaPreFase') is distinct from 'boolean' then
    raise exception 'Diga se o twolala vale na pré-fase.'
      using errcode = '22023';
  end if;

  if jsonb_typeof(p_snapshot -> 'desempate') is distinct from 'array' then
    raise exception 'Envie a ordem de desempate.'
      using errcode = '22023';
  end if;

  v_desempate := array(
    select jsonb_array_elements_text(p_snapshot -> 'desempate')
  );

  if not private.desempate_valido(v_desempate) then
    raise exception 'A ordem de desempate precisa ter os cinco critérios, sem repetir.'
      using errcode = '22023';
  end if;
end;
$$;

-- Valida a quantidade de lados contra o formato da chave.
-- Quantidade zero é permitida para rascunho vazio.
create or replace function private.validar_qtd_lados_edicao(
  p_formato text,
  p_chave integer,
  p_qtd integer
)
returns void
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_max integer;
begin
  if p_qtd is null or p_qtd < 0 then
    raise exception 'A quantidade de lados não pode ser negativa.'
      using errcode = '22023';
  end if;

  if p_qtd = 0 then
    return;
  end if;

  if p_formato = 'direta' then
    if p_qtd <> p_chave then
      raise exception 'A chave direta precisa de exatamente % lados.', p_chave
        using errcode = '22023';
    end if;
    return;
  end if;

  if p_formato = 'pre-fase' then
    v_max := case when p_chave = 8 then 16 else 26 end;

    if p_qtd <= p_chave then
      raise exception 'A pré-fase precisa de mais de % lados.', p_chave
        using errcode = '22023';
    end if;

    if p_qtd > v_max then
      raise exception 'A pré-fase da chave de % aceita no máximo % lados.', p_chave, v_max
        using errcode = '22023';
    end if;
    return;
  end if;

  if p_formato = 'repescagem' then
    if p_qtd >= p_chave then
      raise exception 'A repescagem precisa de menos de % lados.', p_chave
        using errcode = '22023';
    end if;

    if p_chave - p_qtd > p_qtd / 2 then
      raise exception 'Com % lados não dá para fechar a chave de % na repescagem: faltam % vagas e só % perdedores entram na lista.',
        p_qtd, p_chave, p_chave - p_qtd, p_qtd / 2
        using errcode = '22023';
    end if;
    return;
  end if;

  raise exception 'Formato de chave inválido: use direta, pré-fase ou repescagem.'
    using errcode = '22023';
end;
$$;

revoke all on function private.uuid_valido(text) from public;
revoke all on function private.normalizar_nome_mc(text) from public;
revoke all on function private.json_inteiro(jsonb, text, text) from public;
revoke all on function private.json_booleano(jsonb, text, text) from public;
revoke all on function private.validar_snapshot_edicao(integer, jsonb) from public;
revoke all on function private.validar_qtd_lados_edicao(text, integer, integer) from public;

-- ---------------------------------------------------------------
-- MCs
-- ---------------------------------------------------------------
create table if not exists public.mcs (
  id uuid primary key default gen_random_uuid(),
  batalha_id uuid not null references public.batalhas (id) on delete cascade,
  nome text not null,
  nome_normalizado text not null,
  apelidos text[] not null default '{}',
  criado_por uuid references public.perfis (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_por uuid references public.perfis (id) on delete set null,
  atualizado_em timestamptz not null default now(),
  constraint mcs_id_batalha_unico unique (id, batalha_id),
  constraint mcs_nome_unico unique (batalha_id, nome_normalizado),
  constraint mcs_nome_tamanho check (char_length(nome) between 2 and 80),
  constraint mcs_nome_normalizado_tamanho check (char_length(nome_normalizado) between 2 and 80)
);

create index if not exists mcs_batalha_idx
  on public.mcs (batalha_id);

drop trigger if exists mcs_atualizado_em on public.mcs;
create trigger mcs_atualizado_em
  before update on public.mcs
  for each row execute function private.atualizar_carimbo();

-- ---------------------------------------------------------------
-- Edições
-- ---------------------------------------------------------------
create table if not exists public.edicoes (
  id uuid primary key default gen_random_uuid(),
  batalha_id uuid not null references public.batalhas (id) on delete cascade,
  temporada_id uuid not null references public.temporadas (id) on delete cascade,
  numero integer not null,
  data date not null,
  tamanho_lado integer not null,
  lados_por_confronto integer not null default 2,
  rounds integer not null default 3,
  tamanho_chave integer not null,
  formato_chave text not null,
  conta_pontos boolean not null default true,
  especial boolean not null default false,
  especial_nome text,
  especial_efeito text,
  especial_multiplicador integer,
  especial_bonus integer,
  especial_afeta_twolala boolean not null default false,
  wo_ausente_pontua boolean,
  wo_como_twolala boolean not null default false,
  mvp_mc_id uuid references public.mcs (id) on delete set null,
  status text not null default 'rascunho',
  regras_snapshot jsonb not null,
  versao integer not null default 1,
  publicada_em timestamptz,
  publicada_por uuid references public.perfis (id) on delete set null,
  criado_por uuid references public.perfis (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_por uuid references public.perfis (id) on delete set null,
  atualizado_em timestamptz not null default now(),
  constraint edicoes_id_batalha_unico unique (id, batalha_id),
  constraint edicoes_numero_unico unique (batalha_id, numero),
  constraint edicoes_numero_positivo check (numero >= 1),
  constraint edicoes_tamanho_lado_valido check (tamanho_lado between 1 and 5),
  constraint edicoes_lados_por_confronto_valido check (lados_por_confronto in (2, 3)),
  constraint edicoes_rounds_valido check (rounds in (3, 5)),
  constraint edicoes_tamanho_chave_valido check (tamanho_chave in (8, 16)),
  constraint edicoes_formato_chave_valido check (formato_chave in ('direta', 'pre-fase', 'repescagem')),
  constraint edicoes_status_valido check (status in ('rascunho', 'publicada')),
  constraint edicoes_especial_efeito_valido check (
    especial_efeito is null or especial_efeito in ('multiplicador', 'bonus')
  ),
  constraint edicoes_especial_nome_tamanho check (
    especial_nome is null or char_length(especial_nome) between 2 and 80
  ),
  constraint edicoes_especial_multiplicador_valido check (
    especial_multiplicador is null or especial_multiplicador >= 1
  ),
  constraint edicoes_especial_bonus_valido check (
    especial_bonus is null or especial_bonus >= 0
  ),
  constraint edicoes_especial_campos check (
    (
      not especial
      and especial_nome is null
      and especial_efeito is null
      and especial_multiplicador is null
      and especial_bonus is null
      and not especial_afeta_twolala
    )
    or (
      especial
      and especial_nome is not null
      and especial_efeito is not null
      and (
        (
          especial_efeito = 'multiplicador'
          and especial_multiplicador is not null
          and especial_bonus is null
          and (not especial_afeta_twolala or especial_efeito = 'multiplicador')
        )
        or (
          especial_efeito = 'bonus'
          and especial_bonus is not null
          and especial_multiplicador is null
          and not especial_afeta_twolala
        )
      )
    )
  ),
  constraint edicoes_publicacao check (
    (status = 'rascunho' and publicada_em is null)
    or (status = 'publicada' and publicada_em is not null)
  )
);

create index if not exists edicoes_batalha_status_idx
  on public.edicoes (batalha_id, status);

create index if not exists edicoes_temporada_idx
  on public.edicoes (temporada_id);

drop trigger if exists edicoes_atualizado_em on public.edicoes;
create trigger edicoes_atualizado_em
  before update on public.edicoes
  for each row execute function private.atualizar_carimbo();

-- ---------------------------------------------------------------
-- Fases da edição (cópia dos pontos usados)
-- ---------------------------------------------------------------
create table if not exists public.edicao_fases (
  id uuid primary key default gen_random_uuid(),
  edicao_id uuid not null,
  batalha_id uuid not null,
  chave integer not null,
  fase text not null,
  nome text not null,
  ordem integer not null,
  pontos integer not null default 0,
  tipo text not null default 'principal',
  constraint edicao_fases_edicao_fase_unico unique (edicao_id, fase),
  constraint edicao_fases_edicao_fk
    foreign key (edicao_id, batalha_id)
    references public.edicoes (id, batalha_id)
    on delete cascade,
  constraint edicao_fases_chave_valida check (chave in (8, 16)),
  constraint edicao_fases_fase_valida check (
    (fase = 'pre' and tipo = 'pre')
    or (
      chave = 8
      and fase in ('primeira', 'semifinal', 'vice', 'campeao')
      and tipo <> 'pre'
    )
    or (
      chave = 16
      and fase in ('primeira', 'segunda', 'semifinal', 'vice', 'campeao')
      and tipo <> 'pre'
    )
  ),
  constraint edicao_fases_nome_tamanho check (char_length(nome) between 1 and 80),
  constraint edicao_fases_ordem_nao_negativa check (ordem >= 0),
  constraint edicao_fases_pontos_nao_negativos check (pontos >= 0),
  constraint edicao_fases_tipo_valido check (tipo in ('pre', 'principal', 'terceiro', 'livre'))
);

create index if not exists edicao_fases_batalha_idx
  on public.edicao_fases (batalha_id);

-- ---------------------------------------------------------------
-- Lados da edição
-- ---------------------------------------------------------------
create table if not exists public.edicao_lados (
  id uuid primary key default gen_random_uuid(),
  edicao_id uuid not null,
  batalha_id uuid not null,
  nome text,
  ordem integer not null,
  criado_em timestamptz not null default now(),
  constraint edicao_lados_id_edicao_unico unique (id, edicao_id),
  constraint edicao_lados_edicao_ordem_unico unique (edicao_id, ordem),
  constraint edicao_lados_edicao_fk
    foreign key (edicao_id, batalha_id)
    references public.edicoes (id, batalha_id)
    on delete cascade,
  constraint edicao_lados_ordem_positiva check (ordem >= 1),
  constraint edicao_lados_nome_tamanho check (
    nome is null or char_length(nome) between 1 and 80
  )
);

create index if not exists edicao_lados_batalha_idx
  on public.edicao_lados (batalha_id);

-- ---------------------------------------------------------------
-- MCs de cada lado
-- ---------------------------------------------------------------
create table if not exists public.edicao_lado_mcs (
  edicao_id uuid not null,
  batalha_id uuid not null,
  lado_id uuid not null,
  mc_id uuid not null,
  primary key (lado_id, mc_id),
  constraint edicao_lado_mcs_mc_unico unique (edicao_id, mc_id),
  constraint edicao_lado_mcs_lado_fk
    foreign key (lado_id, edicao_id)
    references public.edicao_lados (id, edicao_id)
    on delete cascade,
  constraint edicao_lado_mcs_mc_fk
    foreign key (mc_id, batalha_id)
    references public.mcs (id, batalha_id)
    on delete cascade,
  constraint edicao_lado_mcs_edicao_fk
    foreign key (edicao_id, batalha_id)
    references public.edicoes (id, batalha_id)
    on delete cascade
);

create index if not exists edicao_lado_mcs_batalha_idx
  on public.edicao_lado_mcs (batalha_id);

create index if not exists edicao_lado_mcs_mc_idx
  on public.edicao_lado_mcs (mc_id);

-- ---------------------------------------------------------------
-- Confrontos
-- ---------------------------------------------------------------
create table if not exists public.confrontos (
  id uuid primary key default gen_random_uuid(),
  edicao_id uuid not null,
  batalha_id uuid not null,
  fase text not null,
  ordem integer not null,
  repescagem boolean not null default false,
  lado_1_id uuid,
  lado_2_id uuid,
  lado_3_id uuid,
  rounds integer not null default 3,
  placar jsonb not null default '{}'::jsonb,
  vencedor_id uuid,
  wo boolean not null default false,
  ausente_id uuid,
  twolala boolean,
  status text not null default 'pendente',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint confrontos_edicao_fase_ordem_unico unique (edicao_id, fase, ordem),
  constraint confrontos_edicao_fk
    foreign key (edicao_id, batalha_id)
    references public.edicoes (id, batalha_id)
    on delete cascade,
  constraint confrontos_lado_1_fk
    foreign key (lado_1_id, edicao_id)
    references public.edicao_lados (id, edicao_id)
    on delete cascade,
  constraint confrontos_lado_2_fk
    foreign key (lado_2_id, edicao_id)
    references public.edicao_lados (id, edicao_id)
    on delete cascade,
  constraint confrontos_lado_3_fk
    foreign key (lado_3_id, edicao_id)
    references public.edicao_lados (id, edicao_id)
    on delete cascade,
  constraint confrontos_vencedor_fk
    foreign key (vencedor_id, edicao_id)
    references public.edicao_lados (id, edicao_id)
    on delete cascade,
  constraint confrontos_ausente_fk
    foreign key (ausente_id, edicao_id)
    references public.edicao_lados (id, edicao_id)
    on delete cascade,
  constraint confrontos_fase_valida check (
    fase in ('pre', 'primeira', 'segunda', 'semifinal', 'final')
  ),
  constraint confrontos_ordem_positiva check (ordem >= 1),
  constraint confrontos_rounds_valido check (rounds in (3, 5)),
  constraint confrontos_status_valido check (status in ('pendente', 'concluido')),
  constraint confrontos_placar_objeto check (jsonb_typeof(placar) = 'object'),
  constraint confrontos_lados_distintos check (
    (lado_1_id is null or lado_1_id is distinct from lado_2_id)
    and (lado_1_id is null or lado_1_id is distinct from lado_3_id)
    and (lado_2_id is null or lado_2_id is distinct from lado_3_id)
  ),
  constraint confrontos_vencedor_valido check (
    vencedor_id is null
    or vencedor_id = lado_1_id
    or vencedor_id = lado_2_id
    or vencedor_id = lado_3_id
  ),
  constraint confrontos_ausente_valido check (
    ausente_id is null
    or ausente_id = lado_1_id
    or ausente_id = lado_2_id
    or ausente_id = lado_3_id
  ),
  constraint confrontos_ausente_nao_vencedor check (
    ausente_id is null or vencedor_id is null or ausente_id <> vencedor_id
  ),
  constraint confrontos_wo_ausente check (not wo or ausente_id is not null),
  constraint confrontos_repescagem_primeira check (not repescagem or fase = 'primeira'),
  constraint confrontos_concluido_vencedor check (
    status <> 'concluido' or vencedor_id is not null
  )
);

create index if not exists confrontos_batalha_idx
  on public.confrontos (batalha_id);

create index if not exists confrontos_edicao_idx
  on public.confrontos (edicao_id);

create index if not exists confrontos_vencedor_idx
  on public.confrontos (vencedor_id);

drop trigger if exists confrontos_atualizado_em on public.confrontos;
create trigger confrontos_atualizado_em
  before update on public.confrontos
  for each row execute function private.atualizar_carimbo();

-- ---------------------------------------------------------------
-- RLS e grants
-- ---------------------------------------------------------------
alter table public.mcs enable row level security;
revoke all on table public.mcs from anon, authenticated;
grant select on table public.mcs to anon, authenticated;

drop policy if exists mcs_publicos on public.mcs;
create policy mcs_publicos
  on public.mcs
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.edicao_lado_mcs elm
      join public.edicoes e on e.id = elm.edicao_id
      join public.batalhas b on b.id = e.batalha_id
      where elm.mc_id = mcs.id
        and e.status = 'publicada'
        and b.ativa
        and b.excluida_em is null
    )
    or exists (
      select 1
      from public.edicoes e
      join public.batalhas b on b.id = e.batalha_id
      where e.mvp_mc_id = mcs.id
        and e.status = 'publicada'
        and b.ativa
        and b.excluida_em is null
    )
  );

drop policy if exists mcs_equipe on public.mcs;
create policy mcs_equipe
  on public.mcs
  for select
  to authenticated
  using ((select private.eh_equipe(batalha_id)));

alter table public.edicoes enable row level security;
revoke all on table public.edicoes from anon, authenticated;
grant select on table public.edicoes to anon, authenticated;

drop policy if exists edicoes_publicas on public.edicoes;
create policy edicoes_publicas
  on public.edicoes
  for select
  to anon, authenticated
  using (
    status = 'publicada'
    and exists (
      select 1
      from public.batalhas b
      where b.id = edicoes.batalha_id
        and b.ativa
        and b.excluida_em is null
    )
  );

drop policy if exists edicoes_equipe on public.edicoes;
create policy edicoes_equipe
  on public.edicoes
  for select
  to authenticated
  using ((select private.eh_equipe(batalha_id)));

alter table public.edicao_fases enable row level security;
revoke all on table public.edicao_fases from anon, authenticated;
grant select on table public.edicao_fases to anon, authenticated;

drop policy if exists edicao_fases_publicas on public.edicao_fases;
create policy edicao_fases_publicas
  on public.edicao_fases
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.edicoes e
      join public.batalhas b on b.id = e.batalha_id
      where e.id = edicao_fases.edicao_id
        and e.status = 'publicada'
        and b.ativa
        and b.excluida_em is null
    )
  );

drop policy if exists edicao_fases_equipe on public.edicao_fases;
create policy edicao_fases_equipe
  on public.edicao_fases
  for select
  to authenticated
  using ((select private.eh_equipe(batalha_id)));

alter table public.edicao_lados enable row level security;
revoke all on table public.edicao_lados from anon, authenticated;
grant select on table public.edicao_lados to anon, authenticated;

drop policy if exists edicao_lados_publicos on public.edicao_lados;
create policy edicao_lados_publicos
  on public.edicao_lados
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.edicoes e
      join public.batalhas b on b.id = e.batalha_id
      where e.id = edicao_lados.edicao_id
        and e.status = 'publicada'
        and b.ativa
        and b.excluida_em is null
    )
  );

drop policy if exists edicao_lados_equipe on public.edicao_lados;
create policy edicao_lados_equipe
  on public.edicao_lados
  for select
  to authenticated
  using ((select private.eh_equipe(batalha_id)));

alter table public.edicao_lado_mcs enable row level security;
revoke all on table public.edicao_lado_mcs from anon, authenticated;
grant select on table public.edicao_lado_mcs to anon, authenticated;

drop policy if exists edicao_lado_mcs_publicos on public.edicao_lado_mcs;
create policy edicao_lado_mcs_publicos
  on public.edicao_lado_mcs
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.edicoes e
      join public.batalhas b on b.id = e.batalha_id
      where e.id = edicao_lado_mcs.edicao_id
        and e.status = 'publicada'
        and b.ativa
        and b.excluida_em is null
    )
  );

drop policy if exists edicao_lado_mcs_equipe on public.edicao_lado_mcs;
create policy edicao_lado_mcs_equipe
  on public.edicao_lado_mcs
  for select
  to authenticated
  using ((select private.eh_equipe(batalha_id)));

alter table public.confrontos enable row level security;
revoke all on table public.confrontos from anon, authenticated;
grant select on table public.confrontos to anon, authenticated;

drop policy if exists confrontos_publicos on public.confrontos;
create policy confrontos_publicos
  on public.confrontos
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.edicoes e
      join public.batalhas b on b.id = e.batalha_id
      where e.id = confrontos.edicao_id
        and e.status = 'publicada'
        and b.ativa
        and b.excluida_em is null
    )
  );

drop policy if exists confrontos_equipe on public.confrontos;
create policy confrontos_equipe
  on public.confrontos
  for select
  to authenticated
  using ((select private.eh_equipe(batalha_id)));

-- ---------------------------------------------------------------
-- Salvar MC (criar ou renomear)
-- ---------------------------------------------------------------
create or replace function public.salvar_mc(
  p_batalha_id uuid,
  p_mc_id uuid,
  p_nome text,
  p_apelidos text[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_batalha public.batalhas%rowtype;
  v_antes public.mcs%rowtype;
  v_id uuid;
  v_nome text;
  v_normalizado text;
  v_apelidos text[];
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

  v_apelidos := array(
    select btrim(t.a)
    from unnest(coalesce(p_apelidos, '{}'::text[])) as t(a)
    where btrim(t.a) <> ''
  );

  if exists (
    select 1
    from unnest(v_apelidos) as t(a)
    where char_length(t.a) < 2 or char_length(t.a) > 80
  ) then
    raise exception 'Cada apelido precisa ter de 2 a 80 caracteres.'
      using errcode = '22023';
  end if;

  if p_mc_id is null then
    insert into public.mcs (
      batalha_id, nome, nome_normalizado, apelidos, criado_por, atualizado_por
    ) values (
      p_batalha_id, v_nome, v_normalizado, v_apelidos,
      (select auth.uid()), (select auth.uid())
    )
    returning id into v_id;
  else
    select * into v_antes
    from public.mcs
    where id = p_mc_id
      and batalha_id = p_batalha_id
    for update;

    if not found then
      raise exception 'MC não encontrado nesta batalha.'
        using errcode = '22023';
    end if;

    update public.mcs
    set nome = v_nome,
        nome_normalizado = v_normalizado,
        apelidos = v_apelidos,
        atualizado_por = (select auth.uid())
    where id = p_mc_id;

    v_id := p_mc_id;
  end if;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'mcs',
    p_batalha_id,
    v_id,
    case when p_mc_id is null then 'criar_mc' else 'atualizar_mc' end,
    case when p_mc_id is null then null else to_jsonb(v_antes) end,
    jsonb_build_object('nome', v_nome, 'apelidos', v_apelidos),
    (select auth.uid())
  );

  return v_id;
exception
  when unique_violation then
    raise exception 'Já existe um MC com esse nome nesta batalha.'
      using errcode = '23505';
end;
$$;

-- ---------------------------------------------------------------
-- Salvar edição (rascunho inteiro, em transação)
-- ---------------------------------------------------------------
-- O payload precisa trazer:
--   numero, data, temporada_id, tamanho_lado, lados_por_confronto,
--   rounds, tamanho_chave, formato_chave, conta_pontos, especial,
--   especial_nome, especial_efeito, especial_multiplicador,
--   especial_bonus, especial_afeta_twolala, wo_ausente_pontua,
--   wo_como_twolala, mvp_mc_id, regras_snapshot, lados, confrontos.
--
-- lados:      [{id, nome, ordem, integrantes:[mc_id, ...]}]
-- confrontos: [{id, fase, ordem, repescagem, lados:[id1, id2],
--               vencedor, placar:{id: gols}, rounds, wo, ausente, twolala}]
--
-- O rascunho pode ficar incompleto. A chave completa é exigida só ao publicar.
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
  v_mc_ids uuid[] := '{}';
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

      if v_mc_id = any(v_mc_ids) then
        raise exception 'O mesmo MC não pode estar em dois lados.'
          using errcode = '22023';
      end if;

      if not exists (
        select 1
        from public.mcs m
        where m.id = v_mc_id
          and m.batalha_id = p_batalha_id
      ) then
        raise exception 'Há MC que não pertence a esta batalha.'
          using errcode = '22023';
      end if;

      v_mc_ids := array_append(v_mc_ids, v_mc_id);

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

-- ---------------------------------------------------------------
-- Publicar edição
-- ---------------------------------------------------------------
-- Publicar duas vezes não duplica nada: se já estiver publicada, devolve o
-- estado atual. A versão evita sobrescrita silenciosa.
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

-- ---------------------------------------------------------------
-- Excluir rascunho
-- ---------------------------------------------------------------
create or replace function public.excluir_edicao(
  p_edicao_id uuid,
  p_confirmacao text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_edicao public.edicoes%rowtype;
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

  if v_edicao.status = 'publicada' then
    raise exception 'Edição publicada não pode ser excluída nesta etapa. Reabra a temporada e use a correção.'
      using errcode = '22023';
  end if;

  if btrim(coalesce(p_confirmacao, '')) <> 'excluir' then
    raise exception 'Confirme a exclusão digitando "excluir".'
      using errcode = '22023';
  end if;

  delete from public.edicoes
  where id = p_edicao_id;

  insert into public.auditoria
    (tabela, batalha_id, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'edicoes',
    v_edicao.batalha_id,
    p_edicao_id,
    'excluir_edicao',
    to_jsonb(v_edicao),
    null,
    (select auth.uid())
  );
end;
$$;

-- ---------------------------------------------------------------
-- Grants das funções públicas
-- ---------------------------------------------------------------
revoke all on function public.salvar_mc(uuid, uuid, text, text[]) from public, anon;
revoke all on function public.salvar_edicao(uuid, uuid, integer, jsonb) from public, anon;
revoke all on function public.publicar_edicao(uuid, integer) from public, anon;
revoke all on function public.excluir_edicao(uuid, text) from public, anon;

grant execute on function public.salvar_mc(uuid, uuid, text, text[]) to authenticated;
grant execute on function public.salvar_edicao(uuid, uuid, integer, jsonb) to authenticated;
grant execute on function public.publicar_edicao(uuid, integer) to authenticated;
grant execute on function public.excluir_edicao(uuid, text) to authenticated;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  to_regclass('public.mcs') is not null as mcs,
  to_regclass('public.edicoes') is not null as edicoes,
  to_regclass('public.edicao_fases') is not null as edicao_fases,
  to_regclass('public.edicao_lados') is not null as edicao_lados,
  to_regclass('public.edicao_lado_mcs') is not null as edicao_lado_mcs,
  to_regclass('public.confrontos') is not null as confrontos,
  to_regprocedure('public.salvar_mc(uuid,uuid,text,text[])') is not null as salvar_mc,
  to_regprocedure('public.salvar_edicao(uuid,uuid,integer,jsonb)') is not null as salvar_edicao,
  to_regprocedure('public.publicar_edicao(uuid,integer)') is not null as publicar_edicao,
  to_regprocedure('public.excluir_edicao(uuid,text)') is not null as excluir_edicao;

