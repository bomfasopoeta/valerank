import { supabase } from './supabase.js';
import { CONFIG } from './config.js';
import {
  mensagemProvedorIndisponivel,
  provedorOAuthValido,
  urlRetornoOAuth
} from './core/oauth.js';
import { normalizarEmail } from './core/validacao-auth.js';
import { adiarSessao } from './core/sessao.js';

function erroComCodigo(mensagem, code) {
  const erro = new Error(mensagem);
  erro.code = code;
  return erro;
}

export async function obterSessao() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session ?? null;
}

export async function obterUsuario() {
  const sessao = await obterSessao();
  return sessao?.user ?? null;
}

export async function entrar({ email, senha }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizarEmail(email),
    password: String(senha ?? '')
  });
  if (error) throw error;
  return data;
}

export async function cadastrar({ nome, email, senha, batalha, tipoConta }) {
  const tipo = tipoConta === 'mc' ? 'mc' : 'organizador';

  const { data, error } = await supabase.auth.signUp({
    email: normalizarEmail(email),
    password: String(senha ?? ''),
    options: {
      data: {
        nome: String(nome ?? '').trim(),
        batalha_pretendida: tipo === 'mc' ? '' : String(batalha ?? '').trim(),
        tipo_conta: tipo
      }
    }
  });
  if (error) throw error;
  return data;
}

async function provedorSocialAtivo(provider) {
  const resposta = await fetch(`${CONFIG.supabaseUrl}/auth/v1/settings`, {
    headers: { apikey: CONFIG.supabaseKey }
  });

  if (!resposta.ok) {
    throw erroComCodigo(
      'Não foi possível conferir o login social agora. Tente de novo em instantes.',
      'settings_indisponivel'
    );
  }

  const dados = await resposta.json();
  return Boolean(dados?.external?.[provider]);
}

export async function entrarComProvedor(provider) {
  if (!provedorOAuthValido(provider)) {
    throw erroComCodigo('Provedor de login inválido.', 'provedor_invalido');
  }

  // Evita mandar a pessoa para uma página de erro em JSON quando o provedor
  // ainda não foi ativado no painel do Supabase.
  const ativo = await provedorSocialAtivo(provider);
  if (!ativo) {
    throw erroComCodigo(mensagemProvedorIndisponivel(provider), 'provedor_nao_ativado');
  }

  const redirectTo = urlRetornoOAuth(window.location.href);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    ...(redirectTo ? { options: { redirectTo } } : {})
  });
  if (error) throw error;
  return data;
}

export async function trocarCodigoOAuth(codigo) {
  const { data, error } = await supabase.auth.exchangeCodeForSession(String(codigo ?? ''));
  if (error) throw error;
  return data;
}

export async function completarCadastroSocial({ nome, batalha, tipoConta }) {
  const tipo = tipoConta === 'mc' ? 'mc' : 'organizador';

  const { data, error } = await supabase.rpc('completar_cadastro_social', {
    p_nome: String(nome ?? '').trim(),
    p_batalha: tipo === 'mc' ? null : String(batalha ?? '').trim(),
    p_tipo_conta: tipo
  });
  if (error) throw error;
  return data;
}

export async function conferirSenha({ email, senha }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizarEmail(email),
    password: String(senha ?? '')
  });
  if (error) throw error;
  return data;
}

export async function trocarSenha(novaSenha) {
  const { data, error } = await supabase.auth.updateUser({
    password: String(novaSenha ?? '')
  });
  if (error) throw error;
  return data;
}

export async function sair() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export function observarSessao(callback) {
  const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => {
    // O callback do Supabase roda no meio da sincronização da sessão (e de
    // avisos entre abas), quando o storage desta aba pode ainda não ter o
    // token novo. Adia para as consultas autenticadas não saírem sem token.
    adiarSessao(callback, sessao);
  });
  return () => data.subscription.unsubscribe();
}
