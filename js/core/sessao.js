// Regras puras da sincronização de sessão do app.
//
// O cliente Supabase grava a sessão no storage antes de avisar as abas, mas o
// aviso entre abas (BroadcastChannel) pode chegar antes de o storage desta aba
// refletir o login. Uma consulta disparada nesse instante sai sem token e o
// banco responde 42501; por isso o callback é adiado, o perfil é tentado de
// novo algumas vezes e um erro de perfil não fica preso no estado.

export const ATRASOS_PERFIL_MS = Object.freeze([0, 250, 600]);

export function erroDePerfilTransitorio(erro) {
  if (!erro) return false;

  const codigo = String(erro.code ?? '');
  const status = Number(erro.status ?? 0);
  const mensagem = String(erro.message ?? '');

  if (['42501', '401', 'PGRST301', 'PGRST302', 'PGRST303'].includes(codigo)) return true;
  if (status === 401) return true;
  return /permission denied|jwt|token|not authenticated/i.test(mensagem);
}

/**
 * Diz se o estado já carregado pode ser reaproveitado para a mesma sessão.
 * Quando o perfil falhou (erroPerfil), a próxima chamada tenta de novo.
 */
export function deveReutilizarEstado(estado, id, forcar = false) {
  if (forcar || estado?.carregado !== true || estado?.erroPerfil) return false;
  return (estado?.sessao?.user?.id ?? null) === id;
}

/**
 * Agenda o callback do observador de sessão para depois dos eventos internos
 * do cliente Supabase (e da gravação no storage) terminarem.
 */
export function adiarSessao(callback, sessao, agendar = setTimeout) {
  agendar(() => callback(sessao), 0);
}

/**
 * Tenta carregar o perfil novamente apenas em erros transitórios de sessão,
 * respeitando os atrasos em milissegundos de cada tentativa.
 */
export async function carregarPerfilComTentativas(
  carregar,
  {
    atrasos = ATRASOS_PERFIL_MS,
    esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  } = {}
) {
  const lista = Array.isArray(atrasos) && atrasos.length > 0 ? atrasos : [0];
  let ultimoErro = null;

  for (let i = 0; i < lista.length; i += 1) {
    if (lista[i] > 0) await esperar(lista[i]);
    try {
      return await carregar();
    } catch (erro) {
      ultimoErro = erro;
      if (!erroDePerfilTransitorio(erro) || i === lista.length - 1) throw erro;
    }
  }

  throw ultimoErro;
}
