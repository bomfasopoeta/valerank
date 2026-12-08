import test from 'node:test';
import assert from 'node:assert/strict';
import { escaparHtml } from '../js/ui/componentes.js';

test('escapa tags e aspas para texto puro', () => {
  assert.equal(
    escaparHtml('<img src=x onerror="alert(1)">'),
    '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'
  );
});

test('escapa apóstrofo e e-comercial', () => {
  assert.equal(escaparHtml(`Batalha d'Ávila & Cia`), 'Batalha d&#39;Ávila &amp; Cia');
});

test('trata nulo e indefinido como texto vazio', () => {
  assert.equal(escaparHtml(null), '');
  assert.equal(escaparHtml(undefined), '');
});
