import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIMITES,
  mensagemErroAuth,
  normalizarEmail,
  normalizarTexto,
  temErros,
  validarBatalha,
  validarCadastro,
  validarEmail,
  validarLogin,
  validarNome,
  validarSenha,
  validarTrocaSenha
} from '../js/core/validacao-auth.js';

test('normaliza e-mail e texto', () => {
  assert.equal(normalizarEmail('  Nome@Exemplo.COM '), 'nome@exemplo.com');
  assert.equal(normalizarTexto('  Batalha   do   Vale  '), 'Batalha do Vale');
});

test('aceita e-mails válidos', () => {
  assert.equal(validarEmail('nome@exemplo.com'), null);
  assert.equal(validarEmail('a.b+c@sub.exemplo.com.br'), null);
});

test('recusa e-mails vazios ou inválidos', () => {
  assert.match(validarEmail(''), /Informe seu e-mail/);
  assert.match(validarEmail('sem-arroba'), /válido/);
  assert.match(validarEmail('a@b'), /válido/);
  assert.match(validarEmail('a@b.c'), /válido/);
  assert.match(validarEmail(`${'a'.repeat(250)}@exemplo.com`), /longo demais/);
});

test('valida nome', () => {
  assert.equal(validarNome('Arthur'), null);
  assert.match(validarNome(''), /Informe seu nome/);
  assert.match(validarNome('A'), /pelo menos 2/);
  assert.match(validarNome('a'.repeat(LIMITES.nomeMax + 1)), /no máximo 80/);
});

test('valida nome da batalha', () => {
  assert.equal(validarBatalha('Batalha do Vale'), null);
  assert.match(validarBatalha(''), /Informe o nome da batalha/);
  assert.match(validarBatalha('A'), /pelo menos 2/);
  assert.match(validarBatalha('a'.repeat(LIMITES.batalhaMax + 1)), /no máximo 80/);
});

test('valida senha entre 8 e 72 caracteres', () => {
  assert.equal(validarSenha('12345678'), null);
  assert.match(validarSenha(''), /Informe uma senha/);
  assert.match(validarSenha('1234567'), /pelo menos 8/);
  assert.match(validarSenha('a'.repeat(73)), /no máximo 72/);
});

test('login exige e-mail válido e senha', () => {
  const erros = validarLogin({ email: '', senha: '' });
  assert.ok(temErros(erros));
  assert.ok(erros.email);
  assert.ok(erros.senha);

  assert.equal(temErros(validarLogin({ email: 'nome@exemplo.com', senha: 'x' })), false);
});

test('cadastro completo válido não gera erros', () => {
  const erros = validarCadastro({
    nome: 'Arthur',
    email: 'arthur@exemplo.com',
    batalha: 'Batalha do Vale',
    senha: 'senha-forte',
    confirmacao: 'senha-forte'
  });
  assert.deepEqual(erros, {});
});

test('cadastro aponta cada campo inválido', () => {
  const erros = validarCadastro({
    nome: '',
    email: 'inválido',
    batalha: '',
    senha: '123',
    confirmacao: '321'
  });
  assert.ok(erros.nome);
  assert.ok(erros.email);
  assert.ok(erros.batalha);
  assert.ok(erros.senha);
  assert.match(erros.confirmacao, /não conferem/);
});

test('cadastro exige confirmação igual', () => {
  const erros = validarCadastro({
    nome: 'Arthur',
    email: 'arthur@exemplo.com',
    batalha: 'Batalha do Vale',
    senha: 'senha-forte',
    confirmacao: 'outra-senha'
  });
  assert.match(erros.confirmacao, /não conferem/);
});

test('cadastro de MC não exige batalha', () => {
  const erros = validarCadastro({
    nome: 'MC Alfa',
    email: 'alfa@exemplo.com',
    batalha: '',
    senha: 'senha-forte',
    confirmacao: 'senha-forte',
    tipo_conta: 'mc'
  });
  assert.deepEqual(erros, {});
});

test('cadastro público não exige batalha', () => {
  const erros = validarCadastro({
    nome: 'Visitante',
    email: 'visitante@exemplo.com',
    batalha: '',
    senha: 'senha-forte',
    confirmacao: 'senha-forte',
    tipo_conta: 'publico'
  });
  assert.deepEqual(erros, {});
});

test('cadastro de organizador continua exigindo batalha', () => {
  const erros = validarCadastro({
    nome: 'Arthur',
    email: 'arthur@exemplo.com',
    batalha: '',
    senha: 'senha-forte',
    confirmacao: 'senha-forte',
    tipo_conta: 'organizador'
  });
  assert.match(erros.batalha, /Informe o nome da batalha/);
  assert.equal(erros.tipo_conta, undefined);
});

test('cadastro recusa tipo de conta desconhecido', () => {
  const erros = validarCadastro({
    nome: 'Arthur',
    email: 'arthur@exemplo.com',
    batalha: 'Batalha do Vale',
    senha: 'senha-forte',
    confirmacao: 'senha-forte',
    tipo_conta: 'outro'
  });
  assert.match(erros.tipo_conta, /organizador, de MC ou pública/);
});

test('troca de senha exige senha atual e nova diferente', () => {
  const iguais = validarTrocaSenha({
    atual: 'senha-atual',
    nova: 'senha-atual',
    confirmacao: 'senha-atual'
  });
  assert.match(iguais.nova, /diferente/);

  const semAtual = validarTrocaSenha({
    atual: '',
    nova: 'senha-nova',
    confirmacao: 'senha-nova'
  });
  assert.ok(semAtual.atual);
  assert.equal(semAtual.nova, undefined);

  const valida = validarTrocaSenha({
    atual: 'senha-atual',
    nova: 'senha-nova',
    confirmacao: 'senha-nova'
  });
  assert.deepEqual(valida, {});
});

test('traduz erros comuns do Supabase', () => {
  assert.match(mensagemErroAuth({ code: 'invalid_credentials' }), /E-mail ou senha incorretos/);
  assert.match(mensagemErroAuth({ message: 'Invalid login credentials' }), /E-mail ou senha incorretos/);
  assert.match(mensagemErroAuth({ code: 'user_already_exists' }), /Já existe uma conta/);
  assert.match(mensagemErroAuth({ code: 'PGRST205' }), /banco do ValeRANK/);
  assert.match(mensagemErroAuth({ message: 'Failed to fetch' }), /Sem conexão/);
  assert.match(mensagemErroAuth({ code: '42501' }), /permissão/);
  assert.match(mensagemErroAuth({ status: 429 }), /Muitas tentativas/);
  assert.match(mensagemErroAuth({}), /Tente de novo/);
});

test('mantém mensagens em português vindas das funções do banco', () => {
  assert.equal(
    mensagemErroAuth({ message: 'Apenas o administrador pode aprovar contas.' }),
    'Apenas o administrador pode aprovar contas.'
  );
});
