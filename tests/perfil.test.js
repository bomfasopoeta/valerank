import test from 'node:test';
import assert from 'node:assert/strict';
import { resumoPerfil } from '../js/ui/perfil.js';

const PERFIL = {
  nome: 'Ana <Admin>',
  email: 'ana@exemplo.com',
  batalha_pretendida: 'Batalha & Cia',
  papel: 'organizador',
  criado_em: '2026-12-07T12:00:00Z'
};

test('resumo do perfil mostra os dados principais', () => {
  const html = resumoPerfil(PERFIL);
  assert.match(html, /Ana &lt;Admin&gt;/);
  assert.match(html, /ana@exemplo\.com/);
  assert.match(html, /Batalha &amp; Cia/);
  assert.match(html, /Organizador/);
  assert.match(html, /Conta criada em/);
  assert.match(html, /\d{2}\/\d{2}\/\d{4}/);
});

test('resumo do perfil pode esconder o papel', () => {
  const html = resumoPerfil(PERFIL, { mostrarPapel: false });
  assert.doesNotMatch(html, />Papel</);
  assert.doesNotMatch(html, /Organizador/);
});

test('resumo do perfil sem dados não quebra', () => {
  assert.equal(resumoPerfil(null), '');
});
