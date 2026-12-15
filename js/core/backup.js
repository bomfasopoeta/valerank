// Funções puras do backup: validar o arquivo, resumir o conteúdo,
// escolher o nome do download e traduzir erros do banco.

export const FORMATO_BACKUP = 'valerank-backup';
export const VERSAO_BACKUP = 1;

const CAMPOS_BATALHA = [
  ['temporadas', 'temporadas'],
  ['mcs', 'MCs'],
  ['edicoes', 'edições'],
  ['ajustes', 'ajustes'],
  ['importacoes', 'importações']
];

const CAMPOS_OBRIGATORIOS = [
  ['slug', 'o slug'],
  ['nome', 'o nome'],
  ['cidade', 'a cidade'],
  ['endereco', 'o endereço'],
  ['frequencia', 'a frequência']
];

function ehObjeto(valor) {
  return Boolean(valor) && typeof valor === 'object' && !Array.isArray(valor);
}

function textoPreenchido(valor) {
  return typeof valor === 'string' && valor.trim().length > 0;
}

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

/**
 * Confere se o JSON tem o formato que o site exporta.
 * Devolve `{ ok: true, tipo }` ou `{ ok: false, erro }`.
 * A validação profunda (temporadas repetidas, referências etc.) fica no banco.
 */
export function validarBackup(dados) {
  if (!ehObjeto(dados)) {
    return { ok: false, erro: 'Este arquivo não é um backup do ValeRANK.' };
  }

  if (dados.formato !== FORMATO_BACKUP) {
    return { ok: false, erro: 'Este arquivo não é um backup do ValeRANK.' };
  }

  if (Number(dados.versao) !== VERSAO_BACKUP) {
    return { ok: false, erro: 'A versão deste backup não é suportada pelo site.' };
  }

  if (dados.tipo === 'batalha') {
    const erro = validarBatalhaBackup(dados.batalha);
    if (erro) return { ok: false, erro };
    return { ok: true, tipo: 'batalha' };
  }

  if (dados.tipo === 'geral') {
    if (!Array.isArray(dados.batalhas) || dados.batalhas.length === 0) {
      return { ok: false, erro: 'O backup geral não tem nenhuma batalha para restaurar.' };
    }

    for (const batalha of dados.batalhas) {
      const erro = validarBatalhaBackup(batalha);
      if (erro) return { ok: false, erro };
    }

    return { ok: true, tipo: 'geral' };
  }

  return { ok: false, erro: 'Backup inválido: o tipo do arquivo é desconhecido.' };
}

function validarBatalhaBackup(batalha) {
  if (!ehObjeto(batalha)) {
    return 'Backup inválido: os dados da batalha estão faltando.';
  }

  for (const [campo, rotulo] of CAMPOS_OBRIGATORIOS) {
    if (!textoPreenchido(batalha[campo])) {
      return `Backup inválido: a batalha está sem ${rotulo}.`;
    }
  }

  for (const [campo, rotulo] of CAMPOS_BATALHA) {
    if (!Array.isArray(batalha[campo])) {
      return `Backup inválido: a lista de ${rotulo} está faltando.`;
    }
  }

  return null;
}

/**
 * Conta o que existe dentro de uma batalha do backup.
 */
export function resumoBatalhaBackup(batalha = {}) {
  const importacoes = lista(batalha.importacoes);
  let rankings = 0;
  let listas = 0;
  let itens = 0;
  let titulos = 0;

  for (const importacao of importacoes) {
    titulos += lista(importacao?.titulos).length;

    for (const ranking of lista(importacao?.rankings)) {
      rankings += 1;
      listas += lista(ranking?.listas).length;

      for (const itemLista of lista(ranking?.listas)) {
        itens += lista(itemLista?.itens).length;
      }
    }
  }

  return {
    nome: batalha.nome ?? '',
    cidade: batalha.cidade ?? '',
    slug: batalha.slug ?? '',
    temporadas: lista(batalha.temporadas).length,
    mcs: lista(batalha.mcs).length,
    edicoes: lista(batalha.edicoes).length,
    ajustes: lista(batalha.ajustes).length,
    importacoes: importacoes.length,
    rankings,
    listas,
    itens,
    titulos,
    tinhaFoto: textoPreenchido(batalha.foto_path)
  };
}

/**
 * Resume o arquivo inteiro para mostrar antes ou depois da restauração.
 */
export function resumoBackup(dados) {
  const validacao = validarBackup(dados);
  if (!validacao.ok) return validacao;

  const batalhas = dados.tipo === 'geral'
    ? dados.batalhas
    : [dados.batalha];

  return {
    ok: true,
    tipo: dados.tipo,
    geradoEm: dados.gerado_em ?? null,
    totalBatalhas: batalhas.length,
    totalPerfis: dados.tipo === 'geral' ? lista(dados.perfis).length : 0,
    batalhas: batalhas.map(resumoBatalhaBackup)
  };
}

/**
 * Nome seguro para o arquivo baixado. Ex.: valerank-batalha-do-vale-2026-12-15.json
 */
export function nomeArquivoBackup(dados, data = new Date()) {
  const dia = data instanceof Date && !Number.isNaN(data.getTime())
    ? data.toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  if (dados?.tipo === 'batalha') {
    const base = slugArquivo(dados.batalha?.slug || dados.batalha?.nome);
    return `valerank-${base}-${dia}.json`;
  }

  return `valerank-backup-geral-${dia}.json`;
}

/**
 * Deixa o texto em minúsculas, sem acento e só com letras, números e hífen.
 */
export function slugArquivo(valor) {
  const base = String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  return base || 'batalha';
}

/**
 * Tamanho legível, no padrão brasileiro (vírgula decimal).
 */
export function formatarBytes(bytes) {
  const numero = Number(bytes);

  if (!Number.isFinite(numero) || numero < 0) return '—';
  if (numero < 1024) return `${Math.round(numero)} B`;

  const kb = numero / 1024;
  if (kb < 1024) return `${formatarDecimal(kb)} KB`;

  return `${formatarDecimal(kb / 1024)} MB`;
}

function formatarDecimal(valor) {
  const casas = valor < 10 ? 1 : 0;
  return valor.toFixed(casas).replace('.', ',');
}

/**
 * A confirmação da restauração é a palavra RESTAURAR, sem diferenciar
 * maiúsculas de minúsculas, mas sem aceitar outro texto.
 */
export function confirmacaoValida(texto) {
  return String(texto ?? '').trim().toUpperCase() === 'RESTAURAR';
}

/**
 * Mensagem amigável para os erros mais comuns de backup.
 */
export function mensagemErroBackup(erro) {
  const codigo = String(erro?.code ?? erro?.status ?? '');
  const texto = typeof erro === 'string'
    ? erro.trim()
    : typeof erro?.message === 'string'
      ? erro.message.trim()
      : '';

  if (
    codigo === 'PGRST202'
    || /could not find the function|schema cache|function .* does not exist/i.test(texto)
  ) {
    return 'Os scripts de backup ainda não foram aplicados no banco. Rode sql/15_backup_exportacao.sql e sql/16_backup_restauracao.sql no Supabase.';
  }

  if (
    codigo === '42501'
    || /permission denied|só o administrador|não tem acesso|nao tem acesso/i.test(texto)
  ) {
    return 'Você não tem acesso a esta operação: a batalha é da equipe dela, e o backup geral e a restauração são só do administrador.';
  }

  return texto || 'Não foi possível concluir a operação de backup.';
}
