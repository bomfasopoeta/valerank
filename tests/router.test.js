import test from 'node:test';
import assert from 'node:assert/strict';
import { casarRota } from '../js/router.js';

test('casa a rota raiz', () => {
  assert.deepEqual(casarRota('/', '/'), {});
});

test('casa rota com parâmetro', () => {
  assert.deepEqual(casarRota('/batalha/:slug', '/batalha/bdp'), { slug: 'bdp' });
});

test('não casa rota com quantidade diferente de partes', () => {
  assert.equal(casarRota('/entrar', '/entrar/extra'), null);
});

test('não casa rota com texto diferente', () => {
  assert.equal(casarRota('/entrar', '/admin'), null);
});

test('ignora barras extras no fim', () => {
  assert.deepEqual(casarRota('/buscar', '/buscar/'), {});
});
