import test from 'node:test';
import assert from 'node:assert/strict';
import {
  anotarEstrutura,
  montarEstruturaChave,
  resumoPublicacao,
  sincronizarVencedores,
  validarSorteioDasFases,
  validarVencedoresDaPreFase
} from '../js/core/edicao.js';
import { renderizarEdicao } from '../js/telas/batalha-edicao-html.js';
import {
  ligarSorteioFases,
  renderizarChave
} from '../js/telas/batalha-edicao-chave-html.js';
import { renderizarBatalhaPublica } from '../js/telas/batalha-publica-html.js';

function contador() {
  let total = 0;
  return () => `id-${++total}`;
}

const EDICAO_SORTEIO = Object.freeze({
  id: 'edicao-sorteio',
  batalha_id: 'batalha-1',
  numero: 5,
  avulsa: false,
  rotulo: null,
  data: '2026-12-12',
  temporada_id: 'temporada-1',
  tamanho_lado: 1,
  lados_por_confronto: 2,
  rounds: 3,
  tamanho_chave: 8,
  formato_chave: 'direta',
  conta_pontos: true,
  especial: false,
  especial_nome: null,
  especial_efeito: null,
  especial_multiplicador: null,
  especial_bonus: null,
  especial_afeta_twolala: false,
  wo_ausente_pontua: null,
  wo_como_twolala: false,
  mvp_mc_id: null,
  sorteio_fases: true,
  status: 'rascunho',
  versao: 1,
  publicada_em: null
});

function ladosOito() {
  return ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((id) => ({
    id,
    nome: `Lado ${id}`,
    integrantes: [id]
  }));
}

function mcsOito() {
  return ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((id) => ({
    id,
    nome: `MC ${id}`,
    apelidos: []
  }));
}

// Vencedores da primeira: A, C, E, H. Semifinais remapeadas fora da posição
// automática, usando todos uma vez; final com os vencedores das semifinais.
function confrontosOitoValidos() {
  return [
    { id: 'p1', fase: 'primeira', ordem: 1, repescagem: false, lados: ['A', 'B'], vencedor: 'A', placar: {}, rounds: 3 },
    { id: 'p2', fase: 'primeira', ordem: 2, repescagem: false, lados: ['C', 'D'], vencedor: 'C', placar: {}, rounds: 3 },
    { id: 'p3', fase: 'primeira', ordem: 3, repescagem: false, lados: ['E', 'F'], vencedor: 'E', placar: {}, rounds: 3 },
    { id: 'p4', fase: 'primeira', ordem: 4, repescagem: false, lados: ['G', 'H'], vencedor: 'H', placar: {}, rounds: 3 },
    { id: 's1', fase: 'semifinal', ordem: 1, repescagem: false, lados: ['H', 'C'], vencedor: 'H', placar: {}, rounds: 3 },
    { id: 's2', fase: 'semifinal', ordem: 2, repescagem: false, lados: ['A', 'E'], vencedor: 'E', placar: {}, rounds: 3 },
    { id: 'f1', fase: 'final', ordem: 1, repescagem: false, lados: ['H', 'E'], vencedor: 'H', placar: {}, rounds: 3 }
  ];
}

function confrontosDezesseisValidos() {
  const confrontos = [];
  for (let indice = 0; indice < 8; indice += 1) {
    const numero = indice + 1;
    confrontos.push({
      id: `p${numero}`,
      fase: 'primeira',
      ordem: numero,
      repescagem: false,
      lados: [`L${numero * 2 - 1}`, `L${numero * 2}`],
      vencedor: `L${numero * 2 - 1}`,
      placar: {},
      rounds: 3
    });
  }
  const segunda = [
    ['L15', 'L9', 'L15'],
    ['L7', 'L5', 'L7'],
    ['L3', 'L13', 'L13'],
    ['L1', 'L11', 'L1']
  ];
  segunda.forEach(([a, b, vencedor], indice) => {
    confrontos.push({
      id: `q${indice + 1}`,
      fase: 'segunda',
      ordem: indice + 1,
      repescagem: false,
      lados: [a, b],
      vencedor,
      placar: {},
      rounds: 3
    });
  });
  confrontos.push(
    { id: 's1', fase: 'semifinal', ordem: 1, repescagem: false, lados: ['L7', 'L15'], vencedor: 'L7', placar: {}, rounds: 3 },
    { id: 's2', fase: 'semifinal', ordem: 2, repescagem: false, lados: ['L1', 'L13'], vencedor: 'L1', placar: {}, rounds: 3 },
    { id: 'f1', fase: 'final', ordem: 1, repescagem: false, lados: ['L7', 'L1'], vencedor: 'L7', placar: {}, rounds: 3 }
  );
  return confrontos;
}

