-- ===============================================================
-- ValeRANK — Etapa 11: busca pública de MCs
-- ===============================================================
-- Cria:
--   public.buscar_mcs_publicos(text)
--
-- O que ela devolve (termo normalizado, mínimo de 2 caracteres):
--   - uma linha por conta de MC aprovada que casa pelo nome da conta,
--     pela cidade ou pelo nome/apelido de um nome vinculado em batalha
--     ativa;
--   - uma linha por nome sem conta (ou de conta não aprovada) que casa
--     pelo nome/apelido e tem edição publicada em batalha ativa.
--
-- Campos:
--   mc_id        -> id de um nome da conta, para abrir o perfil público;
--                   fica nulo quando a conta aprovada ainda não tem
--                   nenhum nome vinculado;
--   nome         -> primeiro nome vinculado da conta ou, sem nome
--                   vinculado, o nome da conta;
--   cidade       -> cidade pública da conta (nula para nome sem conta);
--   outros_nomes -> outros nomes e apelidos da conta para exibir;
--   batalhas     -> quantas batalhas ativas têm esse nome/conta.
--
-- Regras:
--   - nunca devolve usuario_id;
--   - batalhas desativadas ou excluídas ficam de fora;
--   - nome sem conta só aparece com edição publicada (evita expor
--     rascunhos);
--   - conta aprovada aparece mesmo sem edição publicada;
--   - no máximo 30 resultados, com prefixo do termo na frente.
--
-- Pré-requisito: SQL 01 a 17 aplicados.
--
-- Para desfazer:
--   drop function if exists public.buscar_mcs_publicos(text);
-- ===============================================================

-- ---------------------------------------------------------------
-- Conferência de pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.mcs') is null then
    raise exception 'A tabela public.mcs não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if to_regclass('public.edicoes') is null or to_regclass('public.edicao_lado_mcs') is null then
    raise exception 'As tabelas de edições não existem. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if to_regprocedure('private.normalizar_nome_mc(text)') is null then
    raise exception 'A função private.normalizar_nome_mc(text) não existe. Rode 07_edicoes_confrontos.sql antes.';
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
-- Busca pública por conta
-- ---------------------------------------------------------------
create or replace function public.buscar_mcs_publicos(p_termo text)
returns table (
  mc_id uuid,
  nome text,
  cidade text,
  outros_nomes text[],
  batalhas integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_termo text;
begin
  v_termo := private.normalizar_nome_mc(p_termo);

  if char_length(v_termo) < 2 then
    return;
  end if;

  return query
  with contas as (
    select
      p.nome as conta_nome,
      p.cidade as conta_cidade,
      rep.mc_id,
      rep.mc_nome,
      rep.batalhas,
      coalesce(
        (
          select array_agg(distinct outros.nome order by outros.nome)
          from (
            select m.nome
            from public.mcs m
            join public.batalhas b on b.id = m.batalha_id
            where m.usuario_id = p.id
              and b.ativa
              and b.excluida_em is null
              and (rep.mc_nome is null or m.nome <> rep.mc_nome)
            union
            select a.valor
            from public.mcs m
            join public.batalhas b on b.id = m.batalha_id
            cross join lateral unnest(coalesce(m.apelidos, '{}'::text[])) as a(valor)
            where m.usuario_id = p.id
              and b.ativa
              and b.excluida_em is null
              and btrim(a.valor) <> ''
              and (rep.mc_nome is null or a.valor <> rep.mc_nome)
          ) outros
        ),
        '{}'::text[]
      ) as outros_nomes
    from public.perfis p
    left join lateral (
      select
        (array_agg(m.id order by m.nome, m.id))[1] as mc_id,
        (array_agg(m.nome order by m.nome, m.id))[1] as mc_nome,
        count(distinct m.batalha_id)::integer as batalhas
      from public.mcs m
      join public.batalhas b on b.id = m.batalha_id
      where m.usuario_id = p.id
        and b.ativa
        and b.excluida_em is null
    ) rep on true
    where p.tipo_conta = 'mc'
      and p.papel = 'mc'
      and (
        position(v_termo in private.normalizar_nome_mc(p.nome)) > 0
        or position(v_termo in private.normalizar_nome_mc(coalesce(p.cidade, ''))) > 0
        or exists (
          select 1
          from public.mcs m
          join public.batalhas b on b.id = m.batalha_id
          where m.usuario_id = p.id
            and b.ativa
            and b.excluida_em is null
            and (
              position(v_termo in m.nome_normalizado) > 0
              or exists (
                select 1
                from unnest(coalesce(m.apelidos, '{}'::text[])) as a(valor)
                where position(v_termo in private.normalizar_nome_mc(a.valor)) > 0
              )
            )
        )
      )
  ),
  nomes_sem_conta as (
    select
      m.id,
      m.nome,
      null::text as cidade,
      coalesce(m.apelidos, '{}'::text[]) as outros_nomes,
      1 as batalhas
    from public.mcs m
    join public.batalhas b on b.id = m.batalha_id
    where b.ativa
      and b.excluida_em is null
      and (
        m.usuario_id is null
        or not exists (
          select 1
          from public.perfis p
          where p.id = m.usuario_id
            and p.tipo_conta = 'mc'
            and p.papel = 'mc'
        )
      )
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
          from unnest(coalesce(m.apelidos, '{}'::text[])) as a(valor)
          where position(v_termo in private.normalizar_nome_mc(a.valor)) > 0
        )
      )
  ),
  resultados as (
    select
      c.mc_id,
      coalesce(c.mc_nome, c.conta_nome) as nome,
      c.conta_cidade as cidade,
      c.outros_nomes,
      c.batalhas
    from contas c
    union all
    select
      n.id,
      n.nome,
      n.cidade,
      n.outros_nomes,
      n.batalhas
    from nomes_sem_conta n
  )
  select
    r.mc_id,
    r.nome,
    r.cidade,
    r.outros_nomes,
    r.batalhas
  from resultados r
  order by
    (position(v_termo in private.normalizar_nome_mc(r.nome)) = 1) desc,
    r.nome,
    r.mc_id nulls last
  limit 30;
end;
$$;

comment on function public.buscar_mcs_publicos(text) is
  'Busca pública de MCs por nome, apelido ou cidade, uma linha por conta. Não expõe usuario_id.';

-- ---------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------
revoke all on function public.buscar_mcs_publicos(text) from public, anon;
grant execute on function public.buscar_mcs_publicos(text) to anon, authenticated;

-- ---------------------------------------------------------------
-- Conferência
-- ---------------------------------------------------------------
select
  to_regprocedure('public.buscar_mcs_publicos(text)') is not null
    as funcao_busca_mcs,
  has_function_privilege('anon', 'public.buscar_mcs_publicos(text)', 'execute')
    as anon_busca_mcs;

notify pgrst, 'reload schema';
