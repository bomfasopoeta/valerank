// Geração de chaveamento das edições.
// Módulo puro: sem DOM e sem rede, para poder ser testado no Node.
//
// A chave principal é sempre explícita: 8 ou 16 lados.
// O organizador escolhe o formato:
// - direta: os 8/16 lados já estão classificados;
// - pré-fase: mais lados que a chave principal, com N - M confrontos;
// - repescagem: os 8/16 lados incluem os repescados escolhidos pelo organizador.
//
// Chaves de 2 e 4 não existem neste sistema.

const TAMANHOS = Object.freeze([8, 16]);
const FORMATOS = Object.freeze(['direta', 'pre-fase', 'repescagem']);
const FASES_POR_TAMANHO = Object.freeze({
  8: Object.freeze(['primeira', 'semifinal', 'final']),
  16: Object.freeze(['primeira', 'segunda', 'semifinal', 'final'])
});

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
    const sorteado = Number(aleatorio());
    const base = Number.isFinite(sorteado) ? Math.min(1, Math.max(0, sorteado)) : 0;
    const alvo = Math.min(indice, Math.floor(base * (indice + 1)));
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

function normalizarOrdem(ordem, ids) {
  if (ordem == null) return null;
  if (!Array.isArray(ordem)) {
    throw new Error('A ordem precisa ser uma lista de lados.');
  }

  const normalizada = ordem.map((id) => String(id ?? ''));
  if (normalizada.length !== ids.length) {
    throw new Error('A ordem precisa ter todos os lados.');
  }

  if (new Set(normalizada).size !== ids.length) {
    throw new Error('A ordem tem lados repetidos.');
  }

  const permitidos = new Set(ids);
  for (const id of normalizada) {
    if (!permitidos.has(id)) {
      throw new Error(`O lado ${id} não está na lista do chaveamento.`);
    }
  }

  return normalizada;
}

/**
 * Monta a pré-fase e a chave principal.
 *
 * Opções:
 * - tamanhoChave: 8 ou 16 (obrigatório);
 * - formato: "direta", "pre-fase" ou "repescagem" (obrigatório);
 * - ordem: lista opcional com todos os lados, para o organizador escolher
 *   quem entra na pré-fase e quem é classificado direto;
 * - embaralhar: false para manter a ordem informada;
 * - aleatorio: função opcional para o sorteio.
 *
 * Na pré-fase, com N lados e chave de M:
 * - confrontos de pré-fase = N - M;
 * - classificados diretos = 2M - N.
 */
export function gerarChaveamento(lados, opcoes = {}) {
  const ids = normalizarLados(lados);
  const tamanhoChave = Number(opcoes.tamanhoChave);

  if (!TAMANHOS.includes(tamanhoChave)) {
    throw new Error('A chave principal só pode ter 8 ou 16 lados.');
  }

  const formato = opcoes.formato;
  if (!FORMATOS.includes(formato)) {
    throw new Error('Escolha o formato do chaveamento: direta, pré-fase ou repescagem.');
  }

  const quantidadeLados = ids.length;

  if (formato === 'pre-fase') {
    if (quantidadeLados <= tamanhoChave) {
      throw new Error(`A pré-fase precisa de mais de ${tamanhoChave} lados.`);
    }
    if (quantidadeLados > tamanhoChave * 2) {
      throw new Error(`A pré-fase aceita no máximo ${tamanhoChave * 2} lados.`);
    }
  } else if (quantidadeLados !== tamanhoChave) {
    throw new Error(`A chave ${formato} precisa de exatamente ${tamanhoChave} lados.`);
  }

  const ordemInformada = normalizarOrdem(opcoes.ordem, ids);
  const aleatorio = typeof opcoes.aleatorio === 'function' ? opcoes.aleatorio : sorteioPadrao;
  const ordem = ordemInformada
    ?? (opcoes.embaralhar === false ? [...ids] : misturar(ids, aleatorio));

  const quantidadePreFase = formato === 'pre-fase' ? quantidadeLados - tamanhoChave : 0;
  const quantidadeDiretos = formato === 'pre-fase' ? 2 * tamanhoChave - quantidadeLados : 0;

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

  const classificadosDiretos = formato === 'pre-fase'
    ? ordem.slice(quantidadePreFase * 2)
    : [];

  const slotsPreFase = preFase.map((confronto) => ({
    tipo: 'vencedor',
    ref: confronto.id
  }));
  const slotsLado = (formato === 'pre-fase' ? classificadosDiretos : ordem).map((id) => ({
    tipo: 'lado',
    ref: id
  }));

  const pares = [];
  while (slotsPreFase.length > 0 && slotsLado.length > 0) {
    pares.push([slotsPreFase.shift(), slotsLado.shift()]);
  }
  while (slotsPreFase.length > 0) {
    pares.push([slotsPreFase.shift(), slotsPreFase.shift()]);
  }
  while (slotsLado.length > 0) {
    pares.push([slotsLado.shift(), slotsLado.shift()]);
  }

  const fases = FASES_POR_TAMANHO[tamanhoChave];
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

  for (let rodada = 2; rodada <= fases.length; rodada += 1) {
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
    tamanhoChave,
    formato,
    quantidadePreFase,
    quantidadeDiretos,
    fases: [...fases],
    preFase,
    classificadosDiretos,
    principal
  };
}
