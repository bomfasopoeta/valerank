const ROTULOS_PAPEL = {
  pendente: 'Pendente',
  publico: 'Público',
  organizador: 'Organizador',
  admin: 'Administrador'
};

export function rotuloPapel(papel) {
  return ROTULOS_PAPEL[papel] ?? 'Desconhecido';
}

export function normalizarBusca(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function formatarData(valor) {
  if (!valor) return '—';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(data);
}
