import test from 'node:test';
import assert from 'node:assert/strict';
import {
  anotarEstrutura,
  ehTwolalaConfronto,
  fasesDaChave,
  gerarConfrontosDaChave,
  limitesLadosChave,
  listarPerdedoresDisponiveis,
  montarChaveamento,
  montarEntradaPontuacao,
  montarEstruturaChave,
  montarSnapshotRegras,
  pendenciasSnapshot,
  preencherRepescagemDaEdicao,
  resultadoDoConfronto,
  resumoPublicacao,
  sincronizarVencedores,
  sugerirNumeroEdicao,
  totalLadosEsperado,
  validarEdicao,
  validarLadosRepetidos,
  validarParticipantes,
  validarRepescagem,
  validarTotalDeMcs,
  validarVencedoresDaPreFase
} from '../js/core/edicao.js';

function lados(quantidade) {
  return Array.from({ length: quantidade }, (_, indice) => ({
    id: `L${indice + 1}`,
    nome: `Lado ${indice + 1}`,
    integrantes: [`mc${indice + 1}`]
  }));
}

const EDICAO_OK = {
  numero: 1,
  data: '2026-12-08',
  temporada_id: 'temp-1',
  tamanho_lado: 1,
  lados_por_confronto: 2,
  rounds: 3,
  tamanho_chave: 8,
  formato_chave: 'direta',
  conta_pontos: true,
  especial: false,
  wo_ausente_pontua: null,
  wo_como_twolala: false
};

test('sugere o próximo número da edição', () => {
  assert.equal(sugerirNumeroEdicao([]), 1);
  assert.equal(sugerirNumeroEdicao([{ numero: 1 }, { numero: 3 }, { numero: 2 }]), 4);
  assert.equal(sugerirNumeroEdicao([{ numero: 'x' }, { numero: 7 }]), 8);
});

test('valida o cabeçalho da edição', () => {
  assert.deepEqual(validarEdicao(EDICAO_OK), {});

  const erros = validarEdicao({});
  assert.ok(erros.numero);
  assert.ok(erros.data);
  assert.ok(erros.temporada_id);
  assert.ok(erros.tamanho_lado);
  assert.ok(erros.lados_por_confronto);
  assert.ok(erros.rounds);
  assert.ok(erros.tamanho_chave);
  assert.ok(erros.formato_chave);
  assert.ok(erros.conta_pontos);

  assert.ok(validarEdicao({ ...EDICAO_OK, data: '2026-13-01' }).data);
  assert.ok(validarEdicao({ ...EDICAO_OK, numero: 0 }).numero);
  assert.ok(validarEdicao({ ...EDICAO_OK, tamanho_chave: 4 }).tamanho_chave);
});

test('valida edição especial com multiplicador ou bônus', () => {
  const multiplicador = {
    ...EDICAO_OK,
    especial: true,
    especial_nome: 'Aniversário',
    especial_efeito: 'multiplicador',
    especial_multiplicador: 2,
    especial_afeta_twolala: true
  };
  assert.deepEqual(validarEdicao(multiplicador), {});

  const bonus = {
    ...EDICAO_OK,
    especial: true,
    especial_nome: 'Bônus',
    especial_efeito: 'bonus',
    especial_bonus: 2,
    especial_afeta_twolala: false
  };
  assert.deepEqual(validarEdicao(bonus), {});

  assert.ok(validarEdicao({ ...multiplicador, especial_nome: 'X' }).especial_nome);
  assert.ok(validarEdicao({ ...multiplicador, especial_multiplicador: 0 }).especial_multiplicador);
  assert.ok(validarEdicao({ ...bonus, especial_bonus: -1 }).especial_bonus);
  assert.ok(validarEdicao({ ...bonus, especial_efeito: 'tabela' }).especial_efeito);
});

test('valida participantes e recusa o mesmo MC em dois lados', () => {
  const participantes = lados(8);
  assert.deepEqual(validarParticipantes(participantes, { tamanhoLado: 1 }), {});

  const repetido = [
    { id: 'A', integrantes: ['mc1'] },
    { id: 'B', integrantes: ['mc1'] }
  ];
  const erros = validarParticipantes(repetido, {
    tamanhoLado: 1,
    nomesPorId: new Map([['mc1', 'MC 1']])
  });
  assert.match(erros.mc_mc1, /MC 1.*mais de um lado/);

  const mesmoLado = [{ id: 'A', integrantes: ['mc1', 'mc1'] }];
  assert.ok(validarParticipantes(mesmoLado, { tamanhoLado: 2 }).lado_0_integrantes);

  assert.ok(validarParticipantes([{ id: 'A', integrantes: [] }], { tamanhoLado: 1 }).lado_0_integrantes);
  assert.ok(validarParticipantes([], { tamanhoLado: 1 }).geral);
});

