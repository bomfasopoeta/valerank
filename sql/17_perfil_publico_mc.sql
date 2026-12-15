-- ===============================================================
-- ValeRANK — Etapa 10: perfil público do MC (visão geral)
-- ===============================================================
-- Cria:
--   public.listar_batalhas_do_mc_publico(uuid)
--
-- O que ela devolve:
--   - a batalha (id, nome, slug, cidade e se é demonstração);
--   - o nome do MC naquela batalha (id, nome e apelidos);
--   - a cidade pública da conta, quando o MC está vinculado;
--   - a temporada aberta da batalha, quando existe.
--
-- Regras:
--   - a URL pública recebe o id de um nome de MC e a função resolve a conta
--     aprovada por trás dele;
--   - conta vinculada reúne todos os nomes da mesma conta, em batalhas ativas;
--   - nome sem conta mostra só ele mesmo;
--   - o `usuario_id` nunca sai na resposta;
--   - batalhas desativadas ou excluídas ficam de fora;
--   - nome de batalha de demonstração continua acessível por link direto.
--
-- Pré-requisito: SQL 01 a 11 aplicados (usa mcs.usuario_id, temporadas e
-- perfis.cidade).
--
-- Para desfazer:
--   drop function if exists public.listar_batalhas_do_mc_publico(uuid);
-- ===============================================================

-- ---------------------------------------------------------------
-- Conferência de pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.mcs') is null then
    raise exception 'A tabela public.mcs não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'mcs'
      and column_name = 'usuario_id'
  ) then
    raise exception 'A coluna public.mcs.usuario_id não existe. Rode 10_vinculos_mc.sql antes.';
  end if;

  if to_regclass('public.temporadas') is null then
    raise exception 'A tabela public.temporadas não existe. Rode 06_regras_temporadas.sql antes.';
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
-- Leitura pública por conta
-- ---------------------------------------------------------------
create or replace function public.listar_batalhas_do_mc_publico(p_mc_id uuid)
returns table (
  batalha_id uuid,
  batalha_nome text,
  batalha_slug text,
  batalha_cidade text,
  batalha_demo boolean,
  mc_id uuid,
  mc_nome text,
  mc_apelidos text[],
  mc_cidade text,
  temporada_id uuid,
  temporada_nome text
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

  if not found then
    return;
  end if;

  return query
  select
    b.id,
    b.nome,
    b.slug,
    b.cidade,
    b.demo,
    m.id,
    m.nome,
    coalesce(m.apelidos, '{}'::text[]),
    case
      when p.id is null then null
      else p.cidade
    end,
    t.id,
    t.nome
  from public.mcs m
  join public.batalhas b on b.id = m.batalha_id
  left join public.perfis p
    on p.id = m.usuario_id
   and p.tipo_conta = 'mc'
   and p.papel = 'mc'
  left join public.temporadas t
    on t.batalha_id = b.id
   and t.encerrada_em is null
  where b.ativa
    and b.excluida_em is null
    and (
      (v_usuario_id is not null and m.usuario_id = v_usuario_id)
      or (v_usuario_id is null and m.id = p_mc_id)
    )
  order by b.nome, m.nome;
end;
$$;

comment on function public.listar_batalhas_do_mc_publico(uuid) is
  'Batalhas e nomes públicos da conta de MC dona do nome informado. Não expõe usuario_id.';

-- ---------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------
revoke all on function public.listar_batalhas_do_mc_publico(uuid) from public, anon;
grant execute on function public.listar_batalhas_do_mc_publico(uuid) to anon, authenticated;

-- ---------------------------------------------------------------
-- Conferência
-- ---------------------------------------------------------------
select
  to_regprocedure('public.listar_batalhas_do_mc_publico(uuid)') is not null
    as funcao_perfil_publico,
  has_function_privilege('anon', 'public.listar_batalhas_do_mc_publico(uuid)', 'execute')
    as anon_le_perfil_publico;

notify pgrst, 'reload schema';
