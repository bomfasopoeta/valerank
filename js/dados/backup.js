import { supabase } from '../supabase.js';

export function exportarBatalha(batalhaId) {
  return supabase.rpc('exportar_batalha', {
    p_batalha_id: batalhaId
  });
}

export function exportarTudo() {
  return supabase.rpc('exportar_tudo');
}

export function previaRestauracao(backup) {
  return supabase.rpc('previa_restauracao_backup', {
    p_backup: backup
  });
}

export function restaurarBackup(backup, confirmacao) {
  return supabase.rpc('restaurar_backup', {
    p_backup: backup,
    p_confirmacao: confirmacao
  });
}

/**
 * Baixa o JSON como arquivo. Devolve o tamanho em bytes.
 */
export function baixarJson(dados, nomeArquivo) {
  const texto = JSON.stringify(dados, null, 2);
  const blob = new Blob([texto], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  link.rel = 'noopener';
  link.hidden = true;

  document.body.append(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return blob.size;
}
