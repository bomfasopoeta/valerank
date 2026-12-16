// Validação dos formulários de conta e tradução dos erros do Supabase.
// Módulo puro: não usa navegador nem rede, para poder ser testado no Node.

export const LIMITES = Object.freeze({
  nomeMin: 2,
  nomeMax: 80,
  emailMax: 254,
  batalhaMin: 2,
  batalhaMax: 80,
  senhaMin: 8,
  senhaMax: 72
});

export function normalizarEmail(valor) {
  return String(valor ?? '').trim().toLowerCase();
}

export function normalizarTexto(valor) {
  return String(valor ?? '').trim().replace(/\s+/g, ' ');
}

export function validarNome(valor) {
  const nome = normalizarTexto(valor);
  if (!nome) return 'Informe seu nome.';
  if (nome.length < LIMITES.nomeMin) return 'O nome precisa ter pelo menos 2 caracteres.';
  if (nome.length > LIMITES.nomeMax) return 'O nome pode ter no máximo 80 caracteres.';
  return null;
}

export function validarEmail(valor) {
  const email = normalizarEmail(valor);
  if (!email) return 'Informe seu e-mail.';
  if (email.length > LIMITES.emailMax) return 'O e-mail é longo demais.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return 'Digite um e-mail válido, como nome@exemplo.com.';
  }
  return null;
}

export function validarBatalha(valor) {
  const batalha = normalizarTexto(valor);
  if (!batalha) return 'Informe o nome da batalha que você quer registrar.';
  if (batalha.length < LIMITES.batalhaMin) {
    return 'O nome da batalha precisa ter pelo menos 2 caracteres.';
  }
  if (batalha.length > LIMITES.batalhaMax) {
    return 'O nome da batalha pode ter no máximo 80 caracteres.';
  }
  return null;
}

export function validarSenha(valor) {
  const senha = String(valor ?? '');
  if (!senha) return 'Informe uma senha.';
  if (senha.length < LIMITES.senhaMin) return 'A senha precisa ter pelo menos 8 caracteres.';
  if (senha.length > LIMITES.senhaMax) return 'A senha pode ter no máximo 72 caracteres.';
  return null;
}

function validarConfirmacao(senha, confirmacao) {
  if (!String(confirmacao ?? '')) return 'Repita a senha.';
  if (String(senha ?? '') !== String(confirmacao ?? '')) return 'As senhas não conferem.';
  return null;
}

export function validarLogin({ email, senha } = {}) {
  const erros = {};
  const erroEmail = validarEmail(email);
  if (erroEmail) erros.email = erroEmail;
  if (!String(senha ?? '')) erros.senha = 'Informe sua senha.';
  return erros;
}

export function validarCadastro({ nome, email, batalha, senha, confirmacao, tipo_conta } = {}) {
  const erros = {};
  const erroNome = validarNome(nome);
  if (erroNome) erros.nome = erroNome;
  const erroEmail = validarEmail(email);
  if (erroEmail) erros.email = erroEmail;

  // Cadastro de MC não pede batalha: o vínculo com as batalhas vem depois.
  if (tipo_conta && !['organizador', 'mc'].includes(tipo_conta)) {
    erros.tipo_conta = 'Escolha se a conta é de organizador ou de MC.';
  }

  if (tipo_conta !== 'mc') {
    const erroBatalha = validarBatalha(batalha);
    if (erroBatalha) erros.batalha = erroBatalha;
  }

  const erroSenha = validarSenha(senha);
  if (erroSenha) erros.senha = erroSenha;
  const erroConfirmacao = validarConfirmacao(senha, confirmacao);
  if (erroConfirmacao) erros.confirmacao = erroConfirmacao;
  return erros;
}

export function validarTrocaSenha({ atual, nova, confirmacao } = {}) {
  const erros = {};
  if (!String(atual ?? '')) erros.atual = 'Informe sua senha atual.';
  const erroNova = validarSenha(nova);
  if (erroNova) {
    erros.nova = erroNova;
  } else if (String(nova) === String(atual)) {
    erros.nova = 'A nova senha precisa ser diferente da senha atual.';
  }
  const erroConfirmacao = validarConfirmacao(nova, confirmacao);
  if (erroConfirmacao) erros.confirmacao = erroConfirmacao;
  return erros;
}

export function validarPerfilSocial({ nome, batalha, tipo_conta } = {}) {
  const erros = {};
  const erroNome = validarNome(nome);
  if (erroNome) erros.nome = erroNome;

  if (!['organizador', 'mc'].includes(tipo_conta)) {
    erros.tipo_conta = 'Escolha se a conta é de organizador ou de MC.';
  } else if (tipo_conta !== 'mc') {
    const erroBatalha = validarBatalha(batalha);
    if (erroBatalha) erros.batalha = erroBatalha;
  }

  return erros;
}

