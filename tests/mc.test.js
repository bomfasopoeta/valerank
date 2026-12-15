import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filtrarMcsDaBatalha,
  mensagensDaUniaoMc,
  montarResumoMc,
  normalizarCidade,
  normalizarTextoMc,
  podeCancelarReivindicacao,
  rotuloStatusReivindicacao,
  validarCidade
} from '../js/core/mc.js';

const LADOS_8 = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((id) => ({
  id,
  nome: `Lado ${id}`,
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

function item(numero) {
  return {
    edicao: {
      id: `edicao-${numero}`,
      numero,
      data: '2026-12-08',
      temporada_id: 'temp-1',
      tamanho_chave: 8,
      formato_chave: 'direta',
      conta_pontos: true,
      especial: false,
      especial_efeito: null,
      especial_multiplicador: null,
      especial_bonus: null,
      especial_afeta_twolala: false,
      wo_ausente_pontua: false,
      wo_como_twolala: false,
      rounds: 3,
      regras_snapshot: REGRAS_8
    },
    lados: LADOS_8,
    confrontos: CONFRONTOS_8
  };
}

function vinculo(partes) {
  return {
    status: 'aprovada',
    batalha_id: 'b1',
    batalha_nome: 'Batalha A',
    batalha_slug: 'batalha-a',
    mc_id: 'A',
    mc_nome: 'MC A',
    ...partes
  };
}

test('rotula as situações do pedido de vínculo', () => {
  assert.equal(rotuloStatusReivindicacao('pendente'), 'Aguardando o organizador');
  assert.equal(rotuloStatusReivindicacao('aprovada'), 'Vinculado');
  assert.equal(rotuloStatusReivindicacao('recusada'), 'Recusado');
  assert.equal(rotuloStatusReivindicacao('cancelada'), 'Cancelado');
  assert.equal(rotuloStatusReivindicacao('outra'), 'Desconhecido');
});

test('só pedido pendente pode ser cancelado', () => {
  assert.equal(podeCancelarReivindicacao('pendente'), true);
  assert.equal(podeCancelarReivindicacao('aprovada'), false);
  assert.equal(podeCancelarReivindicacao('recusada'), false);
  assert.equal(podeCancelarReivindicacao('cancelada'), false);
});

test('cidade do MC é opcional e limitada a 80 caracteres', () => {
  assert.equal(normalizarCidade('  Jacareí,   SP  '), 'Jacareí, SP');
  assert.equal(normalizarCidade(null), '');
  assert.equal(validarCidade(''), null);
  assert.equal(validarCidade('  '), null);
  assert.equal(validarCidade('Jacareí, SP'), null);
  assert.match(validarCidade('J'), /2 a 80/);
  assert.match(validarCidade('x'.repeat(81)), /2 a 80/);
});

test('resumo separa as batalhas e não soma pontos entre elas', () => {
  const dados = new Map([
    ['b1', { porEdicao: new Map([['edicao-1', item(1)]]) }],
    ['b2', { porEdicao: new Map([['edicao-2', item(2)]]) }]
  ]);

  const resumos = montarResumoMc([
    vinculo({}),
    vinculo({}),
    vinculo({
      batalha_id: 'b2',
      batalha_nome: 'Batalha B',
      batalha_slug: 'batalha-b',
      mc_id: 'E',
      mc_nome: 'MC E'
    }),
    vinculo({
      batalha_id: 'b3',
      batalha_nome: 'Batalha C',
      batalha_slug: 'batalha-c',
      mc_id: 'X',
      mc_nome: 'MC X'
    }),
    vinculo({
      status: 'pendente',
      batalha_id: 'b1',
      mc_id: 'B',
      mc_nome: 'MC B'
    })
  ], dados);

  assert.equal(resumos.length, 3);
  assert.deepEqual(resumos.map((grupo) => grupo.batalhaNome), [
    'Batalha A',
    'Batalha B',
    'Batalha C'
  ]);

  const [primeira, segunda, terceira] = resumos;

  assert.equal(primeira.nomes.length, 1);
  assert.equal(primeira.nomes[0].mcId, 'A');
  assert.equal(primeira.nomes[0].encontrado, true);
  assert.equal(primeira.nomes[0].posicao, 1);
  assert.equal(primeira.nomes[0].pontos, 7);
  assert.equal(primeira.nomes[0].twolalas, 2);
  assert.equal(primeira.nomes[0].titulos, 1);
  assert.equal(primeira.nomes[0].vices, 0);
  assert.equal(primeira.nomes[0].participacoes, 1);
  assert.equal(primeira.nomes[0].edicoes, 1);

  assert.equal(segunda.nomes[0].mcId, 'E');
  assert.equal(segunda.nomes[0].posicao, 2);
  assert.equal(segunda.nomes[0].pontos, 5);
  assert.equal(segunda.nomes[0].vices, 1);

  assert.match(terceira.erro, /Não foi possível carregar/);
  assert.equal(terceira.nomes[0].encontrado, false);
});

test('resumo marca nome sem campanha e batalha sem edição publicada', () => {
  const dados = new Map([
    ['b1', { porEdicao: new Map([['edicao-1', item(1)]]) }],
    ['b2', { porEdicao: new Map() }]
  ]);

  const resumos = montarResumoMc([
    vinculo({ mc_id: 'Z', mc_nome: 'MC Z' }),
    vinculo({
      batalha_id: 'b2',
      batalha_nome: 'Batalha B',
      mc_id: 'Y',
      mc_nome: 'MC Y'
    })
  ], dados);

  assert.equal(resumos[0].nomes[0].encontrado, false);
  assert.equal(resumos[0].semDados, false);
  assert.equal(resumos[1].semDados, true);
});

test('resumo aceita listas vazias', () => {
  assert.deepEqual(montarResumoMc(), []);
  assert.deepEqual(montarResumoMc(null, null), []);
  assert.deepEqual(montarResumoMc([vinculo({ status: 'recusada' })]), []);
});

test('busca da aba de MCs ignora acentos, caixa e espaços', () => {
  assert.equal(normalizarTextoMc('  Jacareí,   SP '), 'jacarei, sp');
  assert.equal(normalizarTextoMc(null), '');

  const mcs = [
    {
      nome: 'Bomfim',
      apelidos: ['Bom'],
      conta_nome: 'Bomfim Silva',
      conta_cidade: 'Jacareí, SP'
    },
    {
      nome: 'MC Sem Conta',
      apelidos: [],
      conta_nome: null,
      conta_cidade: null
    }
  ];

  assert.equal(filtrarMcsDaBatalha(mcs, '').length, 2);
  assert.deepEqual(
    filtrarMcsDaBatalha(mcs, 'bomfim').map((mc) => mc.nome),
    ['Bomfim']
  );
  assert.deepEqual(
    filtrarMcsDaBatalha(mcs, 'JACAREI').map((mc) => mc.nome),
    ['Bomfim']
  );
  assert.deepEqual(
    filtrarMcsDaBatalha(mcs, 'bom').map((mc) => mc.nome),
    ['Bomfim']
  );
  assert.deepEqual(
    filtrarMcsDaBatalha(mcs, 'sem conta').map((mc) => mc.nome),
    ['MC Sem Conta']
  );
  assert.deepEqual(filtrarMcsDaBatalha(mcs, 'inexistente'), []);
  assert.deepEqual(filtrarMcsDaBatalha(null, 'x'), []);
});


test('uniao confirma o que foi movido e avisa edicoes repetidas', () => {
  const simples = mensagensDaUniaoMc({
    principal_nome: 'Bomfim',
    duplicado_nome: 'Bomfim MC',
    lados: 2,
    pedidos: 0,
    edicoes_repetidas: 0
  });

  assert.deepEqual(simples, [
    {
      texto: '\u201cBomfim MC\u201d foi unido a \u201cBomfim\u201d (2 participa\u00e7\u00f5es).',
      tipo: 'sucesso'
    }
  ]);

  const comTudo = mensagensDaUniaoMc({
    principal_nome: 'Bomfim',
    duplicado_nome: 'Bomfim MC',
    lados: 1,
    pedidos: 1,
    edicoes_repetidas: 1
  });

  assert.equal(comTudo.length, 2);
  assert.equal(comTudo[0].tipo, 'sucesso');
  assert.equal(comTudo[0].texto, '\u201cBomfim MC\u201d foi unido a \u201cBomfim\u201d (1 participa\u00e7\u00e3o e 1 pedido).');
  assert.equal(comTudo[1].tipo, 'info');
  assert.match(comTudo[1].texto, /mais de um lado em 1 edi\u00e7\u00e3o/);
  assert.match(comTudo[1].texto, /melhor campanha/);
});

test('uniao sem dados devolve confirmacao neutra', () => {
  const mensagens = mensagensDaUniaoMc();

  assert.equal(mensagens.length, 1);
  assert.equal(mensagens[0].tipo, 'sucesso');
  assert.equal(
    mensagens[0].texto,
    '\u201co nome que sumiu\u201d foi unido a \u201co nome que ficou\u201d.'
  );
});

test('uniao avisa plural em varias edicoes repetidas', () => {
  const [, aviso] = mensagensDaUniaoMc({
    principal_nome: 'Bomfim',
    duplicado_nome: 'Bomfim MC',
    edicoes_repetidas: 3
  });

  assert.match(aviso.texto, /em 3 edi\u00e7\u00f5es/);
});

test('resumo inclui ajuste manual de MC sem edição publicada', () => {
  const dados = new Map([
    [
      'b2',
      {
        porEdicao: new Map(),
        ajustes: [
          {
            id: 'a1',
            temporada_id: 't1',
            mc_id: 'Y',
            tipo: 'bonus',
            valor: 4,
            motivo: 'motivo só da equipe'
          }
        ]
      }
    ]
  ]);

  const resumos = montarResumoMc([
    vinculo({
      batalha_id: 'b2',
      batalha_nome: 'Batalha B',
      batalha_slug: 'batalha-b',
      mc_id: 'Y',
      mc_nome: 'MC Y'
    })
  ], dados);

  assert.equal(resumos.length, 1);
  assert.equal(resumos[0].semDados, false);
  assert.equal(resumos[0].nomes[0].encontrado, true);
  assert.equal(resumos[0].nomes[0].posicao, 1);
  assert.equal(resumos[0].nomes[0].pontos, 4);
  assert.equal(resumos[0].nomes[0].twolalas, 0);
  assert.equal(resumos[0].nomes[0].titulos, 0);
  assert.equal(resumos[0].nomes[0].participacoes, 0);
  assert.equal(resumos[0].nomes[0].edicoes, 0);
});

test('resumo soma ajuste ao total do MC que já tem edição', () => {
  const dados = new Map([
    [
      'b1',
      {
        porEdicao: new Map([['edicao-1', item(1)]]),
        ajustes: [
          { id: 'a1', temporada_id: 't1', mc_id: 'A', tipo: 'bonus', valor: 10 },
          { id: 'a2', temporada_id: 't1', mc_id: 'A', tipo: 'punicao', valor: 2 }
        ]
      }
    ]
  ]);

  const resumos = montarResumoMc([vinculo({})], dados);
  const nome = resumos[0].nomes[0];

  assert.equal(nome.encontrado, true);
  assert.equal(nome.pontos, 15);
  assert.equal(nome.twolalas, 2);
  assert.equal(nome.titulos, 1);
  assert.equal(nome.vices, 0);
  assert.equal(nome.participacoes, 1);
  assert.equal(nome.edicoes, 1);
});

test('uniao menciona ajustes manuais movidos em singular e plural', () => {
  const [um] = mensagensDaUniaoMc({
    principal_nome: 'Bomfim',
    duplicado_nome: 'Bomfim MC',
    ajustes: 1
  });
  assert.equal(
    um.texto,
    '\u201cBomfim MC\u201d foi unido a \u201cBomfim\u201d (1 ajuste manual).'
  );

  const [varios] = mensagensDaUniaoMc({
    principal_nome: 'Bomfim',
    duplicado_nome: 'Bomfim MC',
    lados: 2,
    pedidos: 1,
    ajustes: 3
  });
  assert.equal(
    varios.texto,
    '\u201cBomfim MC\u201d foi unido a \u201cBomfim\u201d (2 participa\u00e7\u00f5es, 1 pedido e 3 ajustes manuais).'
  );
});

test('uniao menciona itens de ranking e titulos historicos movidos', () => {
  const [mensagem] = mensagensDaUniaoMc({
    principal_nome: 'Bomfim',
    duplicado_nome: 'Bomfim MC',
    rankings: 2,
    titulos: 1
  });

  assert.equal(
    mensagem.texto,
    '\u201cBomfim MC\u201d foi unido a \u201cBomfim\u201d (2 itens de ranking e 1 título histórico).'
  );
});