function chaveOitoSorteio() {
  const confrontos = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'direta',
    sorteioFases: true,
    criarId: contador()
  });
  const primeira = confrontos.filter((confronto) => confronto.fase === 'primeira');
  const semifinal = confrontos.filter((confronto) => confronto.fase === 'semifinal');
  const final = confrontos.filter((confronto) => confronto.fase === 'final');
  const ids = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  primeira.forEach((confronto, indice) => {
    const primeiro = ids[indice * 2];
    const segundo = ids[indice * 2 + 1];
    confronto.lados = [primeiro, segundo];
    // Vencedores: A, C, E e H (o último vence como segundo lado).
    confronto.vencedor = indice === 3 ? segundo : primeiro;
    confronto.placar = { [primeiro]: 2, [segundo]: 0 };
  });
  return {
    edicao: { ...EDICAO_SORTEIO },
    confrontos,
    primeira,
    semifinal,
    final,
    lados: ladosOito(),
    mcs: mcsOito()
  };
}

function trechoSelect(html, chave) {
  const marca = html.indexOf(`data-sorteio-slot="${chave}"`);
  assert.ok(marca >= 0, `select ${chave} não foi renderizado`);
  const inicio = html.lastIndexOf('<select', marca);
  const fim = html.indexOf('</select>', marca);
  return html.slice(inicio, fim + '</select>'.length);
}

test('montarEstruturaChave marca as fases seguintes como sorteio sem links fixos', () => {
  const oito = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'direta',
    sorteioFases: true,
    criarId: contador()
  });
  const primeira = oito.filter((confronto) => confronto.fase === 'primeira');
  const semifinal = oito.filter((confronto) => confronto.fase === 'semifinal');
  const final = oito.filter((confronto) => confronto.fase === 'final');

  assert.equal(primeira.length, 4);
  assert.ok(primeira.every((confronto) => confronto.origem.join() === 'livre,livre'));
  assert.ok(primeira.every((confronto) => confronto.links.every((link) => link === null)));
  assert.ok(semifinal.every((confronto) => confronto.origem.join() === 'sorteio,sorteio'));
  assert.ok(semifinal.every((confronto) => confronto.links.every((link) => link === null)));
  assert.ok(final.every((confronto) => confronto.origem.join() === 'sorteio,sorteio'));

  const normal = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'direta',
    criarId: contador()
  });
  const semifinalNormal = normal.filter((confronto) => confronto.fase === 'semifinal');
  assert.ok(semifinalNormal.every((confronto) => confronto.origem.join() === 'vencedor,vencedor'));
  assert.ok(semifinalNormal.every((confronto) => confronto.links.every(Boolean)));

  const dezesseis = montarEstruturaChave({
    tamanhoChave: 16,
    formatoChave: 'direta',
    sorteioFases: true,
    criarId: contador()
  });
  for (const fase of ['segunda', 'semifinal', 'final']) {
    const daFase = dezesseis.filter((confronto) => confronto.fase === fase);
    assert.ok(daFase.length > 0, `fase ${fase} deveria existir`);
    assert.ok(daFase.every((confronto) => confronto.origem.join() === 'sorteio,sorteio'));
    assert.ok(daFase.every((confronto) => confronto.links.every((link) => link === null)));
  }
});

test('sorteio preserva pré-fase e repescagem nas vagas próprias', () => {
  const pre = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'pre-fase',
    quantidadePreFase: 2,
    sorteioFases: true,
    criarId: contador()
  });
  const preFase = pre.filter((confronto) => confronto.fase === 'pre');
  const primeira = pre.filter((confronto) => confronto.fase === 'primeira');
  assert.equal(preFase.length, 2);
  assert.ok(preFase.every((confronto) => confronto.origem.join() === 'livre,livre'));
  assert.ok(primeira.every((confronto) => confronto.origem.every((origem) => origem === 'livre')));
  assert.ok(pre
    .filter((confronto) => confronto.fase === 'semifinal' || confronto.fase === 'final')
    .every((confronto) => confronto.origem.join() === 'sorteio,sorteio'));

  const repescagem = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'repescagem',
    quantidadeLados: 6,
    sorteioFases: true,
    criarId: contador()
  });
  const vagasRepescagem = repescagem.filter(
    (confronto) => confronto.fase === 'primeira' && confronto.repescagem
  );
  const normais = repescagem.filter(
    (confronto) => confronto.fase === 'primeira' && !confronto.repescagem
  );
  assert.equal(vagasRepescagem.length, 1);
  assert.ok(vagasRepescagem.every((confronto) => confronto.origem.includes('repescagem')));
  assert.ok(normais.every((confronto) => confronto.origem.join() === 'livre,livre'));
  assert.ok(repescagem
    .filter((confronto) => confronto.fase === 'semifinal' || confronto.fase === 'final')
    .every((confronto) => confronto.origem.join() === 'sorteio,sorteio'));
});

