-- ===============================================================
-- ValeRANK — Etapa 9: exportação de dados (backup)
-- ===============================================================
-- Cria as funções de leitura que montam o JSON de backup:
--   - exportar_batalha(id): uma batalha, para a equipe (inclui admin);
--   - exportar_tudo(): todas as batalhas e os perfis, só para admin.
--
-- O JSON usa nomes em vez de ids sempre que possível, para a restauração
-- (sql/16_backup_restauracao.sql) criar cópias novas sem depender de ids
-- antigos nem de contas de login.
--
-- Pré-requisitos: SQL 01 a 14 aplicados.
--
-- Para desfazer tudo (só em ambiente de teste, com autorização):
--   drop function if exists public.exportar_tudo();
--   drop function if exists public.exportar_batalha(uuid);
--   drop function if exists private.montar_backup_batalha(uuid);
-- ===============================================================

-- ---------------------------------------------------------------
-- Conferência de pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.batalhas') is null then
    raise exception 'A tabela public.batalhas não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;

  if to_regclass('public.edicoes') is null then
    raise exception 'A tabela public.edicoes não existe. Rode 07_edicoes_confrontos.sql antes.';
  end if;

  if to_regclass('public.importacoes') is null then
    raise exception 'A tabela public.importacoes não existe. Rode 14_importacoes_historico.sql antes.';
  end if;

  if to_regprocedure('private.eh_equipe(uuid)') is null then
    raise exception 'A função private.eh_equipe(uuid) não existe. Rode 05_batalhas_equipe.sql antes.';
  end if;

  if to_regprocedure('private.eh_admin()') is null then
    raise exception 'A função private.eh_admin() não existe. Rode 02_perfis_papeis.sql antes.';
  end if;
end $$;

