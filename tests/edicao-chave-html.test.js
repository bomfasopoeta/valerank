import test from 'node:test';
import assert from 'node:assert/strict';
import { montarEstruturaChave } from '../js/core/edicao.js';
import { nomesDosVencedoresDaPre, renderizarChave } from '../js/telas/batalha-edicao-chave-html.js';

const EDICAO = {
  id: 'edicao-1',
  tamanho_lado: 1,
  rounds: 3,
  tamanho_chave: 8,
  formato_chave: 'direta',
  wo_como_twolala: false
};

const MCS = [
  { id: 'mc-1', nome: 'MC Um', apelidos: [], usuario_id: null, cidade: 'Jacareí, SP' },
  { id: 'mc-2', nome: 'MC Dois', apelidos: [] }
];

const LADOS = [
  { id: 'lado-1', nome: 'Lado A', integrantes: ['mc-1'] },
  { id: 'lado-2', nome: 'Lado B', integrantes: ['mc-2'] }
];

const CONFRONTO = {
  id: 'confronto-1',
  fase: 'primeira',
  ordem: 1,
  repescagem: false,
  lados: ['lado-1', 'lado-2'],
  vencedor: 'lado-1',
  placar: { 'lado-1': 2, 'lado-2': 0 },
  rounds: 3,
  wo: false,
  ausente: null,
  origem: ['livre', 'livre'],
  links: [null, null]
};

function comContador() {
  let contador = 0;
  return () => `teste-${++contador}`;
}

function ladoDoConfronto(html, id) {
  const match = html.match(
    new RegExp(`data-confronto-id="${id}"[\\s\\S]*?data-lado="([^"]*)"`)
  );
  return match?.[1] ?? null;
}

function colunaDoConfronto(html, id) {
  const match = html.match(
    new RegExp(`data-confronto-id="${id}"[\\s\\S]*?style="grid-column:(\\d+)`)
  );
  return match ? Number(match[1]) : null;
}

test('renderiza a chave editável com espaços, placar e W.O.', () => {
  const html = renderizarChave({
    edicao: EDICAO,
    confrontos: [CONFRONTO],
    lados: LADOS,
    mcs: MCS
  });

  assert.match(html, /Primeira fase/);
  assert.match(html, /Confronto 1/);
  assert.match(html, /data-mc-slot="confronto-1:0:0"/);
  assert.match(html, /data-mc-slot="confronto-1:1:0"/);
  assert.match(html, /data-placar="confronto-1:0"/);
  assert.match(html, /data-placar="confronto-1:1"/);
  assert.match(html, /data-wo="confronto-1"/);
  assert.match(html, /3 rounds/);
  assert.match(html, /max="2"/);
  assert.match(html, /Twolala/);
});

test('espaço do MC é um combobox com cidade e sem datalist', () => {
  const html = renderizarChave({
    edicao: EDICAO,
    confrontos: [CONFRONTO],
    lados: LADOS,
    mcs: MCS
  });

  assert.match(html, /role="combobox"/);
  assert.match(html, /aria-controls="lista-mcs-busca"/);
  assert.match(html, /data-busca-mcs/);
  assert.match(html, /data-cidade-slot="confronto-1:0:0"/);
  assert.match(html, /Jacareí, SP/);
  assert.doesNotMatch(html, /<datalist/);
  assert.doesNotMatch(html, /lista-mcs-chave/);
});

test('combobox mostra a conta vinculada e a cidade do MC', () => {
  const html = renderizarChave({
    edicao: EDICAO,
    confrontos: [CONFRONTO],
    lados: LADOS,
    mcs: [
      { ...MCS[0], usuario_id: 'conta-1' },
      MCS[1]
    ]
  });

  assert.match(html, /data-usuario-id="conta-1"/);
  assert.match(html, /data-nome-vinculado="MC Um"/);
});

test('placar de 5 rounds vai até 3 e não marca twolala', () => {
  const html = renderizarChave({
    edicao: { ...EDICAO, rounds: 5 },
    confrontos: [{
      ...CONFRONTO,
      rounds: 5,
      placar: { 'lado-1': 3, 'lado-2': 0 }
    }],
    lados: LADOS,
    mcs: MCS
  });

  assert.match(html, /5 rounds/);
  assert.match(html, /max="3"/);
  assert.doesNotMatch(html, /Twolala/);
});

