import test from 'node:test';
import assert from 'node:assert/strict';
import { formatarData, normalizarBusca, rotuloPapel } from '../js/core/formato.js';

test('normaliza busca sem acentos e maiúsculas', () => {
  assert.equal(normalizarBusca('  Carla Organizadora  '), 'carla organizadora');
  assert.equal(normalizarBusca('João Público'), 'joao publico');
  assert.equal(normalizarBusca(null), '');
});

test('rotula os papéis em português', () => {
  assert.equal(rotuloPapel('pendente'), 'Pendente');
  assert.equal(rotuloPapel('publico'), 'Público');
  assert.equal(rotuloPapel('organizador'), 'Organizador');
  assert.equal(rotuloPapel('admin'), 'Administrador');
  assert.equal(rotuloPapel('outro'), 'Desconhecido');
});

test('formata datas válidas e inválidas', () => {
  assert.match(formatarData('2026-12-07T12:00:00Z'), /^\d{2}\/\d{2}\/\d{4}$/);
  assert.equal(formatarData(null), '—');
  assert.equal(formatarData('não é data'), '—');
});
