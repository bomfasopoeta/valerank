import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularPontuacao } from '../js/core/pontuacao.js';
import { ordenarRanking } from '../js/core/ranking.js';

const LADOS_8 = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((id) => ({
  id,
  integrantes: [id]
}));

const REGRAS_8 = {
  pontosPorFase: {
    primeira: 1,
    semifinal: 2,
    vice: 3,
    campeao: 5
  },
  pontosTwolala: 1,
  twolalaPreFase: false,
  desempate: ['pontos', 'twolalas', 'titulos', 'vices', 'participacoes']
};

const CONFRONTOS_8 = [
  { id: 'q1', fase: 'primeira', lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 0 }, rounds: 3 },
  { id: 'q2', fase: 'primeira', lados: ['C', 'D'], vencedor: 'C', placar: { C: 2, D: 1 }, rounds: 3 },
  { id: 'q3', fase: 'primeira', lados: ['E', 'F'], vencedor: 'E', placar: { E: 2, F: 0 }, rounds: 3 },
  { id: 'q4', fase: 'primeira', lados: ['G', 'H'], vencedor: 'H', wo: true, ausente: 'G', rounds: 3 },
  { id: 's1', fase: 'semifinal', lados: ['A', 'C'], vencedor: 'A', placar: { A: 2, C: 1 }, rounds: 3 },
  { id: 's2', fase: 'semifinal', lados: ['E', 'H'], vencedor: 'E', placar: { E: 2, H: 0 }, rounds: 3 },
  { id: 'f1', fase: 'final', lados: ['A', 'E'], vencedor: 'A', placar: { A: 2, E: 0 }, rounds: 3 }
];

function porLado(resultado) {
  return Object.fromEntries(resultado.lados.map((lado) => [lado.id, lado]));
}

function porMc(resultado) {
  return Object.fromEntries(resultado.ranking.map((mc) => [mc.mcId, mc]));
}

test('caso da seção 7.3: colocação final com twolalas e WO', () => {
  const resultado = calcularPontuacao({
    lados: LADOS_8,
    confrontos: CONFRONTOS_8,
    regras: REGRAS_8,
    wo: { ausentePontos: false }
  });

  const lados = porLado(resultado);
  assert.equal(lados.A.pontos, 7);
  assert.equal(lados.E.pontos, 5);
  assert.equal(lados.C.pontos, 2);
  assert.equal(lados.H.pontos, 2);
  assert.equal(lados.B.pontos, 1);
  assert.equal(lados.D.pontos, 1);
  assert.equal(lados.F.pontos, 1);
  assert.equal(lados.G.pontos, 0);

  assert.equal(lados.A.twolalas, 2);
  assert.equal(lados.E.twolalas, 2);
  assert.equal(lados.C.twolalas, 0);
  assert.equal(lados.H.twolalas, 0);
  assert.equal(lados.G.twolalas, 0);

  assert.equal(lados.A.campeao, true);
  assert.equal(lados.A.faseParou, 'campeao');
  assert.equal(lados.E.vice, true);
  assert.equal(lados.E.faseParou, 'vice');
  assert.equal(lados.C.faseParou, 'semifinal');
  assert.equal(lados.B.faseParou, 'primeira');
  assert.equal(lados.G.faseParou, 'primeira');
  assert.equal(lados.G.ausente, true);
  assert.equal(resultado.campeaoId, 'A');

  const ranking = porMc(resultado);
  assert.equal(ranking.A.posicao, 1);
  assert.equal(ranking.E.posicao, 2);
  assert.equal(ranking.C.posicao, 3);
  assert.equal(ranking.H.posicao, 3);
  assert.equal(ranking.B.posicao, 5);
  assert.equal(ranking.D.posicao, 5);
  assert.equal(ranking.F.posicao, 5);
  assert.equal(ranking.G.posicao, 8);

  assert.equal(ranking.A.titulos, 1);
  assert.equal(ranking.E.vices, 1);
  assert.equal(ranking.A.participacoes, 1);
});

test('2x0 em 5 rounds não é twolala', () => {
  const resultado = calcularPontuacao({
    lados: [{ id: 'A' }, { id: 'B' }],
    confrontos: [
      { fase: 'final', lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 0 }, rounds: 5 }
    ],
    regras: {
      pontosPorFase: { vice: 3, campeao: 5 },
      pontosTwolala: 1,
      desempate: ['pontos', 'twolalas']
    }
  });

  const lados = porLado(resultado);
  assert.equal(lados.A.pontos, 5);
  assert.equal(lados.A.twolalas, 0);
  assert.equal(lados.B.pontos, 3);
  assert.equal(lados.B.vice, true);
});