test('anotarEstrutura aplica o sorteio aos confrontos salvos e no modo de emergência', () => {
  const base = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'direta',
    sorteioFases: true,
    criarId: contador()
  });
  const salvos = base.map((confronto) => ({
    id: `salvo-${confronto.fase}-${confronto.ordem}`,
    fase: confronto.fase,
    ordem: confronto.ordem,
    repescagem: false,
    lados: [null, null],
    vencedor: null,
    placar: {},
    rounds: 3,
    wo: false,
    ausente: null
  }));

  const anotados = anotarEstrutura(salvos, {
    tamanhoChave: 8,
    formatoChave: 'direta',
    quantidadeLados: null,
    sorteioFases: true
  });
  assert.ok(anotados.filter((confronto) => confronto.fase === 'primeira')
    .every((confronto) => confronto.origem.join() === 'livre,livre'));
  assert.ok(anotados.filter((confronto) => confronto.fase === 'semifinal' || confronto.fase === 'final')
    .every((confronto) => confronto.origem.join() === 'sorteio,sorteio'));
  assert.ok(anotados.filter((confronto) => confronto.fase === 'semifinal' || confronto.fase === 'final')
    .every((confronto) => confronto.links.every((link) => link === null)));

  // Repescagem com quantidade de lados inválida cai no modo de emergência.
  const salvosRepescagem = [
    { id: 'p1', fase: 'primeira', ordem: 1, repescagem: false, lados: ['A', 'B'], vencedor: 'A', placar: {}, rounds: 3 },
    { id: 'p2', fase: 'primeira', ordem: 2, repescagem: false, lados: ['C', 'D'], vencedor: 'C', placar: {}, rounds: 3 },
    { id: 'p3', fase: 'primeira', ordem: 3, repescagem: false, lados: ['E', 'F'], vencedor: 'E', placar: {}, rounds: 3 },
    // Os dois repescados (B e D) perderam em confrontos normais da primeira fase.
    { id: 'p4', fase: 'primeira', ordem: 4, repescagem: true, lados: ['B', 'D'], vencedor: 'B', placar: {}, rounds: 3 },
    { id: 's1', fase: 'semifinal', ordem: 1, repescagem: false, lados: ['A', 'B'], vencedor: null, placar: {}, rounds: 3 },
    { id: 's2', fase: 'semifinal', ordem: 2, repescagem: false, lados: ['C', 'E'], vencedor: null, placar: {}, rounds: 3 },
    { id: 'f1', fase: 'final', ordem: 1, repescagem: false, lados: [null, null], vencedor: null, placar: {}, rounds: 3 }
  ];
  const emergencia = anotarEstrutura(salvosRepescagem, {
    tamanhoChave: 8,
    formatoChave: 'repescagem',
    quantidadeLados: 1,
    sorteioFases: true
  });
  assert.equal(emergencia.find((confronto) => confronto.id === 'p1').origem.join(), 'livre,livre');
  assert.equal(emergencia.find((confronto) => confronto.id === 'p4').origem.join(), 'repescagem,repescagem');
  assert.equal(emergencia.find((confronto) => confronto.id === 's1').origem.join(), 'sorteio,sorteio');
  assert.equal(emergencia.find((confronto) => confronto.id === 'f1').origem.join(), 'sorteio,sorteio');

  // Com 7 lados, o sétimo lado entra direto na repescagem.
  const salvosSete = salvosRepescagem.map((confronto) => (
    confronto.id === 'p4' ? { ...confronto, lados: ['G', 'B'] } : confronto
  ));
  const emergenciaSete = anotarEstrutura(salvosSete, {
    tamanhoChave: 8,
    formatoChave: 'repescagem',
    quantidadeLados: 1,
    sorteioFases: true
  });
  assert.equal(emergenciaSete.find((confronto) => confronto.id === 'p4').origem.join(), 'livre,repescagem');
});

test('sincronizarVencedores propaga por posição no modo normal e preserva escolhas no sorteio', () => {
  const base = () => [
    { id: 'p1', fase: 'primeira', ordem: 1, lados: ['A', 'B'], vencedor: 'A', placar: {}, rounds: 3 },
    { id: 'p2', fase: 'primeira', ordem: 2, lados: ['C', 'D'], vencedor: 'C', placar: {}, rounds: 3 },
    { id: 'p3', fase: 'primeira', ordem: 3, lados: ['E', 'F'], vencedor: 'E', placar: {}, rounds: 3 },
    { id: 'p4', fase: 'primeira', ordem: 4, lados: ['G', 'H'], vencedor: 'H', placar: {}, rounds: 3 },
    { id: 's1', fase: 'semifinal', ordem: 1, lados: [null, null], vencedor: null, placar: {}, rounds: 3 },
    { id: 's2', fase: 'semifinal', ordem: 2, lados: [null, null], vencedor: null, placar: {}, rounds: 3 },
    { id: 'f1', fase: 'final', ordem: 1, lados: [null, null], vencedor: null, placar: {}, rounds: 3 }
  ];

  const normal = sincronizarVencedores({
    edicao: { tamanho_chave: 8, sorteio_fases: false },
    confrontos: base()
  });
  assert.deepEqual(normal.find((c) => c.id === 's1').lados, ['A', 'C']);
  assert.deepEqual(normal.find((c) => c.id === 's2').lados, ['E', 'H']);

  const manual = base();
  manual.find((c) => c.id === 's1').lados = ['H', 'C'];
  manual.find((c) => c.id === 's1').vencedor = 'H';
  manual.find((c) => c.id === 's2').lados = ['A', 'E'];
  manual.find((c) => c.id === 's2').vencedor = 'E';
  // Final com vencedor que não está entre os lados: deve ser limpo.
  manual.find((c) => c.id === 'f1').lados = ['H', null];
  manual.find((c) => c.id === 'f1').vencedor = 'A';
  manual.find((c) => c.id === 'f1').placar = { A: 2 };

  const sorteio = sincronizarVencedores({
    edicao: { tamanho_chave: 8, sorteio_fases: true },
    confrontos: manual
  });
  assert.deepEqual(sorteio.find((c) => c.id === 's1').lados, ['H', 'C']);
  assert.deepEqual(sorteio.find((c) => c.id === 's2').lados, ['A', 'E']);
  assert.equal(sorteio.find((c) => c.id === 'f1').vencedor, null);
  assert.deepEqual(sorteio.find((c) => c.id === 'f1').placar, {});
  // A cópia não altera a lista original.
  assert.equal(manual.find((c) => c.id === 'f1').vencedor, 'A');
});

