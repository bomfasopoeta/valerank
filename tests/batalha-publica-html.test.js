import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularRankingPublico,
  montarCampeoes,
  montarHistoricoPublico,
  montarTextoRanking,
  ultimaDataDasEdicoes
} from '../js/core/publico.js';
import {
  renderizarAvisoPublico,
  renderizarBatalhaPublica,
  renderizarBuscaPublica,
  renderizarMcPublico
} from '../js/telas/batalha-publica-html.js';

const BATALHA = {
  id: 'batalha-1',
  slug: 'batalha-teste',
  nome: 'Batalha Teste',
  cidade: 'Jacareí',
  dia_semana: 'quinta',
  frequencia: 'semanal',
  frequencia_detalhe: null,
  descricao: 'Batalha de teste do ValeRANK.',
  demo: false
};

const TEMPORADAS = [
  { id: 'temp-1', nome: 'Temporada 1', encerrada_em: null, criado_em: '2026-01-01T00:00:00Z' }
];

const LADOS_8 = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((id) => ({
  id,
  nome: `Lado ${id}`,
  integrantes: [id]
}));

const MCS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((id) => ({
  id,
  nome: `MC ${id}`,
  apelidos: [],
  cidade: id === 'A' ? 'Jacareí, SP' : null
}));

const REGRAS_8 = {
  pontosPorFase: { primeira: 1, semifinal: 2, vice: 3, campeao: 5 },
  pontosTwolala: 1,
  twolalaPreFase: false,
  desempate: ['pontos', 'twolalas', 'titulos', 'vices', 'participacoes']
};

const CONFRONTOS_8 = [
  { id: 'q1', fase: 'primeira', ordem: 1, lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 0 }, rounds: 3 },
  { id: 'q2', fase: 'primeira', ordem: 2, lados: ['C', 'D'], vencedor: 'C', placar: { C: 2, D: 1 }, rounds: 3 },
  { id: 'q3', fase: 'primeira', ordem: 3, lados: ['E', 'F'], vencedor: 'E', placar: { E: 2, F: 0 }, rounds: 3 },
  { id: 'q4', fase: 'primeira', ordem: 4, lados: ['G', 'H'], vencedor: 'H', wo: true, ausente: 'G', rounds: 3 },
  { id: 's1', fase: 'semifinal', ordem: 1, lados: ['A', 'C'], vencedor: 'A', placar: { A: 2, C: 1 }, rounds: 3 },
  { id: 's2', fase: 'semifinal', ordem: 2, lados: ['E', 'H'], vencedor: 'E', placar: { E: 2, H: 0 }, rounds: 3 },
  { id: 'f1', fase: 'final', ordem: 1, lados: ['A', 'E'], vencedor: 'A', placar: { A: 2, E: 0 }, rounds: 3 }
];

const EDICAO = {
  id: 'edicao-1',
  numero: 1,
  data: '2026-12-08',
  temporada_id: 'temp-1',
  tamanho_chave: 8,
  formato_chave: 'direta',
  tamanho_lado: 1,
  lados_por_confronto: 2,
  rounds: 3,
  conta_pontos: true,
  especial: false,
  especial_nome: null,
  wo_ausente_pontua: false,
  wo_como_twolala: false,
  publicada_em: '2026-12-09T10:00:00Z',
  regras_snapshot: REGRAS_8
};

const ITEM = { edicao: EDICAO, lados: LADOS_8, confrontos: CONFRONTOS_8 };
const NOMES = new Map(MCS.map((mc) => [mc.id, mc.nome]));

function rankingDaTemporada(itens = [ITEM]) {
  const calculado = calcularRankingPublico(itens);
  const linhas = calculado.linhas.map((linha) => ({
    ...linha,
    nome: NOMES.get(linha.mcId) ?? 'MC removido',
    cidade: MCS.find((mc) => mc.id === linha.mcId)?.cidade ?? null
  }));
  const dataReferencia = ultimaDataDasEdicoes(itens);

  return {
    periodo: 'temporada',
    rotuloPeriodo: 'Temporada 1',
    linhas,
    dataReferencia,
    texto: montarTextoRanking({
      batalha: BATALHA,
      rotuloPeriodo: 'Temporada 1',
      linhas,
      dataReferencia
    })
  };
}

function base(extra = {}) {
  return renderizarBatalhaPublica({
    batalha: BATALHA,
    slug: BATALHA.slug,
    temporadas: TEMPORADAS,
    aba: 'ranking',
    periodo: 'temporada',
    temporadaSelecionada: 'temp-1',
    ranking: rankingDaTemporada(),
    campeoes: null,
    edicoes: [EDICAO],
    porEdicao: new Map([[EDICAO.id, ITEM]]),
    edicaoSelecionada: null,
    mcs: MCS,
    nomesPorId: NOMES,
    periodoQuery: 'temporada=temp-1',
    ...extra
  });
}

