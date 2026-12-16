// Decide para onde cada rota deve levar, conforme a sessão e o papel.
// Módulo puro: o roteador chama esta função antes de renderizar telas protegidas.

export function destinoSeguro(valor, padrao = '/') {
  const texto = String(valor ?? '').trim();
  if (!texto) return padrao;
  if (texto.length > 300) return padrao;
  if (!texto.startsWith('/')) return padrao;
  if (texto.startsWith('//')) return padrao;
  if (texto.includes('\\')) return padrao;
  if (/^\/[a-zA-Z][a-zA-Z0-9+.-]*:/.test(texto)) return padrao;
  return texto;
}

export function perfilIncompleto(perfil) {
  return Boolean(
    perfil
    && perfil.perfil_completo === false
    && (perfil.papel === 'pendente' || perfil.papel === 'mc_pendente')
  );
}

export function caminhoInicial(perfil, temErroPerfil = false) {
  if (temErroPerfil || !perfil) return '/perfil-indisponivel';
  if (perfilIncompleto(perfil)) return '/completar-cadastro';

  switch (perfil.papel) {
    case 'pendente':
    case 'mc_pendente':
      return '/aguardando';
    case 'publico':
      return '/conta';
    case 'organizador':
      return '/painel';
    case 'admin':
      return '/admin';
    case 'mc':
      return '/mc';
    default:
      return '/perfil-indisponivel';
  }
}

export function decidirAcesso({
  acesso = 'publico',
  sessao = null,
  perfil = null,
  temErroPerfil = false,
  caminho = '/'
} = {}) {
  if (acesso === 'publico') return null;

  const logado = Boolean(sessao);
  const papel = perfil?.papel ?? null;
  const semPerfil = logado && (temErroPerfil || !perfil);
  const incompleto = perfilIncompleto(perfil);
  const destino = destinoSeguro(caminho, '/');
  const paraEntrar = `/entrar?destino=${encodeURIComponent(destino)}`;

  if (acesso === 'convidado') {
    if (!logado) return null;
    return caminhoInicial(perfil, temErroPerfil);
  }

  if (!logado) return paraEntrar;

  if (acesso === 'completar') {
    if (semPerfil) return '/perfil-indisponivel';
    if (incompleto) return null;
    return caminhoInicial(perfil, temErroPerfil);
  }

  if (acesso === 'sessao') {
    if (incompleto) return '/completar-cadastro';
    return null;
  }

  if (semPerfil) return '/perfil-indisponivel';
  if (incompleto) return '/completar-cadastro';

  if (acesso === 'pendente') {
    if (papel === 'pendente' || papel === 'mc_pendente') return null;
    if (papel === 'publico') return '/conta';
    if (papel === 'mc') return '/mc';
    if (papel === 'organizador' || papel === 'admin') return '/painel';
    return '/perfil-indisponivel';
  }

  if (acesso === 'organizador') {
    if (papel === 'organizador' || papel === 'admin') return null;
    if (papel === 'pendente' || papel === 'mc_pendente') return '/aguardando';
    if (papel === 'mc') return '/mc';
    if (papel === 'publico') return '/sem-acesso';
    return '/perfil-indisponivel';
  }

  if (acesso === 'admin') {
    if (papel === 'admin') return null;
    if (papel === 'pendente' || papel === 'mc_pendente') return '/aguardando';
    if (papel === 'organizador') return '/painel';
    if (papel === 'mc') return '/mc';
    if (papel === 'publico') return '/sem-acesso';
    return '/perfil-indisponivel';
  }

  if (acesso === 'publico-logado') {
    if (papel === 'publico') return null;
    if (papel === 'pendente' || papel === 'mc_pendente') return '/aguardando';
    if (papel === 'mc') return '/mc';
    if (papel === 'organizador' || papel === 'admin') return '/painel';
    return '/perfil-indisponivel';
  }

  if (acesso === 'mc') {
    if (papel === 'mc' || papel === 'mc_pendente') return null;
    if (papel === 'pendente') return '/aguardando';
    if (papel === 'organizador' || papel === 'admin') return '/painel';
    if (papel === 'publico') return '/sem-acesso';
    return '/perfil-indisponivel';
  }

  // Configuração de rota desconhecida: falha fechada.
  return '/';
}