test('validarSorteioDasFases aceita todos os vencedores usados uma vez só', () => {
  assert.equal(
    validarSorteioDasFases({ confrontos: confrontosOitoValidos(), tamanhoChave: 8 }),
    null
  );
  assert.equal(
    validarSorteioDasFases({ confrontos: confrontosDezesseisValidos(), tamanhoChave: 16 }),
    null
  );
});

test('validarSorteioDasFases recusa fase seguinte antes de fechar a anterior e libera vazia', () => {
  const comAnteriorIncompleta = confrontosOitoValidos();
  comAnteriorIncompleta[0].vencedor = null;
  assert.match(
    validarSorteioDasFases({ confrontos: comAnteriorIncompleta, tamanhoChave: 8 }),
    /Feche os resultados da Primeira fase antes de preencher a Semifinal\./
  );

  const vazia = confrontosOitoValidos().map((confronto) => {
    if (confronto.fase === 'primeira' && confronto.ordem === 1) {
      return { ...confronto, vencedor: null };
    }
    if (confronto.fase !== 'primeira') {
      return { ...confronto, lados: [null, null], vencedor: null };
    }
    return confronto;
  });
  assert.equal(
    validarSorteioDasFases({ confrontos: vazia, tamanhoChave: 8 }),
    null
  );
});

test('validarSorteioDasFases recusa lado inválido, repetido e vencedor faltando', () => {
  const naoVencedor = confrontosOitoValidos();
  naoVencedor[4].lados = ['B', 'H'];
  assert.match(
    validarSorteioDasFases({ confrontos: naoVencedor, tamanhoChave: 8 }),
    /A Semifinal só aceita vencedores da Primeira fase\./
  );

  const repetido = confrontosOitoValidos();
  repetido[4].lados = ['A', 'H'];
  repetido[5].lados = ['A', 'E'];
  assert.match(
    validarSorteioDasFases({ confrontos: repetido, tamanhoChave: 8 }),
    /O vencedor do confronto 1 da Primeira fase já foi usado na Semifinal\./
  );

  const faltando = confrontosOitoValidos();
  faltando[4].lados = ['H', 'C'];
  faltando[5].lados = ['E', null];
  assert.match(
    validarSorteioDasFases({ confrontos: faltando, tamanhoChave: 8 }),
    /Coloque todos os vencedores da Primeira fase na Semifinal \(falta 1\)\./
  );
});

test('validarSorteioDasFases confere as transições e a repescagem', () => {
  const segundaIncompleta = confrontosDezesseisValidos().map((confronto) => (
    confronto.id === 'q1' ? { ...confronto, vencedor: null } : confronto
  ));
  assert.match(
    validarSorteioDasFases({ confrontos: segundaIncompleta, tamanhoChave: 16 }),
    /Feche os resultados da Segunda fase antes de preencher a Semifinal\./
  );

  const vencedorErrado = confrontosDezesseisValidos().map((confronto) => (
    confronto.id === 's1' ? { ...confronto, lados: ['L5', 'L7'], vencedor: 'L7' } : confronto
  ));
  assert.match(
    validarSorteioDasFases({ confrontos: vencedorErrado, tamanhoChave: 16 }),
    /A Semifinal só aceita vencedores da Segunda fase\./
  );

  const comRepescagem = [
    { id: 'p1', fase: 'primeira', ordem: 1, repescagem: false, lados: ['A', 'B'], vencedor: 'A', placar: {}, rounds: 3 },
    { id: 'p2', fase: 'primeira', ordem: 2, repescagem: false, lados: ['C', 'D'], vencedor: 'C', placar: {}, rounds: 3 },
    { id: 'p3', fase: 'primeira', ordem: 3, repescagem: false, lados: ['E', 'F'], vencedor: 'E', placar: {}, rounds: 3 },
    { id: 'p4', fase: 'primeira', ordem: 4, repescagem: true, lados: ['B', 'D'], vencedor: 'B', placar: {}, rounds: 3 },
    { id: 's1', fase: 'semifinal', ordem: 1, repescagem: false, lados: ['B', 'E'], vencedor: 'B', placar: {}, rounds: 3 },
    { id: 's2', fase: 'semifinal', ordem: 2, repescagem: false, lados: ['C', 'A'], vencedor: 'C', placar: {}, rounds: 3 },
    { id: 'f1', fase: 'final', ordem: 1, repescagem: false, lados: ['B', 'C'], vencedor: 'B', placar: {}, rounds: 3 }
  ];
  assert.equal(
    validarSorteioDasFases({ confrontos: comRepescagem, tamanhoChave: 8 }),
    null
  );

  const semVencedorRepescagem = comRepescagem.map((confronto) => {
    if (confronto.id === 's1') return { ...confronto, lados: ['E', 'C'] };
    if (confronto.id === 's2') return { ...confronto, lados: ['A', null] };
    return confronto;
  });
  assert.match(
    validarSorteioDasFases({ confrontos: semVencedorRepescagem, tamanhoChave: 8 }),
    /Coloque todos os vencedores da Primeira fase na Semifinal \(falta 1\)\./
  );
});

