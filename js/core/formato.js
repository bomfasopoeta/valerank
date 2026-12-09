const ROTULOS_PAPEL = {
  pendente: 'Pendente',
  publico: 'Público',
  organizador: 'Organizador',
  admin: 'Administrador',
  mc_pendente: 'MC pendente',
  mc: 'MC'
};

export function rotuloPapel(papel) {
  return ROTULOS_PAPEL[papel] ?? 'Desconhecido';
}

export function rotuloTipoConta(tipo) {
  if (tipo === 'mc') return 'MC';
  if (tipo === 'publico') return 'Público';
  return 'Organizador';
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

// Datas sem hora (colunas `date` do banco) vêm como AAAA-MM-DD.
// Interpretar com `new Date` usaria UTC e poderia voltar um dia no Brasil.
export function formatarDataSimples(valor) {
  if (!valor) return '—';
  const partes = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!partes) return formatarData(valor);
  return `${partes[3]}/${partes[2]}/${partes[1]}`;
}