test('exige o vencedor da pré-fase na primeira fase', () => {
  const ladosPre = [
    { id: 'A', integrantes: ['mc1'] },
    { id: 'B', integrantes: ['mc2'] },
    { id: 'C', integrantes: ['mc3'] }
  ];
  const nomesPorId = new Map([
    ['mc1', 'MC 1'],
    ['mc2', 'MC 2'],
    ['mc3', 'MC 3']
  ]);
  const pre = {
    id: 'pre-1',
    fase: 'pre',
    ordem: 1,
    lados: ['A', 'B'],
    vencedor: 'A'
  };
  const primeiraSem = {
    id: 'p1-1',
    fase: 'primeira',
    ordem: 1,
    lados: ['C', 'B']
  };

  assert.match(
    validarVencedoresDaPreFase([pre, primeiraSem], { lados: ladosPre, nomesPorId }),
    /pré-fase 1 \(MC 1\).*primeira fase/
  );

  const primeiraCom = { ...primeiraSem, lados: ['A', 'C'] };
  assert.equal(
    validarVencedoresDaPreFase([pre, primeiraCom], { lados: ladosPre, nomesPorId }),
    null
  );
});

test('calcula os lados esperados por formato', () => {
  assert.equal(
    totalLadosEsperado({ tamanhoChave: 8, formatoChave: 'direta', confrontos: [] }),
    8
  );
  assert.equal(
    totalLadosEsperado({
      tamanhoChave: 8,
      formatoChave: 'pre-fase',
      confrontos: [{ fase: 'pre' }]
    }),
    9
  );
  assert.equal(
    totalLadosEsperado({
      tamanhoChave: 8,
      formatoChave: 'repescagem',
      confrontos: [
        { fase: 'primeira', origem: ['livre', 'repescagem'] },
        { fase: 'primeira', origem: ['livre', 'repescagem'] }
      ]
    }),
    6
  );
});

test('conta os MCs distintos da edição', () => {
  const edicao = { tamanho_chave: 8, formato_chave: 'pre-fase', tamanho_lado: 1 };
  const confrontos = [
    { fase: 'pre', ordem: 1 },
    { fase: 'primeira', ordem: 1, origem: ['livre', 'livre'] },
    { fase: 'primeira', ordem: 2, origem: ['livre', 'livre'] },
    { fase: 'primeira', ordem: 3, origem: ['livre', 'livre'] },
    { fase: 'primeira', ordem: 4, origem: ['livre', 'livre'] }
  ];
  const ladosDaEdicao = Array.from({ length: 9 }, (_, indice) => ({
    id: `L${indice + 1}`,
    integrantes: [`mc${indice + 1}`]
  }));

  assert.equal(validarTotalDeMcs({ edicao, confrontos, lados: ladosDaEdicao }), null);

  const comRepetido = [
    ...ladosDaEdicao.slice(0, 8),
    { id: 'L9', integrantes: ['mc1'] }
  ];
  assert.match(
    validarTotalDeMcs({ edicao, confrontos, lados: comRepetido }),
    /9 MCs distintos.*8/
  );

  const comDez = Array.from({ length: 10 }, (_, indice) => ({
    id: `L${indice + 1}`,
    integrantes: [`mc${indice + 1}`]
  }));
  assert.match(
    validarTotalDeMcs({ edicao, confrontos, lados: comDez }),
    /9 MCs distintos.*10/
  );
});

test('monta a chave de 8 direta, de 8 com pré-fase e de 8 com repescagem', () => {
  const direta = montarChaveamento(
    { tamanho_chave: 8, formato_chave: 'direta', lados_por_confronto: 2 },
    lados(8),
    { embaralhar: false }
  );
  assert.equal(direta.principal.length, 7);

  const preFase = montarChaveamento(
    { tamanho_chave: 8, formato_chave: 'pre-fase', lados_por_confronto: 2 },
    lados(13),
    { embaralhar: false }
  );
  assert.equal(preFase.quantidadePreFase, 5);

  const repescagem = montarChaveamento(
    { tamanho_chave: 8, formato_chave: 'repescagem', lados_por_confronto: 2 },
    lados(6),
    { embaralhar: false }
  );
  assert.equal(repescagem.quantidadeRepescagem, 2);

  assert.throws(
    () => montarChaveamento(
      { tamanho_chave: 8, formato_chave: 'direta', lados_por_confronto: 3 },
      lados(8)
    ),
    /3 lados por confronto/
  );
});

test('lista os perdedores que ainda podem ser repescados', () => {
  const confrontos = [
    { id: 'p1-1', fase: 'primeira', lados: ['A', 'B'], vencedor: 'A', repescagem: false },
    { id: 'p1-2', fase: 'primeira', lados: ['C', 'D'], vencedor: 'C', repescagem: false },
    { id: 'p1-3', fase: 'primeira', lados: ['E', 'F'], vencedor: 'E', repescagem: false }
  ];

  assert.deepEqual(
    listarPerdedoresDisponiveis(confrontos).map((item) => item.ladoId),
    ['B', 'D', 'F']
  );

  const comRepescagem = [
    ...confrontos,
    { id: 'p1-4', fase: 'primeira', lados: ['B', 'D'], vencedor: 'B', repescagem: true },
    { id: 's1', fase: 'semifinal', lados: ['A', 'C'], vencedor: 'A', repescagem: false }
  ];

  assert.deepEqual(
    listarPerdedoresDisponiveis(comRepescagem).map((item) => item.ladoId),
    ['F']
  );

  const comWo = [
    {
      id: 'p1-1',
      fase: 'primeira',
      lados: ['A', 'B'],
      vencedor: 'A',
      wo: true,
      ausente: 'B',
      repescagem: false
    }
  ];
  assert.deepEqual(listarPerdedoresDisponiveis(comWo), [
    { ladoId: 'B', confrontoId: 'p1-1', ausente: true }
  ]);
});

