import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ehEdicaoAvulsa,
  montarEntradaPontuacao,
  parametroEdicaoPublica,
  resumoPublicacao,
  rotuloEdicao,
  validarEdicao
} from '../js/core/edicao.js';
import {
  calcularRankingPublico,
  compararEdicoesPublicas,
  montarCampeoes
} from '../js/core/publico.js';
import {
  avulsasDoMc,
  montarHistoricoDoMc,
  titulosSistemaDoMc
} from '../js/core/mc-publico.js';
import { renderizarEdicao } from '../js/telas/batalha-edicao-html.js';
import { renderizarEdicoes } from '../js/telas/batalha-edicoes-html.js';
import {
  renderizarBatalhaPublica,
  renderizarMcPublico
} from '../js/telas/batalha-publica-html.js';
import { renderizarAreaMc } from '../js/telas/mc-html.js';
import { renderizarMcGeral } from '../js/telas/mc-publico-html.js';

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

const LADOS_8 = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((id) => ({
  id,
  nome: `Lado ${id}`,
  integrantes: [id]
}));

const CONFRONTOS_8 = [
  { id: 'q1', fase: 'primeira', lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 0 }, rounds: 3 },
  { id: 'q2', fase: 'primeira', lados: ['C', 'D'], vencedor: 'C', placar: { C: 2, D: 1 }, rounds: 3 },
  { id: 'q3', fase: 'primeira', lados: ['E', 'F'], vencedor: 'E', placar: { E: 2, F: 0 }, rounds: 3 },
  { id: 'q4', fase: 'primeira', lados: ['G', 'H'], vencedor: 'H', wo: true, ausente: 'G', rounds: 3 },
  { id: 's1', fase: 'semifinal', lados: ['A', 'C'], vencedor: 'A', placar: { A: 2, C: 1 }, rounds: 3 },
  { id: 's2', fase: 'semifinal', lados: ['E', 'H'], vencedor: 'E', placar: { E: 2, H: 0 }, rounds: 3 },
  { id: 'f1', fase: 'final', lados: ['A', 'E'], vencedor: 'A', placar: { A: 2, E: 0 }, rounds: 3 }
];

function baseEdicao(extra = {}) {
  return {
    id: 'ed-3',
    numero: 3,
    avulsa: false,
    rotulo: null,
    data: '2026-12-08',
    temporada_id: 'temp-1',
    status: 'publicada',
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
    regras_snapshot: REGRAS_8,
    ...extra
  };
}

function edicaoNormal(extra = {}) {
  return baseEdicao(extra);
}

function edicaoAvulsa({ id = 'av-1', rotulo = 'Copa de Verão', data = '2026-12-10', contaPontos = true, ...extra } = {}) {
  return baseEdicao({
    id,
    numero: null,
    avulsa: true,
    rotulo,
    temporada_id: null,
    data,
    conta_pontos: contaPontos,
    ...extra
  });
}

function item(edicao) {
  return {
    edicao,
    lados: LADOS_8,
    confrontos: CONFRONTOS_8
  };
}

test('reconhece avulsa, monta o rótulo público e o parâmetro da URL', () => {
  const normal = edicaoNormal();
  assert.equal(ehEdicaoAvulsa(normal), false);
  assert.equal(rotuloEdicao(normal), 'Edição 3');
  assert.equal(parametroEdicaoPublica(normal), '3');

  const avulsa = edicaoAvulsa({ id: 'av-1', rotulo: '  Copa   de Verão  ' });
  assert.equal(ehEdicaoAvulsa(avulsa), true);
  assert.equal(rotuloEdicao(avulsa), 'Copa de Verão');
  assert.equal(parametroEdicaoPublica(avulsa), 'av-1');
  assert.equal(rotuloEdicao({ ...avulsa, rotulo: '   ' }), 'Edição avulsa');
  assert.equal(rotuloEdicao({ ...avulsa, rotulo: null }), 'Edição avulsa');
});