-- ---------------------------------------------------------------
-- Monta o backup de uma batalha (sem checar permissão; quem chama checa)
-- ---------------------------------------------------------------
create or replace function private.montar_backup_batalha(p_batalha_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'slug', b.slug,
    'nome', b.nome,
    'cidade', b.cidade,
    'endereco', b.endereco,
    'dia_semana', b.dia_semana,
    'frequencia', b.frequencia,
    'frequencia_detalhe', b.frequencia_detalhe,
    'descricao', b.descricao,
    'foto_path', b.foto_path,
    'demo', b.demo,
    'ativa', b.ativa,
    'regras', (
      select jsonb_build_object(
        'pontos_twolala', r.pontos_twolala,
        'twolala_pre_fase', r.twolala_pre_fase,
        'desempate', to_jsonb(r.desempate),
        'fases', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'chave', f.chave,
              'fase', f.fase,
              'pontos', f.pontos
            )
            order by f.chave, f.fase
          )
          from public.regras_fases f
          where f.batalha_id = b.id
        ), '[]'::jsonb)
      )
      from public.regras r
      where r.batalha_id = b.id
    ),
    'temporadas', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'nome', t.nome,
          'encerrada_em', t.encerrada_em,
          'criado_em', t.criado_em
        )
        order by t.criado_em, t.nome
      )
      from public.temporadas t
      where t.batalha_id = b.id
    ), '[]'::jsonb),
    'mcs', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'nome', m.nome,
          'apelidos', to_jsonb(m.apelidos)
        )
        order by m.nome
      )
      from public.mcs m
      where m.batalha_id = b.id
    ), '[]'::jsonb),
    'edicoes', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'numero', e.numero,
          'avulsa', e.avulsa,
          'rotulo', e.rotulo,
          'sorteio_fases', e.sorteio_fases,
          'data', e.data,
          'temporada', (
            select t.nome
            from public.temporadas t
            where t.id = e.temporada_id
          ),
          'tamanho_lado', e.tamanho_lado,
          'lados_por_confronto', e.lados_por_confronto,
          'rounds', e.rounds,
          'tamanho_chave', e.tamanho_chave,
          'formato_chave', e.formato_chave,
          'conta_pontos', e.conta_pontos,
          'especial', e.especial,
          'especial_nome', e.especial_nome,
          'especial_efeito', e.especial_efeito,
          'especial_multiplicador', e.especial_multiplicador,
          'especial_bonus', e.especial_bonus,
          'especial_afeta_twolala', e.especial_afeta_twolala,
          'wo_ausente_pontua', e.wo_ausente_pontua,
          'wo_como_twolala', e.wo_como_twolala,
          'mvp', (
            select m.nome
            from public.mcs m
            where m.id = e.mvp_mc_id
          ),
          'status', e.status,
          'regras_snapshot', e.regras_snapshot,
          'versao', e.versao,
          'publicada_em', e.publicada_em,
          'fases', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'chave', f.chave,
                'fase', f.fase,
                'nome', f.nome,
                'ordem', f.ordem,
                'pontos', f.pontos,
                'tipo', f.tipo
              )
              order by f.ordem
            )
            from public.edicao_fases f
            where f.edicao_id = e.id
          ), '[]'::jsonb),
          'lados', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'ordem', l.ordem,
                'nome', l.nome,
                'mcs', coalesce((
                  select jsonb_agg(m.nome order by m.nome)
                  from public.edicao_lado_mcs lm
                  join public.mcs m
                    on m.id = lm.mc_id
                   and m.batalha_id = lm.batalha_id
                  where lm.lado_id = l.id
                ), '[]'::jsonb)
              )
              order by l.ordem
            )
            from public.edicao_lados l
            where l.edicao_id = e.id
          ), '[]'::jsonb),
          'confrontos', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'fase', c.fase,
                'ordem', c.ordem,
                'repescagem', c.repescagem,
                'lado_1', (
                  select l.ordem
                  from public.edicao_lados l
                  where l.id = c.lado_1_id
                ),
                'lado_2', (
                  select l.ordem
                  from public.edicao_lados l
                  where l.id = c.lado_2_id
                ),
                'lado_3', (
                  select l.ordem
                  from public.edicao_lados l
                  where l.id = c.lado_3_id
                ),
                'rounds', c.rounds,
                'placar', coalesce((
                  select jsonb_object_agg(l.ordem::text, (c.placar ->> l.id::text)::integer)
                  from public.edicao_lados l
                  where l.edicao_id = c.edicao_id
                    and c.placar ? l.id::text
                ), '{}'::jsonb),
                'vencedor', (
                  select l.ordem
                  from public.edicao_lados l
                  where l.id = c.vencedor_id
                ),
                'wo', c.wo,
                'ausente', (
                  select l.ordem
                  from public.edicao_lados l
                  where l.id = c.ausente_id
                ),
                'twolala', c.twolala,
                'status', c.status
              )
              order by c.fase, c.ordem
            )
            from public.confrontos c
            where c.edicao_id = e.id
          ), '[]'::jsonb)
        )
        order by e.avulsa, e.numero nulls last, e.rotulo nulls last, e.data, e.criado_em
      )
      from public.edicoes e
      where e.batalha_id = b.id
    ), '[]'::jsonb),
    'ajustes', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'temporada', (
            select t.nome
            from public.temporadas t
            where t.id = a.temporada_id
          ),
          'mc', (
            select m.nome
            from public.mcs m
            where m.id = a.mc_id
          ),
          'tipo', a.tipo,
          'valor', a.valor,
          'motivo', a.motivo,
          'criado_em', a.criado_em
        )
        order by a.criado_em, a.id
      )
      from public.ajustes_mc a
      where a.batalha_id = b.id
    ), '[]'::jsonb),
    'importacoes', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'texto_original', i.texto_original,
          'hash_texto', i.hash_texto,
          'status', i.status,
          'resumo', i.resumo,
          'criado_em', i.criado_em,
          'desfeita_em', i.desfeita_em,
          'rankings', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'escopo', r.escopo,
                'ano', r.ano,
                'temporada', (
                  select t.nome
                  from public.temporadas t
                  where t.id = r.temporada_id
                ),
                'rotulo', r.rotulo,
                'ordem', r.ordem,
                'inicio', r.inicio,
                'fim', r.fim,
                'encerrada', r.encerrada,
                'observacoes', r.observacoes,
                'listas', coalesce((
                  select jsonb_agg(
                    jsonb_build_object(
                      'metrica', l.metrica,
                      'completa', l.completa,
                      'ordem', l.ordem,
                      'ativo', l.ativo,
                      'importacao_indice', (
                        select x.indice
                        from (
                          select
                            i2.id,
                            row_number() over (
                              order by i2.criado_em, i2.id
                            ) as indice
                          from public.importacoes i2
                          where i2.batalha_id = b.id
                        ) x
                        where x.id = l.importacao_id
                      ),
                      'substitui_indice', (
                        select x.indice
                        from (
                          select
                            l2.id,
                            row_number() over (
                              order by l2.ordem, l2.metrica, l2.criado_em
                            ) as indice
                          from public.ranking_listas l2
                          where l2.ranking_id = r.id
                        ) x
                        where x.id = l.substitui_id
                      ),
                      'itens', coalesce((
                        select jsonb_agg(
                          jsonb_build_object(
                            'posicao', it.posicao,
                            'posicao_derivada', it.posicao_derivada,
                            'mc', (
                              select m.nome
                              from public.mcs m
                              where m.id = it.mc_id
                            ),
                            'nome_texto', it.nome_texto,
                            'valor', it.valor,
                            'ordem', it.ordem
                          )
                          order by it.ordem
                        )
                        from public.ranking_itens it
                        where it.lista_id = l.id
                      ), '[]'::jsonb)
                    )
                    order by l.ordem, l.metrica, l.criado_em
                  )
                  from public.ranking_listas l
                  where l.ranking_id = r.id
                ), '[]'::jsonb)
              )
              order by r.criado_em, r.id
            )
            from public.rankings_importados r
            where r.importacao_id = i.id
          ), '[]'::jsonb),
          'titulos', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'numero', t.numero,
                'ano', t.ano,
                'data', t.data,
                'temporada', (
                  select te.nome
                  from public.temporadas te
                  where te.id = t.temporada_id
                ),
                'nome_evento', t.nome_evento,
                'etiqueta', t.etiqueta,
                'especial', t.especial,
                'cancelada', t.cancelada,
                'sem_resultado', t.sem_resultado,
                'ativo', t.ativo,
                'substituido_por_indice', (
                  select x.indice
                  from (
                    select
                      i2.id,
                      row_number() over (order by i2.criado_em, i2.id) as indice
                    from public.importacoes i2
                    where i2.batalha_id = b.id
                  ) x
                  where x.id = t.substituido_por
                ),
                'ordem', t.ordem,
                'mcs', coalesce((
                  select jsonb_agg(
                    jsonb_build_object(
                      'mc', (
                        select m.nome
                        from public.mcs m
                        where m.id = tm.mc_id
                      ),
                      'nome_texto', tm.nome_texto,
                      'ordem', tm.ordem
                    )
                    order by tm.ordem
                  )
                  from public.titulo_mcs tm
                  where tm.titulo_id = t.id
                ), '[]'::jsonb)
              )
              order by t.ano, t.numero nulls last, t.ordem, t.id
            )
            from public.titulos_historicos t
            where t.importacao_id = i.id
          ), '[]'::jsonb)
        )
        order by i.criado_em, i.id
      )
      from public.importacoes i
      where i.batalha_id = b.id
    ), '[]'::jsonb)
  )
  from public.batalhas b
  where b.id = p_batalha_id;
