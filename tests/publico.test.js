import test from 'node:test';
import assert from 'node:assert/strict';
import {
  anoDaEdicao,
  calcularRankingPublico,
  filtrarBatalhasPublicas,
  montarCampeoes,
  montarHistoricoPublico,
  montarTextoRanking,
  ultimaDataDasEdicoes,
  vencedoresDaEdicao
} from '../js/core/publico.js';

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

function edicao({ numero = 1, data = '2026-12-08', contaPontos = true } = {}) {
  return {
    id: `edicao-${numero}`,
    numero,
    data,
    temporada_id: 'temp-1',
    tamanho_chave: 8,
    formato_chave: 'direta',
    conta_pontos: contaPontos,
    especial: false,
    especial_efeito: null,
    especial_multiplicador: null,
    especial_bonus: null,
    especial_afeta_twolala: false,
    wo_ausente_pontua: false,
    wo_como_twolala: false,
    rounds: 3,
    regras_snapshot: REGRAS_8
  };
}

function item(numero = 1, opcoes = {}) {
  return {
    edicao: edicao({ numero, ...opcoes }),
    lados: LADOS_8,
    confrontos: CONFRONTOS_8
  };
}

test('busca pública ignora acentos e caixa no nome e na cidade', () => {
  const batalhas = [
    { id: '1', nome: 'Batalha da Vila', cidade: 'São José dos Campos', demo: false },
    { id: '2', nome: 'Rima Forte', cidade: 'Jacareí', demo: false },
    { id: '3', nome: 'Sem cidade', cidade: null, demo: false }
  ];

  assert.deepEqual(
    filtrarBatalhasPublicas(batalhas, 'sao jose').map((item) => item.id),
    ['1']
  );
  assert.deepEqual(
    filtrarBatalhasPublicas(batalhas, 'JACAREI').map((item) => item.id),
    ['2']
  );
  assert.deepEqual(
    filtrarBatalhasPublicas(batalhas, 'vila').map((item) => item.id),
    ['1']
  );
  assert.deepEqual(
    filtrarBatalhasPublicas(batalhas, '   ').map((item) => item.id),
    ['1', '2', '3']
  );
});

test('busca pública não mostra batalha de demonstração', () => {
  const batalhas = [
    { id: 'demo', nome: 'Batalha Demonstração', cidade: 'Jacareí', demo: true },
    { id: 'real', nome: 'Batalha Real', cidade: 'Jacareí', demo: false }
  ];

  const resultado = filtrarBatalhasPublicas(batalhas, 'batalha');
  assert.deepEqual(resultado.map((batalha) => batalha.id), ['real']);
});

test('busca pública aceita lista vazia ou inválida', () => {
  assert.deepEqual(filtrarBatalhasPublicas(), []);
  assert.deepEqual(filtrarBatalhasPublicas(null, 'x'), []);
});

test('ranking público soma pontos, twolalas, títulos, vices e participações', () => {
  const { linhas } = calcularRankingPublico([item(1), item(2)]);
  const porMc = Object.fromEntries(linhas.map((linha) => [linha.mcId, linha]));

  assert.equal(porMc.A.posicao, 1);
  assert.equal(porMc.A.pontos, 14);
  assert.equal(porMc.A.twolalas, 4);
  assert.equal(porMc.A.titulos, 2);
  assert.equal(porMc.A.participacoes, 2);
  assert.equal(porMc.A.edicoes.length, 2);

  assert.equal(porMc.E.posicao, 2);
  assert.equal(porMc.E.pontos, 10);
  assert.equal(porMc.E.vices, 2);

  assert.equal(porMc.C.pontos, 4);
  assert.equal(porMc.H.pontos, 4);
});

test('ranking público ordena as campanhas pelo número da edição', () => {
  const { linhas } = calcularRankingPublico([item(2), item(1)]);
  const linhaA = linhas.find((linha) => linha.mcId === 'A');
  assert.deepEqual(linhaA.edicoes.map((campanha) => campanha.numero), [1, 2]);
});

