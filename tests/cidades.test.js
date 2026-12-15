import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIDADES_DDD_12,
  normalizarCidadeParaLista,
  rotuloCidade,
  valorCidade
} from '../js/core/cidades.js';

test('lista do DDD 12 tem 38 cidades únicas', () => {
  assert.equal(CIDADES_DDD_12.length, 38);
  assert.equal(new Set(CIDADES_DDD_12).size, 38);
  assert.ok(CIDADES_DDD_12.includes('Jacareí'));
  assert.ok(CIDADES_DDD_12.includes('São José dos Campos'));
  assert.ok(CIDADES_DDD_12.includes('Ubatuba'));
});

test('normaliza a cidade ignorando acentos, caixa e a UF', () => {
  assert.equal(normalizarCidadeParaLista('Jacareí'), 'Jacareí');
  assert.equal(normalizarCidadeParaLista('jacarei'), 'Jacareí');
  assert.equal(normalizarCidadeParaLista('JACAREÍ, SP'), 'Jacareí');
  assert.equal(normalizarCidadeParaLista('  Jacareí - SP  '), 'Jacareí');
  assert.equal(normalizarCidadeParaLista('Jacareí, São Paulo'), 'Jacareí');
  assert.equal(normalizarCidadeParaLista('sao jose dos campos, sp'), 'São José dos Campos');
  assert.equal(normalizarCidadeParaLista('São Bento do Sapucaí,SP'), 'São Bento do Sapucaí');
});

test('cidade fora do DDD 12 não entra na lista', () => {
  assert.equal(normalizarCidadeParaLista('São Paulo'), null);
  assert.equal(normalizarCidadeParaLista('Campinas, SP'), null);
  assert.equal(normalizarCidadeParaLista('Rio de Janeiro'), null);
  assert.equal(normalizarCidadeParaLista('Jacareí, RJ'), null);
  assert.equal(normalizarCidadeParaLista(''), null);
  assert.equal(normalizarCidadeParaLista(null), null);
});

test('valor salvo é sempre "Cidade, SP"', () => {
  assert.equal(rotuloCidade('Jacareí'), 'Jacareí, SP');
  assert.equal(valorCidade('jacarei'), 'Jacareí, SP');
  assert.equal(valorCidade('Jacareí, SP'), 'Jacareí, SP');
  assert.equal(valorCidade(''), null);
  assert.equal(valorCidade('Campinas'), null);
});

test('toda cidade da lista faz o caminho de ida e volta', () => {
  for (const cidade of CIDADES_DDD_12) {
    const valor = valorCidade(cidade);
    assert.equal(valor, `${cidade}, SP`);
    assert.equal(normalizarCidadeParaLista(valor), cidade);
  }
});
