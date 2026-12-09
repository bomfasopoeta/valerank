import { supabase } from './supabase.js';
import { normalizarEmail } from './core/validacao-auth.js';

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
  const tipo = ['mc', 'publico'].includes(tipoConta) ? tipoConta : 'organizador';

  const { data, error } = await supabase.auth.signUp({
    email: normalizarEmail(email),
    password: String(senha ?? ''),
    options: {
      data: {
        nome: String(nome ?? '').trim(),
        batalha_pretendida: tipo === 'organizador' ? String(batalha ?? '').trim() : '',
        tipo_conta: tipo
      }
    }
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
    callback(sessao);
  });
  return () => data.subscription.unsubscribe();
}