test('edição em dobro multiplica os pontos e, se quiser, o twolala', () => {
  const semTwolalaMultiplicado = calcularPontuacao({
    lados: LADOS_8,
    confrontos: CONFRONTOS_8,
    regras: REGRAS_8,
    edicao: { multiplicador: 2 },
    wo: { ausentePontos: false }
  });

  assert.equal(porLado(semTwolalaMultiplicado).A.pontos, 12);
  assert.equal(porLado(semTwolalaMultiplicado).E.pontos, 8);

  const comTwolalaMultiplicado = calcularPontuacao({
    lados: LADOS_8,
    confrontos: CONFRONTOS_8,
    regras: REGRAS_8,
    edicao: { multiplicador: 2, multiplicadorTwolala: true },
    wo: { ausentePontos: false }
  });

  assert.equal(porLado(comTwolalaMultiplicado).A.pontos, 14);
  assert.equal(porLado(comTwolalaMultiplicado).E.pontos, 10);
});

test('bônus de edição especial soma uma vez por MC participante', () => {
  const resultado = calcularPontuacao({
    lados: [
      { id: 'A', integrantes: ['mc1', 'mc2'] },
      { id: 'B', integrantes: ['mc3'] }
    ],
    confrontos: [
      { fase: 'final', lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 0 }, rounds: 3 }
    ],
    regras: {
      pontosPorFase: { vice: 3, campeao: 5 },
      pontosTwolala: 1,
      desempate: ['pontos', 'twolalas', 'titulos', 'vices']
    },
    edicao: { bonus: 2 }
  });

  const ranking = porMc(resultado);
  assert.equal(ranking.mc1.pontos, 8);
  assert.equal(ranking.mc2.pontos, 8);
  assert.equal(ranking.mc3.pontos, 5);
  assert.equal(ranking.mc1.bonus, 2);
  assert.equal(ranking.mc3.bonus, 2);
});

test('fase "segunda" usa o valor da chave de 16', () => {
  const resultado = calcularPontuacao({
    lados: [{ id: 'A' }, { id: 'B' }],
    confrontos: [
      { fase: 'segunda', lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 1 }, rounds: 3 }
    ],
    regras: {
      pontosPorFase: { primeira: 1, segunda: 2, semifinal: 3, vice: 4, campeao: 6 },
      pontosTwolala: 1,
      desempate: ['pontos']
    }
  });

  assert.equal(porLado(resultado).B.pontos, 2);
  assert.equal(porLado(resultado).B.faseParou, 'segunda');
});

test('edição somente registro não soma pontos, mas mantém twolalas, título e participação', () => {
  const resultado = calcularPontuacao({
    lados: LADOS_8,
    confrontos: CONFRONTOS_8,
    regras: REGRAS_8,
    edicao: { contaPontos: false },
    wo: { ausentePontos: false }
  });

  const a = porLado(resultado).A;
  assert.equal(a.pontos, 0);
  assert.equal(a.pontosFase, 0);
  assert.equal(a.pontosTwolala, 0);
  assert.equal(a.twolalas, 2);
  assert.equal(a.campeao, true);

  const ranking = porMc(resultado);
  assert.equal(ranking.A.titulos, 1);
  assert.equal(ranking.A.twolalas, 2);
  assert.equal(ranking.A.participacoes, 1);
});

test('pré-fase não vale pontos e o twolala só conta quando liberado', () => {
  const lados = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'].map((id) => ({ id }));
  const confrontos = [
    { fase: 'pre', lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 0 }, rounds: 3 },
    { fase: 'pre', lados: ['C', 'D'], vencedor: 'C', placar: { C: 2, D: 0 }, rounds: 3 },
    { fase: 'pre', lados: ['E', 'F'], vencedor: 'E', placar: { E: 2, F: 0 }, rounds: 3 }
  ];

  const semTwolala = calcularPontuacao({
    lados,
    confrontos,
    regras: { ...REGRAS_8, twolalaPreFase: false }
  });
  assert.equal(porLado(semTwolala).A.twolalas, 0);
  assert.equal(porLado(semTwolala).A.pontos, 0);
  assert.equal(porLado(semTwolala).B.pontos, 0);

  const comTwolala = calcularPontuacao({
    lados,
    confrontos,
    regras: { ...REGRAS_8, twolalaPreFase: true }
  });
  assert.equal(porLado(comTwolala).A.twolalas, 1);
  assert.equal(porLado(comTwolala).A.pontos, 1);
  assert.equal(porLado(comTwolala).C.pontos, 1);
  assert.equal(porLado(comTwolala).E.pontos, 1);
  assert.equal(porLado(comTwolala).B.pontos, 0);
});

