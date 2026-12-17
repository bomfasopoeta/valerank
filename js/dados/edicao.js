import { supabase } from '../supabase.js';

export const ORDEM_FASES = Object.freeze(['pre', 'primeira', 'segunda', 'semifinal', 'final']);

export function ordenarConfrontos(confrontos = []) {
  return [...confrontos].sort((a, b) => {
    const faseA = ORDEM_FASES.indexOf(a.fase);
    const faseB = ORDEM_FASES.indexOf(b.fase);
    if (faseA !== faseB) return faseA - faseB;
    return Number(a.ordem) - Number(b.ordem);
  });
}

const CAMPOS_EDICAO = 'id, numero, data, status, tamanho_chave, formato_chave, tamanho_lado, temporada_id, versao, especial, especial_nome, publicada_em, avulsa, rotulo, sorteio_fases';
const CAMPOS_EDICAO_LEGADO = 'id, numero, data, status, tamanho_chave, formato_chave, tamanho_lado, temporada_id, versao, especial, especial_nome, publicada_em';

function colunaNovaAusente(error) {
  return error?.code === '42703'
    || /avulsa|rotulo|sorteio_fases/.test(error?.message ?? '');
}

export async function carregarEdicoes(batalhaId) {
  const [edicoesResp, temporadasResp] = await Promise.all([
    supabase
      .from('edicoes')
      .select(CAMPOS_EDICAO)
      .eq('batalha_id', batalhaId)
      .order('numero', { ascending: false }),
    supabase
      .from('temporadas')
      .select('id, nome, encerrada_em')
      .eq('batalha_id', batalhaId)
      .order('criado_em', { ascending: false })
  ]);

  let edicoes = edicoesResp.data ?? [];
  let erroEdicoes = edicoesResp.error;

  // Compatibilidade durante a atualização: o site novo pode abrir antes de o
  // SQL 20 ser rodado, quando avulsa/rotulo/sorteio_fases ainda não existem.
  if (colunaNovaAusente(erroEdicoes)) {
    const legado = await supabase
      .from('edicoes')
      .select(CAMPOS_EDICAO_LEGADO)
      .eq('batalha_id', batalhaId)
      .order('numero', { ascending: false });
    edicoes = legado.data ?? [];
    erroEdicoes = legado.error;
  }

  if (erroEdicoes) return { erro: erroEdicoes };
  if (temporadasResp.error) return { erro: temporadasResp.error };

  return {
    edicoes: edicoes.map((edicao) => ({
      ...edicao,
      avulsa: Boolean(edicao.avulsa),
      rotulo: edicao.rotulo ?? null,
      sorteio_fases: Boolean(edicao.sorteio_fases)
    })),
    temporadas: temporadasResp.data ?? []
  };
}

export async function carregarMcS(batalhaId) {
  const base = 'id, nome, apelidos';

  let { data, error } = await supabase
    .from('mcs')
    .select(`${base}, usuario_id`)
    .eq('batalha_id', batalhaId)
    .order('nome');

  // Compatibilidade durante a atualização: o site novo pode abrir antes de o
  // SQL 10 ser rodado, quando a coluna usuario_id ainda não existe.
  if (
    error?.code === '42703'
    || /usuario_id/.test(error?.message ?? '')
  ) {
    ({ data, error } = await supabase
      .from('mcs')
      .select(base)
      .eq('batalha_id', batalhaId)
      .order('nome'));
  }

  if (error) return { erro: error };
  return {
    mcs: (data ?? []).map((mc) => ({ ...mc, usuario_id: mc.usuario_id ?? null }))
  };
}

export async function carregarEdicao(edicaoId) {
  const { data: edicao, error } = await supabase
    .from('edicoes')
    .select('*')
    .eq('id', edicaoId)
    .maybeSingle();

  if (error) return { erro: error };
  if (!edicao) {
    return { erro: { message: 'Edição não encontrada.', status: 404 } };
  }

  const [fasesResp, ladosResp, vinculosResp, confrontosResp] = await Promise.all([
    supabase
      .from('edicao_fases')
      .select('*')
      .eq('edicao_id', edicaoId)
      .order('ordem'),
    supabase
      .from('edicao_lados')
      .select('*')
      .eq('edicao_id', edicaoId)
      .order('ordem'),
    supabase
      .from('edicao_lado_mcs')
      .select('lado_id, mc_id')
      .eq('edicao_id', edicaoId),
    supabase
      .from('confrontos')
      .select('*')
      .eq('edicao_id', edicaoId)
  ]);

  const erro = fasesResp.error || ladosResp.error || vinculosResp.error || confrontosResp.error;
  if (erro) return { erro };

  const integrantesPorLado = new Map();
  for (const vinculo of vinculosResp.data ?? []) {
    if (!integrantesPorLado.has(vinculo.lado_id)) integrantesPorLado.set(vinculo.lado_id, []);
    integrantesPorLado.get(vinculo.lado_id).push(vinculo.mc_id);
  }

  const lados = (ladosResp.data ?? []).map((lado) => ({
    ...lado,
    integrantes: integrantesPorLado.get(lado.id) ?? []
  }));

  const confrontos = ordenarConfrontos((confrontosResp.data ?? []).map((confronto) => ({
    ...confronto,
    lados: [confronto.lado_1_id ?? null, confronto.lado_2_id ?? null],
    vencedor: confronto.vencedor_id ?? null,
    ausente: confronto.ausente_id ?? null
  })));

  return {
    edicao,
    fases: fasesResp.data ?? [],
    lados,
    confrontos
  };
}

export async function carregarContextoRegras(batalhaId) {
  const [regrasResp, fasesResp, temporadasResp] = await Promise.all([
    supabase.from('regras').select('*').eq('batalha_id', batalhaId).maybeSingle(),
    supabase.from('regras_fases').select('chave, fase, pontos').eq('batalha_id', batalhaId),
    supabase
      .from('temporadas')
      .select('id, nome, encerrada_em')
      .eq('batalha_id', batalhaId)
      .order('criado_em', { ascending: false })
  ]);

  const erro = regrasResp.error || fasesResp.error || temporadasResp.error;
  if (erro) return { erro };

  return {
    regras: regrasResp.data,
    fases: fasesResp.data ?? [],
    temporadas: temporadasResp.data ?? []
  };
}

export async function salvarMc({ batalhaId, mcId = null, nome, apelidos = [] }) {
  return supabase.rpc('salvar_mc', {
    p_batalha_id: batalhaId,
    p_mc_id: mcId,
    p_nome: nome,
    p_apelidos: apelidos
  });
}

export async function salvarEdicao({ batalhaId, edicaoId = null, versao = null, payload }) {
  return supabase.rpc('salvar_edicao', {
    p_batalha_id: batalhaId,
    p_edicao_id: edicaoId,
    p_versao: versao,
    p_payload: payload
  });
}

export async function publicarEdicao({ edicaoId, versao }) {
  return supabase.rpc('publicar_edicao', {
    p_edicao_id: edicaoId,
    p_versao: versao
  });
}

export async function excluirEdicao({ edicaoId, confirmacao }) {
  return supabase.rpc('excluir_edicao', {
    p_edicao_id: edicaoId,
    p_confirmacao: confirmacao
  });
}
