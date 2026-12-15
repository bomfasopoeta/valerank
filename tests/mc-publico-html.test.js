import test from 'node:test';
import assert from 'node:assert/strict';
import { renderizarMcGeral } from '../js/telas/mc-publico-html.js';

const DISPUTA = {
  grupo: {
    batalhaId: 'b1',
    batalhaNome: 'Batalha <A>',
    batalhaSlug: 'batalha-a',
    batalhaCidade: 'Jacareí',
    demo: false,
    temporada: { id: 't1', nome: 'Temporada 2026' },
    nomes: [{ mcId: 'mc-1', nome: 'MC Um', apelidos: [] }]
  },
  resumo: {
    erro: null,
    semDados: false,
    nomes: [{
      mcId: 'mc-1',
      nome: 'MC Um',
      encontrado: true,
      posicao: 1,
      pontos: 12,
      twolalas: 3,
      titulos: 1,
      vices: 0,
      participacoes: 2,
      edicoes: 2
    }]
  }
};

const HISTORICO = {
  batalhaId: 'b2',
  batalhaNome: 'Batalha B',
  batalhaSlug: 'batalha-b',
  batalhaCidade: 'Taubaté',
  nomes: [{ mcId: 'mc-1', nome: 'MC Um', apelidos: [] }],
  erro: false,
  temporadas: [{
    temporadaId: 't2',
    nome: 'Temporada 2025',
    encerradaEm: '2025-12-31T12:00:00Z',
    semDados: false,
    semParticipacao: false,
    mcNome: 'MC Um',
    posicao: 2,
    pontos: 9,
    twolalas: 1,
    titulos: 0,
    vices: 1,
    participacoes: 3
  }],
  importado: {
    rankings: [],
    titulos: [],
    anos: [{
      ano: '2024',
      rankings: [{
        ano: 2024,
        rotulo: 'Ranking 2024',
        itens: [{ metrica: 'pontos', posicao: 1, valor: 100 }]
      }],
      titulos: [{ ano: 2024, nomeEvento: 'Copa da Vila', etiqueta: 'Campeão' }]
    }]
  }
};

function pagina(opcoes = {}) {
  return renderizarMcGeral({
    mcId: 'mc-1',
    nome: 'MC Um',
    cidade: 'Jacareí, SP',
    apelidos: ['Umzinho'],
    totalBatalhas: 2,
    ...opcoes
  });
}

test('perfil geral mostra o cabeçalho, a cidade e os apelidos', () => {
  const html = pagina({ disputas: [DISPUTA] });

  assert.match(html, /class="secao publico mc-geral"/);
  assert.match(html, /<h1 class="publico__titulo">MC Um<\/h1>/);
  assert.match(html, /Jacareí, SP/);
  assert.match(html, /Também conhecido como Umzinho/);
  assert.match(html, /Perfil geral · 2 batalhas/);
  assert.match(html, /Voltar à busca/);
});

test('abas apontam para o geral e para o histórico', () => {
  const html = pagina({ disputas: [DISPUTA] });

  assert.match(html, /href="#\/mc\/mc-1"[\s\S]*aria-current="page"[\s\S]*>Geral</);
  assert.match(html, /href="#\/mc\/mc-1\?aba=historico"[\s\S]*>Histórico</);
});