test('não lista perdedores de confronto ainda sem vencedor', () => {
  const confrontos = [
    { id: 'p1-1', fase: 'primeira', lados: ['A', 'B'], vencedor: null, repescagem: false },
    { id: 'p1-2', fase: 'primeira', lados: ['C', 'D'], vencedor: 'C', repescagem: false }
  ];

  assert.deepEqual(
    listarPerdedoresDisponiveis(confrontos).map((item) => item.ladoId),
    ['D']
  );
});

test('preenche a repescagem somente com quem está na lista', () => {
  const chave = montarChaveamento(
    { tamanho_chave: 8, formato_chave: 'repescagem', lados_por_confronto: 2 },
    lados(6),
    { embaralhar: false }
  );

  const cheia = preencherRepescagemDaEdicao(chave, ['B', 'D', 'F'], ['B', 'D']);
  assert.equal(cheia.quantidadeRepescagem, 0);
  assert.deepEqual(cheia.repescados, ['B', 'D']);

  assert.throws(
    () => preencherRepescagemDaEdicao(chave, ['B', 'D'], ['B', 'X']),
    /não está na lista de repescagem/
  );
});

test('monta a pontuação da edição, com especial e somente registro', () => {
  const ladosPontuacao = [
    { id: 'A', integrantes: ['mc1'] },
    { id: 'B', integrantes: ['mc2'] }
  ];
  const confrontos = [
    { id: 'f1', fase: 'final', lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 0 }, rounds: 3 }
  ];
  const regras_snapshot = {
    pontosPorFase: { vice: 3, campeao: 5 },
    pontosTwolala: 1,
    twolalaPreFase: false,
    desempate: ['pontos']
  };

  const normal = montarEntradaPontuacao({
    edicao: { ...EDICAO_OK, regras_snapshot },
    lados: ladosPontuacao,
    confrontos
  });
  const normalPorLado = Object.fromEntries(normal.lados.map((lado) => [lado.id, lado]));
  assert.equal(normalPorLado.A.pontos, 6);
  assert.equal(normalPorLado.B.pontos, 3);

  const multiplicada = montarEntradaPontuacao({
    edicao: {
      ...EDICAO_OK,
      regras_snapshot,
      especial: true,
      especial_efeito: 'multiplicador',
      especial_multiplicador: 2,
      especial_afeta_twolala: false
    },
    lados: ladosPontuacao,
    confrontos
  });
  const multiplicadaPorLado = Object.fromEntries(
    multiplicada.lados.map((lado) => [lado.id, lado])
  );
  assert.equal(multiplicadaPorLado.A.pontos, 11);
  assert.equal(multiplicadaPorLado.B.pontos, 6);

  const registro = montarEntradaPontuacao({
    edicao: { ...EDICAO_OK, regras_snapshot, conta_pontos: false },
    lados: ladosPontuacao,
    confrontos
  });
  const registroPorLado = Object.fromEntries(registro.lados.map((lado) => [lado.id, lado]));
  assert.equal(registroPorLado.A.pontos, 0);
  assert.equal(registroPorLado.A.twolalas, 1);
  assert.equal(registroPorLado.A.campeao, true);
});

test('resume a publicação e lista as pendências', () => {
  const edicao = {
    tamanho_chave: 8,
    wo_ausente_pontua: null,
    regras_snapshot: {
      pontosPorFase: { primeira: 1, semifinal: 2, vice: 3, campeao: 5 },
      pontosTwolala: 1,
      desempate: ['pontos']
    }
  };
  const confrontos = [
    { id: 'p1-1', fase: 'primeira', lados: ['A', 'B'], vencedor: 'A' },
    { id: 'p1-2', fase: 'primeira', lados: ['C', 'D'], vencedor: 'C' },
    { id: 's1', fase: 'semifinal', lados: ['A', 'C'], vencedor: 'A' },
    { id: 'f1', fase: 'final', lados: ['A', 'C'], vencedor: 'A' }
  ];

  const completo = resumoPublicacao({
    edicao,
    chave: { quantidadeRepescagem: 0 },
    confrontos,
    temporadaAberta: true
  });
  assert.equal(completo.podePublicar, true);
  assert.deepEqual(completo.pendencias, []);

  const incompleto = resumoPublicacao({
    edicao: { ...edicao, tamanho_chave: 16 },
    chave: { quantidadeRepescagem: 2 },
    confrontos: [{ id: 'p1-1', fase: 'primeira', lados: ['A'], vencedor: null }],
    temporadaAberta: false
  });
  assert.equal(incompleto.podePublicar, false);
  assert.ok(incompleto.pendencias.some((item) => item.includes('temporada')));
  assert.ok(incompleto.pendencias.some((item) => item.includes('repescagem')));
  assert.ok(incompleto.pendencias.some((item) => item.includes('segunda')));
  assert.ok(incompleto.pendencias.some((item) => item.includes('final')));
});

