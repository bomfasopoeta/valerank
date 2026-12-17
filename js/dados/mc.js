import { supabase } from '../supabase.js';

export async function salvarMinhaCidade(cidade) {
  return supabase.rpc('salvar_minha_cidade', { p_cidade: String(cidade ?? '') });
}

export async function listarBatalhasDoMcPublico(mcId) {
  return supabase.rpc('listar_batalhas_do_mc_publico', {
    p_mc_id: String(mcId ?? '')
  });
}

export async function buscarMcsPublicos(termo) {
  return supabase.rpc('buscar_mcs_publicos', {
    p_termo: String(termo ?? '')
  });
}

export async function buscarMcsCadastrados(termo) {
  return supabase.rpc('buscar_mcs_cadastrados', { p_termo: String(termo ?? '') });
}

export async function vincularMcNaBatalha(batalhaId, usuarioId) {
  return supabase.rpc('vincular_mc_na_batalha', {
    p_batalha_id: batalhaId,
    p_usuario_id: usuarioId
  });
}

export async function listarMcsDaBatalha(batalhaId) {
  return supabase.rpc('listar_mcs_da_batalha', {
    p_batalha_id: batalhaId
  });
}

export async function desvincularMcDaBatalha(mcId) {
  return supabase.rpc('desvincular_mc_da_batalha', {
    p_mc_id: mcId
  });
}

export async function unirMcsDaBatalha(principalId, duplicadoId) {
  return supabase.rpc('unir_mcs_da_batalha', {
    p_principal_id: principalId,
    p_duplicado_id: duplicadoId
  });
}

export async function listarAjustesMcDaBatalha(batalhaId) {
  return supabase.rpc('listar_ajustes_mc_batalha', {
    p_batalha_id: batalhaId
  });
}

export async function criarAjusteMc({ temporadaId, mcId, tipo, valor, motivo }) {
  return supabase.rpc('criar_ajuste_mc', {
    p_temporada_id: temporadaId,
    p_mc_id: mcId,
    p_tipo: tipo,
    p_valor: valor,
    p_motivo: motivo
  });
}

export async function editarAjusteMc({ ajusteId, tipo, valor, motivo }) {
  return supabase.rpc('editar_ajuste_mc', {
    p_ajuste_id: ajusteId,
    p_tipo: tipo,
    p_valor: valor,
    p_motivo: motivo
  });
}

export async function excluirAjusteMc(ajusteId) {
  return supabase.rpc('excluir_ajuste_mc', {
    p_ajuste_id: ajusteId
  });
}

export async function carregarCidadesMcs(batalhaId) {
  const { data, error } = await supabase.rpc('cidades_mcs_da_batalha', {
    p_batalha_id: batalhaId
  });

  if (error) return { erro: error, cidades: new Map() };

  return {
    erro: null,
    cidades: new Map((data ?? []).map((linha) => [linha.mc_id, linha.cidade]))
  };
}

export async function listarTitulosDoMc() {
  return supabase.rpc('listar_titulos_do_mc');
}

export async function salvarDestaquesMc(edicoes = [], titulos = []) {
  return supabase.rpc('salvar_destaques_mc', {
    p_edicoes: Array.isArray(edicoes) ? edicoes : [],
    p_titulos: Array.isArray(titulos) ? titulos : []
  });
}

export async function listarDestaquesDoMcPublico(mcId) {
  return supabase.rpc('listar_destaques_do_mc_publico', {
    p_mc_id: String(mcId ?? '')
  });
}
