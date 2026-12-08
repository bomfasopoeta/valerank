// Motor de pontuação por colocação final.
// Módulo puro: sem DOM e sem rede, para poder ser testado no Node.

import { CRITERIOS_RANKING, ordenarRanking } from './ranking.js';

function numero(valor, padrao = 0) {
  const convertido = Number(valor);
  return Number.isFinite(convertido) ? convertido : padrao;
}

function textoId(valor) {
  return String(valor ?? '');
}

function normalizarLados(lados) {
  if (!Array.isArray(lados) || lados.length < 2) {
    throw new Error('Informe pelo menos 2 lados.');
  }

  const vistos = new Set();

  return lados.map((lado) => {
    const bruto = typeof lado === 'object' && lado !== null ? lado.id : lado;
    const ladoId = textoId(bruto);

    if (!ladoId) throw new Error('Todo lado precisa de um id.');
    if (vistos.has(ladoId)) throw new Error(`O lado ${ladoId} está repetido.`);
    vistos.add(ladoId);

    const integrantesBrutos = Array.isArray(lado?.integrantes) && lado.integrantes.length > 0
      ? lado.integrantes
      : [ladoId];
    const integrantes = integrantesBrutos.map(textoId);

    if (integrantes.some((mc) => !mc)) {
      throw new Error(`Todo integrante do lado ${ladoId} precisa de um id.`);
    }

    if (new Set(integrantes).size !== integrantes.length) {
      throw new Error(`Há integrante repetido no lado ${ladoId}.`);
    }

    return { id: ladoId, integrantes };
  });
}

function normalizarConfrontos(confrontos, ladoPorId) {
  if (!Array.isArray(confrontos)) {
    throw new Error('Informe os confrontos da edição.');
  }

  return confrontos.map((confronto, indice) => {
    const lados = Array.isArray(confronto?.lados) ? confronto.lados.map(textoId) : [];

    if (lados.length < 2) {
      throw new Error(`O confronto ${indice + 1} precisa de pelo menos 2 lados.`);
    }

    if (new Set(lados).size !== lados.length) {
      throw new Error(`O confronto ${indice + 1} tem lado repetido.`);
    }

    for (const ladoId of lados) {
      if (!ladoPorId.has(ladoId)) {
        throw new Error(`O lado ${ladoId} do confronto ${indice + 1} não existe.`);
      }
    }

    const vencedor = textoId(confronto?.vencedor);
    if (!lados.includes(vencedor)) {
      throw new Error(`O vencedor do confronto ${indice + 1} precisa estar entre os lados.`);
    }

    const perdedores = lados.filter((ladoId) => ladoId !== vencedor);
    const ausente = confronto?.ausente == null ? null : textoId(confronto.ausente);

    if (ausente && !perdedores.includes(ausente)) {
      throw new Error(`O ausente do confronto ${indice + 1} precisa ser um dos perdedores.`);
    }

    const rounds = numero(confronto?.rounds, 3);
    if (rounds !== 3 && rounds !== 5) {
      throw new Error(`O confronto ${indice + 1} só pode ter 3 ou 5 rounds.`);
    }

    const wo = Boolean(confronto?.wo);
    if (wo && !ausente) {
      throw new Error(`O confronto ${indice + 1} é WO e precisa dizer quem faltou.`);
    }

    return {
      id: confronto?.id ?? `confronto-${indice + 1}`,
      fase: textoId(confronto?.fase || 'primeira'),
      lados,
      vencedor,
      perdedores,
      placar: confronto?.placar && typeof confronto.placar === 'object' ? confronto.placar : {},
      rounds,
      wo,
      ausente,
      repescagem: Boolean(confronto?.repescagem),
      twolala: confronto?.twolala === true ? true : confronto?.twolala === false ? false : null
    };
  });
}

function ehTwolala(confronto, opcoesWo) {
  if (confronto.rounds !== 3) return false;

  if (confronto.lados.length === 3) {
    return confronto.twolala === true;
  }

  if (confronto.lados.length !== 2) return false;

  if (confronto.wo) {
    return Boolean(opcoesWo.comoTwolala);
  }

  const [primeiro, segundo] = confronto.lados;
  const placarPrimeiro = numero(confronto.placar?.[primeiro], -1);
  const placarSegundo = numero(confronto.placar?.[segundo], -1);

  return (placarPrimeiro === 2 && placarSegundo === 0)
    || (placarSegundo === 2 && placarPrimeiro === 0);
}

function pontosDaFase(fase, pontosPorFase) {
  if (!fase || fase === 'pre') return 0;
  return Math.max(0, numero(pontosPorFase?.[fase], 0));
}

// O mesmo MC pode aparecer em mais de um lado. Vale só a campanha em que ele
// chegou mais longe; em empate de fase, a de melhor pontuação/twolalas.
const PESO_FASE = Object.freeze({
  pre: 0,
  primeira: 1,
  segunda: 2,
  semifinal: 3,
  vice: 4,
  campeao: 5
});

function campanhaMelhor(candidata, atual) {
  const faseCandidata = PESO_FASE[candidata.faseParou] ?? -1;
  const faseAtual = PESO_FASE[atual.faseParou] ?? -1;
  if (faseCandidata !== faseAtual) return faseCandidata > faseAtual;
  if (candidata.pontos !== atual.pontos) return candidata.pontos > atual.pontos;
  if (candidata.twolalas !== atual.twolalas) return candidata.twolalas > atual.twolalas;
  if (candidata.titulos !== atual.titulos) return candidata.titulos > atual.titulos;
  if (candidata.vices !== atual.vices) return candidata.vices > atual.vices;
  return false;
}