export function temErros(erros) {
  return Object.keys(erros ?? {}).length > 0;
}

const MENSAGENS = {
  invalid_credentials: 'E-mail ou senha incorretos. Confira e tente de novo.',
  email_not_confirmed: 'Este e-mail ainda não foi confirmado. Fale com o administrador.',
  user_already_exists: 'Já existe uma conta com este e-mail. Tente entrar.',
  weak_password: 'A senha é muito fraca. Use pelo menos 8 caracteres.',
  same_password: 'A nova senha precisa ser diferente da senha atual.',
  over_rate_limit: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos.',
  sem_conexao: 'Sem conexão com o servidor. Confira a internet e tente de novo.',
  banco_nao_configurado: 'O banco do ValeRANK ainda não está configurado. Fale com o administrador.',
  recurso_nao_ativado: 'Este recurso ainda não foi ativado no banco do ValeRANK. Fale com o administrador.',
  provedor_nao_ativado: 'O login social ainda não foi ativado neste site. Fale com o administrador.',
  sessao_expirada: 'Sua sessão expirou. Entre de novo.'
};

export function mensagemErroAuth(erro) {
  const codigo = String(erro?.code ?? erro?.error_code ?? '');
  const status = Number(erro?.status ?? 0);
  const mensagem = String(erro?.message ?? '').trim();
  const baixa = mensagem.toLowerCase();

  if (codigo === 'invalid_credentials') return MENSAGENS.invalid_credentials;
  if (codigo === 'email_not_confirmed') return MENSAGENS.email_not_confirmed;
  if (
    codigo === 'user_already_exists'
    || codigo === 'email_exists'
    || codigo === 'identity_already_exists'
  ) {
    return MENSAGENS.user_already_exists;
  }
  if (codigo === 'weak_password') return MENSAGENS.weak_password;
  if (codigo === 'same_password') return MENSAGENS.same_password;
  if (codigo === 'over_email_send_rate_limit' || codigo === 'over_request_rate_limit') {
    return MENSAGENS.over_rate_limit;
  }
  if (codigo === 'session_not_found' || codigo === 'refresh_token_not_found') {
    return MENSAGENS.sessao_expirada;
  }
  if (codigo === 'provider_disabled' || codigo === 'provedor_nao_ativado') {
    return MENSAGENS.provedor_nao_ativado;
  }

  if (baixa.includes('invalid login credentials')) return MENSAGENS.invalid_credentials;
  if (baixa.includes('email not confirmed')) return MENSAGENS.email_not_confirmed;
  if (
    baixa.includes('user already registered')
    || baixa.includes('already been registered')
    || baixa.includes('already exists')
  ) {
    return MENSAGENS.user_already_exists;
  }
  if (baixa.includes('password should be at least')) {
    return 'A senha é curta demais. Use pelo menos 8 caracteres.';
  }
  if (baixa.includes('new password should be different')) return MENSAGENS.same_password;
  if (baixa.includes('weak password')) return MENSAGENS.weak_password;
  if (baixa.includes('rate limit') || baixa.includes('too many requests')) {
    return MENSAGENS.over_rate_limit;
  }
  if (baixa.includes('failed to fetch') || baixa.includes('networkerror') || baixa.includes('load failed')) {
    return MENSAGENS.sem_conexao;
  }
  if (baixa.includes('permission denied') || baixa.includes('row-level security') || codigo === '42501') {
    return 'Você não tem permissão para esta ação.';
  }
  if (baixa.includes('could not find the function') || codigo === 'PGRST202') {
    return MENSAGENS.recurso_nao_ativado;
  }
  if (
    baixa.includes('relation "public.perfis" does not exist')
    || baixa.includes('could not find the table')
    || codigo === 'PGRST205'
  ) {
    return MENSAGENS.banco_nao_configurado;
  }
  if (status === 401) return MENSAGENS.invalid_credentials;
  if (status === 429) return MENSAGENS.over_rate_limit;

  // Mensagens das funções do banco já vêm em português e são seguras para mostrar.
  if (mensagem && /^[A-ZÀ-Ú].*[.!]$/.test(mensagem) && !/[<>]/.test(mensagem) && mensagem.length <= 200) {
    return mensagem;
  }

  return 'Não foi possível concluir agora. Tente de novo em instantes.';
}