test('renderiza a conferência somente leitura sem campos de edição', () => {
  const html = renderizarChave({
    edicao: EDICAO,
    confrontos: [CONFRONTO],
    lados: LADOS,
    mcs: MCS,
    somenteLeitura: true
  });

  assert.doesNotMatch(html, /data-mc-slot/);
  assert.doesNotMatch(html, /data-wo=/);
  assert.match(html, /Decidido/);
  assert.match(html, /MC Um/);
});

test('mostra a pré-fase antes da chave principal', () => {
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'pre-fase',
    quantidadePreFase: 3,
    criarId: comContador()
  });

  const html = renderizarChave({
    edicao: { ...EDICAO, formato_chave: 'pre-fase' },
    confrontos: estrutura,
    lados: [],
    mcs: []
  });

  assert.match(html, /Pré-fase/);
  assert.match(html, /Chave principal/);
  assert.doesNotMatch(html, /data-pre-slot/);
  assert.doesNotMatch(html, /Classificado da pré-fase/);
});

test('põe o vencedor da pré-fase na lista de nomes, sem vaga reservada', () => {
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'pre-fase',
    quantidadePreFase: 2,
    criarId: comContador()
  });

  const pre = estrutura.filter((confronto) => confronto.fase === 'pre');
  pre[0].lados = ['lado-1', 'lado-2'];
  pre[0].vencedor = 'lado-1';
  pre[1].lados = ['lado-3', 'lado-4'];
  pre[1].vencedor = 'lado-3';

  const lados = [
    { id: 'lado-1', integrantes: ['mc-1'] },
    { id: 'lado-2', integrantes: ['mc-2'] },
    { id: 'lado-3', integrantes: ['mc-3'] },
    { id: 'lado-4', integrantes: ['mc-4'] }
  ];
  const mcs = [
    { id: 'mc-1', nome: 'MC Um' },
    { id: 'mc-2', nome: 'MC Dois' },
    { id: 'mc-3', nome: 'MC Três' },
    { id: 'mc-4', nome: 'MC Quatro' }
  ];

  const html = renderizarChave({
    edicao: { ...EDICAO, formato_chave: 'pre-fase' },
    confrontos: estrutura,
    lados,
    mcs
  });

  assert.doesNotMatch(html, /data-pre-slot/);
  assert.doesNotMatch(html, /Pré-fase 1 · MC Um/);

  const nomes = nomesDosVencedoresDaPre(pre, new Map(lados.map((lado) => [lado.id, lado])), new Map(mcs.map((mc) => [mc.id, mc])));
  assert.deepEqual(nomes, ['MC Um', 'MC Três']);

  assert.match(html, /data-busca-mcs/);
  assert.doesNotMatch(html, /<datalist/);

  const primeira = estrutura.filter((confronto) => confronto.fase === 'primeira');
  assert.match(html, new RegExp(`data-mc-slot="${primeira[0].id}:0:0"`));
  assert.match(html, new RegExp(`data-mc-slot="${primeira[0].id}:1:0"`));
});

test('não mostra Lado 1/2 nos espaços livres da chave', () => {
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'direta',
    criarId: comContador()
  });

  const html = renderizarChave({
    edicao: EDICAO,
    confrontos: estrutura,
    lados: [],
    mcs: []
  });

  assert.doesNotMatch(html, /Lado [12]/);
  assert.match(html, /chave-slot__rotulo">Vencedor do confronto 1</);
  assert.match(html, /chave-slot__linha--so-placar/);
});

test('mostra as vagas de repescagem', () => {
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'repescagem',
    quantidadeLados: 6,
    criarId: comContador()
  });

  const html = renderizarChave({
    edicao: { ...EDICAO, formato_chave: 'repescagem' },
    confrontos: estrutura,
    lados: [],
    mcs: []
  });

  assert.match(html, /Repescado/);
  assert.match(html, /data-mc-slot=/);
  assert.match(html, /Quem perdeu a primeira fase/);
});

test('mostra quem faltou no W.O. na conferência', () => {
  const html = renderizarChave({
    edicao: { ...EDICAO, wo_como_twolala: true },
    confrontos: [{
      ...CONFRONTO,
      placar: {},
      wo: true,
      ausente: 'lado-2'
    }],
    lados: LADOS,
    mcs: MCS,
    somenteLeitura: true
  });

  assert.match(html, /W\.O\./);
  assert.match(html, /faltou Lado B \(MC Dois\)/);
  assert.match(html, /Twolala/);
});