test('ausente em WO só pontua se a edição permitir', () => {
  const resultado = calcularPontuacao({
    lados: LADOS_8,
    confrontos: CONFRONTOS_8,
    regras: REGRAS_8,
    wo: { ausentePontos: true }
  });

  assert.equal(porLado(resultado).G.pontos, 1);
  assert.equal(porMc(resultado).G.posicao, 5);
});

test('WO como twolala soma o twolala do vencedor', () => {
  const resultado = calcularPontuacao({
    lados: LADOS_8,
    confrontos: CONFRONTOS_8,
    regras: REGRAS_8,
    wo: { ausentePontos: false, comoTwolala: true }
  });

  const h = porLado(resultado).H;
  assert.equal(h.twolalas, 1);
  assert.equal(h.pontos, 3);
});

test('confronto de 3 lados: dois vices e twolala manual', () => {
  const resultado = calcularPontuacao({
    lados: [{ id: 'A' }, { id: 'B' }, { id: 'C' }],
    confrontos: [
      {
        fase: 'final',
        lados: ['A', 'B', 'C'],
        vencedor: 'A',
        placar: { A: 2, B: 0, C: 1 },
        rounds: 3,
        twolala: true
      }
    ],
    regras: {
      pontosPorFase: { vice: 3, campeao: 5 },
      pontosTwolala: 1,
      desempate: ['pontos', 'twolalas', 'vices']
    }
  });

  const lados = porLado(resultado);
  assert.equal(lados.A.pontos, 6);
  assert.equal(lados.A.twolalas, 1);
  assert.equal(lados.B.pontos, 3);
  assert.equal(lados.B.vice, true);
  assert.equal(lados.C.pontos, 3);
  assert.equal(lados.C.vice, true);

  const ranking = porMc(resultado);
  assert.equal(ranking.A.posicao, 1);
  assert.equal(ranking.B.posicao, 2);
  assert.equal(ranking.C.posicao, 2);
});

test('dupla e trio recebem pontos, twolala e título cheios', () => {
  const resultado = calcularPontuacao({
    lados: [
      { id: 'A', integrantes: ['mc1', 'mc2'] },
      { id: 'B', integrantes: ['mc3'] }
    ],
    confrontos: [
      { fase: 'final', lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 0 }, rounds: 3 }
    ],
    regras: {
      pontosPorFase: { vice: 3, campeao: 5 },
      pontosTwolala: 1,
      desempate: ['pontos', 'twolalas', 'titulos', 'vices']
    }
  });

  const ranking = porMc(resultado);
  assert.equal(ranking.mc1.pontos, 6);
  assert.equal(ranking.mc2.pontos, 6);
  assert.equal(ranking.mc1.twolalas, 1);
  assert.equal(ranking.mc2.twolalas, 1);
  assert.equal(ranking.mc1.titulos, 1);
  assert.equal(ranking.mc2.titulos, 1);
  assert.equal(ranking.mc3.pontos, 3);
  assert.equal(ranking.mc3.vices, 1);
  assert.equal(ranking.mc1.posicao, 1);
  assert.equal(ranking.mc2.posicao, 1);
  assert.equal(ranking.mc3.posicao, 3);
});

test('desempate usa a ordem configurada e divide posição no empate', () => {
  const mcs = [
    { mcId: 'X', pontos: 5, twolalas: 1, titulos: 0, vices: 0, participacoes: 1 },
    { mcId: 'Y', pontos: 5, twolalas: 2, titulos: 0, vices: 0, participacoes: 1 },
    { mcId: 'Z', pontos: 4, twolalas: 9, titulos: 0, vices: 0, participacoes: 1 }
  ];

  const porPontos = ordenarRanking(mcs, ['pontos', 'twolalas']);
  assert.deepEqual(porPontos.map((mc) => mc.mcId), ['Y', 'X', 'Z']);
  assert.deepEqual(porPontos.map((mc) => mc.posicao), [1, 2, 3]);

  const porTwolala = ordenarRanking(mcs, ['twolalas', 'pontos']);
  assert.deepEqual(porTwolala.map((mc) => mc.mcId), ['Z', 'Y', 'X']);
  assert.deepEqual(porTwolala.map((mc) => mc.posicao), [1, 2, 3]);

  const empatados = ordenarRanking([
    { mcId: 'A', pontos: 5, twolalas: 1, titulos: 0, vices: 0, participacoes: 1 },
    { mcId: 'B', pontos: 5, twolalas: 1, titulos: 0, vices: 0, participacoes: 1 },
    { mcId: 'C', pontos: 4, twolalas: 9, titulos: 0, vices: 0, participacoes: 1 }
  ], ['pontos', 'twolalas']);
  assert.deepEqual(empatados.map((mc) => mc.posicao), [1, 1, 3]);
});

