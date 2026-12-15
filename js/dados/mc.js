import { supabase } from '../supabase.js';

export async function salvarMinhaCidade(cidade) {
  return supabase.rpc('salvar_minha_cidade', { p_cidade: String(cidade ?? '') });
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