test('monta o snapshot das regras da chave escolhida', () => {
  const snapshot = montarSnapshotRegras({
    regras: {
      pontos_twolala: 2,
      twolala_pre_fase: true,
      desempate: ['pontos', 'twolalas', 'titulos', 'vices', 'participacoes']
    },
    fases: [
      { chave: 8, fase: 'primeira', pontos: 1 },
      { chave: 8, fase: 'semifinal', pontos: 2 },
      { chave: 8, fase: 'vice', pontos: 3 },
      { chave: 8, fase: 'campeao', pontos: 5 },
      { chave: 16, fase: 'segunda', pontos: 2 }
    ],
    tamanhoChave: 8
  });

  assert.deepEqual(snapshot.pontosPorFase, {
    primeira: 1,
    semifinal: 2,
    vice: 3,
    campeao: 5
  });
  assert.equal(snapshot.pontosTwolala, 2);
  assert.equal(snapshot.twolalaPreFase, true);
  assert.deepEqual(pendenciasSnapshot(snapshot, 8), []);
  assert.deepEqual(fasesDaChave(16), ['primeira', 'segunda', 'semifinal', 'vice', 'campeao']);

  const faltando = montarSnapshotRegras({ regras: null, fases: [], tamanhoChave: 16 });
  assert.equal(faltando.pontosTwolala, null);
  assert.ok(pendenciasSnapshot(faltando, 16).length >= 6);
});

test('gera confrontos com ids novos e vagas de vencedor nulas', () => {
  const chave = montarChaveamento(
    { tamanho_chave: 8, formato_chave: 'pre-fase', lados_por_confronto: 2 },
    lados(11),
    { embaralhar: false }
  );

  let contador = 0;
  const confrontos = gerarConfrontosDaChave({
    chave,
    rounds: 5,
    criarId: () => `id-${++contador}`
  });

  assert.equal(confrontos.length, 10);
  const pre = confrontos.filter((item) => item.fase === 'pre');
  assert.equal(pre.length, 3);
  assert.ok(pre.every((item) => item.lados.length === 2 && item.lados.every(Boolean)));
  assert.equal(confrontos.filter((item) => item.fase === 'primeira').length, 4);
  assert.ok(confrontos.every((item) => item.rounds === 5));
  assert.ok(confrontos.some((item) => item.lados.includes(null)));
});

test('propaga vencedores da chave direta e limpa quem saiu', () => {
  const edicao = { tamanho_chave: 8, formato_chave: 'direta', lados_por_confronto: 2 };
  const base = [
    { id: 'p1-1', fase: 'primeira', ordem: 1, lados: ['A', 'B'], vencedor: 'A' },
    { id: 'p1-2', fase: 'primeira', ordem: 2, lados: ['C', 'D'], vencedor: 'C' },
    { id: 'p1-3', fase: 'primeira', ordem: 3, lados: ['E', 'F'], vencedor: 'E' },
    { id: 'p1-4', fase: 'primeira', ordem: 4, lados: ['G', 'H'], vencedor: 'G' },
    { id: 's1', fase: 'semifinal', ordem: 1, lados: [null, null], vencedor: null },
    { id: 's2', fase: 'semifinal', ordem: 2, lados: [null, null], vencedor: null },
    { id: 'f1', fase: 'final', ordem: 1, lados: [null, null], vencedor: null }
  ];

  const sincronizada = sincronizarVencedores({ edicao, confrontos: base });
  const porId = Object.fromEntries(sincronizada.map((item) => [item.id, item]));
  assert.deepEqual(porId['s1'].lados, ['A', 'C']);
  assert.deepEqual(porId['s2'].lados, ['E', 'G']);
  assert.deepEqual(porId['f1'].lados, [null, null]);

  const comSemis = sincronizada.map((item) => (
    item.id === 's1' ? { ...item, vencedor: 'C' } : item
  ));
  const final = sincronizarVencedores({ edicao, confrontos: comSemis });
  const finalPorId = Object.fromEntries(final.map((item) => [item.id, item]));
  assert.deepEqual(finalPorId['f1'].lados, ['C', null]);

  const trocado = comSemis.map((item) => (
    item.id === 'p1-2' ? { ...item, vencedor: 'D' } : item
  ));
  const refeita = sincronizarVencedores({ edicao, confrontos: trocado });
  const refeitaPorId = Object.fromEntries(refeita.map((item) => [item.id, item]));
  assert.deepEqual(refeitaPorId['s1'].lados, ['A', 'D']);
  assert.equal(refeitaPorId['s1'].vencedor, null);
  assert.deepEqual(refeitaPorId['f1'].lados, [null, null]);
});