test('repescagem: o perdedor volta, vence e segue na chave', () => {
  const lados = ['A', 'B', 'C', 'D', 'E', 'F'].map((id) => ({ id, integrantes: [id] }));
  const resultado = calcularPontuacao({
    lados,
    confrontos: [
      { fase: 'primeira', lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 0 }, rounds: 3 },
      { fase: 'primeira', lados: ['C', 'D'], vencedor: 'C', placar: { C: 2, D: 1 }, rounds: 3 },
      { fase: 'primeira', lados: ['E', 'F'], vencedor: 'E', placar: { E: 2, F: 0 }, rounds: 3 },
      { fase: 'primeira', lados: ['B', 'D'], vencedor: 'B', placar: { B: 2, D: 0 }, rounds: 3, repescagem: true },
      { fase: 'semifinal', lados: ['A', 'C'], vencedor: 'A', placar: { A: 2, C: 1 }, rounds: 3 },
      { fase: 'semifinal', lados: ['E', 'B'], vencedor: 'E', placar: { E: 2, B: 1 }, rounds: 3 },
      { fase: 'final', lados: ['A', 'E'], vencedor: 'A', placar: { A: 2, E: 0 }, rounds: 3 }
    ],
    regras: {
      pontosPorFase: { primeira: 1, semifinal: 2, vice: 3, campeao: 5 },
      pontosTwolala: 1,
      desempate: ['pontos', 'twolalas', 'titulos', 'vices']
    }
  });

  const ladosResultado = porLado(resultado);
  assert.equal(ladosResultado.A.pontos, 7);
  assert.equal(ladosResultado.A.campeao, true);
  assert.equal(ladosResultado.E.pontos, 4);
  assert.equal(ladosResultado.E.vice, true);
  assert.equal(ladosResultado.C.pontos, 2);
  assert.equal(ladosResultado.C.faseParou, 'semifinal');
  assert.equal(ladosResultado.B.pontos, 3);
  assert.equal(ladosResultado.B.twolalas, 1);
  assert.equal(ladosResultado.B.faseParou, 'semifinal');
  assert.equal(ladosResultado.D.pontos, 1);
  assert.equal(ladosResultado.D.faseParou, 'primeira');
  assert.equal(ladosResultado.F.pontos, 1);
  assert.equal(ladosResultado.F.faseParou, 'primeira');
});

test('repescado que vence a repescagem e o título pontua como campeão', () => {
  const lados = ['A', 'B', 'C', 'D', 'E', 'F'].map((id) => ({ id, integrantes: [id] }));
  const resultado = calcularPontuacao({
    lados,
    confrontos: [
      { fase: 'primeira', lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 1 }, rounds: 3 },
      { fase: 'primeira', lados: ['C', 'D'], vencedor: 'C', placar: { C: 2, D: 1 }, rounds: 3 },
      { fase: 'primeira', lados: ['E', 'F'], vencedor: 'E', placar: { E: 2, F: 1 }, rounds: 3 },
      { fase: 'primeira', lados: ['B', 'D'], vencedor: 'B', placar: { B: 2, D: 1 }, rounds: 3, repescagem: true },
      { fase: 'semifinal', lados: ['A', 'C'], vencedor: 'C', placar: { C: 2, A: 1 }, rounds: 3 },
      { fase: 'semifinal', lados: ['E', 'B'], vencedor: 'B', placar: { B: 2, E: 1 }, rounds: 3 },
      { fase: 'final', lados: ['C', 'B'], vencedor: 'B', placar: { B: 2, C: 1 }, rounds: 3 }
    ],
    regras: {
      pontosPorFase: { primeira: 1, semifinal: 2, vice: 3, campeao: 5 },
      pontosTwolala: 1,
      desempate: ['pontos', 'titulos']
    }
  });

  const ladosResultado = porLado(resultado);
  assert.equal(ladosResultado.B.pontos, 5);
  assert.equal(ladosResultado.B.campeao, true);
  assert.equal(ladosResultado.B.faseParou, 'campeao');
  assert.equal(ladosResultado.B.twolalas, 0);
  assert.equal(ladosResultado.C.pontos, 3);
  assert.equal(ladosResultado.C.vice, true);
  assert.equal(resultado.campeaoId, 'B');
});