test('valida a avulsa sem número/temporada e mantém a regra da normal', () => {
  const avulsaOk = {
    avulsa: true,
    rotulo: 'Copa de Verão',
    data: '2026-12-08',
    tamanho_lado: 1,
    lados_por_confronto: 2,
    rounds: 3,
    tamanho_chave: 8,
    formato_chave: 'direta',
    conta_pontos: true
  };
  assert.deepEqual(validarEdicao(avulsaOk), {});

  const semRotulo = validarEdicao({ ...avulsaOk, rotulo: '   ' });
  assert.ok(semRotulo.rotulo);
  assert.equal(semRotulo.numero, undefined);
  assert.equal(semRotulo.temporada_id, undefined);

  assert.ok(validarEdicao({ ...avulsaOk, rotulo: 'x'.repeat(81) }).rotulo);

  const normalSemCampos = validarEdicao({
    ...avulsaOk,
    avulsa: false,
    rotulo: null,
    numero: null,
    temporada_id: null
  });
  assert.ok(normalSemCampos.numero);
  assert.ok(normalSemCampos.temporada_id);
  assert.equal(normalSemCampos.rotulo, undefined);
});

test('resumo de publicação libera a avulsa sem temporada aberta', () => {
  const avulsa = edicaoAvulsa({ wo_ausente_pontua: false });
  const ok = resumoPublicacao({
    edicao: avulsa,
    chave: { quantidadeRepescagem: 0 },
    confrontos: CONFRONTOS_8,
    temporadaAberta: false
  });
  assert.equal(ok.podePublicar, true);
  assert.deepEqual(ok.pendencias, []);

  const semRotulo = resumoPublicacao({
    edicao: { ...avulsa, rotulo: '' },
    chave: { quantidadeRepescagem: 0 },
    confrontos: CONFRONTOS_8,
    temporadaAberta: false
  });
  assert.ok(semRotulo.pendencias.some((linha) => linha.includes('nome da edição avulsa')));

  const normal = resumoPublicacao({
    edicao: {
      ...avulsa,
      avulsa: false,
      rotulo: null,
      numero: 4,
      temporada_id: 'temp-1'
    },
    chave: { quantidadeRepescagem: 0 },
    confrontos: CONFRONTOS_8,
    temporadaAberta: false
  });
  assert.ok(normal.pendencias.some((linha) => linha.includes('temporada precisa estar aberta')));
});

test('pontuação da avulsa desmarcada zera pontos mas mantém estatísticas', () => {
  const semPontos = montarEntradaPontuacao(item(edicaoAvulsa({ contaPontos: false })));
  const campanhaA = semPontos.mcs.find((linha) => linha.mcId === 'A');
  assert.equal(campanhaA.pontos, 0);
  assert.equal(campanhaA.titulos, 1);
  assert.ok(campanhaA.twolalas > 0);
  assert.equal(campanhaA.participacoes, 1);

  const comPontos = montarEntradaPontuacao(item(edicaoAvulsa({ contaPontos: true })));
  const marcadaA = comPontos.mcs.find((linha) => linha.mcId === 'A');
  assert.ok(marcadaA.pontos > 0);
  assert.equal(marcadaA.titulos, 1);
});

test('ranking público exclui a avulsa fora do ranking e preserva a marcada', () => {
  const normal = item(edicaoNormal({ id: 'ed-normal' }));
  const avulsaFora = item(edicaoAvulsa({ id: 'av-fora', contaPontos: false }));
  const avulsaDentro = item(edicaoAvulsa({ id: 'av-dentro', contaPontos: true }));

  assert.equal(calcularRankingPublico([avulsaFora]).linhas.length, 0);

  const soNormal = calcularRankingPublico([normal]).linhas;
  const normalMaisFora = calcularRankingPublico([normal, avulsaFora]).linhas;
  assert.deepEqual(normalMaisFora, soNormal);

  const comDentro = calcularRankingPublico([normal, avulsaDentro]).linhas;
  const linhaA = comDentro.find((linha) => linha.mcId === 'A');
  assert.equal(linhaA.titulos, 2);
  assert.equal(linhaA.edicoes.length, 2);
  assert.deepEqual(linhaA.edicoes.map((edicao) => edicao.avulsa), [false, true]);
  assert.equal(linhaA.edicoes[1].rotulo, 'Copa de Verão');
  assert.equal(linhaA.edicoes[1].rotuloEdicao, 'Copa de Verão');
});

