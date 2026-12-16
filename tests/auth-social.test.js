import test from 'node:test';
import assert from 'node:assert/strict';
import { blocoSocial } from '../js/ui/auth-social.js';
import { escolhaTipoConta, tipoContaValido } from '../js/ui/escolha-conta.js';

test('bloco social de entrar mostra só Google e a região de erro', () => {
  const html = blocoSocial({ modo: 'entrar' });

  assert.match(html, /data-auth-social/);
  assert.equal((html.match(/data-acao="oauth"/g) ?? []).length, 1);
  assert.match(html, /data-provedor="google"/);
  assert.match(html, /Continuar com Google/);
  assert.match(html, /data-erro-social role="alert" hidden/);
  assert.match(html, /ou entre com e-mail/);
  assert.doesNotMatch(html, /<img|<svg/);
});

test('bloco social de cadastro usa o verbo de cadastro e só Google', () => {
  const html = blocoSocial({ modo: 'cadastro' });

  assert.equal((html.match(/data-acao="oauth"/g) ?? []).length, 1);
  assert.match(html, /Cadastrar com Google/);
  assert.match(html, /ou preencha com e-mail/);
});

test('bloco social exibe e escapa a mensagem de erro', () => {
  const html = blocoSocial({
    modo: 'entrar',
    mensagem: 'O login com <Google> & cia não foi ativado.'
  });

  assert.match(
    html,
    /data-erro-social role="alert">O login com &lt;Google&gt; &amp; cia não foi ativado\./
  );
  assert.doesNotMatch(html, /data-erro-social role="alert" hidden/);
});

test('escolha de tipo de conta aceita organizador e MC', () => {
  assert.equal(tipoContaValido('organizador'), 'organizador');
  assert.equal(tipoContaValido('mc'), 'mc');
  assert.equal(tipoContaValido('outro'), 'organizador');
  assert.equal(tipoContaValido(undefined), 'organizador');

  const organizador = escolhaTipoConta('organizador');
  assert.match(organizador, /value="organizador"\s+checked/);
  assert.match(organizador, /value="mc"/);
  assert.match(organizador, /data-erro="tipo_conta"/);

  const mc = escolhaTipoConta('mc');
  assert.match(mc, /value="mc"\s+checked/);

  const semEscolha = escolhaTipoConta(null);
  assert.doesNotMatch(semEscolha, /checked/);
  assert.match(semEscolha, /value="organizador"/);
  assert.match(semEscolha, /value="mc"/);
});