test('edição somente registro zera pontos mas mantém títulos, twolalas e vices', () => {
  const { linhas } = calcularRankingPublico([
    item(1),
    item(2, { contaPontos: false })
  ]);
  const porMc = Object.fromEntries(linhas.map((linha) => [linha.mcId, linha]));

  assert.equal(porMc.A.pontos, 7);
  assert.equal(porMc.A.twolalas, 4);
  assert.equal(porMc.A.titulos, 2);
  assert.equal(porMc.E.pontos, 5);
  assert.equal(porMc.E.vices, 2);

  const campanha2 = porMc.A.edicoes.find((campanha) => campanha.numero === 2);
  assert.equal(campanha2.contaPontos, false);
  assert.equal(campanha2.pontos, 0);
  assert.equal(campanha2.twolalas, 2);
  assert.equal(campanha2.titulos, 1);
});

test('ranking público usa o desempate do snapshot da edição', () => {
  const comCriterios = item(1);
  comCriterios.edicao.regras_snapshot = {
    ...REGRAS_8,
    desempate: ['twolalas', 'pontos']
  };

  const { criterios, linhas } = calcularRankingPublico([comCriterios]);
  assert.deepEqual(criterios, ['twolalas', 'pontos']);
  assert.equal(linhas[0].twolalas, 2);
  assert.deepEqual(
    linhas.slice(0, 2).map((linha) => linha.mcId),
    ['A', 'E']
  );
  assert.equal(linhas[2].twolalas, 0);
});

test('ranking público sem itens devolve lista vazia', () => {
  const { linhas, criterios } = calcularRankingPublico();
  assert.deepEqual(linhas, []);
  assert.ok(Array.isArray(criterios));
});

test('vencedores da edição saem do lado campeão da final', () => {
  const dupla = {
    confrontos: [{ fase: 'final', vencedor: 'lado-2' }],
    lados: [
      { id: 'lado-1', integrantes: ['mc-1'] },
      { id: 'lado-2', integrantes: ['mc-2', 'mc-3'] }
    ]
  };

  assert.deepEqual(vencedoresDaEdicao(dupla), {
    ladoId: 'lado-2',
    mcIds: ['mc-2', 'mc-3']
  });
  assert.deepEqual(vencedoresDaEdicao(), { ladoId: null, mcIds: [] });
});

test('campeões agrupam por ano e contam títulos por MC', () => {
  const nomes = new Map([
    ['A', 'MC Alfa'],
    ['E', 'MC Eco']
  ]);
  const campeoes = montarCampeoes([
    item(1, { data: '2025-11-10' }),
    item(2, { data: '2026-03-02' }),
    {
      edicao: edicao({ numero: 3, data: '2026-06-01' }),
      lados: LADOS_8,
      confrontos: [{ id: 'f', fase: 'final', lados: ['A', 'E'], vencedor: 'E' }]
    }
  ], nomes);

  assert.equal(campeoes.anos.length, 2);
  assert.equal(campeoes.anos[0].ano, '2026');
  assert.equal(campeoes.anos[0].edicoes.length, 2);
  assert.equal(campeoes.anos[1].ano, '2025');

  const totais = Object.fromEntries(campeoes.totais.map((linha) => [linha.mcId, linha.titulos]));
  assert.equal(totais.A, 2);
  assert.equal(totais.E, 1);
});

test('campeões ignoram edição sem final definida', () => {
  const campeoes = montarCampeoes([{
    edicao: edicao(),
    lados: LADOS_8,
    confrontos: [{ id: 'f', fase: 'final', lados: ['A', 'E'], vencedor: null }]
  }], new Map());

  assert.deepEqual(campeoes.anos, []);
  assert.deepEqual(campeoes.totais, []);
});

test('ano da edição sai da data e tem fallback', () => {
  assert.equal(anoDaEdicao({ data: '2026-12-08' }), '2026');
  assert.equal(anoDaEdicao({ data: null }), 'Sem ano');
});

test('última data considera só as edições informadas', () => {
  assert.equal(
    ultimaDataDasEdicoes([item(1), item(2, { data: '2026-12-09' })]),
    '2026-12-09'
  );
  assert.equal(ultimaDataDasEdicoes([]), null);
});

