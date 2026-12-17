import { supabase } from '../supabase.js';
import { carregarHistoricoPublico } from './importador.js';

const CAMPOS_EDICAO_BASE = [
  'id', 'numero', 'data', 'temporada_id', 'tamanho_chave', 'formato_chave',
  'tamanho_lado', 'lados_por_confronto', 'rounds', 'conta_pontos',
  'especial', 'especial_nome', 'especial_efeito', 'especial_multiplicador',
  'especial_bonus', 'especial_afeta_twolala', 'wo_ausente_pontua',
  'wo_como_twolala', 'regras_snapshot', 'publicada_em', 'mvp_mc_id'
];
const CAMPOS_EDICAO = [...CAMPOS_EDICAO_BASE, 'avulsa', 'rotulo', 'sorteio_fases'].join(', ');
const CAMPOS_EDICAO_LEGADO = CAMPOS_EDICAO_BASE.join(', ');

/**
 * Batalhas ativas para a busca pública. A RLS já esconde as desativadas e
 * excluídas; o filtro de demonstração é feito no núcleo.
 */
export async function buscarBatalhasPublicas() {
  const { data, error } = await supabase
    .from('batalhas')
    .select('id, slug, nome, cidade, descricao, demo')
    .eq('ativa', true)
    .is('excluida_em', null)
    .order('nome');

  if (error) return { erro: error };
  return { batalhas: data ?? [] };
}

export async function carregarBatalhaPublica(slug) {
  const { data, error } = await supabase
    .from('batalhas')
    .select([
      'id', 'slug', 'nome', 'cidade', 'endereco', 'dia_semana',
      'frequencia', 'frequencia_detalhe', 'descricao', 'foto_path',
      'ativa', 'excluida_em', 'demo'
    ].join(', '))
    .eq('slug', slug)
    .maybeSingle();

  if (error) return { erro: error };
  if (!data) {
    return { erro: { message: 'Batalha não encontrada.', status: 404 } };
  }
  return { batalha: data };
}

function normalizarHistorico(dados) {
  return {
    rankings: Array.isArray(dados?.rankings) ? dados.rankings : [],
    titulos: Array.isArray(dados?.titulos) ? dados.titulos : []
  };
}

/**
 * Carrega tudo o que a página pública precisa de uma vez: temporadas,
 * edições publicadas, MCs, ajustes manuais (sem motivo nem autor), histórico
 * importado e, para cada edição, lados e confrontos completos.
 * Cidade, ajustes e histórico são opcionais: se o SQL 11, 13 ou 14 ainda não
 * foi rodado, a página continua funcionando sem eles.
 */
export async function carregarDadosPublicos(batalhaId) {
  let [temporadasResp, edicoesResp, mcsResp, cidadesResp, ajustesResp, historicoResp] = await Promise.all([
    supabase
      .from('temporadas')
      .select('id, nome, encerrada_em, criado_em')
      .eq('batalha_id', batalhaId)
      .order('criado_em'),
    supabase
      .from('edicoes')
      .select(CAMPOS_EDICAO)
      .eq('batalha_id', batalhaId)
      .eq('status', 'publicada')
      .order('numero'),
    supabase
      .from('mcs')
      .select('id, nome, apelidos')
      .eq('batalha_id', batalhaId)
      .order('nome'),
    supabase.rpc('cidades_mcs_publicas', { p_batalha_id: batalhaId }),
    supabase.rpc('listar_ajustes_mc_publicos', { p_batalha_id: batalhaId }),
    carregarHistoricoPublico(batalhaId)
  ]);

  // Compatibilidade durante a atualização: antes do SQL 20 as colunas
  // avulsa/rotulo/sorteio_fases ainda não existem.
  if (
    edicoesResp.error?.code === '42703'
    || /avulsa|rotulo|sorteio_fases/.test(edicoesResp.error?.message ?? '')
  ) {
    edicoesResp = await supabase
      .from('edicoes')
      .select(CAMPOS_EDICAO_LEGADO)
      .eq('batalha_id', batalhaId)
      .eq('status', 'publicada')
      .order('numero');
  }

  const erro = temporadasResp.error || edicoesResp.error || mcsResp.error;
  if (erro) return { erro };

  const edicoes = (edicoesResp.data ?? []).map((edicao) => ({
    ...edicao,
    avulsa: Boolean(edicao.avulsa),
    rotulo: edicao.rotulo ?? null,
    sorteio_fases: Boolean(edicao.sorteio_fases)
  }));
  const temporadas = temporadasResp.data ?? [];
  const ajustes = ajustesResp.error ? [] : (ajustesResp.data ?? []);
  const historico = historicoResp.error
    ? normalizarHistorico(null)
    : normalizarHistorico(historicoResp.data);
  const cidades = new Map(
    (cidadesResp.error ? [] : (cidadesResp.data ?? []))
      .map((linha) => [linha.mc_id, linha.cidade])
  );
  const mcs = (mcsResp.data ?? []).map((mc) => ({
    ...mc,
    cidade: cidades.get(mc.id) ?? null
  }));

  if (edicoes.length === 0) {
    return { temporadas, edicoes, mcs, porEdicao: new Map(), ajustes, historico };
  }

  const ids = edicoes.map((edicao) => edicao.id);
  const [ladosResp, vinculosResp, confrontosResp] = await Promise.all([
    supabase
      .from('edicao_lados')
      .select('id, edicao_id, nome, ordem')
      .in('edicao_id', ids),
    supabase
      .from('edicao_lado_mcs')
      .select('edicao_id, lado_id, mc_id')
      .in('edicao_id', ids),
    supabase
      .from('confrontos')
      .select('*')
      .in('edicao_id', ids)
  ]);

  const erroDados = ladosResp.error || vinculosResp.error || confrontosResp.error;
  if (erroDados) return { erro: erroDados };

  const integrantesPorLado = new Map();
  for (const vinculo of vinculosResp.data ?? []) {
    if (!integrantesPorLado.has(vinculo.lado_id)) integrantesPorLado.set(vinculo.lado_id, []);
    integrantesPorLado.get(vinculo.lado_id).push(vinculo.mc_id);
  }

  const ladosPorEdicao = new Map();
  for (const lado of ladosResp.data ?? []) {
    if (!ladosPorEdicao.has(lado.edicao_id)) ladosPorEdicao.set(lado.edicao_id, []);
    ladosPorEdicao.get(lado.edicao_id).push({
      ...lado,
      integrantes: integrantesPorLado.get(lado.id) ?? []
    });
  }

  const confrontosPorEdicao = new Map();
  for (const confronto of confrontosResp.data ?? []) {
    if (!confrontosPorEdicao.has(confronto.edicao_id)) {
      confrontosPorEdicao.set(confronto.edicao_id, []);
    }
    confrontosPorEdicao.get(confronto.edicao_id).push({
      ...confronto,
      // O banco aceita até três lados; os nulos ficam de fora.
      lados: [confronto.lado_1_id, confronto.lado_2_id, confronto.lado_3_id]
        .filter(Boolean),
      vencedor: confronto.vencedor_id ?? null,
      ausente: confronto.ausente_id ?? null
    });
  }

  const porEdicao = new Map();
  for (const edicao of edicoes) {
    porEdicao.set(edicao.id, {
      edicao,
      lados: ladosPorEdicao.get(edicao.id) ?? [],
      confrontos: confrontosPorEdicao.get(edicao.id) ?? []
    });
  }

  return { temporadas, edicoes, mcs, porEdicao, ajustes, historico };
}