test('página pública mostra cabeçalho, abas e ranking da temporada', () => {
  const html = base();

  assert.match(html, /Batalha Teste/);
  assert.match(html, /Jacareí/);
  assert.match(html, /publico__abas/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /Ranking/);
  assert.match(html, /Edições/);
  assert.match(html, /Campeões/);
  assert.match(html, /Histórico anual/);
  assert.match(html, /tabela--publica/);
  assert.match(html, /1º/);
  assert.match(html, /MC A/);
  assert.match(html, /Jacareí, SP/);
  assert.match(html, /publico__mc-cidade/);
  assert.match(html, /Copiar ranking/);
  assert.match(html, /data-texto-ranking/);
  assert.match(html, /RANKING — Batalha Teste — Temporada 1/);
  assert.match(html, /#\/mc\/A/);
  assert.match(html, /Toque no nome do MC/);
});

test('ranking anual vazio mostra estado vazio e opção Anual', () => {
  const html = base({
    temporadas: [],
    periodo: 'anual',
    temporadaSelecionada: null,
    periodoQuery: 'periodo=anual',
    ranking: {
      periodo: 'anual',
      rotuloPeriodo: 'ANUAL',
      linhas: [],
      dataReferencia: null,
      texto: ''
    }
  });

  assert.match(html, /Nenhuma edição publicada ainda/);
  assert.match(html, /O ranking anual aparece quando a primeira edição for publicada/);
  assert.match(html, /Anual \(calculado\)/);
  assert.doesNotMatch(html, /data-acao="copiar-ranking"/);
});

test('aba Edições lista as edições publicadas com campeão e link do chaveamento', () => {
  const html = base({ aba: 'edicoes' });

  assert.match(html, /Edição 1/);
  assert.match(html, /08\/12\/2026/);
  assert.match(html, /Campeão/);
  assert.match(html, /MC A/);
  assert.match(html, /aba=edicoes&amp;edicao=1/);
  assert.doesNotMatch(html, /Copiar ranking/);
});

test('aba Edições sem edição publicada mostra estado vazio', () => {
  const html = base({ aba: 'edicoes', edicoes: [], porEdicao: new Map() });

  assert.match(html, /Nenhuma edição publicada/);
});

test('edição pedida que não existe mostra aviso honesto', () => {
  const html = base({ aba: 'edicoes', edicaoPendente: true });

  assert.match(html, /Edição não encontrada/);
});

test('detalhe da edição mostra a chave somente leitura', () => {
  const html = base({ aba: 'edicoes', edicaoSelecionada: EDICAO });

  assert.match(html, /publico__edicao-detalhe/);
  assert.match(html, /Voltar às edições/);
  assert.match(html, /chave/);
  assert.match(html, /MC A/);
  assert.match(html, /Final/);
  assert.doesNotMatch(html, /data-mc-slot/);
  assert.doesNotMatch(html, /data-ausente/);
});

test('detalhe da edição tem acordeão por fase para o celular', () => {
  const html = base({ aba: 'edicoes', edicaoSelecionada: EDICAO });
  const mobile = html.slice(html.indexOf('publico__chave-mobile'));

  assert.match(html, /publico__chave-desktop/);
  assert.match(mobile, /<details class="publico__fase" open>/);
  assert.match(mobile, /Confronto 1/);
  assert.match(mobile, /Venceu/);
  assert.match(mobile, /W\.O\./);
  assert.match(mobile, /MC A/);

  const posicao = (texto) => mobile.indexOf(`>${texto}</span>`);
  assert.ok(posicao('Primeira fase') < posicao('Semifinal'));
  assert.ok(posicao('Semifinal') < posicao('Final'));
});

const HISTORICO = {
  rankings: [{
    id: 'ranking-1',
    escopo: 'anual',
    ano: 2025,
    rotulo: 'Anual 2025',
    listas: [{
      id: 'lista-1',
      metrica: 'pontos',
      completa: true,
      itens: [
        { mc_id: 'A', nome: 'MC A', posicao: 1, valor: 42 },
        { mc_id: null, nome: 'MC Sem Vínculo', posicao: 2, valor: 30 }
      ]
    }]
  }],
  titulos: [{
    id: 'titulo-1',
    ano: 2025,
    numero: 7,
    ordem: 7,
    especial: true,
    cancelada: false,
    mcs: [{ mc_id: 'A', nome: 'MC A' }]
  }]
};

function historicoPublico() {
  return montarHistoricoPublico(HISTORICO, NOMES);
}

test('aba Campeões mostra anos, títulos por MC e o aviso do histórico', () => {
  const html = base({
    aba: 'campeoes',
    campeoes: montarCampeoes([ITEM], NOMES)
  });

  assert.match(html, /2026/);
  assert.match(html, /Edição 1/);
  assert.match(html, /MC A/);
  assert.match(html, /Títulos por MC/);
  assert.match(html, /O histórico importado do WhatsApp/);
  assert.doesNotMatch(html, /Copiar ranking/);
});

test('aba Campeões lista o histórico importado sem somar nos títulos', () => {
  const html = base({
    aba: 'campeoes',
    campeoes: montarCampeoes([ITEM], NOMES),
    historico: historicoPublico()
  });

  assert.match(html, /Títulos do histórico importado/);
  assert.match(html, /Edição 7/);
  assert.match(html, /Especial/);
  assert.equal((html.match(/<td class="num destaque">1<\/td>/g) ?? []).length, 1);
  assert.doesNotMatch(html, /<td class="num destaque">2<\/td>/);
  assert.ok(html.indexOf('Títulos por MC') < html.indexOf('Títulos do histórico importado'));
});

test('aba Campeões só com histórico importado não fica vazia', () => {
  const html = base({
    aba: 'campeoes',
    campeoes: { anos: [], totais: [] },
    historico: historicoPublico()
  });

  assert.match(html, /Nenhuma edição do sistema publicada ainda/);
  assert.match(html, /Títulos do histórico importado/);
  assert.match(html, /Edição 7/);
  assert.doesNotMatch(html, /Nenhum campeão registrado/);
});

test('aba Campeões sem edições mostra estado vazio', () => {
  const html = base({
    aba: 'campeoes',
    campeoes: { anos: [], totais: [] }
  });

  assert.match(html, /Nenhum campeão registrado/);
});

test('aba Histórico anual mostra o ranking importado sem entrar no cálculo', () => {
  const html = base({ aba: 'historico', historico: historicoPublico() });

  assert.match(html, /Histórico anual/);
  assert.match(html, /Ranking por Pontos/);
  assert.match(html, /Anual 2025/);
  assert.match(html, /Lista completa/);
  assert.match(html, /MC Sem Vínculo/);
  assert.match(html, /42/);
  assert.match(html, /não recalcula pontos/);
});

test('aba Histórico anual sem importação explica o estado vazio', () => {
  const html = base({ aba: 'historico', historico: null });

  assert.match(html, /Nenhum ranking importado/);
  assert.match(html, /não somam no ranking calculado/);
});

test('página pública escapa o conteúdo digitado', () => {
  const html = base({
    batalha: { ...BATALHA, nome: '<script>alert(1)</script>' }
  });

  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('busca pública lista batalhas e esconde demonstração', () => {
  const html = renderizarBuscaPublica({
    termo: 'jacarei',
    batalhas: [
      { id: '1', slug: 'batalha-teste', nome: 'Batalha Teste', cidade: 'Jacareí', descricao: null, demo: false },
      { id: '2', slug: 'demo', nome: 'Batalha Demonstração', cidade: 'Jacareí', descricao: null, demo: true }
    ]
  });

  assert.match(html, /1 batalha encontrada/);
  assert.match(html, /Batalha Teste/);
  assert.match(html, /#\/batalha\/batalha-teste/);
  assert.doesNotMatch(html, /Batalha Demonstração/);
  assert.match(html, /data-form="busca-publica"/);
});

test('busca pública sem resultado mostra estado vazio', () => {
  const html = renderizarBuscaPublica({ termo: 'inexistente', batalhas: [] });

  assert.match(html, /Nenhuma batalha encontrada/);
  assert.match(html, /Tente outro nome ou cidade/);
});

test('busca pública vazia sem batalhas explica o estado inicial', () => {
  const html = renderizarBuscaPublica({ termo: '', batalhas: [] });

  assert.match(html, /Nenhuma batalha ativa ainda/);
});

test('busca pública tem abas de batalhas e mcs', () => {
  const html = renderizarBuscaPublica({ termo: 'bomfim', batalhas: [] });

  assert.match(html, /aria-label="Tipos de busca"/);
  assert.match(html, /href="#\/buscar\?q=bomfim"\s+aria-current="page"\s+>Batalhas/);
  assert.match(html, /href="#\/buscar\?aba=mcs&amp;q=bomfim"/);
});

test('aba de mcs lista o perfil com cidade, nomes e batalhas', () => {
  const html = renderizarBuscaPublica({
    aba: 'mcs',
    termo: 'bomfim',
    mcs: [{
      mc_id: 'mc-1',
      nome: 'Bomfim',
      cidade: 'Santa Branca, SP',
      outros_nomes: ['Bomfim Poeta'],
      batalhas: 2
    }]
  });

  assert.match(html, /1 MC encontrado/);
  assert.match(html, /#\/mc\/mc-1/);
  assert.match(html, /Bomfim/);
  assert.match(html, /Santa Branca, SP · 2 batalhas/);
  assert.match(html, /Também: Bomfim Poeta/);
  assert.match(html, /data-form="busca-publica"/);
  assert.match(html, /name="aba" value="mcs"/);
});

test('aba de mcs mostra conta sem nome vinculado sem link de perfil', () => {
  const html = renderizarBuscaPublica({
    aba: 'mcs',
    termo: 'sem batalha',
    mcs: [{
      mc_id: null,
      nome: 'MC Sem Batalha',
      cidade: 'São José dos Campos, SP',
      outros_nomes: [],
      batalhas: 0
    }]
  });

  assert.match(html, /publico__mc-sem-perfil/);
  assert.match(html, /Ainda sem perfil público/);
  assert.doesNotMatch(html, /#\/mc\//);
  assert.doesNotMatch(html, /Ver perfil/);
});

test('aba de mcs pede pelo menos duas letras', () => {
  const html = renderizarBuscaPublica({ aba: 'mcs', termo: 'a', mcs: [] });

  assert.match(html, /Digite pelo menos 2 letras/);
  assert.match(html, /nome, apelido ou cidade/);
});

test('aba de mcs sem resultado mostra estado vazio', () => {
  const html = renderizarBuscaPublica({ aba: 'mcs', termo: 'zzz', mcs: [] });

  assert.match(html, /0 MCs encontrados/);
  assert.match(html, /Nenhum MC encontrado/);
  assert.match(html, /Tente outro nome, apelido ou cidade/);
});

test('aba de mcs com erro avisa sem derrubar a busca', () => {
  const html = renderizarBuscaPublica({
    aba: 'mcs',
    termo: 'bomfim',
    mcs: [],
    erroMc: { message: 'rpc ausente' }
  });

  assert.match(html, /Busca de MCs indisponível/);
  assert.match(html, /Tente de novo em instantes/);
  assert.match(html, /data-form="busca-publica"/);
});

test('aba de mcs escapa nome, cidade e apelidos', () => {
  const html = renderizarBuscaPublica({
    aba: 'mcs',
    termo: 'teste',
    mcs: [{
      mc_id: 'mc-1',
      nome: '<b>MC</b>',
      cidade: '<i>Cidade</i>',
      outros_nomes: ['<script>alert(1)</script>'],
      batalhas: 1
    }]
  });

  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.doesNotMatch(html, /<b>MC<\/b>/);
  assert.match(html, /&lt;b&gt;MC&lt;\/b&gt;/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('aba de mcs limita apelidos e resume o restante', () => {
  const html = renderizarBuscaPublica({
    aba: 'mcs',
    termo: 'teste',
    mcs: [{
      mc_id: 'mc-1',
      nome: 'MC',
      cidade: null,
      outros_nomes: ['Um', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis'],
      batalhas: 1
    }]
  });

  assert.match(html, /Também: Um, Dois, Três, Quatro e mais 2/);
});

test('aviso público mostra título, texto e link de busca', () => {
  const html = renderizarAvisoPublico({
    titulo: 'Batalha não encontrada',
    texto: 'Confira o endereço.'
  });

  assert.match(html, /Batalha não encontrada/);
  assert.match(html, /Confira o endereço/);
  assert.match(html, /#\/buscar/);
});

test('detalhe do MC mostra números, seletor e campanhas', () => {
  const ranking = rankingDaTemporada();
  const linha = ranking.linhas.find((item) => item.mcId === 'A');
  const html = renderizarMcPublico({
    batalha: BATALHA,
    slug: BATALHA.slug,
    mc: { ...MCS[0], cidade: 'Jacareí, SP' },
    linha,
    rotuloPeriodo: 'Temporada 1',
    periodoQuery: 'temporada=temp-1',
    temporadas: TEMPORADAS,
    periodo: 'temporada',
    temporadaSelecionada: 'temp-1'
  });

  assert.match(html, /MC A/);
  assert.match(html, /Jacareí, SP/);
  assert.match(html, /Pontos/);
  assert.match(html, /Twolalas/);
  assert.match(html, /Títulos/);
  assert.match(html, /Vices/);
  assert.match(html, /Participações/);
  assert.match(html, /De onde vieram os pontos/);
  assert.match(html, /Edição 1/);
  assert.match(html, /Campeão/);
  assert.match(html, /data-seletor-temporada/);
  assert.match(html, /\/batalha\/batalha-teste\/mc\/A\?temporada=temp-1/);
});

test('detalhe do MC sem campanha mostra estado vazio', () => {
  const html = renderizarMcPublico({
    batalha: BATALHA,
    slug: BATALHA.slug,
    mc: MCS[0],
    linha: null,
    rotuloPeriodo: 'Temporada 1',
    periodoQuery: 'temporada=temp-1',
    temporadas: TEMPORADAS,
    periodo: 'temporada',
    temporadaSelecionada: 'temp-1'
  });

  assert.match(html, /Sem campanha neste período/);
});

test('detalhe do MC mostra ajustes manuais sem motivo nem autor', () => {
  const calculado = calcularRankingPublico([ITEM], {
    ajustes: [
      {
        id: 'aj-1',
        temporada_id: 'temp-1',
        mc_id: 'A',
        tipo: 'bonus',
        valor: 5,
        motivo: 'SEGREDO DO MOTIVO',
        autor_nome: 'Autor Secreto'
      },
      {
        id: 'aj-2',
        temporada_id: 'temp-2',
        mc_id: 'A',
        tipo: 'punicao',
        valor: 2,
        motivo: 'OUTRO SEGREDO',
        autor_nome: 'Autor Secreto'
      }
    ]
  });
  const linha = calculado.linhas.find((item) => item.mcId === 'A');
  const temporadas = [
    ...TEMPORADAS,
    { id: 'temp-2', nome: 'Temporada <2>', encerrada_em: null, criado_em: '2026-02-01T00:00:00Z' }
  ];

  const html = renderizarMcPublico({
    batalha: BATALHA,
    slug: BATALHA.slug,
    mc: MCS[0],
    linha,
    rotuloPeriodo: 'ANUAL',
    periodoQuery: 'periodo=anual',
    temporadas,
    periodo: 'anual',
    temporadaSelecionada: null
  });

  assert.match(html, /Ajustes manuais/);
  assert.match(html, /O público vê o valor; o motivo fica só com a equipe/);
  assert.match(html, /Temporada 1/);
  assert.match(html, /Temporada &lt;2&gt;/);
  assert.match(html, /Bônus/);
  assert.match(html, /Punição/);
  assert.match(html, /\+5/);
  assert.match(html, /-2/);
  assert.match(html, /publico__ajuste-negativo/);
  assert.match(html, /<span>Pontos<\/span><strong>10<\/strong>/);
  assert.doesNotMatch(html, /SEGREDO|Autor Secreto/);
  assert.doesNotMatch(html, /<2>/);
});

test('detalhe do MC só com ajuste manual aparece sem edição publicada', () => {
  const calculado = calcularRankingPublico([], {
    ajustes: [
      { id: 'aj-1', temporada_id: 'temp-1', mc_id: 'A', tipo: 'punicao', valor: 2 }
    ]
  });
  const linha = calculado.linhas[0];

  const html = renderizarMcPublico({
    batalha: BATALHA,
    slug: BATALHA.slug,
    mc: MCS[0],
    linha,
    rotuloPeriodo: 'Temporada 1',
    periodoQuery: 'temporada=temp-1',
    temporadas: TEMPORADAS,
    periodo: 'temporada',
    temporadaSelecionada: 'temp-1'
  });

  assert.doesNotMatch(html, /Sem campanha neste período/);
  assert.match(html, /Nenhuma edição publicada neste período/);
  assert.match(html, /Ajustes manuais/);
  assert.match(html, /-2/);
  assert.match(html, /<span>Pontos<\/span><strong>-2<\/strong>/);
  assert.match(html, /<span>Participações<\/span><strong>0<\/strong>/);
});

test('nota do ranking explica que os ajustes manuais entram no cálculo', () => {
  const temporada = base();
  assert.match(temporada, /edições publicadas e dos ajustes manuais desta temporada/);

  const ranking = rankingDaTemporada();
  const anual = base({
    periodo: 'anual',
    temporadaSelecionada: null,
    periodoQuery: 'periodo=anual',
    ranking: {
      ...ranking,
      periodo: 'anual',
      rotuloPeriodo: 'ANUAL'
    }
  });
  assert.match(anual, /Soma das edições registradas no sistema e dos ajustes manuais/);
});