/**
 * Calcula pontos, twolalas, títulos, vices e participações de uma edição.
 *
 * Entrada:
 * - lados: [{ id, integrantes: [idDoMC, ...] }]
 * - confrontos: [{ fase, lados, vencedor, placar, rounds, wo, ausente, twolala }]
 * - regras: { pontosPorFase, pontosTwolala, twolalaPreFase, desempate }
 * - edicao: { contaPontos, multiplicador, multiplicadorTwolala, bonus }
 * - wo: { ausentePontos, comoTwolala }
 *
 * A fase do confronto é a fase em que o perdedor parou. A final é especial:
 * o vencedor para como campeão e os perdedores como vices. A pré-fase não vale
 * pontos; os twolalas dela só contam se `twolalaPreFase` for verdadeiro.
 *
 * O mesmo MC pode aparecer em mais de um lado. Nesse caso o ranking conta
 * apenas a campanha em que ele chegou mais longe, sem somar pontos nem
 * twolalas de campanhas diferentes.
 */
export function calcularPontuacao({
  lados = [],
  confrontos = [],
  regras = {},
  edicao = {},
  wo = {}
} = {}) {
  const ladosNormalizados = normalizarLados(lados);
  const ladoPorId = new Map(ladosNormalizados.map((lado) => [lado.id, lado]));
  const confrontosNormalizados = normalizarConfrontos(confrontos, ladoPorId);
  const temWo = confrontosNormalizados.some((confronto) => confronto.wo);

  if (temWo && typeof wo?.ausentePontos !== 'boolean') {
    throw new Error('Diga se o ausente em WO recebe os pontos da fase.');
  }

  const opcoesWo = {
    ausentePontos: Boolean(wo?.ausentePontos),
    comoTwolala: Boolean(wo?.comoTwolala)
  };

  const finais = confrontosNormalizados.filter((confronto) => confronto.fase === 'final');
  if (finais.length > 1) {
    throw new Error('Só pode haver uma final na edição.');
  }

  const resultadoPorLado = new Map();
  for (const lado of ladosNormalizados) {
    resultadoPorLado.set(lado.id, {
      id: lado.id,
      integrantes: lado.integrantes,
      faseParou: null,
      pontosFaseBase: 0,
      pontosFase: 0,
      twolalas: 0,
      pontosTwolalaBase: 0,
      pontosTwolala: 0,
      bonus: 0,
      pontos: 0,
      campeao: false,
      vice: false,
      ausente: false,
      participou: true
    });
  }

  for (const confronto of confrontosNormalizados) {
    const twolala = ehTwolala(confronto, opcoesWo);
    const contaTwolala = confronto.fase === 'pre'
      ? Boolean(regras?.twolalaPreFase) && twolala
      : twolala;

    const vencedor = resultadoPorLado.get(confronto.vencedor);
    if (contaTwolala) vencedor.twolalas += 1;

    for (const perdedorId of confronto.perdedores) {
      const perdedor = resultadoPorLado.get(perdedorId);
      perdedor.faseParou = confronto.fase === 'final' ? 'vice' : confronto.fase;

      if (confronto.fase === 'final') perdedor.vice = true;
      if (confronto.ausente === perdedorId) perdedor.ausente = true;
    }

    if (confronto.fase === 'final') {
      vencedor.campeao = true;
      vencedor.faseParou = 'campeao';
    }
  }

  const contaPontos = edicao?.contaPontos !== false;
  const multiplicador = Math.max(1, numero(edicao?.multiplicador, 1));
  const multiplicadorTwolala = Boolean(edicao?.multiplicadorTwolala);
  const bonus = Math.max(0, numero(edicao?.bonus, 0));
  const pontosTwolalaRegra = Math.max(0, numero(regras?.pontosTwolala, 0));

  for (const lado of resultadoPorLado.values()) {
    const baseFase = lado.ausente && !opcoesWo.ausentePontos
      ? 0
      : pontosDaFase(lado.faseParou, regras?.pontosPorFase);
    const baseTwolala = lado.twolalas * pontosTwolalaRegra;

    lado.pontosFaseBase = baseFase;
    lado.pontosTwolalaBase = baseTwolala;
    lado.bonus = contaPontos ? bonus : 0;

    if (contaPontos) {
      lado.pontosFase = baseFase * multiplicador;
      lado.pontosTwolala = baseTwolala * (multiplicadorTwolala ? multiplicador : 1);
      lado.pontos = lado.pontosFase + lado.pontosTwolala + lado.bonus;
    } else {
      lado.pontosFase = 0;
      lado.pontosTwolala = 0;
      lado.pontos = 0;
    }
  }

  const melhorPorMc = new Map();

  for (const lado of resultadoPorLado.values()) {
    for (const mcId of lado.integrantes) {
      const campanha = {
        mcId,
        ladoId: lado.id,
        pontos: lado.pontos,
        twolalas: lado.twolalas,
        titulos: lado.campeao ? 1 : 0,
        vices: lado.vice ? 1 : 0,
        participacoes: 1,
        faseParou: lado.faseParou,
        pontosFase: lado.pontosFase,
        pontosTwolala: lado.pontosTwolala,
        bonus: lado.bonus
      };

      const atual = melhorPorMc.get(mcId);
      if (!atual || campanhaMelhor(campanha, atual)) {
        melhorPorMc.set(mcId, campanha);
      }
    }
  }

  const mcs = [...melhorPorMc.values()];

  const criterios = Array.isArray(regras?.desempate) && regras.desempate.length > 0
    ? regras.desempate
    : CRITERIOS_RANKING;

  return {
    lados: [...resultadoPorLado.values()],
    mcs,
    ranking: ordenarRanking(mcs, criterios),
    campeaoId: finais[0]?.vencedor ?? null
  };
}
