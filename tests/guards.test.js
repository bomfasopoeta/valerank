import test from 'node:test';
import assert from 'node:assert/strict';
import { caminhoInicial, decidirAcesso, destinoSeguro } from '../js/guards.js';

const pendente = { papel: 'pendente' };
const publico = { papel: 'publico' };
const organizador = { papel: 'organizador' };
const admin = { papel: 'admin' };
const mcPendente = { papel: 'mc_pendente', tipo_conta: 'mc' };
const mc = { papel: 'mc', tipo_conta: 'mc' };
const sessao = { user: { id: '00000000-0000-0000-0000-000000000001' } };

test('destinoSeguro aceita caminhos internos', () => {
  assert.equal(destinoSeguro('/painel'), '/painel');
  assert.equal(destinoSeguro('/admin?aba=usuarios'), '/admin?aba=usuarios');
  assert.equal(destinoSeguro('/a/b/c?x=1&y=2'), '/a/b/c?x=1&y=2');
});

test('destinoSeguro recusa destinos externos e perigosos', () => {
  assert.equal(destinoSeguro('//evil.com'), '/');
  assert.equal(destinoSeguro('https://evil.com'), '/');
  assert.equal(destinoSeguro('painel'), '/');
  assert.equal(destinoSeguro('/a\\b'), '/');
  assert.equal(destinoSeguro('/javascript:alert(1)'), '/');
  assert.equal(destinoSeguro(`/${'a'.repeat(400)}`), '/');
  assert.equal(destinoSeguro('', '/entrar'), '/entrar');
});

test('caminhoInicial segue o papel', () => {
  assert.equal(caminhoInicial(null), '/perfil-indisponivel');
  assert.equal(caminhoInicial(pendente), '/aguardando');
  assert.equal(caminhoInicial(mcPendente), '/aguardando');
  assert.equal(caminhoInicial(publico), '/conta');
  assert.equal(caminhoInicial(organizador), '/painel');
  assert.equal(caminhoInicial(admin), '/admin');
  assert.equal(caminhoInicial(mc), '/mc');
  assert.equal(caminhoInicial({ papel: 'outro' }), '/perfil-indisponivel');
  assert.equal(caminhoInicial(admin, true), '/perfil-indisponivel');
});

test('rota pública não redireciona ninguém', () => {
  assert.equal(decidirAcesso({ acesso: 'publico', caminho: '/admin' }), null);
});

test('rota de convidado expulsa quem já entrou', () => {
  assert.equal(decidirAcesso({ acesso: 'convidado', caminho: '/entrar' }), null);
  assert.equal(
    decidirAcesso({ acesso: 'convidado', sessao, perfil: pendente, caminho: '/entrar' }),
    '/aguardando'
  );
  assert.equal(
    decidirAcesso({ acesso: 'convidado', sessao, perfil: admin, caminho: '/entrar' }),
    '/admin'
  );
});

test('rota de sessão manda para o login com o destino', () => {
  assert.equal(
    decidirAcesso({ acesso: 'sessao', caminho: '/conta' }),
    '/entrar?destino=%2Fconta'
  );
  assert.equal(
    decidirAcesso({ acesso: 'sessao', caminho: '/admin?aba=usuarios' }),
    '/entrar?destino=%2Fadmin%3Faba%3Dusuarios'
  );
  assert.equal(decidirAcesso({ acesso: 'sessao', sessao, perfil: publico, caminho: '/conta' }), null);
});

test('rota de pendente aceita só conta pendente', () => {
  assert.equal(decidirAcesso({ acesso: 'pendente', sessao, perfil: pendente, caminho: '/aguardando' }), null);
  assert.equal(
    decidirAcesso({ acesso: 'pendente', sessao, perfil: publico, caminho: '/aguardando' }),
    '/conta'
  );
  assert.equal(
    decidirAcesso({ acesso: 'pendente', sessao, perfil: organizador, caminho: '/aguardando' }),
    '/painel'
  );
  assert.equal(
    decidirAcesso({ acesso: 'pendente', sessao, perfil: admin, caminho: '/aguardando' }),
    '/painel'
  );
});

