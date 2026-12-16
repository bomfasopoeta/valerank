import test from 'node:test';
import assert from 'node:assert/strict';
import { telaInicio } from '../js/telas/inicio.js';

test('home avisa que também dá para procurar um MC', () => {
  const html = telaInicio.render();

  assert.match(html, /Também dá para\s+<a href="#\/buscar\?aba=mcs">procurar um MC<\/a>/);
  assert.match(html, /data-form="busca"/);
});