test('ordenação pública é estável com normais e avulsas sem número', () => {
  const normal1 = edicaoNormal({ id: 'n1', numero: 1, data: '2026-06-01' });
  const normal2 = edicaoNormal({ id: 'n2', numero: 2, data: '2026-01-01' });
  const avulsaAntiga = edicaoAvulsa({ id: 'a1', rotulo: 'Antiga', data: '2026-02-01' });
  const avulsaNova = edicaoAvulsa({ id: 'a2', rotulo: 'Nova', data: '2026-11-01' });

  const normais = [normal2, normal1].sort((a, b) => compararEdicoesPublicas(a, b));
  assert.deepEqual(normais.map((edicao) => edicao.id), ['n1', 'n2']);

  const avulsas = [avulsaNova, avulsaAntiga].sort((a, b) => compararEdicoesPublicas(a, b));
  assert.deepEqual(avulsas.map((edicao) => edicao.id), ['a1', 'a2']);

  const todas = [avulsaNova, normal2, avulsaAntiga, normal1]
    .sort((a, b) => compararEdicoesPublicas(a, b));
  assert.equal(todas.length, 4);
  assert.ok(todas.every(Boolean));

  const desc = [normal1, normal2].sort((a, b) => compararEdicoesPublicas(a, b, { desc: true }));
  assert.deepEqual(desc.map((edicao) => edicao.id), ['n2', 'n1']);
});

test('campeões incluem avulsas com rótulo próprio e contam títulos', () => {
  const nomes = { A: 'MC A' };
  const campeoes = montarCampeoes([
    item(edicaoNormal({ id: 'ed-normal', numero: 2, data: '2026-10-01' })),
    item(edicaoAvulsa({ id: 'av-1', rotulo: 'Copa de Verão', data: '2026-12-10', contaPontos: false }))
  ], nomes);

  const ano2026 = campeoes.anos.find((grupo) => grupo.ano === '2026');
  assert.ok(ano2026);
  assert.equal(ano2026.edicoes.length, 2);
  const avulsa = ano2026.edicoes.find((edicao) => edicao.id === 'av-1');
  assert.equal(avulsa.rotuloEdicao, 'Copa de Verão');
  assert.equal(avulsa.avulsa, true);
  assert.equal(avulsa.conta_pontos, false);
  assert.equal(campeoes.totais.find((linha) => linha.mcId === 'A').titulos, 2);
});

