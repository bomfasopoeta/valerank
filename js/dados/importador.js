import { supabase } from '../supabase.js';

export async function listarImportacoesDaBatalha(batalhaId) {
  return supabase.rpc('listar_importacoes_batalha', {
    p_batalha_id: batalhaId
  });
}

export async function importarHistorico(batalhaId, dados) {
  return supabase.rpc('importar_historico', {
    p_batalha_id: batalhaId,
    p_dados: dados
  });
}

export async function desfazerImportacao(importacaoId) {
  return supabase.rpc('desfazer_importacao', {
    p_importacao_id: importacaoId
  });
}

export async function carregarHistoricoPublico(batalhaId) {
  return supabase.rpc('listar_historico_publico', {
    p_batalha_id: batalhaId
  });
}