test('preserva os classificados que o organizador colocou e propaga a repescagem', () => {
  const edicaoPre = { tamanho_chave: 8, formato_chave: 'pre-fase', lados_por_confronto: 2 };
  const pre = [
    { id: 'pre-1', fase: 'pre', ordem: 1, lados: ['A', 'B'], vencedor: 'A' },
    { id: 'pre-2', fase: 'pre', ordem: 2, lados: ['C', 'D'], vencedor: 'C' },
    { id: 'pre-3', fase: 'pre', ordem: 3, lados: ['E', 'F'], vencedor: 'E' }
  ];
  const primeira = [
    { id: 'p1-1', fase: 'primeira', ordem: 1, lados: ['E', 'G'], vencedor: null },
    { id: 'p1-2', fase: 'primeira', ordem: 2, lados: [null, 'H'], vencedor: null },
    { id: 'p1-3', fase: 'primeira', ordem: 3, lados: ['A', 'I'], vencedor: null },
    { id: 'p1-4', fase: 'primeira', ordem: 4, lados: ['J', 'K'], vencedor: null }
  ];

  const sincronizada = sincronizarVencedores({
    edicao: edicaoPre,
    confrontos: [...pre, ...primeira]
  });
  const porId = Object.fromEntries(sincronizada.map((item) => [item.id, item]));
  assert.deepEqual(porId['p1-1'].lados, ['E', 'G']);
  assert.deepEqual(porId['p1-2'].lados, [null, 'H']);
  assert.deepEqual(porId['p1-3'].lados, ['A', 'I']);

  const edicaoRep = { tamanho_chave: 8, formato_chave: 'repescagem', lados_por_confronto: 2 };
  const confrontosRep = [
    { id: 'r1', fase: 'primeira', ordem: 1, lados: ['A', 'B'], vencedor: 'A', repescagem: false },
    { id: 'r2', fase: 'primeira', ordem: 2, lados: ['C', 'D'], vencedor: 'C', repescagem: false },
    { id: 'r3', fase: 'primeira', ordem: 3, lados: ['E', 'F'], vencedor: 'E', repescagem: false },
    { id: 'r4', fase: 'primeira', ordem: 4, lados: ['B', 'D'], vencedor: null, repescagem: true },
    { id: 's1', fase: 'semifinal', ordem: 1, lados: [null, null], vencedor: null },
    { id: 's2', fase: 'semifinal', ordem: 2, lados: [null, null], vencedor: null },
    { id: 'f1', fase: 'final', ordem: 1, lados: [null, null], vencedor: null }
  ];

  const rep = sincronizarVencedores({ edicao: edicaoRep, confrontos: confrontosRep });
  const repPorId = Object.fromEntries(rep.map((item) => [item.id, item]));
  assert.deepEqual(repPorId['r4'].lados, ['B', 'D']);
  assert.deepEqual(repPorId['s1'].lados, ['A', 'C']);
  assert.deepEqual(repPorId['s2'].lados, ['E', null]);
});

test('limita os lados de cada formato de chave', () => {
  assert.deepEqual(limitesLadosChave(8, 'direta'), { minimo: 8, maximo: 8 });
  assert.deepEqual(limitesLadosChave(16, 'direta'), { minimo: 16, maximo: 16 });
  assert.deepEqual(limitesLadosChave(8, 'pre-fase'), { minimo: 9, maximo: 16 });
  assert.deepEqual(limitesLadosChave(16, 'pre-fase'), { minimo: 17, maximo: 26 });
  assert.deepEqual(limitesLadosChave(8, 'repescagem'), { minimo: 6, maximo: 7 });
  assert.deepEqual(limitesLadosChave(16, 'repescagem'), { minimo: 11, maximo: 15 });
});

