import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROVEDORES_OAUTH,
  analisarRetornoOAuth,
  mensagemErroRetornoOAuth,
  mensagemErroTrocaOAuth,
  mensagemProvedorIndisponivel,
  provedorOAuthValido,
  urlAposRetornoOAuth,
  urlLimpaOAuth,
  urlRetornoOAuth
} from '../js/core/oauth.js';

test('lista só Google como provedor válido', () => {
  assert.deepEqual(PROVEDORES_OAUTH.map((item) => item.id), ['google']);
  assert.equal(provedorOAuthValido('google'), true);
  assert.equal(provedorOAuthValido('github'), false);
  assert.equal(provedorOAuthValido(''), false);
});

test('urlRetornoOAuth devolve a base do site sem query, hash nem index.html', () => {
  assert.equal(
    urlRetornoOAuth('https://bomfasopoeta.github.io/valerank/index.html?code=abc&sb_flow_id=xyz#/entrar'),
    'https://bomfasopoeta.github.io/valerank/'
  );
  assert.equal(
    urlRetornoOAuth('https://bomfasopoeta.github.io/valerank/?code=abc'),
    'https://bomfasopoeta.github.io/valerank/'
  );
  assert.equal(
    urlRetornoOAuth('http://localhost:8080/index.html?code=abc'),
    'http://localhost:8080/'
  );
  assert.equal(urlRetornoOAuth('http://localhost:8080/?code=abc'), 'http://localhost:8080/');
  assert.equal(urlRetornoOAuth('endereco-invalido'), '');
});

test('analisarRetornoOAuth identifica código na query e ignora hash de rota', () => {
  assert.deepEqual(analisarRetornoOAuth({}), { tipo: 'nenhum' });
  assert.deepEqual(analisarRetornoOAuth({ hash: '#/entrar' }), { tipo: 'nenhum' });
  assert.deepEqual(
    analisarRetornoOAuth({ search: '?code=abc123&sb_flow_id=flow-1', hash: '' }),
    { tipo: 'codigo', codigo: 'abc123' }
  );
  assert.deepEqual(
    analisarRetornoOAuth({ search: '', hash: '#/entrar?code=nao-e-oauth' }),
    { tipo: 'nenhum' }
  );
});

test('analisarRetornoOAuth lê erros na query e no fragmento', () => {
  assert.deepEqual(
    analisarRetornoOAuth({
      search: '?error=access_denied&error_code=otp_expired&error_description=Link+expirado'
    }),
    {
      tipo: 'erro',
      erro: {
        error: 'access_denied',
        error_code: 'otp_expired',
        error_description: 'Link expirado'
      }
    }
  );
  assert.deepEqual(
    analisarRetornoOAuth({
      hash: '#error=access_denied&error_code=access_denied&error_description=Cancelado'
    }),
    {
      tipo: 'erro',
      erro: {
        error: 'access_denied',
        error_code: 'access_denied',
        error_description: 'Cancelado'
      }
    }
  );
});

test('urlLimpaOAuth remove parâmetros OAuth e preserva o resto', () => {
  assert.equal(
    urlLimpaOAuth('https://bomfasopoeta.github.io/valerank/?code=abc&sb_flow_id=xyz'),
    'https://bomfasopoeta.github.io/valerank/'
  );
  assert.equal(
    urlLimpaOAuth('https://bomfasopoeta.github.io/valerank/?code=abc&aba=mcs#/buscar'),
    'https://bomfasopoeta.github.io/valerank/?aba=mcs#/buscar'
  );
  assert.equal(
    urlLimpaOAuth('https://bomfasopoeta.github.io/valerank/#error=access_denied&error_code=otp_expired'),
    'https://bomfasopoeta.github.io/valerank/'
  );
  assert.equal(
    urlLimpaOAuth('http://localhost:8080/?code=abc'),
    'http://localhost:8080/'
  );
});

test('urlAposRetornoOAuth limpa parâmetros e força a rota de entrar', () => {
  assert.equal(
    urlAposRetornoOAuth('https://bomfasopoeta.github.io/valerank/?error=access_denied&error_code=otp_expired'),
    'https://bomfasopoeta.github.io/valerank/#/entrar'
  );
  assert.equal(
    urlAposRetornoOAuth('https://bomfasopoeta.github.io/valerank/#error=access_denied&error_code=otp_expired'),
    'https://bomfasopoeta.github.io/valerank/#/entrar'
  );
  assert.equal(
    urlAposRetornoOAuth('http://localhost:8080/?code=abc&sb_flow_id=xyz'),
    'http://localhost:8080/#/entrar'
  );
  assert.equal(
    urlAposRetornoOAuth('https://bomfasopoeta.github.io/valerank/?code=abc&aba=mcs#/buscar'),
    'https://bomfasopoeta.github.io/valerank/?aba=mcs#/entrar'
  );
});

test('mensagem de provedor indisponível cita o provedor Google e ignora os demais', () => {
  assert.match(mensagemProvedorIndisponivel('google'), /Google ainda não foi ativado/);
  assert.match(mensagemProvedorIndisponivel('github'), /login social ainda não foi ativado/);
  assert.doesNotMatch(mensagemProvedorIndisponivel('github'), /Google/);
  assert.match(mensagemProvedorIndisponivel('outro'), /login social ainda não foi ativado/);
});

test('traduz erros de retorno do provedor', () => {
  assert.match(
    mensagemErroRetornoOAuth({ error: 'access_denied' }, 'google'),
    /login com Google foi cancelado/
  );
  assert.match(
    mensagemErroRetornoOAuth({ error: 'access_denied' }),
    /login social foi cancelado/
  );
  assert.match(
    mensagemErroRetornoOAuth({ error_code: 'provider_disabled' }, 'google'),
    /login com Google ainda não foi ativado/
  );
  assert.match(
    mensagemErroRetornoOAuth({ error_code: 'email_exists' }),
    /Já existe uma conta com este e-mail/
  );
  assert.match(
    mensagemErroRetornoOAuth({ error_code: 'signup_disabled' }),
    /cadastro com login social está desativado/
  );
  assert.match(
    mensagemErroRetornoOAuth({ error_code: 'server_error' }),
    /Tente de novo em instantes/
  );
  assert.match(mensagemErroRetornoOAuth({}), /Não foi possível concluir o login social/);
});

test('traduz erros de PKCE e de estado do fluxo', () => {
  assert.match(
    mensagemErroTrocaOAuth({ code: 'pkce_code_verifier_not_found' }),
    /mesmo navegador/
  );
  assert.match(mensagemErroTrocaOAuth({ code: 'bad_code_verifier' }), /mesmo navegador/);
  assert.match(mensagemErroTrocaOAuth({ code: 'flow_state_expired' }), /expirou ou já foi usado/);
  assert.match(mensagemErroTrocaOAuth({ message: 'invalid flow state' }), /expirou ou já foi usado/);
  assert.match(mensagemErroTrocaOAuth({ code: 'provider_disabled' }, 'google'), /Google ainda não foi ativado/);
  assert.match(mensagemErroTrocaOAuth({ code: 'access_denied' }, 'google'), /login com Google foi cancelado/);
  assert.match(mensagemErroTrocaOAuth({ code: 'access_denied' }), /login social foi cancelado/);
  assert.match(mensagemErroTrocaOAuth({ code: 'PGRST202' }), /ainda não foi ativado no banco/);
  assert.match(mensagemErroTrocaOAuth({ message: 'Failed to fetch' }), /Sem conexão/);
});
