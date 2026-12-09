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
    tipo_conta: 'organizador',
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

const PERFIS_MC = [
  {
    id: 'id-mc-pendente',
    nome: 'MC <Pendente>',
    email: 'mcp@exemplo.com',
    batalha_pretendida: null,
    papel: 'mc_pendente',
    tipo_conta: 'mc',
    criado_em: '2026-12-09T12:00:00Z'
  },
  {
    id: 'id-mc',
    nome: 'MC Aprovado',
    email: 'mc@exemplo.com',
    batalha_pretendida: null,
    papel: 'mc',
    tipo_conta: 'mc',
    criado_em: '2026-12-09T11:00:00Z'
  },
  {
    id: 'id-mc-recusado',
    nome: 'MC Recusado',
    email: 'mcr@exemplo.com',
    batalha_pretendida: null,
    papel: 'publico',
    tipo_conta: 'mc',
    criado_em: '2026-12-09T10:00:00Z'
  }
];

const BATALHAS = [
  {
    id: 'id-ativa',
    nome: 'Batalha <Ativa>',
    cidade: 'São Paulo & Cia',
    dia_semana: 'sexta',
    ativa: true,
    excluida_em: null,
    responsavel_id: 'id-organizador',
    foto_path: 'id-ativa/foto 1.jpg',
    criado_em: '2026-12-08T12:00:00Z'
  },
  {
    id: 'id-desativada',
    nome: 'Batalha Desativada',
    cidade: 'Campinas',
    dia_semana: null,
    ativa: false,
    excluida_em: null,
    responsavel_id: 'id-organizador',
    foto_path: null,
    criado_em: '2026-12-07T12:00:00Z'
  },
  {
    id: 'id-excluida',
    nome: 'Batalha Excluída',
    cidade: 'Santos',
    dia_semana: 'sabado',
    ativa: false,
    excluida_em: '2026-12-08T13:00:00Z',
    responsavel_id: 'id-admin',
    foto_path: null,
    criado_em: '2026-12-06T12:00:00Z'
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

test('aba de MCs separa pendentes, aprovados e recusados', () => {
  const html = renderizarAdmin({
    perfis: [...PERFIS, ...PERFIS_MC],
    aba: 'mcs'
  });

  assert.match(html, /Pendentes \(1\)/);
  assert.match(html, /MCs \(1\)/);
  assert.match(html, /Usuários \(3\)/);
  assert.match(html, /aria-current="page"[^>]*>MCs/);
  assert.match(html, /Aguardando aprovação/);
  assert.match(html, /data-aprovar-mc="id-mc-pendente"/);
  assert.match(html, /data-recusar-mc="id-mc-pendente"/);
  assert.match(html, /data-revogar-mc="id-mc"/);
  assert.match(html, /data-aprovar-mc="id-mc-recusado"/);
  assert.match(html, /MC &lt;Pendente&gt;/);
  assert.match(html, /A conta de MC é separada/);
  assert.doesNotMatch(html, /data-aprovar="id-pendente"/);
});

test('aba de MCs vazia mostra estado claro', () => {
  const html = renderizarAdmin({ perfis: PERFIS, aba: 'mcs' });

  assert.match(html, /MCs \(0\)/);
  assert.match(html, /Nenhuma conta de MC pendente/);
  assert.match(html, /Quando alguém se cadastrar como MC/);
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

test('aba de batalhas mostra responsável, foto, cidade e ações', () => {
  const html = renderizarAdmin({ perfis: PERFIS, batalhas: BATALHAS, aba: 'batalhas' });

  assert.match(html, /Batalhas \(3\)/);
  assert.match(html, /aria-current="page"[^>]*>Batalhas/);
  assert.match(html, /data-busca-batalhas/);
  assert.match(html, /data-lista-batalhas/);
  assert.match(html, /Batalha &lt;Ativa&gt;/);
  assert.match(html, /São Paulo &amp; Cia/);
  assert.match(html, /Sexta-feira/);
  assert.match(html, /Sem dia fixo/);
  assert.match(html, /Carla Organizadora \(carla@exemplo\.com\)/);
  assert.match(html, /admin-batalha__foto/);
  assert.match(html, /foto%201\.jpg/);
  assert.match(html, /data-batalha-desativar="id-ativa"/);
  assert.match(html, /data-batalha-reativar="id-desativada"/);
  assert.match(html, /data-batalha-transferir="id-ativa"/);
  assert.match(html, /data-batalha-restaurar="id-excluida"/);
  assert.match(html, /data-painel-transferir="id-ativa"/);
  assert.match(html, /#\/batalhas\/id-ativa/);
  assert.doesNotMatch(html, /data-busca-usuarios/);
});

test('aba de batalhas vazia mostra estado claro', () => {
  const html = renderizarAdmin({ perfis: PERFIS, batalhas: [], aba: 'batalhas' });

  assert.match(html, /Nenhuma batalha ainda/);
  assert.match(html, /As batalhas criadas pelos organizadores aparecem aqui/);
  assert.doesNotMatch(html, /data-busca-batalhas/);
});

test('aba de batalhas não injeta HTML e lida com responsável ausente', () => {
  const html = renderizarAdmin({
    perfis: PERFIS,
    batalhas: [
      {
        ...BATALHAS[0],
        nome: '<img src=x onerror=alert(1)>',
        cidade: '<b>Cidade</b>',
        responsavel_id: 'id-inexistente'
      }
    ],
    aba: 'batalhas'
  });

  assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /&lt;b&gt;Cidade&lt;\/b&gt;/);
  assert.match(html, /Conta não encontrada/);
});