test('aba geral lista a batalha em disputa com os números do MC', () => {
  const html = pagina({ disputas: [DISPUTA] });

  assert.match(html, /Em disputa/);
  assert.match(html, /Batalha &lt;A&gt;/);
  assert.match(html, /Temporada 2026/);
  assert.match(html, /#\/batalha\/batalha-a/);
  assert.match(html, /Posição/);
  assert.match(html, /1º/);
  assert.match(html, /12/);
  assert.match(html, /#\/batalha\/batalha-a\/mc\/mc-1/);
  assert.match(html, /Ver detalhes desta batalha/);
});

test('aba geral avisa quando não há batalha em disputa', () => {
  const html = pagina({ disputas: [] });

  assert.match(html, /Nenhuma batalha em disputa/);
  assert.doesNotMatch(html, /Ver detalhes desta batalha/);
});

test('aba geral mostra erro e temporada sem edição', () => {
  const comErro = pagina({
    disputas: [{ ...DISPUTA, resumo: { erro: 'Falhou <aqui>', nomes: [] } }]
  });
  assert.match(comErro, /Falhou &lt;aqui&gt;/);

  const semDados = pagina({
    disputas: [{ ...DISPUTA, resumo: { erro: null, semDados: true, nomes: [] } }]
  });
  assert.match(semDados, /ainda não há edição publicada/);
});

test('aba histórico mostra temporadas encerradas e o histórico importado', () => {
  const html = pagina({ aba: 'historico', historico: [HISTORICO] });

  assert.match(html, /aria-current="page"[\s\S]*>Histórico</);
  assert.match(html, /Temporadas encerradas/);
  assert.match(html, /Temporada 2025/);
  assert.match(html, /2º lugar/);
  assert.match(html, /9 pts/);
  assert.match(html, /Encerrada em 31\/12\/2025/);
  assert.match(html, /Histórico importado/);
  assert.match(html, /Ranking 2024/);
  assert.match(html, /Pontos: <strong>1º<\/strong> \(100\)/);
  assert.match(html, /Copa da Vila/);
  assert.match(html, /Campeão/);
  assert.match(html, /não entra no ranking calculado/);
  assert.match(html, /#\/batalha\/batalha-b\/mc\/mc-1/);
  assert.match(html, /Ver detalhes na batalha/);
});

test('histórico usa singular nos números de uma temporada', () => {
  const html = pagina({
    aba: 'historico',
    historico: [{
      ...HISTORICO,
      temporadas: [{
        ...HISTORICO.temporadas[0],
        pontos: 1,
        twolalas: 1,
        titulos: 1,
        vices: 1,
        participacoes: 1
      }]
    }]
  });

  assert.match(html, /1 twolala ·/);
  assert.match(html, /1 título ·/);
  assert.match(html, /1 vice ·/);
  assert.match(html, /1 participação/);
});

test('histórico lista um link de detalhe por nome da conta', () => {
  const html = pagina({
    aba: 'historico',
    historico: [{
      ...HISTORICO,
      nomes: [
        { mcId: 'mc-1', nome: 'MC Um', apelidos: [] },
        { mcId: 'mc-2', nome: 'MC Um B', apelidos: [] }
      ]
    }]
  });

  assert.match(html, /#\/batalha\/batalha-b\/mc\/mc-1/);
  assert.match(html, /#\/batalha\/batalha-b\/mc\/mc-2/);
  assert.match(html, /Ver MC Um B/);
  assert.doesNotMatch(html, /Ver detalhes na batalha/);
});

test('aba histórico avisa quando não há nada e quando a batalha falhou', () => {
  const vazio = pagina({ aba: 'historico', historico: [] });
  assert.match(vazio, /Nenhum histórico ainda/);

  const erro = pagina({
    aba: 'historico',
    historico: [{ ...HISTORICO, erro: true, temporadas: [], importado: { anos: [] } }]
  });
  assert.match(erro, /Não foi possível carregar os dados desta batalha/);
});

test('aba histórico marca temporada sem edição e sem participação', () => {
  const html = pagina({
    aba: 'historico',
    historico: [{
      ...HISTORICO,
      temporadas: [
        { temporadaId: 't3', nome: 'Temporada vazia', encerradaEm: '2024-12-31T12:00:00Z', semDados: true, semParticipacao: false },
        { temporadaId: 't4', nome: 'Temporada sem MC', encerradaEm: '2023-12-31T12:00:00Z', semDados: false, semParticipacao: true }
      ]
    }]
  });

  assert.match(html, /Sem edição publicada/);
  assert.match(html, /Sem participação/);
});

test('perfil geral escapa o nome do MC', () => {
  const html = pagina({ nome: '<script>alert(1)</script>', disputas: [] });

  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});
