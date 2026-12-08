// Geração de chaveamento das edições.
// Módulo puro: sem DOM e sem rede, para poder ser testado no Node.

const NOMES_FASE = Object.freeze([
  'primeira',
  'segunda',
  'terceira',
  'quarta',
  'quinta',
  'sexta',
  'setima',
  'oitava'
]);

function nomeFase(indice) {
  return NOMES_FASE[indice - 1] ?? `fase-${indice}`;
}

export function maiorPotenciaMenorOuIgual(quantidade) {
  if (!Number.isInteger(quantidade) || quantidade < 1) return 0;
  let potencia = 1;
  while (potencia * 2 <= quantidade) potencia *= 2;
  return potencia;
}

export function rotulosDasFases(rodadas) {
  if (!Number.isInteger(rodadas) || rodadas < 1) return [];
  const rotulos = ['final'];
  if (rodadas >= 2) rotulos.unshift('semifinal');
  for (let indice = rodadas - 2; indice >= 1; indice -= 1) {
    rotulos.unshift(nomeFase(indice));
  }
  return rotulos;
}

function sorteioPadrao() {
  if (globalThis.crypto?.getRandomValues) {
    const valores = new Uint32Array(1);
    globalThis.crypto.getRandomValues(valores);
    return valores[0] / 4294967296;
  }
  return Math.random();
}

function misturar(itens, aleatorio) {
  const copia = [...itens];
  for (let indice = copia.length - 1; indice > 0; indice -= 1) {
    const alvo = Math.floor(aleatorio() * (indice + 1));
    [copia[indice], copia[alvo]] = [copia[alvo], copia[indice]];
  }
  return copia;
}

function normalizarLados(lados) {
  if (!Array.isArray(lados)) {
    throw new Error('Informe os lados do chaveamento.');
  }

  const ids = lados.map((lado) => {
    const bruto = typeof lado === 'object' && lado !== null ? lado.id : lado;
    return String(bruto ?? '');
  });

  if (ids.length < 2) {
    throw new Error('O chaveamento precisa de pelo menos 2 lados.');
  }

  if (ids.some((id) => id === '')) {
    throw new Error('Todo lado precisa de um id.');
  }

  if (new Set(ids).size !== ids.length) {
    throw new Error('Há lados repetidos no chaveamento.');
  }

  return ids;
}

/**
 * Monta a pré-fase e a chave principal.
 *
 * - N = quantidade de lados.
 * - P = maior potência de 2 menor ou igual a N.
 * - Pré-fase = N - P confrontos.
 * - Classificados diretos = 2P - N.
 *
 * Retorna as vagas da primeira fase como referências:
 * `{ tipo: 'lado', ref: id }` ou `{ tipo: 'vencedor', ref: idDoConfronto }`.
 */
export function gerarChaveamento(lados, opcoes = {}) {
  const ids = normalizarLados(lados);
  const aleatorio = typeof opcoes.aleatorio === 'function' ? opcoes.aleatorio : sorteioPadrao;
  const embaralhar = opcoes.embaralhar !== false;
  const ordem = embaralhar ? misturar(ids, aleatorio) : [...ids];

  const quantidadeLados = ordem.length;
  const potencia = maiorPotenciaMenorOuIgual(quantidadeLados);
  const quantidadePreFase = quantidadeLados - potencia;
  const quantidadeDiretos = 2 * potencia - quantidadeLados;
  const rodadas = Math.round(Math.log2(potencia));
  const fases = rotulosDasFases(rodadas);

  const preFase = [];
  for (let indice = 0; indice < quantidadePreFase; indice += 1) {
    preFase.push({
      id: `pre-${indice + 1}`,
      fase: 'pre',
      rodada: 0,
      confronto: indice + 1,
      vagas: [ordem[indice * 2], ordem[indice * 2 + 1]],
      proximoId: null
    });
  }

  const classificadosDiretos = ordem.slice(quantidadePreFase * 2);

  const slotsPreFase = preFase.map((confronto) => ({
    tipo: 'vencedor',
    ref: confronto.id
  }));
  const slotsDiretos = classificadosDiretos.map((id) => ({
    tipo: 'lado',
    ref: id
  }));

  const pares = [];
  while (slotsPreFase.length > 0 && slotsDiretos.length > 0) {
    pares.push([slotsPreFase.shift(), slotsDiretos.shift()]);
  }
  while (slotsPreFase.length > 0) {
    pares.push([slotsPreFase.shift(), slotsPreFase.shift()]);
  }
  while (slotsDiretos.length > 0) {
    pares.push([slotsDiretos.shift(), slotsDiretos.shift()]);
  }

  const principal = [];
  let anteriores = [];

  pares.forEach((vagas, indice) => {
    const confronto = {
      id: `p1-${indice + 1}`,
      fase: fases[0],
      rodada: 1,
      confronto: indice + 1,
      vagas,
      proximoId: null
    };

    for (const vaga of vagas) {
      if (vaga.tipo !== 'vencedor') continue;
      const confrontoPre = preFase.find((item) => item.id === vaga.ref);
      if (confrontoPre) confrontoPre.proximoId = confronto.id;
    }

    principal.push(confronto);
    anteriores.push(confronto);
  });

  for (let rodada = 2; rodada <= rodadas; rodada += 1) {
    const atuais = [];

    for (let indice = 0; indice < anteriores.length; indice += 2) {
      const confronto = {
        id: `p${rodada}-${indice / 2 + 1}`,
        fase: fases[rodada - 1],
        rodada,
        confronto: indice / 2 + 1,
        vagas: [
          { tipo: 'vencedor', ref: anteriores[indice].id },
          { tipo: 'vencedor', ref: anteriores[indice + 1].id }
        ],
        proximoId: null
      };

      anteriores[indice].proximoId = confronto.id;
      anteriores[indice + 1].proximoId = confronto.id;
      atuais.push(confronto);
    }

    principal.push(...atuais);
    anteriores = atuais;
  }

  return {
    quantidadeLados,
    potencia,
    rodadas,
    fases,
    preFase,
    classificadosDiretos,
    principal
  };
}