test('rota de organizador aceita organizador e admin', () => {
  assert.equal(decidirAcesso({ acesso: 'organizador', sessao, perfil: organizador, caminho: '/painel' }), null);
  assert.equal(decidirAcesso({ acesso: 'organizador', sessao, perfil: admin, caminho: '/painel' }), null);
  assert.equal(
    decidirAcesso({ acesso: 'organizador', sessao, perfil: pendente, caminho: '/painel' }),
    '/aguardando'
  );
  assert.equal(
    decidirAcesso({ acesso: 'organizador', sessao, perfil: publico, caminho: '/painel' }),
    '/sem-acesso'
  );
});

test('rota de admin aceita só admin', () => {
  assert.equal(decidirAcesso({ acesso: 'admin', sessao, perfil: admin, caminho: '/admin' }), null);
  assert.equal(
    decidirAcesso({ acesso: 'admin', sessao, perfil: organizador, caminho: '/admin' }),
    '/painel'
  );
  assert.equal(
    decidirAcesso({ acesso: 'admin', sessao, perfil: pendente, caminho: '/admin' }),
    '/aguardando'
  );
  assert.equal(
    decidirAcesso({ acesso: 'admin', sessao, perfil: publico, caminho: '/admin' }),
    '/sem-acesso'
  );
});

test('rota de público logado aceita só conta pública', () => {
  assert.equal(decidirAcesso({ acesso: 'publico-logado', sessao, perfil: publico, caminho: '/sem-acesso' }), null);
  assert.equal(
    decidirAcesso({ acesso: 'publico-logado', sessao, perfil: pendente, caminho: '/sem-acesso' }),
    '/aguardando'
  );
  assert.equal(
    decidirAcesso({ acesso: 'publico-logado', sessao, perfil: organizador, caminho: '/sem-acesso' }),
    '/painel'
  );
});

test('rota de MC aceita conta pendente e aprovada', () => {
  assert.equal(decidirAcesso({ acesso: 'mc', sessao, perfil: mc, caminho: '/mc' }), null);
  assert.equal(decidirAcesso({ acesso: 'mc', sessao, perfil: mcPendente, caminho: '/mc' }), null);
  assert.equal(decidirAcesso({ acesso: 'mc', sessao, perfil: publico, caminho: '/mc' }), '/sem-acesso');
  assert.equal(decidirAcesso({ acesso: 'mc', sessao, perfil: organizador, caminho: '/mc' }), '/painel');
  assert.equal(decidirAcesso({ acesso: 'mc', sessao, perfil: admin, caminho: '/mc' }), '/painel');
  assert.equal(decidirAcesso({ acesso: 'mc', sessao, perfil: pendente, caminho: '/mc' }), '/aguardando');
});

test('rotas de organizador, admin e pendente reconhecem MC', () => {
  assert.equal(decidirAcesso({ acesso: 'organizador', sessao, perfil: mc, caminho: '/painel' }), '/mc');
  assert.equal(decidirAcesso({ acesso: 'organizador', sessao, perfil: mcPendente, caminho: '/painel' }), '/aguardando');
  assert.equal(decidirAcesso({ acesso: 'admin', sessao, perfil: mc, caminho: '/admin' }), '/mc');
  assert.equal(decidirAcesso({ acesso: 'admin', sessao, perfil: mcPendente, caminho: '/admin' }), '/aguardando');
  assert.equal(decidirAcesso({ acesso: 'publico-logado', sessao, perfil: mc, caminho: '/sem-acesso' }), '/mc');
  assert.equal(decidirAcesso({ acesso: 'pendente', sessao, perfil: mc, caminho: '/aguardando' }), '/mc');
});

test('perfil ausente ou com erro vai para a tela de configuração', () => {
  assert.equal(
    decidirAcesso({ acesso: 'admin', sessao, perfil: null, caminho: '/admin' }),
    '/perfil-indisponivel'
  );
  assert.equal(
    decidirAcesso({ acesso: 'organizador', sessao, perfil: organizador, temErroPerfil: true, caminho: '/painel' }),
    '/perfil-indisponivel'
  );
  assert.equal(
    decidirAcesso({ acesso: 'convidado', sessao, perfil: null, caminho: '/entrar' }),
    '/perfil-indisponivel'
  );
});

test('rota desconhecida falha fechada', () => {
  assert.equal(decidirAcesso({ acesso: 'inexistente', sessao, perfil: admin, caminho: '/x' }), '/');
});