test('texto do Copiar ranking segue o formato aprovado', () => {
  const texto = montarTextoRanking({
    batalha: { nome: 'Batalha Teste' },
    rotuloPeriodo: 'TEMPORADA 1',
    linhas: [
      { posicao: 1, nome: 'MC Alfa', pontos: 46, twolalas: 3 },
      { posicao: 2, nome: 'MC Eco', pontos: 6, twolalas: 1 }
    ],
    dataReferencia: '2026-12-08'
  });

  assert.equal(
    texto,
    [
      '🏆 RANKING — Batalha Teste — TEMPORADA 1',
      '📅 08/12/2026',
      '1º MC Alfa — 46 pts — 3 twolalas',
      '2º MC Eco — 6 pts — 1 twolala'
    ].join('\n')
  );
});

test('texto do Copiar ranking funciona sem data e no singular/plural', () => {
  const texto = montarTextoRanking({
    batalha: {},
    rotuloPeriodo: 'ANUAL',
    linhas: [{ posicao: 1, nome: 'MC Zero', pontos: 0, twolalas: 0 }]
  });

  assert.equal(texto, [
    '🏆 RANKING — Batalha — ANUAL',
    '1º MC Zero — 0 pts — 0 twolalas'
  ].join('\n'));
});

test('ranking público soma bônus e subtrai punição sem alterar os outros números', () => {
  const base = calcularRankingPublico([item(1)]);
  const antes = base.linhas.find((linha) => linha.mcId === 'A');

  const ajustes = [
    {
      id: 'aj-1',
      temporada_id: 'temp-1',
      mc_id: 'A',
      tipo: 'bonus',
      valor: 10,
      motivo: 'SEGREDO DO MOTIVO',
      criado_por: 'u-1',
      autor_nome: 'Autor Secreto'
    },
    {
      id: 'aj-2',
      temporada_id: 'temp-1',
      mc_id: 'A',
      tipo: 'punicao',
      valor: 3,
      motivo: 'OUTRO SEGREDO'
    }
  ];

  const { linhas } = calcularRankingPublico([item(1)], { ajustes });
  const depois = linhas.find((linha) => linha.mcId === 'A');

  assert.equal(depois.pontos, antes.pontos + 7);
  assert.equal(depois.twolalas, antes.twolalas);
  assert.equal(depois.titulos, antes.titulos);
  assert.equal(depois.vices, antes.vices);
  assert.equal(depois.participacoes, antes.participacoes);
  assert.equal(depois.edicoes.length, antes.edicoes.length);

  assert.deepEqual(depois.ajustes, [
    { id: 'aj-1', temporadaId: 'temp-1', tipo: 'bonus', valor: 10, efeito: 10 },
    { id: 'aj-2', temporadaId: 'temp-1', tipo: 'punicao', valor: 3, efeito: -3 }
  ]);
  assert.equal('motivo' in depois.ajustes[0], false);
  assert.equal('autor_nome' in depois.ajustes[0], false);
  assert.equal('criado_por' in depois.ajustes[0], false);
  assert.doesNotMatch(JSON.stringify(depois), /SEGREDO|Autor Secreto/);
});

test('ranking público mostra MC que só tem ajuste manual, sem edição no período', () => {
  const { linhas } = calcularRankingPublico([], {
    ajustes: [
      { id: 'aj-9', temporada_id: 't1', mc_id: 'Z', tipo: 'bonus', valor: 5 },
      { id: 'aj-10', temporada_id: 't1', mc_id: 'Z', tipo: 'punicao', valor: 2 }
    ]
  });

  assert.equal(linhas.length, 1);
  const linha = linhas[0];
  assert.equal(linha.mcId, 'Z');
  assert.equal(linha.posicao, 1);
  assert.equal(linha.pontos, 3);
  assert.equal(linha.twolalas, 0);
  assert.equal(linha.titulos, 0);
  assert.equal(linha.vices, 0);
  assert.equal(linha.participacoes, 0);
  assert.deepEqual(linha.edicoes, []);
  assert.equal(linha.ajustes.length, 2);
});

