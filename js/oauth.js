// Tratamento do retorno do provedor social (Google) antes do roteador.
// O cliente Supabase fica com detectSessionInUrl desligado e o código PKCE é
// trocado aqui, manualmente.

import { trocarCodigoOAuth } from './auth.js';
import {
  analisarRetornoOAuth,
  mensagemErroRetornoOAuth,
  mensagemErroTrocaOAuth,
  urlAposRetornoOAuth
} from './core/oauth.js';

let mensagemPendente = '';

export function consumirMensagemOAuth() {
  const mensagem = mensagemPendente;
  mensagemPendente = '';
  return mensagem;
}

function limparUrlOAuth() {
  // replaceState não dispara hashchange: o roteador renderiza `#/entrar` uma
  // única vez depois de iniciado e a mensagem de erro não é consumida em dobro.
  window.history.replaceState(null, '', urlAposRetornoOAuth(window.location.href));
}

export async function processarRetornoOAuth() {
  const retorno = analisarRetornoOAuth({
    search: window.location.search,
    hash: window.location.hash
  });

  if (retorno.tipo === 'nenhum') return { tipo: 'nenhum' };

  if (retorno.tipo === 'erro') {
    limparUrlOAuth();
    mensagemPendente = mensagemErroRetornoOAuth(retorno.erro, 'google');
    return { tipo: 'erro', mensagem: mensagemPendente };
  }

  try {
    // A troca precisa acontecer com a URL original: o auth-js lê o parâmetro
    // `sb_flow_id` (quando presente) para achar o verificador PKCE.
    await trocarCodigoOAuth(retorno.codigo);
    limparUrlOAuth();
    return { tipo: 'ok' };
  } catch (erro) {
    console.error('[ValeRANK] Falha ao trocar o código do login social.', erro);
    limparUrlOAuth();
    mensagemPendente = mensagemErroTrocaOAuth(erro, 'google');
    return { tipo: 'erro', mensagem: mensagemPendente };
  }
}