test('fecha todos os formatos de chave e calcula a pontua��o', () => {
  const regras = {
    pontosPorFase: { primeira: 1, segunda: 2, semifinal: 3, vice: 5, campeao: 8 },
    pontosTwolala: 1,
    twolalaPreFase: true,
    desempate: ['pontos', 'twolalas', 'titulos', 'vices', 'participacoes']
  };

  const casos = [
    { tamanho_chave: 8, formato_chave: 'direta', quantidade: 8 },
    { tamanho_chave: 16, formato_chave: 'direta', quantidade: 16 },
    { tamanho_chave: 8, formato_chave: 'pre-fase', quantidade: 9 },
    { tamanho_chave: 8, formato_chave: 'pre-fase', quantidade: 16 },
    { tamanho_chave: 16, formato_chave: 'pre-fase', quantidade: 17 },
    { tamanho_chave: 16, formato_chave: 'pre-fase', quantidade: 26 },
    { tamanho_chave: 8, formato_chave: 'repescagem', quantidade: 6 },
    { tamanho_chave: 8, formato_chave: 'repescagem', quantidade: 7 },
    { tamanho_chave: 16, formato_chave: 'repescagem', quantidade: 11 },
    { tamanho_chave: 16, formato_chave: 'repescagem', quantidade: 15 }
  ];

  for (const caso of casos) {
    const participantes = lados(caso.quantidade);
    const edicao = {
      numero: 1,
      data: '2026-12-08',
      temporada_id: 'temp-1',
      tamanho_lado: 1,
      lados_por_confronto: 2,
      rounds: 3,
      tamanho_chave: caso.tamanho_chave,
      formato_chave: caso.formato_chave,
      conta_pontos: true,
      especial: false,
      wo_ausente_pontua: null,
      wo_como_twolala: false,
      regras_snapshot: regras
    };

    const chave = montarChaveamento(edicao, participantes, { embaralhar: false });
    let contador = 0;
    let confrontos = gerarConfrontosDaChave({
      chave,
      rounds: 3,
      criarId: () => `c-${++contador}`
    });
    confrontos = anotarEstrutura(confrontos, {
      tamanhoChave: caso.tamanho_chave,
      formatoChave: caso.formato_chave,
      quantidadeLados: caso.quantidade
    });

    for (let rodada = 0; rodada < 20; rodada += 1) {
      let mudou = false;
      const disponiveis = listarPerdedoresDisponiveis(confrontos);

      for (const confronto of confrontos) {
        if (!confronto.repescagem) continue;
        for (let indice = 0; indice < 2; indice += 1) {
          if (confronto.lados[indice]) continue;
          const item = disponiveis.shift();
          if (!item) continue;
          confronto.lados[indice] = item.ladoId;
          mudou = true;
        }
      }

      confrontos = sincronizarVencedores({ edicao, confrontos });

      for (const confronto of confrontos) {
        if (confronto.lados[0] && confronto.lados[1] && !confronto.vencedor) {
          confronto.vencedor = confronto.lados[0];
          mudou = true;
        }
      }

      confrontos = sincronizarVencedores({ edicao, confrontos });

      // O organizador coloca os classificados da pré-fase nos espaços livres
      // da primeira fase, em qualquer confronto.
      const preVencedores = confrontos
        .filter((confronto) => confronto.fase === 'pre' && confronto.vencedor)
        .sort((a, b) => a.ordem - b.ordem);
      const vagasLivres = [];
      for (const confronto of confrontos) {
        if (confronto.fase !== 'primeira') continue;
        confronto.lados.forEach((lado, indice) => {
          if (!lado) vagasLivres.push({ confronto, indice });
        });
      }
      preVencedores.forEach((pre, indice) => {
        const vaga = vagasLivres[indice];
        if (!vaga) return;
        if (vaga.confronto.lados[vaga.indice] !== pre.vencedor) {
          vaga.confronto.lados[vaga.indice] = pre.vencedor;
          mudou = true;
        }
      });

      if (!mudou) break;
    }

    const vagas = confrontos.reduce((total, confronto) => (
      total + (confronto.repescagem
        ? confronto.lados.filter((lado) => !lado).length
        : 0)
    ), 0);

    const resumo = resumoPublicacao({
      edicao,
      chave: { quantidadeRepescagem: vagas },
      confrontos,
      temporadaAberta: true
    });

    assert.equal(
      resumo.podePublicar,
      true,
      `${caso.formato_chave} de ${caso.quantidade}: ${resumo.pendencias.join(' ')}`
    );

    const pontos = montarEntradaPontuacao({ edicao, lados: participantes, confrontos });
    assert.equal(pontos.campeaoId, 'L1');
    assert.equal(pontos.ranking.length, caso.quantidade);
  }
});

test('monta a estrutura vazia da chave direta', () => {
  let contador = 0;
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'direta',
    criarId: () => `c-${++contador}`
  });

  assert.equal(estrutura.length, 7);
  const primeira = estrutura.filter((item) => item.fase === 'primeira');
  const semifinal = estrutura.filter((item) => item.fase === 'semifinal');
  const final = estrutura.filter((item) => item.fase === 'final');

  assert.equal(primeira.length, 4);
  assert.equal(semifinal.length, 2);
  assert.equal(final.length, 1);
  assert.ok(primeira.every((item) => item.origem.join('|') === 'livre|livre'));
  assert.ok(semifinal.every((item) => item.origem.join('|') === 'vencedor|vencedor'));
  assert.deepEqual(semifinal[0].links, [primeira[0].id, primeira[1].id]);
  assert.deepEqual(final[0].links, [semifinal[0].id, semifinal[1].id]);
});

test('monta a pré-fase sem reservar vaga na primeira fase', () => {
  let contador = 0;
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'pre-fase',
    quantidadePreFase: 3,
    criarId: () => `c-${++contador}`
  });

  const pre = estrutura.filter((item) => item.fase === 'pre');
  const primeira = estrutura.filter((item) => item.fase === 'primeira');

  assert.equal(pre.length, 3);
  assert.equal(primeira.length, 4);
  assert.ok(primeira.every((item) => item.origem.join('|') === 'livre|livre'));
  assert.ok(primeira.every((item) => item.links.every((link) => link === null)));
});

test('monta pré-fase com mais confrontos do que vagas diretas', () => {
  let contador = 0;
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'pre-fase',
    quantidadePreFase: 5,
    criarId: () => `c-${++contador}`
  });

  const primeira = estrutura.filter((item) => item.fase === 'primeira');
  assert.ok(primeira.every((item) => item.origem.join('|') === 'livre|livre'));
});

test('monta repescagem com as vagas abertas', () => {
  let contador = 0;
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'repescagem',
    quantidadeLados: 6,
    criarId: () => `c-${++contador}`
  });

  const primeira = estrutura.filter((item) => item.fase === 'primeira');
  assert.equal(primeira.length, 4);
  assert.deepEqual(
    primeira.map((item) => item.origem.join('|')),
    ['livre|livre', 'livre|livre', 'livre|livre', 'repescagem|repescagem']
  );
});

