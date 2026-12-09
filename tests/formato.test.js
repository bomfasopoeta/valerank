import test from 'node:test';
import assert from 'node:assert/strict';
import { formatarData, formatarDataSimples, normalizarBusca, rotuloPapel, rotuloTipoConta } from '../js/core/formato.js';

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
  assert.equal(rotuloPapel('mc_pendente'), 'MC pendente');
  assert.equal(rotuloPapel('mc'), 'MC');
  assert.equal(rotuloPapel('outro'), 'Desconhecido');
});

test('rotula o tipo de conta', () => {
  assert.equal(rotuloTipoConta('mc'), 'MC');
  assert.equal(rotuloTipoConta('publico'), 'Público');
  assert.equal(rotuloTipoConta('organizador'), 'Organizador');
  assert.equal(rotuloTipoConta(undefined), 'Organizador');
});

test('formata datas válidas e inválidas', () => {
  assert.match(formatarData('2026-12-07T12:00:00Z'), /^\d{2}\/\d{2}\/\d{4}$/);
  assert.equal(formatarData(null), '—');
  assert.equal(formatarData('não é data'), '—');
});

test('formata data simples sem voltar um dia', () => {
  assert.equal(formatarDataSimples('2026-12-08'), '08/12/2026');
  assert.equal(formatarDataSimples('2026-01-01'), '01/01/2026');
  assert.equal(formatarDataSimples(null), '—');
  assert.match(formatarDataSimples('2026-12-08T12:00:00Z'), /^\d{2}\/\d{2}\/\d{4}$/);
});
