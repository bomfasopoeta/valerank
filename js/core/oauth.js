// Login social (Google e Apple): provedores, URL de retorno, retorno OAuth e
// tradução dos erros. Módulo puro: não usa navegador nem rede, para testar no Node.

import { mensagemErroAuth } from './validacao-auth.js';

export const PROVEDORES_OAUTH = Object.freeze([
  Object.freeze({ id: 'google', nome: 'Google' }),
  Object.freeze({ id: 'apple', nome: 'Apple' })
]);

const CHAVES_OAUTH = Object.freeze([
  'code',
  'state',
  'error',
  'error_code',
  'error_description',
  'access_token',
  'refresh_token',
  'expires_in',
  'expires_at',
  'token_type',
  'provider_token',
  'provider_refresh_token',
  'sb_flow_id'
]);

function nomeDoProvedor(provider) {
  return PROVEDORES_OAUTH.find((item) => item.id === provider)?.nome ?? '';
}

export function provedorOAuthValido(provider) {
  return PROVEDORES_OAUTH.some((item) => item.id === provider);
}

export function mensagemProvedorIndisponivel(provider) {
  const nome = nomeDoProvedor(provider);
  if (nome) {
    return `O login com ${nome} ainda não foi ativado neste site. Fale com o administrador.`;
  }
  return 'O login social ainda não foi ativado neste site. Fale com o administrador.';
}

function mensagemCancelado(provider) {
  const nome = nomeDoProvedor(provider);
  if (nome) {
    return `O login com ${nome} foi cancelado. Você pode tentar de novo quando quiser.`;
  }
  return 'O login social foi cancelado. Você pode tentar de novo quando quiser.';
}

// Endereço de volta do provedor: a pasta do site, sem query, sem hash e sem
// `index.html`, igual à Redirect URL cadastrada no Supabase.
export function urlRetornoOAuth(href) {
  try {
    const url = new URL(String(href ?? ''));
    url.search = '';
    url.hash = '';

    if (url.pathname.endsWith('/index.html')) {
      url.pathname = url.pathname.slice(0, -'index.html'.length);
    } else if (!url.pathname.endsWith('/')) {
      url.pathname = `${url.pathname}/`;
    }

    return url.toString();
  } catch {
    return '';
  }
}