test('histórico do MC ganha títulos do sistema e avulsas com estatísticas', () => {
  const grupo = {
    batalhaId: 'b1',
    batalhaNome: 'Batalha A',
    batalhaSlug: 'batalha-a',
    batalhaCidade: 'Jacareí',
    nomes: [{ mcId: 'A', nome: 'MC A', apelidos: [] }]
  };
  const normal = edicaoNormal({ id: 'ed-normal', numero: 2, data: '2026-10-01', status: 'publicada' });
  const avulsaMarcada = edicaoAvulsa({
    id: 'av-1',
    rotulo: 'Copa de Verão',
    data: '2026-12-10',
    contaPontos: true
  });
  const avulsaFora = edicaoAvulsa({
    id: 'av-2',
    rotulo: 'Racha de Dezembro',
    data: '2026-12-20',
    contaPontos: false
  });
  const dados = {
    temporadas: [],
    edicoes: [normal, avulsaMarcada, avulsaFora],
    porEdicao: new Map([
      [normal.id, item(normal)],
      [avulsaMarcada.id, item(avulsaMarcada)],
      [avulsaFora.id, item(avulsaFora)]
    ]),
    ajustes: [],
    historico: { rankings: [], titulos: [] }
  };

  const titulos = titulosSistemaDoMc(grupo, dados);
  assert.equal(titulos.length, 3);
  assert.deepEqual(titulos.map((titulo) => titulo.rotulo), ['Racha de Dezembro', 'Copa de Verão', 'Edição 2']);

  const avulsas = avulsasDoMc(grupo, dados);
  assert.equal(avulsas.length, 2);
  const fora = avulsas.find((linha) => linha.edicaoId === 'av-2');
  assert.equal(fora.foraDoRanking, true);
  assert.equal(fora.contaPontos, false);
  assert.equal(fora.pontos, 0);
  assert.equal(fora.titulos, 1);
  assert.ok(fora.twolalas > 0);
  assert.equal(fora.participacoes, 1);
  const dentro = avulsas.find((linha) => linha.edicaoId === 'av-1');
  assert.equal(dentro.foraDoRanking, false);
  assert.ok(dentro.pontos > 0);

  const historico = montarHistoricoDoMc([grupo], new Map([['b1', dados]]));
  assert.equal(historico.length, 1);
  assert.equal(historico[0].titulosSistema.length, 3);
  assert.equal(historico[0].avulsas.length, 2);
});