test('validarSorteioDasFases não cobre a pré-fase, que continua por conta própria', () => {
  const confrontos = [
    { id: 'pre1', fase: 'pre', ordem: 1, repescagem: false, lados: ['A', 'B'], vencedor: null, placar: {}, rounds: 3 },
    ...confrontosOitoValidos()
  ];
  assert.equal(
    validarSorteioDasFases({ confrontos, tamanhoChave: 8 }),
    null
  );

  const pre = { id: 'pre1', fase: 'pre', ordem: 1, lados: ['A', 'B'], vencedor: 'A' };
  const primeiraSem = { id: 'p1', fase: 'primeira', ordem: 1, lados: ['C', 'D'], vencedor: 'C' };
  assert.match(
    validarVencedoresDaPreFase([pre, primeiraSem], { lados: ladosOito() }),
    /vencedor da pré-fase 1.*precisa ser colocado em um confronto da primeira fase/i
  );
});

test('resumoPublicacao inclui a pendência do sorteio quando o encaixe está inválido', () => {
  const edicao = {
    tamanho_chave: 8,
    sorteio_fases: true,
    wo_ausente_pontua: null,
    regras_snapshot: {
      pontosPorFase: { primeira: 1, semifinal: 2, vice: 3, campeao: 5 },
      pontosTwolala: 1,
      desempate: ['pontos', 'pontos']
    }
  };
  const valido = resumoPublicacao({
    edicao,
    chave: { quantidadeRepescagem: 0 },
    confrontos: confrontosOitoValidos(),
    temporadaAberta: true
  });
  assert.equal(valido.podePublicar, true);
  assert.deepEqual(valido.pendencias, []);

  const invalido = confrontosOitoValidos();
  invalido[5].lados = ['H', 'C'];
  const resumo = resumoPublicacao({
    edicao,
    chave: { quantidadeRepescagem: 0 },
    confrontos: invalido,
    temporadaAberta: true
  });
  assert.equal(resumo.podePublicar, false);
  assert.ok(resumo.pendencias.some((item) => item.includes('já foi usado na Semifinal')));

  const normal = resumoPublicacao({
    edicao: { ...edicao, sorteio_fases: false },
    chave: { quantidadeRepescagem: 0 },
    confrontos: invalido,
    temporadaAberta: true
  });
  assert.equal(normal.podePublicar, true);
});

test('renderizarChave mostra selects de sorteio com opções usadas bloqueadas e fase bloqueada', () => {
  const chave = chaveOitoSorteio();
  const semi = chave.semifinal;
  semi[0].lados = ['H', 'C'];
  semi[0].vencedor = 'H';
  semi[1].lados = ['A', null];
  semi[1].vencedor = null;

  const html = renderizarChave({
    edicao: chave.edicao,
    confrontos: chave.confrontos,
    lados: chave.lados,
    mcs: chave.mcs
  });

  // Primeira fase continua com os comboboxes de MCs.
  assert.match(html, new RegExp(`data-mc-slot="${chave.primeira[0].id}:0:0"`));
  assert.doesNotMatch(html, new RegExp(`data-sorteio-slot="${chave.primeira[0].id}:0"`));
  assert.match(html, /No sorteio em todas as fases/);

  const selectSemi1 = trechoSelect(html, `${semi[0].id}:0`);
  assert.match(selectSemi1, /data-fase="semifinal"/);
  assert.match(selectSemi1, /Escolha o vencedor/);
  assert.match(selectSemi1, /Vencedor do confronto 4 — Lado H \(MC H\)/);
  assert.match(selectSemi1, /value="H"[^>]*selected[^>]*>Vencedor do confronto 4 — Lado H \(MC H\)<\/option>/);
  assert.doesNotMatch(selectSemi1, /value="H"[^>]*disabled/);
  assert.doesNotMatch(selectSemi1, /Aguardando a fase anterior/);
  assert.doesNotMatch(selectSemi1, /chave-slot__sorteio--invalida|aria-invalid/);

  const selectSemi2 = trechoSelect(html, `${semi[1].id}:0`);
  assert.match(selectSemi2, /value="H"[^>]*disabled[^>]*>Vencedor do confronto 4 — Lado H \(MC H\)<\/option>/);
  assert.match(selectSemi2, /value="C"[^>]*disabled[^>]*>Vencedor do confronto 2 — Lado C \(MC C\)<\/option>/);
  assert.match(selectSemi2, /value="A"[^>]*selected[^>]*>Vencedor do confronto 1 — Lado A \(MC A\)<\/option>/);

  // Final ainda aguarda a semifinal completa.
  const selectFinal = trechoSelect(html, `${chave.final[0].id}:0`);
  assert.match(selectFinal, /^<select[^>]*disabled/);
  assert.match(selectFinal, /Aguardando a fase anterior/);
  assert.doesNotMatch(selectFinal, /Escolha o vencedor/);
});