function parametrosDoFragmento(hash) {
  const texto = String(hash ?? '').replace(/^#/, '');
  if (!texto || texto.startsWith('/') || !texto.includes('=')) {
    return new URLSearchParams();
  }
  return new URLSearchParams(texto);
}

// Lê o retorno do provedor na query (`?code=` ou `?error=`) ou no fragmento
// (`#error=...`). O hash de rota (`#/entrar`) nunca é confundido com OAuth.
export function analisarRetornoOAuth({ search = '', hash = '' } = {}) {
  const consulta = new URLSearchParams(String(search ?? '').replace(/^\?/, ''));
  const fragmento = parametrosDoFragmento(hash);
  const ler = (chave) => consulta.get(chave) ?? fragmento.get(chave) ?? '';

  if (ler('error') || ler('error_code') || ler('error_description')) {
    return {
      tipo: 'erro',
      erro: {
        error: ler('error'),
        error_code: ler('error_code'),
        error_description: ler('error_description')
      }
    };
  }

  const codigo = ler('code');
  if (codigo) return { tipo: 'codigo', codigo };

  return { tipo: 'nenhum' };
}

// Remove os parâmetros de OAuth da URL, preservando rota por hash, caminho e
// eventuais outros parâmetros.
export function urlLimpaOAuth(href) {
  try {
    const url = new URL(String(href ?? ''));

    for (const chave of CHAVES_OAUTH) url.searchParams.delete(chave);

    const textoHash = url.hash.replace(/^#/, '');
    if (textoHash && !textoHash.startsWith('/') && textoHash.includes('=')) {
      const parametros = new URLSearchParams(textoHash);
      for (const chave of CHAVES_OAUTH) parametros.delete(chave);
      const restante = parametros.toString();
      url.hash = restante ? `#${restante}` : '';
    }

    return url.toString();
  } catch {
    return String(href ?? '');
  }
}

// Endereço final depois de tratar o retorno: remove os parâmetros de OAuth,
// força a rota `#/entrar` e é aplicado com `history.replaceState` para não
// disparar `hashchange` antes de o roteador começar (evita render duplicado).
export function urlAposRetornoOAuth(href) {
  const limpa = urlLimpaOAuth(href);
  const corte = limpa.indexOf('#');
  const semFragmento = corte >= 0 ? limpa.slice(0, corte) : limpa;
  return `${semFragmento}#/entrar`;
}

export function mensagemErroRetornoOAuth(erro = {}, provider = '') {
  const codigo = String(erro?.error_code || erro?.error || '').trim().toLowerCase();
  const descricao = String(erro?.error_description || erro?.error || '').trim().toLowerCase();

  if (
    codigo === 'access_denied'
    || descricao.includes('access_denied')
    || descricao.includes('cancelled')
    || descricao.includes('canceled')
  ) {
    return mensagemCancelado(provider);
  }

  if (
    codigo === 'provider_disabled'
    || codigo === 'provedor_nao_ativado'
    || descricao.includes('provider is not enabled')
    || descricao.includes('unsupported provider')
  ) {
    return mensagemProvedorIndisponivel(provider);
  }

  if (
    codigo === 'email_exists'
    || codigo === 'identity_already_exists'
    || descricao.includes('already registered')
    || descricao.includes('already exists')
  ) {
    return mensagemErroAuth({ code: codigo || 'email_exists' });
  }

  if (
    codigo === 'signup_disabled'
    || descricao.includes('signups not allowed')
    || descricao.includes('signup is disabled')
  ) {
    return 'O cadastro com login social está desativado neste site. Fale com o administrador.';
  }

  if (
    codigo === 'invalid_request'
    || codigo === 'bad_oauth_state'
    || codigo === 'bad_oauth_callback'
    || codigo === 'validation_failed'
  ) {
    return 'O retorno do login social veio inválido. Volte e tente de novo.';
  }

  if (
    codigo === 'server_error'
    || codigo === 'temporarily_unavailable'
    || codigo === 'unexpected_failure'
    || descricao.includes('server error')
  ) {
    return 'Não foi possível concluir o login social agora. Tente de novo em instantes.';
  }

  return 'Não foi possível concluir o login social. Tente de novo em instantes.';
}

export function mensagemErroTrocaOAuth(erro) {
  const codigo = String(erro?.code ?? erro?.error_code ?? '').trim().toLowerCase();
  const baixa = String(erro?.message ?? '').toLowerCase();

  if (
    [
      'pkce_code_verifier_not_found',
      'pkce_code_verifier_missing',
      'bad_code_verifier',
      'code_verifier_not_found'
    ].includes(codigo)
    || baixa.includes('code verifier')
    || baixa.includes('code_verifier')
  ) {
    return 'O login social não pôde ser concluído neste navegador. Tente de novo no mesmo navegador e aceite o armazenamento do site.';
  }

  if (
    [
      'flow_state_not_found',
      'flow_state_expired',
      'flow_state_already_used',
      'flow_state_mismatch',
      'bad_oauth_state'
    ].includes(codigo)
    || baixa.includes('flow state')
    || baixa.includes('flow_state')
  ) {
    return 'O pedido de login social expirou ou já foi usado. Volte e tente de novo.';
  }

  if (codigo === 'provider_disabled' || codigo === 'provedor_nao_ativado') {
    return mensagemProvedorIndisponivel('');
  }

  if (codigo === 'access_denied') return mensagemCancelado('');

  return mensagemErroAuth(erro);
}