test('assistente de edição mostra avulsa no passo 1 e no resumo', () => {
  const batalha = { id: 'b1', nome: 'Batalha A' };
  const temporadas = [{ id: 'temp-1', nome: 'Temporada 2026', encerrada_em: null }];
  const mcs = [{ id: 'A', nome: 'MC A', apelidos: [] }];
  const base = {
    batalha,
    temporadas,
    sugestaoNumero: 4,
    lados: [],
    confrontos: [],
    mcs
  };

  const avulsa = edicaoAvulsa({ id: 'av-1', rotulo: 'Copa de Verão' });
  const normal = edicaoNormal();

  const novo = renderizarEdicao({ ...base, passo: 1, edicao: null });
  assert.match(novo, /<option value="normal" selected>Normal \(com temporada\)<\/option>/);
  assert.match(novo, /data-campos-avulsa hidden/);
  assert.match(novo, /Esta edição conta pontos no ranking/);
  assert.match(novo, /name="numero"/);

  const editandoAvulsa = renderizarEdicao({
    ...base,
    passo: 1,
    edicao: { ...avulsa, status: 'rascunho' },
    lados: LADOS_8,
    confrontos: CONFRONTOS_8
  });
  assert.match(editandoAvulsa, /<option value="avulsa" selected>Avulsa \(sem temporada\)<\/option>/);
  assert.match(editandoAvulsa, /data-campos-normais hidden/);
  assert.match(editandoAvulsa, /data-campos-avulsa >/);
  assert.match(editandoAvulsa, /name="rotulo"[\s\S]*value="Copa de Verão"/);
  assert.match(editandoAvulsa, /Conta pontos no ranking anual/);
  assert.match(editandoAvulsa, /selo--neon">Copa de Verão</);
  assert.doesNotMatch(editandoAvulsa, /Edição null/);

  const resumo = renderizarEdicao({
    ...base,
    passo: 6,
    edicao: { ...avulsa, status: 'rascunho' },
    lados: LADOS_8,
    confrontos: CONFRONTOS_8,
    resumo: { podePublicar: false, pendencias: [] },
    pontos: null
  });
  assert.match(resumo, /<dt>Edição<\/dt><dd>Copa de Verão<\/dd>/);
  assert.match(resumo, /Avulsa \(sem temporada\)/);
  assert.match(resumo, /Sim · ranking anual/);

  const resumoFora = renderizarEdicao({
    ...base,
    passo: 6,
    edicao: { ...normal, avulsa: true, numero: null, temporada_id: null, rotulo: 'Racha', conta_pontos: false, status: 'rascunho' },
    lados: LADOS_8,
    confrontos: CONFRONTOS_8,
    resumo: { podePublicar: false, pendencias: [] },
    pontos: null
  });
  assert.match(resumoFora, /Não · fora do ranking/);
});

test('lista de edições mostra selos e exclusão pelo rótulo da avulsa', () => {
  const html = renderizarEdicoes({
    batalha: { id: 'b1', nome: 'Batalha A' },
    temporadas: [{ id: 'temp-1', nome: 'Temporada 2026', encerrada_em: null }],
    edicoes: [
      edicaoNormal({ id: 'n1', numero: 2, status: 'rascunho' }),
      edicaoAvulsa({ id: 'av-1', rotulo: 'Copa de Verão', contaPontos: true, status: 'rascunho' }),
      edicaoAvulsa({ id: 'av-2', rotulo: 'Racha', contaPontos: false, status: 'publicada' })
    ]
  });

  assert.match(html, /Edição 2/);
  assert.match(html, /Copa de Verão/);
  assert.match(html, /Avulsa \(sem temporada\)/);
  assert.match(html, /Avulsa · conta no anual/);
  assert.match(html, /Avulsa · fora do ranking/);
  assert.match(html, /Racha/);
  assert.match(html, /data-rotulo="Copa de Verão"/);
  assert.doesNotMatch(html, /data-rotulo="Racha"/);
  assert.match(html, /data-rotulo="Edição 2"/);
  assert.doesNotMatch(html, /data-numero=/);
});

test('página pública lista, detalha e aponta avulsas pelo id', () => {
  const normal = edicaoNormal({ id: 'n1', numero: 2, data: '2026-10-01' });
  const avulsa = edicaoAvulsa({ id: 'av-1', rotulo: 'Copa de Verão', data: '2026-12-10', contaPontos: false });
  const edicoes = [normal, avulsa];
  const porEdicao = new Map([
    [normal.id, item(normal)],
    [avulsa.id, item(avulsa)]
  ]);
  const nomesPorId = new Map([['A', 'MC A']]);

  const lista = renderizarBatalhaPublica({
    batalha: { id: 'b1', nome: 'Batalha A', slug: 'batalha-a' },
    slug: 'batalha-a',
    aba: 'edicoes',
    edicoes,
    porEdicao,
    nomesPorId,
    temporadas: [{ id: 'temp-1', nome: 'Temporada 2026' }]
  });
  assert.match(lista, /Edição 2/);
  assert.match(lista, /Copa de Verão/);
  assert.match(lista, /Avulsa \(sem temporada\)/);
  assert.match(lista, /Fora do ranking/);
  assert.match(lista, /edicao=av-1/);
  assert.match(lista, /edicao=2/);
  assert.doesNotMatch(lista, /Fora do ranking[\s\S]{0,80}edicao=null/);

  const detalhe = renderizarBatalhaPublica({
    batalha: { id: 'b1', nome: 'Batalha A', slug: 'batalha-a' },
    slug: 'batalha-a',
    aba: 'edicoes',
    edicoes,
    porEdicao,
    nomesPorId,
    temporadas: [{ id: 'temp-1', nome: 'Temporada 2026' }],
    edicaoSelecionada: avulsa
  });
  assert.match(detalhe, /<h2 class="publico__subtitulo">Copa de Verão<\/h2>/);
  assert.doesNotMatch(detalhe, /Edição null/);

  const campeoes = montarCampeoes([item(normal), item(avulsa)], nomesPorId);
  const abaCampeoes = renderizarBatalhaPublica({
    batalha: { id: 'b1', nome: 'Batalha A', slug: 'batalha-a' },
    slug: 'batalha-a',
    aba: 'campeoes',
    campeoes
  });
  assert.match(abaCampeoes, /Copa de Verão/);
  assert.match(abaCampeoes, /edicao=av-1/);
  assert.match(abaCampeoes, /Avulsa · fora do ranking/);

  const rankingAnual = renderizarBatalhaPublica({
    batalha: { id: 'b1', nome: 'Batalha A', slug: 'batalha-a' },
    slug: 'batalha-a',
    aba: 'ranking',
    periodo: 'anual',
    ranking: {
      periodo: 'anual',
      rotuloPeriodo: 'ANUAL',
      linhas: [{ posicao: 1, mcId: 'A', nome: 'MC A', pontos: 10, twolalas: 2 }],
      dataReferencia: '2026-12-10',
      avulsasContam: 1,
      avulsasFora: 1,
      texto: 'RANKING — Batalha A — ANUAL'
    }
  });
  assert.match(rankingAnual, /Edições avulsas que contam pontos entram neste ranking anual; 1 avulsa sem pontos fica fora do ranking\./);

  const perfilBatalha = renderizarMcPublico({
    batalha: { id: 'b1', nome: 'Batalha A', slug: 'batalha-a' },
    slug: 'batalha-a',
    mc: { id: 'A', nome: 'MC A', apelidos: [] },
    linha: {
      mcId: 'A',
      pontos: 120,
      twolalas: 4,
      titulos: 1,
      vices: 0,
      participacoes: 3,
      ajustes: [],
      edicoes: [
        {
          edicaoId: 'av-1',
          numero: null,
          avulsa: true,
          rotulo: 'Copa de Verão',
          rotuloEdicao: 'Copa de Verão',
          data: '2026-12-10',
          contaPontos: false,
          pontos: 0,
          twolalas: 2,
          titulos: 1,
          vices: 0,
          faseParou: 'campeao'
        },
        {
          edicaoId: 'av-2',
          numero: null,
          avulsa: true,
          rotulo: 'Racha',
          rotuloEdicao: 'Racha',
          data: '2026-12-11',
          contaPontos: true,
          pontos: 8,
          twolalas: 1,
          titulos: 0,
          vices: 1,
          faseParou: 'vice'
        }
      ]
    }
  });
  assert.match(perfilBatalha, /Copa de Verão/);
  assert.match(perfilBatalha, /Fora do ranking/);
  assert.match(perfilBatalha, /Pontua no anual/);
  assert.match(perfilBatalha, /edicao=av-1/);
  assert.match(perfilBatalha, /edicao=av-2/);
});

test('perfil público do MC mostra destaques, títulos do sistema e avulsas', () => {
  const destaques = [{
    tipo: 'edicao',
    edicao_id: 'av-1',
    titulo: 'Copa de Verão',
    batalha_id: 'b1',
    batalha_nome: 'Batalha <A>',
    batalha_slug: 'batalha-a',
    ano: 2026,
    data: '2026-12-10',
    etiqueta: null
  }];
  const geral = renderizarMcGeral({
    mcId: 'mc-1',
    nome: 'MC Um',
    destaques,
    disputas: [],
    historico: []
  });
  assert.match(geral, /Títulos em destaque/);
  assert.match(geral, /Copa de Verão/);
  assert.match(geral, /Batalha &lt;A&gt;/);
  assert.match(geral, /#\/batalha\/batalha-a/);
  assert.match(geral, /Nenhuma batalha com temporada aberta no momento\./);
  assert.doesNotMatch(geral, /Nenhuma batalha em disputa/);

  const historico = [{
    batalhaId: 'b1',
    batalhaNome: 'Batalha A',
    batalhaSlug: 'batalha-a',
    batalhaCidade: 'Jacareí',
    nomes: [{ mcId: 'mc-1', nome: 'MC Um', apelidos: [] }],
    erro: false,
    temporadas: [],
    importado: { rankings: [], titulos: [], anos: [] },
    titulosSistema: [
      {
        edicaoId: 'av-1',
        rotulo: 'Copa de Verão',
        avulsa: true,
        data: '2026-12-10',
        ano: '2026',
        mcId: 'mc-1',
        mcNome: 'MC Um'
      }
    ],
    avulsas: [
      {
        edicaoId: 'av-1',
        rotulo: 'Copa de Verão',
        data: '2026-12-10',
        ano: '2026',
        mcId: 'mc-1',
        nome: 'MC Um',
        pontos: 0,
        twolalas: 2,
        titulos: 1,
        vices: 0,
        participacoes: 1,
        faseParou: 'campeao',
        contaPontos: false,
        foraDoRanking: true
      },
      {
        edicaoId: 'av-2',
        rotulo: 'Racha',
        data: '2026-12-11',
        ano: '2026',
        mcId: 'mc-1',
        nome: 'MC Um',
        pontos: 8,
        twolalas: 1,
        titulos: 0,
        vices: 1,
        participacoes: 1,
        faseParou: 'vice',
        contaPontos: true,
        foraDoRanking: false
      }
    ]
  }];
  const abaHistorico = renderizarMcGeral({
    mcId: 'mc-1',
    nome: 'MC Um',
    aba: 'historico',
    historico
  });
  assert.match(abaHistorico, /Títulos do sistema/);
  assert.match(abaHistorico, /Campeão/);
  assert.match(abaHistorico, /Edições avulsas/);
  assert.match(abaHistorico, /Fora do ranking/);
  assert.match(abaHistorico, /Pontua no anual/);
  assert.match(abaHistorico, /1 título/);
  assert.match(abaHistorico, /2 twolalas/);
  assert.match(abaHistorico, /1 participação/);
});

test('painel do MC lista títulos para destaque e estados de erro/vazio', () => {
  const perfil = { nome: 'MC Um', email: 'mc@exemplo.com', papel: 'mc', cidade: null };
  const titulos = [
    {
      tipo: 'edicao',
      edicao_id: 'e1',
      titulo_historico_id: null,
      chave: 'edicao:e1',
      titulo: 'Edição 3',
      batalha_nome: 'Batalha A',
      ano: 2026,
      data: '2026-12-08',
      etiqueta: null,
      destaque: true
    },
    {
      tipo: 'titulo_historico',
      edicao_id: null,
      titulo_historico_id: 't1',
      chave: 'titulo:t1',
      titulo: '<Copa da Vila>',
      batalha_nome: 'Batalha B',
      ano: 2025,
      data: '2025-05-01',
      etiqueta: 'campeao',
      destaque: false
    }
  ];
  const html = renderizarAreaMc({ perfil, titulosDestaques: titulos });
  assert.match(html, /Títulos em destaque/);
  assert.match(html, /data-form="destaques-mc"/);
  assert.match(html, /data-edicao-id="e1"[\s\S]*checked/);
  assert.match(html, /data-titulo-id="t1"[\s\S]*>/);
  assert.doesNotMatch(html, /data-titulo-id="t1"\s+checked/);
  assert.match(html, /&lt;Copa da Vila&gt;/);
  assert.match(html, /Histórico/);
  assert.match(html, /Salvar destaques/);
  assert.match(html, /data-erro="destaques"/);

  const vazio = renderizarAreaMc({ perfil, titulosDestaques: [] });
  assert.match(vazio, /Nenhum título seu disponível para destaque ainda/);
  assert.doesNotMatch(vazio, /data-form="destaques-mc"/);

  const erro = renderizarAreaMc({ perfil, erroTitulosDestaques: new Error('sem rpc') });
  assert.match(erro, /Não foi possível carregar seus títulos agora/);
  assert.doesNotMatch(erro, /data-form="destaques-mc"/);

  const pendente = renderizarAreaMc({ perfil: { ...perfil, papel: 'mc_pendente' }, pendente: true });
  assert.match(pendente, /depois que sua conta de MC for aprovada/);
  assert.doesNotMatch(pendente, /data-form="destaques-mc"/);
});