test('ranking público ignora ajustes inválidos e reordena pelo total com ajustes', () => {
  const { linhas } = calcularRankingPublico([item(1)], {
    ajustes: [
      { id: 'aj-b', temporada_id: 't1', mc_id: 'B', tipo: 'bonus', valor: 100 },
      { id: 'aj-zero', temporada_id: 't1', mc_id: 'A', tipo: 'punicao', valor: 0 },
      { id: 'aj-tipo', temporada_id: 't1', mc_id: 'A', tipo: 'outro', valor: 5 },
      { id: 'aj-alto', temporada_id: 't1', mc_id: 'A', tipo: 'bonus', valor: 1000 },
      { id: 'aj-neg', temporada_id: 't1', mc_id: 'A', tipo: 'bonus', valor: -5 },
      { id: 'aj-sem-mc', temporada_id: 't1', mc_id: '', tipo: 'bonus', valor: 5 }
    ]
  });

  assert.equal(linhas[0].mcId, 'B');
  assert.equal(linhas[0].pontos, 101);
  assert.equal(linhas[0].ajustes.length, 1);
  assert.equal(linhas[0].ajustes[0].id, 'aj-b');

  const a = linhas.find((linha) => linha.mcId === 'A');
  assert.equal(a.pontos, 7);
  assert.deepEqual(a.ajustes, []);
});

test('ranking público aceita ajustes ausentes ou inválidos', () => {
  const semOpcoes = calcularRankingPublico([item(1)]);
  const comOpcoesVazias = calcularRankingPublico([item(1)], {});
  const comAjustesInvalidos = calcularRankingPublico([item(1)], { ajustes: 'nada' });

  assert.equal(semOpcoes.linhas.length, 8);
  assert.deepEqual(comOpcoesVazias.linhas, semOpcoes.linhas);
  assert.deepEqual(comAjustesInvalidos.linhas, semOpcoes.linhas);
  assert.ok(semOpcoes.linhas.every((linha) => Array.isArray(linha.ajustes) && linha.ajustes.length === 0));
});

test('histórico público usa o nome atual do MC e agrupa por ano', () => {
  const historico = {
    rankings: [
      {
        id: 'r1',
        ano: 2025,
        rotulo: 'Anual',
        escopo: 'anual',
        listas: [{
          id: 'l1',
          metrica: 'pontos',
          completa: true,
          itens: [
            { mc_id: 'mc-a', nome: 'Nome antigo', posicao: 1, valor: 10 },
            { mc_id: null, nome: 'MC sem vínculo', posicao: 2, valor: 8 }
          ]
        }]
      },
      { id: 'r2', ano: 2026, rotulo: 'Temporada 2026', escopo: 'temporada', listas: [] }
    ],
    titulos: [
      { id: 't2', ano: 2025, numero: 2, ordem: 2, mcs: [{ mc_id: 'mc-a', nome: 'Nome antigo' }] },
      { id: 't1', ano: 2025, numero: 1, ordem: 1, mcs: [{ mc_id: null, nome: 'MC Beta' }] }
    ]
  };

  const resultado = montarHistoricoPublico(historico, new Map([['mc-a', 'MC Atual']]));

  assert.equal(resultado.rankings[0].listas[0].itens[0].nome, 'MC Atual');
  assert.equal(resultado.rankings[0].listas[0].itens[1].nome, 'MC sem vínculo');
  assert.deepEqual(resultado.anos.map((grupo) => grupo.ano), ['2026', '2025']);
  assert.deepEqual(resultado.anos[1].titulos.map((titulo) => titulo.numero), [1, 2]);
  assert.deepEqual(resultado.titulos[0].campeoes, ['MC Beta']);
  assert.equal(resultado.anos[0].rankings[0].rotulo, 'Temporada 2026');
});

test('histórico público vazio devolve listas vazias', () => {
  const resultado = montarHistoricoPublico(null, new Map());
  assert.deepEqual(resultado, { rankings: [], titulos: [], anos: [] });
});
