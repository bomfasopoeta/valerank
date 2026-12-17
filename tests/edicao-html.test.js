import test from 'node:test';
import assert from 'node:assert/strict';
import {
  renderizarEdicao,
  renderizarListaLados,
  textoLimites,
  urlEdicao
} from '../js/telas/batalha-edicao-html.js';
import { renderizarEdicoes } from '../js/telas/batalha-edicoes-html.js';

const BATALHA = { id: 'batalha-1', nome: 'Batalha do Vale' };
const TEMPORADAS = [
  { id: 'temporada-1', nome: 'Temporada 2026', encerrada_em: null }
];
const MCS = [
  { id: 'mc-1', nome: 'MC Um', apelidos: [], cidade: 'Jacareí, SP' },
  { id: 'mc-2', nome: 'MC Dois', apelidos: ['D2'], cidade: null }
];
const LADOS = [
  { id: 'lado-1', nome: 'Lado A', ordem: 1, integrantes: ['mc-1'] },
  { id: 'lado-2', nome: 'Lado B', ordem: 2, integrantes: ['mc-2'] }
];
const EDICAO = {
  id: 'edicao-1',
  batalha_id: 'batalha-1',
  numero: 3,
  data: '2026-12-08',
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
  status: 'rascunho',
  versao: 1,
  publicada_em: null
};
const CONFRONTOS = [
  {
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
    twolala: null
  }
];

function base(passo, extra = {}) {
  return {
    passo,
    batalha: BATALHA,
    edicao: EDICAO,
    temporadas: TEMPORADAS,
    sugestaoNumero: 4,
    lados: LADOS,
    confrontos: CONFRONTOS,
    mcs: MCS,
    resumo: { podePublicar: false, pendencias: ['Falta decidir a final.'] },
    pontos: null,
    ...extra
  };
}

test('renderiza os seis passos do assistente sem quebrar', () => {
  const passo1 = renderizarEdicao({
    ...base(1),
    edicao: null,
    lados: [],
    confrontos: [],
    mcs: []
  });
  assert.match(passo1, /Cabeçalho da edição/);
  assert.match(passo1, /Temporada 2026/);

  assert.match(renderizarEdicao(base(2)), /Formato e chave/);
  assert.match(renderizarEdicao(base(3)), /Edição especial e W\.O\./);

  const passo4 = renderizarEdicao(base(4));
  assert.match(passo4, /Chave e resultados/);
  assert.match(passo4, /Primeira fase/);
  assert.match(passo4, /Confronto 1/);
  assert.match(passo4, /Salvar chave e resultados/);
  assert.match(passo4, /MCs cadastrados/);
  assert.match(passo4, /Jacareí, SP/);
  assert.match(passo4, /edicao-mcs__cidade/);
  assert.match(passo4, /role="combobox"/);
  assert.match(passo4, /chave__bracket/);

  const passo5 = renderizarEdicao(base(5));
  assert.match(passo5, /Conferência dos resultados/);
  assert.match(passo5, /Primeira fase/);
  assert.match(passo5, /Decidido/);
  assert.match(passo5, /resultado__duelo/);
  assert.match(passo5, /Voltar à chave/);
  assert.doesNotMatch(passo5, /chave__bracket/);

  const passo6 = renderizarEdicao(base(6));
  assert.match(passo6, /Resumo da edição/);
  assert.match(passo6, /08\/12\/2026/);
  assert.match(passo6, /Temporada 2026/);
  assert.match(passo6, /8 · Direta/);
  assert.match(passo6, /Falta decidir a final\./);
});

test('mostra a montagem da chave quando ainda não há confrontos', () => {
  const html = renderizarEdicao({
    ...base(4),
    confrontos: [],
    configChave: { quantidadePreFase: 0, quantidadeLados: null }
  });

  assert.match(html, /Montar a chave/);
  assert.match(html, /Montar chave/);
  assert.match(html, /chave de 8/);
});

test('pede a quantidade de pré-fase e de lados da repescagem', () => {
  const preFase = renderizarEdicao({
    ...base(4),
    edicao: { ...EDICAO, formato_chave: 'pre-fase' },
    confrontos: [],
    configChave: { quantidadePreFase: 3 }
  });
  assert.match(preFase, /Confrontos de pré-fase/);
  assert.match(preFase, /value="3"/);

  const repescagem = renderizarEdicao({
    ...base(4),
    edicao: { ...EDICAO, formato_chave: 'repescagem' },
    confrontos: [],
    configChave: { quantidadeLados: 6 }
  });
  assert.match(repescagem, /Lados na chave/);
  assert.match(repescagem, /value="6"/);
});

