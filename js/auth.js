import { supabase } from './supabase.js';

export async function obterSessao() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session ?? null;
}

export async function obterUsuario() {
  const sessao = await obterSessao();
  return sessao?.user ?? null;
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
