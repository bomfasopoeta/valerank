import test from 'node:test';
import assert from 'node:assert/strict';
import { renderizarAdmin } from '../js/telas/admin-html.js';

const PERFIS = [
  {
    id: 'id-pendente',
    nome: 'Ana <Pendente>',
    email: 'ana@exemplo.com',
    batalha_pretendida: 'Batalha & Cia',
    papel: 'pendente',
    criado_em: '2026-12-07T12:00:00Z'
  },
  {
    id: 'id-publico',
    nome: 'Bruno Público',
    email: 'bruno@exemplo.com',
    batalha_pretendida: null,
    papel: 'publico',
    criado_em: '2026-12-06T12:00:00Z'
  },
  {
    id: 'id-organizador',
    nome: 'Carla Organizadora',
    email: 'carla@exemplo.com',
    batalha_pretendida: 'Batalha do Vale',
    papel: 'organizador',
    criado_em: '2026-12-05T12:00:00Z'
  },
  {
    id: 'id-admin',
    nome: 'Arthur Admin',
    email: 'arthur@exemplo.com',
    batalha_pretendida: 'Batalha do Vale',
    papel: 'admin',
    criado_em: '2026-12-04T12:00:00Z'
  }
];

test('aba de pendentes mostra contas e ações de aprovar/recusar', () => {
  const html = renderizarAdmin({ perfis: PERFIS, aba: 'pendentes' });

  assert.match(html, /Pendentes \(1\)/);
  assert.match(html, /Usuários \(3\)/);
  assert.match(html, /data-aprovar="id-pendente"/);
  assert.match(html, /data-recusar="id-pendente"/);
  assert.match(html, /Ana &lt;Pendente&gt;/);
  assert.match(html, /Batalha &amp; Cia/);
  assert.match(html, /aria-current="page"[^>]*>Pendentes/);
  assert.doesNotMatch(html, /data-busca-usuarios/);
});

test('aba de usuários mostra busca, papéis e ações', () => {
  const html = renderizarAdmin({ perfis: PERFIS, aba: 'usuarios' });

  assert.match(html, /data-busca-usuarios/);
  assert.match(html, /data-liberar="id-publico"/);
  assert.match(html, /data-revogar="id-organizador"/);
  assert.match(html, /Conta de administrador/);
  assert.match(html, /Público/);
  assert.match(html, /Organizador/);
  assert.match(html, /Administrador/);
  assert.match(html, /data-busca="carla organizadora carla@exemplo\.com"/);
  assert.doesNotMatch(html, /data-aprovar="id-pendente"/);
});

test('abas vazias mostram estados claros', () => {
  const pendentes = renderizarAdmin({ perfis: [], aba: 'pendentes' });
  assert.match(pendentes, /Nenhuma conta pendente/);

  const usuarios = renderizarAdmin({ perfis: [], aba: 'usuarios' });
  assert.match(usuarios, /Nenhum usuário ainda/);
});

test('não injeta HTML vindo do banco', () => {
  const html = renderizarAdmin({
    perfis: [
      {
        id: 'id-x',
        nome: '<script>alert(1)</script>',
        email: 'x@exemplo.com',
        batalha_pretendida: '<b>Batalha</b>',
        papel: 'pendente',
        criado_em: null
      }
    ],
    aba: 'pendentes'
  });

  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /&lt;b&gt;Batalha&lt;\/b&gt;/);
});
