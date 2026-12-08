import test from 'node:test';
import assert from 'node:assert/strict';
import { renderizarPainelTransferencia } from '../js/telas/admin-batalha-html.js';

const EQUIPE = [
  {
    usuario_id: 'p1',
    nome: 'Carla Responsável',
    email: 'carla@exemplo.com',
    papel: 'responsavel'
  },
  {
    usuario_id: 'p2',
    nome: 'Bruno <Co>',
    email: 'bruno@exemplo.com',
    papel: 'coorganizador'
  },
  {
    usuario_id: 'p3',
    nome: 'Dora & Cia',
    email: 'dora@exemplo.com',
    papel: 'coorganizador'
  }
];

test('sem co-organizador, o painel explica e leva à equipe', () => {
  const html = renderizarPainelTransferencia('b1', [
    { usuario_id: 'p1', nome: 'Carla', email: 'carla@exemplo.com', papel: 'responsavel' }
  ]);

  assert.match(html, /não tem co-organizador/);
  assert.match(html, /#\/batalhas\/b1\/equipe/);
  assert.match(html, /Abrir equipe da batalha/);
  assert.doesNotMatch(html, /data-novo-responsavel/);
  assert.doesNotMatch(html, /data-confirmar-transferir/);
});

test('com co-organizadores, o painel lista apenas quem pode receber', () => {
  const html = renderizarPainelTransferencia('b1', EQUIPE);

  assert.match(html, /data-novo-responsavel/);
  assert.match(html, /id="transferir-b1"/);
  assert.match(html, /value="p2"/);
  assert.match(html, /value="p3"/);
  assert.doesNotMatch(html, /value="p1"/);
  assert.match(html, /Bruno &lt;Co&gt; \(bruno@exemplo\.com\)/);
  assert.match(html, /Dora &amp; Cia \(dora@exemplo\.com\)/);
  assert.match(html, /data-confirmar-transferir="b1"/);
  assert.match(html, /data-cancelar-transferir="b1"/);
});

test('equipe vazia ou nula cai no aviso de co-organizador', () => {
  assert.match(renderizarPainelTransferencia('b1', []), /não tem co-organizador/);
  assert.match(renderizarPainelTransferencia('b1', null), /não tem co-organizador/);
});

test('não injeta HTML nos dados da equipe', () => {
  const html = renderizarPainelTransferencia('b1', [
    {
      usuario_id: 'p2',
      nome: '<script>alert(1)</script>',
      email: 'x@exemplo.com',
      papel: 'coorganizador'
    }
  ]);

  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});