test('renderizarChave bloqueia o select quando a fase anterior ainda não terminou', () => {
  const chave = chaveOitoSorteio();
  chave.primeira[0].vencedor = null;
  chave.primeira[0].placar = {};
  const html = renderizarChave({
    edicao: chave.edicao,
    confrontos: chave.confrontos,
    lados: chave.lados,
    mcs: chave.mcs
  });
  const selectSemi = trechoSelect(html, `${chave.semifinal[0].id}:0`);
  assert.match(selectSemi, /^<select[^>]*disabled/);
  assert.match(selectSemi, /Aguardando a fase anterior/);
  assert.doesNotMatch(selectSemi, /Vencedor do confronto 1/);
  assert.match(
    html,
    new RegExp(`data-placar="${chave.semifinal[0].id}:0"[^>]*disabled`)
  );
});

test('renderizarChave marca escolha salva inválida e some com o select no modo somente leitura', () => {
  const chave = chaveOitoSorteio();
  chave.semifinal[0].lados = ['B', 'H'];
  chave.semifinal[0].vencedor = 'H';

  const editavel = renderizarChave({
    edicao: chave.edicao,
    confrontos: chave.confrontos,
    lados: chave.lados,
    mcs: chave.mcs
  });
  const selectSemi = trechoSelect(editavel, `${chave.semifinal[0].id}:0`);
  assert.match(editavel, /Escolha anterior inválida — Lado B \(MC B\)/);
  assert.match(
    selectSemi,
    /chave-slot__sorteio--invalida/
  );
  assert.match(
    selectSemi,
    /aria-invalid="true"/
  );
  assert.match(
    selectSemi,
    /value="B"[^>]*selected[^>]*data-opcao-invalida="1"[^>]*>Escolha anterior inválida — Lado B \(MC B\)<\/option>/
  );

  chave.semifinal[1].lados = [null, null];
  const leitura = renderizarChave({
    edicao: chave.edicao,
    confrontos: chave.confrontos,
    lados: chave.lados,
    mcs: chave.mcs,
    somenteLeitura: true
  });
  assert.doesNotMatch(leitura, /data-sorteio-slot/);
  assert.doesNotMatch(leitura, /<select/);
  assert.doesNotMatch(leitura, /data-mc-slot/);
  assert.doesNotMatch(leitura, /Escolha anterior inválida/);
  assert.match(leitura, /Lado H \(MC H\)/);
  assert.match(leitura, /Vaga aberta/);
});

test('assistente tem checkbox do sorteio no passo 2 e mostra a escolha no passo 6', () => {
  const base = {
    batalha: { id: 'batalha-1', nome: 'Batalha A' },
    temporadas: [{ id: 'temporada-1', nome: 'Temporada 2026', encerrada_em: null }],
    sugestaoNumero: 6,
    lados: [],
    confrontos: [],
    mcs: [],
    resumo: { podePublicar: false, pendencias: [] },
    pontos: null
  };

  const passo2 = renderizarEdicao({
    ...base,
    passo: 2,
    edicao: { ...EDICAO_SORTEIO, sorteio_fases: true }
  });
  assert.match(passo2, /name="sorteio_fases"/);
  assert.match(passo2, /name="sorteio_fases"[\s\S]{0,60}checked/);
  assert.match(passo2, /Sorteio em todas as fases/);
  assert.doesNotMatch(passo2, /Lados por confronto/);
  assert.match(passo2, /não apaga os\s+confrontos/);

  const passo2Desmarcado = renderizarEdicao({
    ...base,
    passo: 2,
    edicao: { ...EDICAO_SORTEIO, sorteio_fases: false }
  });
  assert.doesNotMatch(passo2Desmarcado, /name="sorteio_fases"[\s\S]{0,60}checked/);

  const passo6 = renderizarEdicao({
    ...base,
    passo: 6,
    edicao: { ...EDICAO_SORTEIO, sorteio_fases: true }
  });
  assert.match(passo6, /<dt>Sorteio<\/dt><dd>Em todas as fases<\/dd>/);

  const passo6Normal = renderizarEdicao({
    ...base,
    passo: 6,
    edicao: { ...EDICAO_SORTEIO, sorteio_fases: false }
  });
  assert.match(passo6Normal, /<dt>Sorteio<\/dt><dd>Não · vencedor pela posição<\/dd>/);
});

