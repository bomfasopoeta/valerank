import { supabase } from '../supabase.js';

export async function carregarBatalhaComStatus(id) {
  const [batalhaResp, statusResp] = await Promise.all([
    supabase.from('batalhas').select('*').eq('id', id).maybeSingle(),
    supabase.rpc('status_batalha', { p_batalha_id: id })
  ]);

  if (statusResp.error) return { erro: statusResp.error };
  if (batalhaResp.error) return { erro: batalhaResp.error };
  if (!batalhaResp.data) {
    return { erro: { message: 'Batalha não encontrada.', status: 404 } };
  }

  return {
    batalha: batalhaResp.data,
    status: statusResp.data?.[0] ?? null
  };
}
