import { obterSessao, observarSessao } from './auth.js';
import {
  carregarPerfilComTentativas,
  deveReutilizarEstado
} from './core/sessao.js';
import { supabase } from './supabase.js';

let estado = { sessao: null, perfil: null, erroPerfil: null, carregado: false };
let sincronizacao = null;
let sequencia = 0;
const ouvintes = new Set();

export function obterEstado() {
  return estado;
}

export function assinarEstado(ouvinte) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

function publicar() {
  for (const ouvinte of ouvintes) {
    try {
      ouvinte(estado);
    } catch (erro) {
      console.error('[ValeRANK] Falha em um observador de estado.', erro);
    }
  }
}

async function buscarPerfil(id) {
  const base = 'id, nome, email, batalha_pretendida, papel, criado_em';
  const colunaAusente = (erro) => (
    erro?.code === '42703'
    || /(tipo_conta|cidade|perfil_completo)/.test(erro?.message ?? '')
  );
  const consultar = (colunas) => supabase
    .from('perfis')
    .select(colunas)
    .eq('id', id)
    .maybeSingle();

  let resposta = await consultar(`${base}, tipo_conta, cidade, perfil_completo`);
  if (!resposta.error) return resposta.data ?? null;
  if (!colunaAusente(resposta.error)) throw resposta.error;

  // Compatibilidade durante a atualização: o site novo pode abrir antes de os
  // SQL 09, 11 e 19 serem rodados, quando as colunas ainda não existem.
  resposta = await consultar(`${base}, tipo_conta, cidade`);
  if (!resposta.error) {
    return resposta.data ? { ...resposta.data, perfil_completo: true } : null;
  }
  if (!colunaAusente(resposta.error)) throw resposta.error;

  resposta = await consultar(`${base}, tipo_conta`);
  if (!resposta.error) {
    return resposta.data
      ? { ...resposta.data, cidade: null, perfil_completo: true }
      : null;
  }
  if (!colunaAusente(resposta.error)) throw resposta.error;

  resposta = await consultar(base);
  if (resposta.error) throw resposta.error;
  return resposta.data
    ? { ...resposta.data, tipo_conta: 'organizador', cidade: null, perfil_completo: true }
    : null;
}

async function aplicarSessao(sessao, minhaSequencia) {
  let perfil = null;
  let erroPerfil = null;

  if (sessao?.user?.id) {
    try {
      perfil = await carregarPerfilComTentativas(() => buscarPerfil(sessao.user.id));
    } catch (erro) {
      erroPerfil = erro;
      console.error('[ValeRANK] Não foi possível carregar o perfil.', erro);
    }
  }

  if (minhaSequencia === sequencia) {
    estado = { sessao, perfil, erroPerfil, carregado: true };
    publicar();
  }

  return estado;
}

function sincronizar(sessao, { forcar = false } = {}) {
  const id = sessao?.user?.id ?? null;

  if (deveReutilizarEstado(estado, id, forcar)) {
    return Promise.resolve(estado);
  }

  if (sincronizacao?.id === id) {
    return sincronizacao.promessa;
  }

  const minhaSequencia = (sequencia += 1);
  const promessa = aplicarSessao(sessao, minhaSequencia).finally(() => {
    if (sincronizacao?.promessa === promessa) sincronizacao = null;
  });

  sincronizacao = { id, promessa };
  return promessa;
}

export async function carregarEstado({ forcar = false } = {}) {
  if (!forcar && estado.carregado) return estado;
  const sessao = await obterSessao();
  return sincronizar(sessao, { forcar });
}

export function limparEstado() {
  sequencia += 1;
  estado = { sessao: null, perfil: null, erroPerfil: null, carregado: true };
  publicar();
}

export function iniciarEstado() {
  const cancelar = observarSessao((sessao) => {
    sincronizar(sessao).catch((erro) => {
      console.error('[ValeRANK] Falha ao sincronizar a sessão.', erro);
    });
  });

  carregarEstado().catch((erro) => {
    console.error('[ValeRANK] Falha ao carregar a sessão.', erro);
  });

  return cancelar;
}