test('passo 4 do assistente renderiza os selects do sorteio para as fases seguintes', () => {
  const chave = chaveOitoSorteio();
  const html = renderizarEdicao({
    passo: 4,
    batalha: { id: 'batalha-1', nome: 'Batalha A' },
    temporadas: [{ id: 'temporada-1', nome: 'Temporada 2026', encerrada_em: null }],
    sugestaoNumero: 6,
    edicao: chave.edicao,
    lados: chave.lados,
    confrontos: chave.confrontos,
    mcs: chave.mcs,
    configChave: null,
    resumo: { podePublicar: false, pendencias: [] },
    pontos: null
  });

  assert.match(html, new RegExp(`data-sorteio-slot="${chave.semifinal[0].id}:0"`));
  assert.match(html, new RegExp(`data-mc-slot="${chave.primeira[0].id}:0:0"`));
  assert.match(html, /No sorteio em todas as fases/);
});

test('página pública anuncia o sorteio e mostra a chave sem campos de edição', () => {
  const edicao = {
    ...EDICAO_SORTEIO,
    id: 'ed-publica',
    status: 'publicada',
    regras_snapshot: {
      pontosPorFase: { primeira: 1, semifinal: 2, vice: 3, campeao: 5 },
      pontosTwolala: 1,
      twolalaPreFase: false,
      desempate: ['pontos', 'twolalas', 'titulos', 'vices', 'participacoes']
    }
  };
  const item = {
    edicao,
    lados: ladosOito(),
    confrontos: confrontosOitoValidos()
  };
  const html = renderizarBatalhaPublica({
    batalha: { id: 'batalha-1', nome: 'Batalha A', slug: 'batalha-a' },
    slug: 'batalha-a',
    aba: 'edicoes',
    edicoes: [edicao],
    porEdicao: new Map([[edicao.id, item]]),
    mcs: mcsOito(),
    nomesPorId: new Map(mcsOito().map((mc) => [mc.id, mc.nome])),
    temporadas: [{ id: 'temporada-1', nome: 'Temporada 2026' }],
    edicaoSelecionada: edicao
  });

  assert.match(html, /Sorteio em todas as fases/);
  assert.doesNotMatch(html, /data-sorteio-slot/);
  assert.doesNotMatch(html, /<select/);
  assert.doesNotMatch(html, /data-mc-slot/);
  assert.match(html, /Lado H \(MC H\)/);
  assert.match(html, /Lado E \(MC E\)/);
});

// ----- Interação dos selects de sorteio com um DOM mínimo -----

function criarSelectFake({ chave, fase, opcoes }) {
  const select = {
    dataset: { sorteioSlot: chave, fase },
    selectedIndex: 0,
    value: '',
    ouvintes: new Map(),
    _opcoes: [],
    get options() {
      return this._opcoes.filter((opcao) => !opcao.removida);
    },
    addEventListener(tipo, fn) {
      this.ouvintes.set(tipo, fn);
    },
    querySelectorAll(seletor) {
      if (seletor === 'option') return this.options;
      if (seletor === 'option[data-opcao-invalida]') {
        return this.options.filter((opcao) => opcao.dataset.opcaoInvalida === '1');
      }
      return [];
    },
    escolher(valor) {
      const ativos = this.options;
      const alvo = ativos.find((opcao) => opcao.value === valor);
      if (!alvo) throw new Error(`Opção ${valor} não existe no select ${chave}.`);
      for (const opcao of this._opcoes) opcao.selected = opcao === alvo;
      this.selectedIndex = ativos.indexOf(alvo);
      this.value = valor;
      this.ouvintes.get('change')?.();
    },
    removerOpcao(opcao) {
      const indice = this.options.indexOf(opcao);
      if (indice < 0) return;
      const eraSelecionada = this.options[this.selectedIndex] === opcao;
      opcao.removida = true;
      if (eraSelecionada) {
        this.selectedIndex = 0;
        this.value = this.options[0]?.value ?? '';
      } else if (indice < this.selectedIndex) {
        this.selectedIndex -= 1;
      }
    }
  };

  select._opcoes = opcoes.map(({ value = '', nome = '', selected = false, invalida = false }) => ({
    value,
    selected,
    disabled: false,
    textContent: nome,
    removida: false,
    dataset: {
      ...(nome ? { nome } : {}),
      ...(invalida ? { opcaoInvalida: '1' } : {})
    },
    remove() {
      select.removerOpcao(this);
    }
  }));

  let indiceSelecionado = select._opcoes.findIndex((opcao) => opcao.selected);
  if (indiceSelecionado < 0) indiceSelecionado = 0;
  select._opcoes.forEach((opcao, indice) => {
    opcao.selected = indice === indiceSelecionado;
  });
  select.selectedIndex = indiceSelecionado;
  select.value = select._opcoes[indiceSelecionado]?.value ?? '';
  return select;
}

