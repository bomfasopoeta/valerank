import { obterSessao, observarSessao } from './auth.js';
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
    || /(tipo_conta|cidade)/.test(erro?.message ?? '')
  );

  let resposta = await supabase
    .from('perfis')
    .select(`${base}, tipo_conta, cidade`)
    .eq('id', id)
    .maybeSingle();

  // Compatibilidade durante a atualização: o site novo pode abrir antes de os
  // SQL 09 e 11 serem rodados, quando as colunas ainda não existem.
  if (colunaAusente(resposta.error)) {
    resposta = await supabase
      .from('perfis')
      .select(`${base}, tipo_conta`)
      .eq('id', id)
      .maybeSingle();

    if (!resposta.error && resposta.data) {
      return { ...resposta.data, cidade: null };
    }
  }

  if (colunaAusente(resposta.error)) {
    resposta = await supabase
      .from('perfis')
      .select(base)
      .eq('id', id)
      .maybeSingle();

    if (!resposta.error && resposta.data) {
      return { ...resposta.data, tipo_conta: 'organizador', cidade: null };
    }
  }

  if (resposta.error) throw resposta.error;
  return resposta.data ?? null;
}

async function aplicarSessao(sessao, minhaSequencia) {
  let perfil = null;
  let erroPerfil = null;

  if (sessao?.user?.id) {
    try {
      perfil = await buscarPerfil(sessao.user.id);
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
  const idAtual = estado.sessao?.user?.id ?? null;

  if (!forcar && estado.carregado && id === idAtual) {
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