test('mostra o pódio e o destaque da final na conferência', () => {
  const confrontos = [
    {
      id: 's1',
      fase: 'semifinal',
      ordem: 1,
      lados: ['lado-1', 'lado-2'],
      vencedor: 'lado-1',
      placar: { 'lado-1': 2, 'lado-2': 0 },
      rounds: 3
    },
    {
      id: 'f1',
      fase: 'final',
      ordem: 1,
      lados: ['lado-1', 'lado-2'],
      vencedor: 'lado-1',
      placar: { 'lado-1': 2, 'lado-2': 1 },
      rounds: 3
    }
  ];
  const html = renderizarEdicao({ ...base(5), confrontos });

  assert.match(html, /resultados__podio/);
  assert.match(html, /Campeão/);
  assert.match(html, /Vice-campeão/);
  assert.match(html, /resultado--final/);
  assert.match(html, /resultados__fase--final/);
  assert.match(html, /Lado A \(MC Um\)/);
});

test('mostra resultado pendente e W.O. na conferência', () => {
  const pendente = renderizarEdicao({
    ...base(5),
    confrontos: [{ ...CONFRONTOS[0], vencedor: null, placar: {} }]
  });
  assert.match(pendente, /Sem resultado/);
  assert.match(pendente, /resultado__nota/);

  const wo = renderizarEdicao({
    ...base(5),
    confrontos: [{
      ...CONFRONTOS[0],
      placar: {},
      wo: true,
      ausente: 'lado-2',
      vencedor: 'lado-1'
    }]
  });
  assert.match(wo, /resultado__placar">W\.O\./);
  assert.match(wo, /selo--demo">W\.O\./);
});

test('mostra campeão e tabela de pontos na edição publicada', () => {
  const html = renderizarEdicao({
    ...base(6),
    edicao: {
      ...EDICAO,
      status: 'publicada',
      publicada_em: '2026-12-08T12:00:00Z'
    },
    resumo: { podePublicar: true, pendencias: [] },
    pontos: {
      campeaoId: 'lado-1',
      ranking: [
        { mcId: 'mc-1', posicao: 1, pontos: 8, twolalas: 1, faseParou: null }
      ]
    }
  });

  assert.match(html, /Edição publicada/);
  assert.match(html, /Campeão/);
  assert.match(html, /Lado A \(MC Um\)/);
  assert.match(html, /MC Um/);
  assert.match(html, /08\/12\/2026/);
});

test('lista lados vazios e preenchidos', () => {
  assert.match(renderizarListaLados(), /Nenhum lado ainda\./);

  const html = renderizarListaLados({ lados: LADOS, mcs: MCS });
  assert.doesNotMatch(html, /Lado [12]/);
  assert.doesNotMatch(html, /edicao-lado__titulo/);
  assert.match(html, /Lado A \(MC Um\)/);
  assert.match(html, /Lado B \(MC Dois\)/);
});

test('lista as edições com rascunho e publicada', () => {
  const html = renderizarEdicoes({
    batalha: BATALHA,
    temporadas: TEMPORADAS,
    edicoes: [
      EDICAO,
      { ...EDICAO, id: 'edicao-2', numero: 2, status: 'publicada' }
    ]
  });

  assert.match(html, /Batalha do Vale/);
  assert.match(html, /Nova edição/);
  assert.match(html, /Temporada aberta: Temporada 2026/);
  assert.match(html, /Edição 3/);
  assert.match(html, /Rascunho/);
  assert.match(html, /Edição 2/);
  assert.match(html, /Publicada/);
  assert.match(html, /Continuar rascunho/);
  assert.match(html, /Ver edição/);
});

test('libera nova edição sem temporada aberta e explica a avulsa', () => {
  const html = renderizarEdicoes({
    batalha: BATALHA,
    temporadas: [{ ...TEMPORADAS[0], encerrada_em: '2026-12-01T00:00:00Z' }],
    edicoes: []
  });

  assert.match(html, /Nenhuma temporada aberta\./);
  assert.match(html, /Nenhuma edição registrada/);
  assert.match(html, /<a class="botao botao--principal" href="#\/batalhas\/batalha-1\/edicoes\/nova">/);
  assert.match(html, /Nova edição/);
  assert.doesNotMatch(html, /disabled>Nova edição/);
  assert.match(html, /abra uma temporada<\/a>\s+ou crie uma edição avulsa/);
});

test('textoLimites e urlEdicao seguem o formato', () => {
  assert.equal(textoLimites(8, 'direta'), 'A chave direta usa exatamente 8 lados.');
  assert.equal(textoLimites(8, 'repescagem'), 'A repescagem aceita de 6 a 7 lados.');
  assert.equal(textoLimites(16, 'pre-fase'), 'A pré-fase aceita de 17 a 26 lados.');

  assert.equal(urlEdicao('b1', null, 2), '#/batalhas/b1/edicoes/nova?passo=2');
  assert.equal(urlEdicao('b1', 'e1', 6), '#/batalhas/b1/edicoes/e1?passo=6');
});