function criarAusenteFake() {
  const opcoes = [
    { value: '0', textContent: '' },
    { value: '1', textContent: '' }
  ];
  return {
    opcoes,
    querySelector(seletor) {
      const encontrado = seletor.match(/^option\[value="(\d+)"\]$/);
      return encontrado
        ? opcoes.find((opcao) => opcao.value === encontrado[1]) ?? null
        : null;
    }
  };
}

function criarFormFake() {
  const porSeletor = new Map();
  const selects = [];
  return {
    registrar(seletor, elemento) {
      porSeletor.set(seletor, elemento);
      return elemento;
    },
    adicionarSelect(select) {
      selects.push(select);
      porSeletor.set(`[data-sorteio-slot="${select.dataset.sorteioSlot}"]`, select);
      return select;
    },
    querySelector(seletor) {
      return porSeletor.get(seletor) ?? null;
    },
    querySelectorAll(seletor) {
      return seletor === '[data-sorteio-slot]' ? selects : [];
    }
  };
}

test('ligarSorteioFases controla placar, rótulo do ausente e opções já usadas', () => {
  const form = criarFormFake();
  const selectA = form.adicionarSelect(criarSelectFake({
    chave: 's1:0',
    fase: 'semifinal',
    opcoes: [
      { value: '' },
      { value: 'H', nome: 'Lado H', selected: true },
      { value: 'C', nome: 'Lado C' }
    ]
  }));
  const selectB = form.adicionarSelect(criarSelectFake({
    chave: 's1:1',
    fase: 'semifinal',
    opcoes: [
      { value: '' },
      { value: 'H', nome: 'Lado H' },
      { value: 'C', nome: 'Lado C' }
    ]
  }));
  const placarA = form.registrar('[data-placar="s1:0"]', {
    value: '2',
    disabled: true,
    dataset: {}
  });
  const placarB = form.registrar('[data-placar="s1:1"]', {
    value: '1',
    disabled: true,
    dataset: {}
  });
  const wo = form.registrar('[data-wo="s1"]', { checked: false });
  const ausente = form.registrar('[data-ausente="s1"]', criarAusenteFake());

  ligarSorteioFases(form);

  assert.equal(selectA.options.find((opcao) => opcao.value === 'H').disabled, false);
  assert.equal(selectB.options.find((opcao) => opcao.value === 'H').disabled, true);
  assert.equal(selectB.options.find((opcao) => opcao.value === 'C').disabled, false);

  assert.equal(placarA.disabled, false);
  assert.equal(placarA.value, '2');
  assert.equal(placarA.dataset.temLado, '1');
  assert.equal(placarB.disabled, true);
  assert.equal(placarB.value, '');
  assert.equal(placarB.dataset.temLado, '0');

  assert.equal(ausente.opcoes[0].textContent, 'Lado H');
  assert.equal(ausente.opcoes[1].textContent, 'Espaço 2');

  selectB.escolher('C');
  assert.equal(placarB.disabled, false);
  assert.equal(placarB.dataset.temLado, '1');
  assert.equal(ausente.opcoes[1].textContent, 'Lado C');
  assert.equal(selectB.options.find((opcao) => opcao.value === 'H').disabled, true);
  assert.equal(selectA.options.find((opcao) => opcao.value === 'C').disabled, true);
  assert.equal(selectA.options.find((opcao) => opcao.value === 'H').disabled, false);

  wo.checked = true;
  selectA.escolher('H');
  assert.equal(placarA.disabled, true);

  wo.checked = false;
  selectA.escolher('');
  assert.equal(placarA.disabled, true);
  assert.equal(placarA.value, '');
  assert.equal(ausente.opcoes[0].textContent, 'Espaço 1');
  assert.equal(selectB.options.find((opcao) => opcao.value === 'H').disabled, false);
});

test('ligarSorteioFases descarta a opção inválida quando o vencedor é trocado', () => {
  const form = criarFormFake();
  const select = form.adicionarSelect(criarSelectFake({
    chave: 's1:0',
    fase: 'semifinal',
    opcoes: [
      { value: '' },
      { value: 'B', nome: 'Lado B', selected: true, invalida: true },
      { value: 'H', nome: 'Lado H' }
    ]
  }));
  const placar = form.registrar('[data-placar="s1:0"]', {
    value: '',
    disabled: true,
    dataset: {}
  });

  ligarSorteioFases(form);
  assert.equal(select.querySelectorAll('option[data-opcao-invalida]').length, 1);
  assert.equal(placar.disabled, false);

  select.escolher('H');
  assert.equal(select.querySelectorAll('option[data-opcao-invalida]').length, 0);
  assert.equal(select.options.some((opcao) => opcao.value === 'B'), false);
  assert.equal(select.value, 'H');

  // Sem selects de sorteio, a função não quebra.
  assert.doesNotThrow(() => ligarSorteioFases(criarFormFake()));
  assert.doesNotThrow(() => ligarSorteioFases(null));
});