test('recusa dados inválidos', () => {
  assert.throws(
    () => calcularPontuacao({ lados: [{ id: 'A' }] }),
    /pelo menos 2 lados/
  );

  assert.throws(
    () => calcularPontuacao({
      lados: [{ id: 'A' }, { id: 'B' }],
      confrontos: [{ fase: 'final', lados: ['A', 'B'], vencedor: 'C', rounds: 3 }]
    }),
    /vencedor/
  );

  assert.throws(
    () => calcularPontuacao({
      lados: [{ id: 'A' }, { id: 'B' }],
      confrontos: [
        { fase: 'final', lados: ['A', 'B'], vencedor: 'A', rounds: 4 }
      ]
    }),
    /3 ou 5 rounds/
  );

  assert.throws(
    () => calcularPontuacao({
      lados: [{ id: 'A' }, { id: 'B' }],
      confrontos: [
        { fase: 'final', lados: ['A', 'B'], vencedor: 'A', rounds: 3, wo: true }
      ]
    }),
    /quem faltou/
  );

  assert.throws(
    () => calcularPontuacao({
      lados: [{ id: 'A' }, { id: 'B' }],
      confrontos: [
        { fase: 'final', lados: ['A', 'B'], vencedor: 'A', rounds: 3, wo: true, ausente: 'B' }
      ]
    }),
    /ausente em WO/
  );
});

test('mesmo MC em dois lados conta só a campanha que chegou mais longe', () => {
  const resultado = calcularPontuacao({
    lados: [
      { id: 'A', integrantes: ['mc1'] },
      { id: 'B', integrantes: ['mc1'] },
      { id: 'C', integrantes: ['mc2'] },
      { id: 'D', integrantes: ['mc3'] }
    ],
    confrontos: [
      { fase: 'primeira', lados: ['A', 'C'], vencedor: 'A', placar: { A: 2, C: 0 }, rounds: 3 },
      { fase: 'primeira', lados: ['B', 'D'], vencedor: 'D', placar: { D: 2, B: 0 }, rounds: 3 },
      { fase: 'final', lados: ['A', 'D'], vencedor: 'A', placar: { A: 2, D: 0 }, rounds: 3 }
    ],
    regras: {
      pontosPorFase: { primeira: 1, vice: 3, campeao: 5 },
      pontosTwolala: 1,
      desempate: ['pontos', 'twolalas', 'titulos', 'vices', 'participacoes']
    }
  });

  const doMc1 = resultado.ranking.filter((linha) => linha.mcId === 'mc1');
  assert.equal(doMc1.length, 1);
  assert.equal(doMc1[0].pontos, 7);
  assert.equal(doMc1[0].twolalas, 2);
  assert.equal(doMc1[0].titulos, 1);
  assert.equal(doMc1[0].participacoes, 1);
  assert.equal(doMc1[0].faseParou, 'campeao');
});

test('mesmo MC perdendo duas vezes na primeira fase conta um ponto só', () => {
  const resultado = calcularPontuacao({
    lados: [
      { id: 'A', integrantes: ['mc1'] },
      { id: 'B', integrantes: ['mc1'] },
      { id: 'C', integrantes: ['mc2'] },
      { id: 'D', integrantes: ['mc3'] }
    ],
    confrontos: [
      { fase: 'primeira', lados: ['A', 'C'], vencedor: 'C', placar: { C: 2, A: 0 }, rounds: 3 },
      { fase: 'primeira', lados: ['B', 'D'], vencedor: 'D', placar: { D: 2, B: 0 }, rounds: 3 },
      { fase: 'final', lados: ['C', 'D'], vencedor: 'C', placar: { C: 2, D: 0 }, rounds: 3 }
    ],
    regras: {
      pontosPorFase: { primeira: 1, vice: 3, campeao: 5 },
      pontosTwolala: 1,
      desempate: ['pontos', 'twolalas', 'titulos', 'vices', 'participacoes']
    }
  });

  const doMc1 = resultado.ranking.filter((linha) => linha.mcId === 'mc1');
  assert.equal(doMc1.length, 1);
  assert.equal(doMc1[0].pontos, 1);
  assert.equal(doMc1[0].twolalas, 0);
  assert.equal(doMc1[0].participacoes, 1);
  assert.equal(doMc1[0].faseParou, 'primeira');
});