test('chave de 8: confrontos 1-2 à esquerda, 3-4 à direita e final no centro', () => {
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'direta',
    criarId: comContador()
  });

  const html = renderizarChave({
    edicao: EDICAO,
    confrontos: estrutura,
    lados: [],
    mcs: []
  });

  const primeira = estrutura.filter((confronto) => confronto.fase === 'primeira');
  assert.equal(ladoDoConfronto(html, primeira[0].id), 'esq');
  assert.equal(ladoDoConfronto(html, primeira[1].id), 'esq');
  assert.equal(ladoDoConfronto(html, primeira[2].id), 'dir');
  assert.equal(ladoDoConfronto(html, primeira[3].id), 'dir');
  assert.equal(colunaDoConfronto(html, primeira[0].id), 1);
  assert.equal(colunaDoConfronto(html, primeira[3].id), 5);

  const semifinais = estrutura.filter((confronto) => confronto.fase === 'semifinal');
  assert.equal(ladoDoConfronto(html, semifinais[0].id), 'esq');
  assert.equal(ladoDoConfronto(html, semifinais[1].id), 'dir');
  assert.equal(colunaDoConfronto(html, semifinais[0].id), 2);
  assert.equal(colunaDoConfronto(html, semifinais[1].id), 4);

  const final = estrutura.find((confronto) => confronto.fase === 'final');
  assert.equal(ladoDoConfronto(html, final.id), 'centro');
  assert.equal(colunaDoConfronto(html, final.id), 3);
  assert.doesNotMatch(html, /chave__rolagem-dica/);
});

test('mostra a fase no topo de cada coluna e destaca a final', () => {
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'direta',
    criarId: comContador()
  });

  const html = renderizarChave({
    edicao: EDICAO,
    confrontos: estrutura,
    lados: [],
    mcs: []
  });

  assert.equal((html.match(/>Primeira fase<\/span>/g) ?? []).length, 2);
  assert.equal((html.match(/>Semifinal<\/span>/g) ?? []).length, 2);
  assert.match(html, />Final<\/span>/);
  assert.match(html, /chave__coluna-rotulo--final/);
  assert.match(html, /chave-conf--final/);
  assert.doesNotMatch(html, /chave-conf__fase/);
});

test('chave de 16: confrontos 1-4 à esquerda, 5-8 à direita e final no centro', () => {
  const estrutura = montarEstruturaChave({
    tamanhoChave: 16,
    formatoChave: 'direta',
    criarId: comContador()
  });

  const html = renderizarChave({
    edicao: { ...EDICAO, tamanho_chave: 16 },
    confrontos: estrutura,
    lados: [],
    mcs: []
  });

  const primeira = estrutura.filter((confronto) => confronto.fase === 'primeira');
  primeira.forEach((confronto, indice) => {
    assert.equal(ladoDoConfronto(html, confronto.id), indice < 4 ? 'esq' : 'dir');
    assert.equal(colunaDoConfronto(html, confronto.id), indice < 4 ? 1 : 7);
  });

  const segunda = estrutura.filter((confronto) => confronto.fase === 'segunda');
  segunda.forEach((confronto, indice) => {
    assert.equal(ladoDoConfronto(html, confronto.id), indice < 2 ? 'esq' : 'dir');
    assert.equal(colunaDoConfronto(html, confronto.id), indice < 2 ? 2 : 6);
  });

  const semifinais = estrutura.filter((confronto) => confronto.fase === 'semifinal');
  assert.equal(ladoDoConfronto(html, semifinais[0].id), 'esq');
  assert.equal(ladoDoConfronto(html, semifinais[1].id), 'dir');
  assert.equal(colunaDoConfronto(html, semifinais[0].id), 3);
  assert.equal(colunaDoConfronto(html, semifinais[1].id), 5);

  const final = estrutura.find((confronto) => confronto.fase === 'final');
  assert.equal(ladoDoConfronto(html, final.id), 'centro');
  assert.equal(colunaDoConfronto(html, final.id), 4);
  assert.match(html, /chave__rolagem-dica/);
  assert.match(html, /Deslize para o lado/);
});

test('pré-fase fica em seção separada acima do bracket', () => {
  const estrutura = montarEstruturaChave({
    tamanhoChave: 8,
    formatoChave: 'pre-fase',
    quantidadePreFase: 3,
    criarId: comContador()
  });

  const html = renderizarChave({
    edicao: { ...EDICAO, formato_chave: 'pre-fase' },
    confrontos: estrutura,
    lados: [],
    mcs: []
  });

  assert.ok(html.indexOf('chave__pre') < html.indexOf('chave__bracket'));
});
