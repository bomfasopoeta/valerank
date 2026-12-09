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

test('resumo do perfil de MC esconde a batalha pretendida e mostra a cidade', () => {
  const html = resumoPerfil({
    nome: 'MC Alfa',
    email: 'alfa@exemplo.com',
    batalha_pretendida: null,
    cidade: 'Jacareí, SP',
    papel: 'mc',
    tipo_conta: 'mc',
    criado_em: '2026-12-09T12:00:00Z'
  });

  assert.match(html, /Nome de MC/);
  assert.match(html, /MC Alfa/);
  assert.match(html, /Tipo de conta/);
  assert.match(html, />MC</);
  assert.match(html, /Cidade/);
  assert.match(html, /Jacareí, SP/);
  assert.doesNotMatch(html, /Batalha pretendida/);
});

test('resumo do perfil sem dados não quebra', () => {
  assert.equal(resumoPerfil(null), '');
});
