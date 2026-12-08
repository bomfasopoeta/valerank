// Ordenação e posições do ranking.
// Módulo puro: sem DOM e sem rede, para poder ser testado no Node.

export const CRITERIOS_RANKING = Object.freeze([
  'pontos',
  'twolalas',
  'titulos',
  'vices',
  'participacoes'
]);

function valorNumerico(valor) {
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : 0;
}

function normalizarCriterios(criterios) {
  const lista = Array.isArray(criterios) ? criterios : [];
  const validos = lista.filter((criterio) => CRITERIOS_RANKING.includes(criterio));
  return validos.length > 0 ? validos : [...CRITERIOS_RANKING];
}

/**
 * Ordena os MCs pelos critérios, do maior para o menor.
 * Empate em todos os critérios divide a posição: 1º, 2º, 3º, 3º, 5º.
 */
export function ordenarRanking(mcs = [], criterios = CRITERIOS_RANKING) {
  const ordem = normalizarCriterios(criterios);
  const lista = (Array.isArray(mcs) ? mcs : []).map((mc) => ({ ...mc }));

  lista.sort((a, b) => {
    for (const criterio of ordem) {
      const diferenca = valorNumerico(b[criterio]) - valorNumerico(a[criterio]);
      if (diferenca !== 0) return diferenca;
    }
    return String(a.mcId ?? '').localeCompare(String(b.mcId ?? ''), 'pt-BR');
  });

  let posicao = 0;
  let anterior = null;

  return lista.map((mc, indice) => {
    const empatado = anterior
      ? ordem.every((criterio) => valorNumerico(anterior[criterio]) === valorNumerico(mc[criterio]))
      : false;

    if (!empatado) posicao = indice + 1;
    anterior = mc;

    return { ...mc, posicao };
  });
}
