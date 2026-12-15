import test from 'node:test';
import assert from 'node:assert/strict';
import {
  agruparBatalhasDoMc,
  apelidosDaConta,
  historicoDasTemporadas,
  historicoImportadoDoMc,
  montarHistoricoDoMc,
  resumoDaTemporadaAberta,
  separarBatalhasDoMc
} from '../js/core/mc-publico.js';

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

function item(numero, temporadaId) {
  return {
    edicao: {
      id: `edicao-${numero}`,
      numero,
      data: '2025-12-08',
      temporada_id: temporadaId,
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

const LINHAS = [
  {
    batalha_id: 'batalha-a',
    batalha_nome: 'Batalha A',
    batalha_slug: 'batalha-a',
    batalha_cidade: 'Jacareí',
    batalha_demo: false,
    mc_id: 'mc-1',
    mc_nome: 'MC Um',
    mc_apelidos: ['Umzinho'],
    mc_cidade: 'Jacareí, SP',
    temporada_id: 'temp-a-2026',
    temporada_nome: 'Temporada 2026'
  },
  {
    batalha_id: 'batalha-a',
    batalha_nome: 'Batalha A',
    batalha_slug: 'batalha-a',
    batalha_cidade: 'Jacareí',
    batalha_demo: false,
    mc_id: 'mc-1',
    mc_nome: 'MC Um',
    mc_apelidos: ['Umzinho'],
    mc_cidade: 'Jacareí, SP',
    temporada_id: 'temp-a-2026',
    temporada_nome: 'Temporada 2026'
  },
  {
    batalha_id: 'batalha-b',
    batalha_nome: 'Batalha B',
    batalha_slug: 'batalha-b',
    batalha_cidade: 'Taubaté',
    batalha_demo: false,
    mc_id: 'mc-2',
    mc_nome: 'MC Dois',
    mc_apelidos: [],
    mc_cidade: 'Jacareí, SP',
    temporada_id: null,
    temporada_nome: null
  }
];

test('agrupa as batalhas por conta sem repetir o mesmo nome', () => {
  const grupos = agruparBatalhasDoMc(LINHAS);

  assert.equal(grupos.length, 2);
  assert.deepEqual(grupos.map((grupo) => grupo.batalhaNome), ['Batalha A', 'Batalha B']);

  const batalhaA = grupos[0];
  assert.equal(batalhaA.batalhaSlug, 'batalha-a');
  assert.equal(batalhaA.nomes.length, 1);
  assert.equal(batalhaA.nomes[0].mcId, 'mc-1');
  assert.deepEqual(batalhaA.nomes[0].apelidos, ['Umzinho']);
  assert.deepEqual(batalhaA.temporada, {
    id: 'temp-a-2026',
    nome: 'Temporada 2026'
  });

  assert.equal(grupos[1].temporada, null);
  assert.deepEqual(agruparBatalhasDoMc(), []);
});

test('separa o que está em disputa do que já encerrou', () => {
  const { emDisputa, encerradas } = separarBatalhasDoMc(agruparBatalhasDoMc(LINHAS));

  assert.deepEqual(emDisputa.map((grupo) => grupo.batalhaId), ['batalha-a']);
  assert.deepEqual(encerradas.map((grupo) => grupo.batalhaId), ['batalha-b']);
  assert.deepEqual(separarBatalhasDoMc(), { emDisputa: [], encerradas: [] });
});

test('apelidos da conta juntam nomes das batalhas sem repetir', () => {
  const grupos = agruparBatalhasDoMc([
    ...LINHAS,
    {
      batalha_id: 'batalha-b',
      batalha_nome: 'Batalha B',
      mc_id: 'mc-3',
      mc_nome: 'MC Um B',
      mc_apelidos: ['Umzinho', 'MC Um'],
      temporada_id: null
    }
  ]);

  assert.deepEqual(apelidosDaConta(grupos, 'MC Um'), ['Umzinho', 'MC Dois', 'MC Um B']);
  assert.deepEqual(apelidosDaConta(grupos, 'MC Um B'), ['MC Um', 'Umzinho', 'MC Dois']);
  assert.deepEqual(apelidosDaConta(), []);
});

function dadosDaBatalha() {
  const fechada = item(1, 'temp-a-2025');
  const aberta = item(2, 'temp-a-2026');

  return {
    temporadas: [
      { id: 'temp-a-2025', nome: 'Temporada 2025', encerrada_em: '2025-12-31T12:00:00Z' },
      { id: 'temp-a-2026', nome: 'Temporada 2026', encerrada_em: null }
    ],
    edicoes: [fechada.edicao, aberta.edicao],
    porEdicao: new Map([
      [fechada.edicao.id, fechada],
      [aberta.edicao.id, aberta]
    ]),
    ajustes: []
  };
}

function grupoComMc(mcId = 'A', nome = 'MC Um') {
  return {
    temporada: { id: 'temp-a-2026', nome: 'Temporada 2026' },
    nomes: [{ mcId, nome, apelidos: [] }]
  };
}

test('resumo da temporada aberta usa só as edições daquela temporada', () => {
  const resumo = resumoDaTemporadaAberta(grupoComMc(), dadosDaBatalha());

  assert.equal(resumo.erro, null);
  assert.equal(resumo.semDados, false);
  assert.equal(resumo.nomes.length, 1);

  const [nome] = resumo.nomes;
  assert.equal(nome.mcId, 'A');
  assert.equal(nome.encontrado, true);
  assert.equal(nome.posicao, 1);
  assert.equal(nome.titulos, 1);
  assert.equal(nome.participacoes, 1);
  assert.equal(nome.edicoes, 1);
  assert.ok(nome.pontos > 0);
});

test('resumo avisa quando a temporada aberta ainda não tem dados', () => {
  const dados = { ...dadosDaBatalha(), edicoes: [], porEdicao: new Map() };

  const resumo = resumoDaTemporadaAberta(grupoComMc(), dados);
  assert.equal(resumo.semDados, true);
  assert.equal(resumo.nomes[0].encontrado, false);
  assert.equal(resumo.nomes[0].pontos, 0);
});

test('resumo trata batalha sem temporada aberta e dados com erro', () => {
  const grupos = agruparBatalhasDoMc(LINHAS);
  assert.deepEqual(resumoDaTemporadaAberta(grupos[1], dadosDaBatalha()).nomes, []);
  assert.match(
    resumoDaTemporadaAberta(grupos[0], { erro: new Error('falhou') }).erro,
    /Não foi possível/
  );
});

test('histórico das temporadas fechadas mostra a melhor campanha da conta', () => {
  const grupoA = grupoComMc();
  const historico = historicoDasTemporadas(grupoA, dadosDaBatalha());

  assert.equal(historico.erro, null);
  assert.equal(historico.temporadas.length, 1);

  const [temporada] = historico.temporadas;
  assert.equal(temporada.temporadaId, 'temp-a-2025');
  assert.equal(temporada.nome, 'Temporada 2025');
  assert.equal(temporada.semDados, false);
  assert.equal(temporada.semParticipacao, false);
  assert.equal(temporada.mcId, 'A');
  assert.equal(temporada.mcNome, 'MC Um');
  assert.equal(temporada.posicao, 1);
  assert.equal(temporada.titulos, 1);
});

test('histórico das temporadas marca temporada sem edição e sem participação', () => {
  const dados = {
    temporadas: [
      { id: 'temp-vazia', nome: 'Temporada vazia', encerrada_em: '2024-12-31T12:00:00Z' },
      { id: 'temp-a-2025', nome: 'Temporada 2025', encerrada_em: '2025-12-31T12:00:00Z' }
    ],
    edicoes: [item(1, 'temp-a-2025').edicao],
    porEdicao: new Map([[item(1, 'temp-a-2025').edicao.id, item(1, 'temp-a-2025')]]),
    ajustes: []
  };

  const comMc = historicoDasTemporadas(grupoComMc(), dados);
  const vazia = comMc.temporadas.find((temporada) => temporada.temporadaId === 'temp-vazia');
  assert.equal(vazia.semDados, true);
  assert.equal(
    comMc.temporadas.find((temporada) => temporada.temporadaId === 'temp-a-2025').semParticipacao,
    false
  );

  const semParticipacao = historicoDasTemporadas(grupoComMc('mc-fora', 'MC Fora'), dados)
    .temporadas.find((temporada) => temporada.temporadaId === 'temp-a-2025');
  assert.equal(semParticipacao.semParticipacao, true);
});

const HISTORICO = {
  rankings: [
    {
      ano: 2025,
      escopo: 'anual',
      rotulo: 'Ranking 2025',
      encerrada: true,
      listas: [
        {
          metrica: 'pontos',
          itens: [
            { posicao: 1, mc_id: 'mc-1', nome: 'MC Um', valor: 120 },
            { posicao: 2, mc_id: 'mc-outro', nome: 'MC Outro', valor: 90 }
          ]
        },
        {
          metrica: 'titulos',
          itens: [
            { posicao: 1, mc_id: 'mc-outro', nome: 'MC Outro', valor: 3 },
            { posicao: 2, mc_id: 'mc-1', nome: 'MC Um', valor: 1 }
          ]
        }
      ]
    },
    {
      ano: 2024,
      escopo: 'anual',
      rotulo: 'Ranking 2024',
      listas: [
        {
          metrica: 'pontos',
          itens: [{ posicao: 1, mc_id: 'mc-outro', nome: 'MC Outro', valor: 300 }]
        }
      ]
    }
  ],
  titulos: [
    {
      ano: 2025,
      numero: 3,
      nome_evento: 'Copa da Vila',
      etiqueta: 'campeao',
      mcs: [{ mc_id: 'mc-1', nome: 'MC Um' }]
    },
    {
      ano: 2024,
      numero: 1,
      nome_evento: 'Copa Antiga',
      etiqueta: 'campeao',
      mcs: [{ mc_id: 'mc-outro', nome: 'MC Outro' }]
    }
  ]
};

test('histórico importado casa pelo id e pelo nome sem acentos', () => {
  const [grupoA] = agruparBatalhasDoMc(LINHAS);
  const importado = historicoImportadoDoMc(grupoA, HISTORICO);

  assert.equal(importado.rankings.length, 1);
  assert.equal(importado.rankings[0].ano, 2025);
  assert.deepEqual(importado.rankings[0].itens.map((linha) => linha.metrica), ['pontos', 'titulos']);
  assert.deepEqual(importado.rankings[0].itens.map((linha) => linha.posicao), [1, 2]);

  assert.equal(importado.titulos.length, 1);
  assert.equal(importado.titulos[0].nomeEvento, 'Copa da Vila');

  assert.deepEqual(importado.anos.map((ano) => ano.ano), ['2025']);

  const porNome = historicoImportadoDoMc(
    {
      ...grupoA,
      nomes: [{ mcId: 'mc-novo', nome: 'MC Um', apelidos: [] }]
    },
    HISTORICO
  );
  assert.equal(porNome.rankings.length, 1);
  assert.equal(porNome.titulos.length, 1);
});

test('histórico importado ignora quem não é da conta', () => {
  const grupo = {
    nomes: [{ mcId: 'mc-x', nome: 'Ninguém', apelidos: ['Fantasma'] }]
  };
  const importado = historicoImportadoDoMc(grupo, HISTORICO);

  assert.deepEqual(importado.rankings, []);
  assert.deepEqual(importado.titulos, []);
  assert.deepEqual(importado.anos, []);
  assert.deepEqual(historicoImportadoDoMc(grupo).anos, []);
});

test('histórico importado ordena anos e deixa "Sem ano" por último', () => {
  const grupo = { nomes: [{ mcId: 'mc-1', nome: 'MC Um', apelidos: [] }] };
  const importado = historicoImportadoDoMc(grupo, {
    rankings: [
      { ano: null, rotulo: 'Sem ano', listas: [{ metrica: 'pontos', itens: [{ mc_id: 'mc-1', posicao: 3 }] }] },
      { ano: 2024, rotulo: '2024', listas: [{ metrica: 'pontos', itens: [{ mc_id: 'mc-1', posicao: 2 }] }] },
      { ano: 2025, rotulo: '2025', listas: [{ metrica: 'pontos', itens: [{ mc_id: 'mc-1', posicao: 1 }] }] }
    ],
    titulos: []
  });

  assert.deepEqual(importado.anos.map((ano) => ano.ano), ['2025', '2024', 'Sem ano']);
});

test('monta o histórico por batalha, pulando batalhas sem nada', () => {
  const grupos = agruparBatalhasDoMc(LINHAS);
  const dadosPorBatalha = new Map([
    ['batalha-a', { ...dadosDaBatalha(), historico: HISTORICO }],
    ['batalha-b', { temporadas: [], edicoes: [], porEdicao: new Map(), ajustes: [], historico: {} }]
  ]);

  const historico = montarHistoricoDoMc(grupos, dadosPorBatalha);
  assert.equal(historico.length, 1);
  assert.equal(historico[0].batalhaId, 'batalha-a');
  assert.equal(historico[0].erro, false);
  assert.equal(historico[0].nomes.length, 1);
  assert.equal(historico[0].temporadas.length, 1);
  assert.equal(historico[0].importado.anos.length, 1);
});

test('monta o histórico mantendo batalha com erro para a tela avisar', () => {
  const grupos = agruparBatalhasDoMc(LINHAS);
  const dadosPorBatalha = new Map([
    ['batalha-a', { erro: new Error('falhou') }]
  ]);

  const historico = montarHistoricoDoMc(grupos, dadosPorBatalha);
  assert.equal(historico.length, 1);
  assert.equal(historico[0].erro, true);
});
