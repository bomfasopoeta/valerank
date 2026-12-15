import test from 'node:test';
import assert from 'node:assert/strict';
import { analisarTexto } from '../js/core/importador.js';
import {
  renderizarImportacoes,
  renderizarPaginaImportar,
  renderizarRevisao
} from '../js/telas/batalha-importar-html.js';

const TEXTO = `HISTÓRICO DE TÍTULOS
*2024*
👑1-MC Alfa
2-MC <b>Beta

🏆 RANKING ANUAL 2025
1º MC Alfa - 42 pts - 7 twolalas`;

function blocosDoTexto() {
  return analisarTexto(TEXTO).blocos.map((bloco) => ({
    ...bloco,
    importar: true,
    temporadaId: ''
  }));
}

test('revisão mostra os blocos, o mapa de nomes e o botão de importar', () => {
  const html = renderizarRevisao({
    blocos: blocosDoTexto(),
    mcs: [{ id: 'mc-1', nome: 'MC Alfa' }],
    temporadas: [{ id: 'temporada-1', nome: 'Temporada 2025', encerrada_em: null }],
    avisos: [{ tipo: 'ano-ausente', mensagem: 'Informe o ano.' }]
  });

  assert.match(html, /Confira antes de importar/);
  assert.match(html, /data-importar-bloco/);
  assert.match(html, /data-acao="importar-selecionados"/);
  assert.match(html, /data-nome-mapa/);
  assert.match(html, /Temporada 2025/);
  assert.match(html, /Informe o ano\./);
});

test('a coroa não pré-marca edição especial na revisão', () => {
  const html = renderizarRevisao({
    blocos: blocosDoTexto(),
    mcs: [],
    temporadas: []
  });

  assert.doesNotMatch(html, /👑/);
  assert.match(html, /value="MC Alfa"/);
  assert.doesNotMatch(html, /data-campo-item="especial"\s+checked/);
  assert.match(html, /Marque “Especial” à mão/);
});

test('nomes e textos são escapados na revisão', () => {
  const html = renderizarRevisao({
    blocos: blocosDoTexto(),
    mcs: [],
    temporadas: []
  });

  assert.match(html, /&lt;b&gt;Beta/);
  assert.doesNotMatch(html, /<b>Beta/);
});

test('mapa de nomes pré-seleciona apenas o MC com o mesmo nome', () => {
  const html = renderizarRevisao({
    blocos: blocosDoTexto(),
    mcs: [
      { id: 'mc-1', nome: 'MC Alfa' },
      { id: 'mc-2', nome: 'MC Beta' }
    ],
    temporadas: []
  });

  assert.match(html, /<option value="mc-1" selected>/);
  assert.doesNotMatch(html, /<option value="mc-2" selected>/);
});

test('lista de importações mostra resumo e ação de desfazer', () => {
  const html = renderizarImportacoes([{
    id: 'importacao-1',
    status: 'importada',
    resumo: { rankings: 1, listas: 2, itens: 10, titulos: 3 },
    criado_em: '2026-12-15T12:00:00Z',
    texto_trecho: 'trecho do texto'
  }]);

  assert.match(html, /Importada/);
  assert.match(html, /1 ranking\(s\)/);
  assert.match(html, /2 lista\(s\)/);
  assert.match(html, /10 item\(ns\)/);
  assert.match(html, /3 título\(s\)/);
  assert.match(html, /data-acao="desfazer-importacao"/);
  assert.match(html, /trecho do texto/);
});

test('importação desfeita não oferece desfazer de novo', () => {
  const html = renderizarImportacoes([{
    id: 'importacao-1',
    status: 'desfeita',
    resumo: {},
    criado_em: '2026-12-15T12:00:00Z',
    texto_trecho: 'trecho'
  }]);

  assert.match(html, /Desfeita/);
  assert.doesNotMatch(html, /data-acao="desfazer-importacao"/);
});

test('página do importador avisa sobre SQL pendente e falta de permissão', () => {
  const html = renderizarPaginaImportar({
    batalha: { id: 'batalha-1', nome: 'Batalha Teste' },
    importacoes: [],
    avisos: ['Rode sql/14_importacoes_historico.sql no SQL Editor.'],
    podeImportar: false
  });

  assert.match(html, /data-importar/);
  assert.match(html, /#\/batalhas\/batalha-1\/importar/);
  assert.match(html, /Rode sql\/14_importacoes_historico\.sql/);
  assert.match(html, /Só o responsável e os co-organizadores podem importar/);
  assert.match(html, /data-texto-importacao/);
  assert.match(html, /Nenhuma importação ainda/);
});
