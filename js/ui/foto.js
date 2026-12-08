import { caminhoFoto, extensaoFoto } from '../core/batalhas.js';
import { supabase } from '../supabase.js';

function nomeArquivo(arquivo) {
  const id = globalThis.crypto?.randomUUID?.()
    ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${id}.${extensaoFoto(arquivo)}`;
}

export async function enviarFotoBatalha(batalhaId, arquivo) {
  const path = caminhoFoto(batalhaId, nomeArquivo(arquivo));

  const { error: erroUpload } = await supabase
    .storage
    .from('batalhas')
    .upload(path, arquivo, {
      cacheControl: '3600',
      contentType: arquivo.type,
      upsert: false
    });

  if (erroUpload) throw erroUpload;

  const { error: erroDefinir } = await supabase.rpc('definir_foto', {
    p_batalha_id: batalhaId,
    p_path: path
  });

  if (erroDefinir) {
    await supabase.storage.from('batalhas').remove([path]);
    throw erroDefinir;
  }

  return path;
}

export async function removerFotoBatalha(batalhaId, path) {
  const { error } = await supabase.rpc('definir_foto', {
    p_batalha_id: batalhaId,
    p_path: null
  });

  if (error) throw error;

  if (path) {
    const { error: erroRemover } = await supabase.storage
      .from('batalhas')
      .remove([path]);
    if (erroRemover) {
      console.warn('[ValeRANK] Foto desvinculada, mas o arquivo não foi apagado.', erroRemover);
    }
  }
}