$$;

revoke all on function private.montar_backup_batalha(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Exportação de uma batalha
-- ---------------------------------------------------------------
create or replace function public.exportar_batalha(p_batalha_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_batalha jsonb;
begin
  if not private.eh_equipe(p_batalha_id) then
    raise exception 'Você não tem acesso a esta batalha.'
      using errcode = '42501';
  end if;

  v_batalha := private.montar_backup_batalha(p_batalha_id);

  if v_batalha is null then
    raise exception 'Batalha não encontrada.'
      using errcode = '22023';
  end if;

  return jsonb_build_object(
    'formato', 'valerank-backup',
    'versao', 1,
    'gerado_em', now(),
    'tipo', 'batalha',
    'batalha', v_batalha
  );
end $$;

revoke all on function public.exportar_batalha(uuid) from public, anon;
grant execute on function public.exportar_batalha(uuid) to authenticated;

-- ---------------------------------------------------------------
-- Exportação geral (admin): perfis como registro e todas as batalhas
-- ---------------------------------------------------------------
create or replace function public.exportar_tudo()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_perfis jsonb;
  v_batalhas jsonb;
begin
  if not private.eh_admin() then
    raise exception 'Só o administrador pode baixar o backup geral.'
      using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'nome', p.nome,
      'email', p.email,
      'papel', p.papel,
      'tipo_conta', p.tipo_conta,
      'cidade', p.cidade,
      'criado_em', p.criado_em
    )
    order by p.nome, p.id
  ), '[]'::jsonb)
  into v_perfis
  from public.perfis p;

  select coalesce(jsonb_agg(
    private.montar_backup_batalha(b.id)
    order by b.nome, b.id
  ), '[]'::jsonb)
  into v_batalhas
  from public.batalhas b
  where b.excluida_em is null;

  return jsonb_build_object(
    'formato', 'valerank-backup',
    'versao', 1,
    'gerado_em', now(),
    'tipo', 'geral',
    'perfis', v_perfis,
    'batalhas', v_batalhas
  );
end $$;

revoke all on function public.exportar_tudo() from public, anon;
grant execute on function public.exportar_tudo() to authenticated;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  to_regprocedure('private.montar_backup_batalha(uuid)') as montar_backup_batalha,
  to_regprocedure('public.exportar_batalha(uuid)') as exportar_batalha,
  to_regprocedure('public.exportar_tudo()') as exportar_tudo;