test('anota a estrutura dos confrontos j� salvos e traduz os links', () => {
  const base = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'pre-fase',
    quantidadePreFase: 3,
    criarId: (() => {
      let contador = 0;
      return () => `s-${++contador}`;
    })()
  });

  const persistidos = base.map((item) => ({
    ...item,
    id: `p-${item.fase}-${item.ordem}`,
    links: undefined,
    origem: undefined
  }));

  const anotados = anotarEstrutura(persistidos, {
    tamanhoChave: 8,
    formatoChave: 'pre-fase'
  });

  const primeira = anotados.filter((item) => item.fase === 'primeira');
  assert.deepEqual(
    primeira.map((item) => item.origem.join('|')),
    ['livre|livre', 'livre|livre', 'livre|livre', 'livre|livre']
  );
  assert.ok(primeira.every((item) => item.links.every((link) => link === null)));
});

test('anota a repescagem com 6 lados e duas vagas abertas', () => {
  const base = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'repescagem',
    quantidadeLados: 6,
    criarId: (() => {
      let contador = 0;
      return () => `r6-${++contador}`;
    })()
  });

  const persistidos = base.map((item) => ({
    ...item,
    id: `p-${item.fase}-${item.ordem}`,
    links: undefined,
    origem: undefined
  }));

  const anotados = anotarEstrutura(persistidos, {
    tamanhoChave: 8,
    formatoChave: 'repescagem',
    quantidadeLados: 6
  });

  const repescagem = anotados.find((item) => item.repescagem);
  assert.ok(repescagem);
  assert.deepEqual(repescagem.origem, ['repescagem', 'repescagem']);
});

test('anota a repescagem com 7 lados e um lado direto', () => {
  const base = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'repescagem',
    quantidadeLados: 7,
    criarId: (() => {
      let contador = 0;
      return () => `r7-${++contador}`;
    })()
  });

  const persistidos = base.map((item) => ({
    ...item,
    id: `p-${item.fase}-${item.ordem}`,
    links: undefined,
    origem: undefined
  }));

  const anotados = anotarEstrutura(persistidos, {
    tamanhoChave: 8,
    formatoChave: 'repescagem',
    quantidadeLados: 7
  });

  const repescagem = anotados.find((item) => item.repescagem);
  assert.ok(repescagem);
  assert.deepEqual(repescagem.origem, ['livre', 'repescagem']);
});

test('decide o vencedor pelo placar de 3 rounds (0 a 2) e 5 rounds (0 a 3)', () => {
  assert.deepEqual(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 2, B: 0 } }),
    { vencedor: 'A', erro: null }
  );
  assert.deepEqual(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 1, B: 2 } }),
    { vencedor: 'B', erro: null }
  );
  assert.deepEqual(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: {} }),
    { vencedor: null, erro: null }
  );
  assert.deepEqual(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 3, B: 0 }, rounds: 5 }),
    { vencedor: 'A', erro: null }
  );
  assert.deepEqual(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 3, B: 2 }, rounds: 5 }),
    { vencedor: 'A', erro: null }
  );
  assert.deepEqual(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 2, B: 3 }, rounds: 5 }),
    { vencedor: 'B', erro: null }
  );
});

test('recusa placar incompleto, fora da faixa ou empate no limite', () => {
  assert.match(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 2 } }).erro,
    /Preencha o placar dos dois lados/
  );
  assert.match(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 3, B: 0 } }).erro,
    /de 0 a 2/
  );
  assert.match(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 2, B: 2 } }).erro,
    /2x2/
  );
  assert.match(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 1, B: 0 } }).erro,
    /precisa de um lado com 2/
  );
  assert.match(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 2, B: 0 }, rounds: 5 }).erro,
    /precisa de um lado com 3/
  );
  assert.match(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 3, B: 3 }, rounds: 5 }).erro,
    /3x3/
  );
  assert.match(
    resultadoDoConfronto({ lados: ['A', 'B'], placar: { A: 4, B: 0 }, rounds: 5 }).erro,
    /de 0 a 3/
  );
});

test('aceita o repescado que perdeu e recusa quem venceu ou voltou duas vezes', () => {
  const confrontos = [
    {
      id: 'p1-1',
      fase: 'primeira',
      ordem: 1,
      repescagem: false,
      lados: ['A', 'B'],
      vencedor: 'A',
      origem: ['livre', 'livre']
    },
    {
      id: 'p1-2',
      fase: 'primeira',
      ordem: 2,
      repescagem: false,
      lados: ['C', 'D'],
      vencedor: 'C',
      origem: ['livre', 'livre']
    },
    {
      id: 'p1-3',
      fase: 'primeira',
      ordem: 3,
      repescagem: true,
      lados: ['B', 'D'],
      vencedor: null,
      origem: ['repescagem', 'repescagem']
    }
  ];

  assert.equal(validarLadosRepetidos(confrontos), null);
  assert.equal(validarRepescagem(confrontos), null);

  assert.match(
    validarRepescagem([{ ...confrontos[0], vencedor: 'B' }, ...confrontos.slice(1)]),
    /venceu a primeira fase/
  );
  assert.match(
    validarRepescagem([...confrontos.slice(0, 2), { ...confrontos[2], lados: ['B', 'B'] }]),
    /duas vagas/
  );
  assert.match(
    validarRepescagem([...confrontos.slice(0, 2), { ...confrontos[2], lados: ['X', 'D'] }]),
    /não jogou a primeira fase/
  );
});

test('recusa o lado direto da repescagem repetido na primeira fase', () => {
  const confrontos = [
    {
      id: 'p1-1',
      fase: 'primeira',
      ordem: 1,
      repescagem: false,
      lados: ['A', 'B'],
      vencedor: 'A',
      origem: ['livre', 'livre']
    },
    {
      id: 'p1-2',
      fase: 'primeira',
      ordem: 2,
      repescagem: false,
      lados: ['C', 'D'],
      vencedor: 'C',
      origem: ['livre', 'livre']
    },
    {
      id: 'p1-3',
      fase: 'primeira',
      ordem: 3,
      repescagem: false,
      lados: ['E', 'F'],
      vencedor: 'E',
      origem: ['livre', 'livre']
    },
    {
      id: 'p1-4',
      fase: 'primeira',
      ordem: 4,
      repescagem: true,
      lados: ['A', 'B'],
      vencedor: null,
      origem: ['livre', 'repescagem']
    }
  ];

  assert.match(validarLadosRepetidos(confrontos), /duas vezes na Primeira fase/);
});

test('aceita o vencedor da pré-fase avançando para a primeira fase', () => {
  const confrontos = [
    {
      id: 'pre-1',
      fase: 'pre',
      ordem: 1,
      repescagem: false,
      lados: ['A', 'B'],
      vencedor: 'A',
      origem: ['livre', 'livre']
    },
    {
      id: 'p1-1',
      fase: 'primeira',
      ordem: 1,
      repescagem: false,
      lados: ['A', 'C'],
      vencedor: null,
      origem: ['livre', 'livre'],
      links: [null, null]
    }
  ];

  assert.equal(validarLadosRepetidos(confrontos), null);
});

test('decide o vencedor pelo W.O. e exige quem faltou', () => {
  assert.deepEqual(
    resultadoDoConfronto({ lados: ['A', 'B'], wo: true, ausente: 'A' }),
    { vencedor: 'B', erro: null }
  );
  assert.match(
    resultadoDoConfronto({ lados: ['A', 'B'], wo: true }).erro,
    /quem faltou/i
  );
});

test('twolala � 2x0 em 3 rounds e respeita o W.O.', () => {
  assert.equal(
    ehTwolalaConfronto({ lados: ['A', 'B'], placar: { A: 2, B: 0 } }),
    true
  );
  assert.equal(
    ehTwolalaConfronto({ lados: ['A', 'B'], placar: { A: 2, B: 1 } }),
    false
  );
  assert.equal(
    ehTwolalaConfronto({ lados: ['A', 'B'], placar: { A: 2, B: 0 }, rounds: 5 }),
    false
  );
  assert.equal(
    ehTwolalaConfronto(
      { lados: ['A', 'B'], wo: true },
      { woComoTwolala: true }
    ),
    true
  );
  assert.equal(
    ehTwolalaConfronto(
      { lados: ['A', 'B'], wo: true },
      { woComoTwolala: false }
    ),
    false
  );
});

test('não reserva vaga na primeira fase e preserva os nomes escolhidos', () => {
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'pre-fase',
    quantidadePreFase: 3,
    criarId: (() => {
      let contador = 0;
      return () => `estrutura-pre-${++contador}`;
    })()
  });

  const anotada = anotarEstrutura(estrutura, {
    tamanhoChave: 8,
    formatoChave: 'pre-fase'
  });

  const pre = anotada
    .filter((confronto) => confronto.fase === 'pre')
    .sort((a, b) => a.ordem - b.ordem);
  pre[0].lados = ['A', 'B'];
  pre[0].vencedor = 'A';
  pre[1].lados = ['C', 'D'];
  pre[1].vencedor = 'C';
  pre[2].lados = ['E', 'F'];
  pre[2].vencedor = 'E';

  const primeira = anotada
    .filter((confronto) => confronto.fase === 'primeira')
    .sort((a, b) => a.ordem - b.ordem);

  assert.ok(primeira.every((confronto) => confronto.origem.join('|') === 'livre|livre'));

  const livres = [];
  for (const confronto of primeira) {
    confronto.lados.forEach((lado, indice) => {
      if (!lado) livres.push({ confronto, indice });
    });
  }
  assert.equal(livres.length, 8);

  // O organizador coloca os classificados fora da ordem dos confrontos de pré-fase.
  livres[0].confronto.lados[livres[0].indice] = 'E';
  livres[3].confronto.lados[livres[3].indice] = 'A';
  livres[6].confronto.lados[livres[6].indice] = 'C';

  const sincronizada = sincronizarVencedores({
    edicao: { tamanho_chave: 8, formato_chave: 'pre-fase' },
    confrontos: anotada
  });

  const porId = new Map(sincronizada.map((confronto) => [confronto.id, confronto]));
  assert.equal(porId.get(livres[0].confronto.id).lados[livres[0].indice], 'E');
  assert.equal(porId.get(livres[3].confronto.id).lados[livres[3].indice], 'A');
  assert.equal(porId.get(livres[6].confronto.id).lados[livres[6].indice], 'C');
});
