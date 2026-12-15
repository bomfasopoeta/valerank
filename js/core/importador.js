// Funções puras do importador de histórico. Sem DOM e sem rede, para testar
// no Node.
//
// O parser é determinístico e tolerante à formatação do WhatsApp. Ele não
// adivinha regra de negócio: nomes, valores e edições são extraídos do texto e
// a tela de revisão confirma o que foi entendido.
//
// A marca de edição especial NÃO é deduzida do emoji 👑 nem de qualquer outro
// sinal. `especial` nasce sempre `false`; a revisão é que permite marcá-la à
// mão (decisão de Arthur em 15/12/2026).

const FORMATO_WHATSAPP = /[*_~`]/g;
const ZERO_LARGURA = /[\u200B-\u200D\uFEFF]/g;
const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu;
const DECORATIVO = /[➖━─▬■□●○•◆◇▪▫]/gu;

const MEDALHAS = ['🥇', '🥈', '🥉'];

const PREFIXOS_EVENTO = [
  'liga',
  'festival',
  'central',
  'copa',
  'circuito',
  'campeonato',
  'torneio',
  'evento',
  'batalha',
  'desafio',
  'competicao'
];

const CABECALHOS_DERIVADOS = [
  'recordes',
  'sequencia',
  'cards',
  'faixas',
  'maior campeao',
  'quadro',
  'total de titulos',
  'titulos por mc'
];

/**
 * Remove a formatação do WhatsApp e normaliza espaços, mantendo emojis e
 * pontuação. Serve para ler cabeçalhos e para guardar uma versão limpa da
 * linha sem perder o texto original.
 */
export function limparFormatacao(valor) {
  return String(valor ?? '')
    .normalize('NFC')
    .replace(/\u00A0/g, ' ')
    .replace(ZERO_LARGURA, '')
    .replace(FORMATO_WHATSAPP, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * Versão usada para interpretar a linha: sem formatação, sem emojis e sem
 * símbolos decorativos. O texto original continua disponível em `bruta`.
 */
export function limparLinha(valor) {
  return limparFormatacao(valor)
    .replace(EMOJI, '')
    .replace(DECORATIVO, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * Sem acentos e em caixa baixa, para comparar cabeçalhos.
 */
export function chaveDeBusca(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function ehSeparador(linhaLimpa) {
  const texto = String(linhaLimpa ?? '').trim();
  if (!texto) return false;
  return !/[\p{L}\p{N}]/u.test(texto);
}

/**
 * Divide o texto colado em linhas com o texto bruto e a versão interpretável.
 * O número da linha é 1-based e corresponde ao texto original.
 */
export function analisarLinhas(texto) {
  const normalizado = String(texto ?? '').replace(/\r\n?/g, '\n');
  return normalizado.split('\n').map((bruta, indice) => {
    const limpa = limparLinha(bruta);
    return {
      numero: indice + 1,
      bruta,
      semFormatacao: limparFormatacao(bruta),
      limpa,
      vazia: limpa === '',
      separador: ehSeparador(limpa)
    };
  });
}

export function medalhaDaLinha(linha) {
  const texto = limparFormatacao(linha?.bruta ?? linha);
  return MEDALHAS.find((medalha) => texto.startsWith(medalha)) ?? null;
}

export function anoDaLinha(linhaLimpa) {
  const texto = String(linhaLimpa ?? '').trim();
  return /^\d{4}$/.test(texto) ? texto : null;
}

function extrairAnoDoTexto(texto) {
  const achado = String(texto ?? '').match(/\b(19\d{2}|20\d{2})\b/);
  return achado ? achado[1] : null;
}

/**
 * Classifica uma linha de cabeçalho. Devolve `null` quando a linha não é
 * cabeçalho conhecido. O chamador decide se o cabeçalho abre um bloco novo ou
 * apenas uma subseção dentro do bloco atual.
 */
export function classificarCabecalho(entrada) {
  const bruta = typeof entrada === 'string'
    ? entrada
    : String(entrada?.bruta ?? entrada?.semFormatacao ?? '');
  const linhaLimpa = typeof entrada === 'string'
    ? entrada
    : String(entrada?.limpa ?? '');
  const chave = chaveDeBusca(linhaLimpa);
  if (!chave) return null;

  if (/^historico de titulos(?: .*)?$/.test(chave)) {
    return { tipo: 'titulos', titulo: String(linhaLimpa).trim() };
  }

  if (/^ranking anual(?: \d{4})?(?: .*)?$/.test(chave)) {
    return {
      tipo: 'anual',
      ano: extrairAnoDoTexto(linhaLimpa),
      titulo: String(linhaLimpa).trim()
    };
  }

  if (
    /^(?:ranking\b.*\b(?:temporada|temporadas)\b|(?:primeira|segunda|terceira|quarta|quinta|sexta|setima|oitava|nona|decima|unica) temporada|\d+ temporada)$/.test(chave)
  ) {
    return {
      tipo: 'temporada',
      ano: extrairAnoDoTexto(linhaLimpa),
      titulo: String(linhaLimpa).trim()
    };
  }

  if (/^ranking\b/.test(chave) && extrairAnoDoTexto(linhaLimpa)) {
    return {
      tipo: 'anual',
      ano: extrairAnoDoTexto(linhaLimpa),
      titulo: String(linhaLimpa).trim()
    };
  }

  if (
    (/^\d+ titulos?$/.test(chave) && /🏆/u.test(bruta))
    || CABECALHOS_DERIVADOS.some((termo) => chave.includes(termo))
  ) {
    return { tipo: 'derivada', titulo: String(linhaLimpa).trim() };
  }

  if (
    /^(?:ranking\b.*?\b)?(?:pontos|ponto|pts)$/.test(chave)
    || /^\d+ (?:pontos|ponto|pts)$/.test(chave)
  ) {
    return { tipo: 'metrica', metrica: 'pontos', titulo: String(linhaLimpa).trim() };
  }

  if (
    /^(?:ranking\b.*?\b)?(?:titulos|titulo)$/.test(chave)
    || /^\d+ titulos?$/.test(chave)
  ) {
    return { tipo: 'metrica', metrica: 'titulos', titulo: String(linhaLimpa).trim() };
  }

  if (
    /^(?:ranking\b.*?\b)?(?:\d+ )?(?:two lala|twolala|2x0)$/.test(chave)
  ) {
    return { tipo: 'metrica', metrica: 'twolalas', titulo: String(linhaLimpa).trim() };
  }

  if (/^(?:inicio|finalizou|finalizacao|edicao de abertura|edicao final|data)\b/.test(chave)) {
    return { tipo: 'metadado', titulo: String(linhaLimpa).trim() };
  }

  return null;
}

function novaLinhaDeBloco(linha) {
  return {
    numero: linha.numero,
    bruta: linha.bruta,
    limpa: linha.limpa
  };
}

function novoBloco(tipo, linha) {
  return {
    tipo,
    titulo: linha?.semFormatacao?.trim() || linha?.limpa || '',
    inicio: linha?.numero ?? null,
    fim: linha?.numero ?? null,
    linhas: linha ? [novaLinhaDeBloco(linha)] : []
  };
}

function acrescentarLinha(bloco, linha) {
  bloco.linhas.push(novaLinhaDeBloco(linha));
  bloco.fim = linha.numero;
}

function inferirTipoDoBloco(bloco) {
  if (bloco.tipo !== 'indefinido') return bloco.tipo;
  if (bloco.linhas.some((linha) => /^\d{1,4}\s*[-–—]/.test(linha.limpa))) {
    return 'titulos';
  }
  if (bloco.linhas.some((linha) => MEDALHAS.some((medalha) => linha.bruta.includes(medalha)))) {
    return 'anual';
  }
  return 'nao_reconhecido';
}

/**
 * Divide o texto em blocos por cabeçalhos maiores. Cabeçalho de ano e de
 * métrica continuam dentro do bloco atual; o parser específico os interpreta.
 *
 * O bloco guarda os números de linha do texto original para a tela de revisão
 * conseguir destacar exatamente o que foi lido.
 */
export function dividirBlocos(textoOuLinhas) {
  const linhas = Array.isArray(textoOuLinhas) ? textoOuLinhas : analisarLinhas(textoOuLinhas);
  const blocos = [];
  let atual = null;

  for (const linha of linhas) {
    const cabecalho = linha.vazia || linha.separador
      ? null
      : classificarCabecalho(linha);

    if (cabecalho && ['titulos', 'anual', 'temporada', 'derivada'].includes(cabecalho.tipo)) {
      const mesmoTipo = atual?.tipo === cabecalho.tipo;
      if (!mesmoTipo) {
        if (atual) blocos.push(atual);
        atual = novoBloco(cabecalho.tipo, linha);
        if (cabecalho.ano) atual.ano = cabecalho.ano;
      } else {
        acrescentarLinha(atual, linha);
      }
      continue;
    }

    if (!atual) {
      if (linha.vazia || linha.separador) continue;

      if (anoDaLinha(linha.limpa)) {
        atual = novoBloco('indefinido', linha);
      } else if (/^\d{1,4}\s*[-–—]/.test(linha.limpa)) {
        atual = novoBloco('titulos', linha);
      } else if (medalhaDaLinha(linha)) {
        atual = novoBloco('anual', linha);
      } else if (cabecalho?.tipo === 'metrica') {
        atual = novoBloco('indefinido', linha);
      } else {
        atual = novoBloco('nao_reconhecido', linha);
      }
      continue;
    }

    acrescentarLinha(atual, linha);
  }

  if (atual) blocos.push(atual);

  return blocos.map((bloco, indice) => ({
    id: `bloco-${indice + 1}`,
    tipo: inferirTipoDoBloco(bloco),
    titulo: bloco.titulo,
    ano: bloco.ano ?? extrairAnoDoTexto(bloco.titulo) ?? null,
    inicio: bloco.inicio,
    fim: bloco.fim,
    linhas: bloco.linhas,
    textoOriginal: bloco.linhas.map((linha) => linha.bruta).join('\n')
  }));
}

function extrairEtiqueta(texto) {
  const achado = String(texto ?? '').match(/^(.*?)\s*\(([^()]*)\)\s*$/);
  if (!achado) return { texto: String(texto ?? '').trim(), etiqueta: null };
  return {
    texto: achado[1].trim(),
    etiqueta: achado[2].trim() || null
  };
}

/**
 * Separa os campeões pelos separadores observados no texto (` e `, vírgula e
 * `/`). Nome com espaço continua sendo um nome: `Zeta Mano Beta` fica inteiro
 * até a revisão confirmar. Não une nomes parecidos.
 */
export function separarNomes(texto) {
  return String(texto ?? '')
    .split(/\s+e\s+|,|\//gi)
    .map((nome) => nome.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function eventoDaLinha(linhaLimpa) {
  const texto = String(linhaLimpa ?? '').trim();
  if (!texto) return null;

  const doisPontos = texto.indexOf(':');
  if (doisPontos > 0) {
    return {
      nomeEvento: texto.slice(0, doisPontos).trim(),
      textoCampeoes: texto.slice(doisPontos + 1).trim()
    };
  }

  const chave = chaveDeBusca(texto);
  const prefixo = PREFIXOS_EVENTO.find((termo) => chave === termo || chave.startsWith(`${termo} `));
  if (!prefixo) return null;

  const hifen = texto.indexOf('-');
  if (hifen <= 0 || hifen === texto.length - 1) return null;

  return {
    nomeEvento: texto.slice(0, hifen).trim(),
    textoCampeoes: texto.slice(hifen + 1).trim()
  };
}

function novAviso(tipo, mensagem, linha) {
  return {
    tipo,
    mensagem,
    linha: linha?.numero ?? null,
    texto: linha?.bruta ?? null
  };
}

/**
 * Interpreta um bloco de histórico de títulos (seção 10.3 do prompt).
 *
 * Devolve edições numeradas e eventos sem número na ordem do texto. A marca
 * `especial` é sempre `false`: a coroa 👑 é ignorada na leitura e a revisão é
 * que decide a marcação.
 */
export function parsearTitulos(texto, opcoes = {}) {
  const linhas = analisarLinhas(texto);
  const anos = new Map();
  const itens = [];
  const derivadas = [];
  const avisos = [];
  let anoAtual = opcoes.ano ?? null;
  let emDerivada = false;
  let titulo = null;

  const obterAno = (ano) => {
    const chave = ano ?? 'sem-ano';
    if (!anos.has(chave)) {
      anos.set(chave, { ano: ano ?? null, edicoes: [], eventos: [], derivadas: [] });
    }
    return anos.get(chave);
  };

  for (const linha of linhas) {
    if (linha.vazia || linha.separador) continue;

    const anoDaLinhaAtual = anoDaLinha(linha.limpa);
    if (anoDaLinhaAtual) {
      anoAtual = anoDaLinhaAtual;
      emDerivada = false;
      continue;
    }

    const cabecalho = classificarCabecalho(linha);
    if (cabecalho?.tipo === 'titulos') {
      titulo = cabecalho.titulo;
      continue;
    }
    if (cabecalho?.tipo === 'derivada') {
      emDerivada = true;
      const registro = {
        linha: linha.numero,
        texto: linha.bruta,
        titulo: cabecalho.titulo
      };
      derivadas.push(registro);
      obterAno(anoAtual).derivadas.push(registro);
      continue;
    }
    if (emDerivada) {
      const registro = {
        linha: linha.numero,
        texto: linha.bruta,
        titulo: null
      };
      derivadas.push(registro);
      obterAno(anoAtual).derivadas.push(registro);
      continue;
    }

    const edicao = linha.limpa.match(/^(\d{1,4})\s*[-–—]\s*(.*)$/);
    if (edicao) {
      const numero = Number(edicao[1]);
      const resto = edicao[2].trim();
      const { texto: semEtiqueta, etiqueta } = extrairEtiqueta(resto);
      const cancelada = /^cancelada$/i.test(semEtiqueta.replace(/[^\p{L}]/gu, ''));
      const semResultado = !semEtiqueta;
      const nomes = cancelada || semResultado ? [] : separarNomes(semEtiqueta);

      const item = {
        tipo: 'edicao',
        numero,
        ano: anoAtual,
        campeoes: nomes,
        textoCampeoes: semEtiqueta,
        etiqueta,
        cancelada,
        semResultado,
        especial: false,
        linha: linha.numero,
        textoOriginal: linha.bruta
      };

      if (semResultado) {
        avisos.push(novAviso('edicao-vazia', `Edição ${numero} sem campeão no texto.`, linha));
      }
      if (cancelada) {
        avisos.push(novAviso('edicao-cancelada', `Edição ${numero} marcada como cancelada.`, linha));
      }

      itens.push(item);
      obterAno(anoAtual).edicoes.push(item);
      continue;
    }

    const evento = eventoDaLinha(linha.limpa);
    if (evento) {
      const nomes = separarNomes(evento.textoCampeoes);
      const item = {
        tipo: 'evento',
        numero: null,
        ano: anoAtual,
        nomeEvento: evento.nomeEvento,
        campeoes: nomes,
        textoCampeoes: evento.textoCampeoes,
        etiqueta: null,
        cancelada: false,
        semResultado: nomes.length === 0,
        especial: false,
        linha: linha.numero,
        textoOriginal: linha.bruta
      };

      if (nomes.length === 0) {
        avisos.push(novAviso('evento-vazio', 'Evento sem campeão no texto.', linha));
      }

      itens.push(item);
      obterAno(anoAtual).eventos.push(item);
      continue;
    }

    avisos.push(novAviso('linha-nao-reconhecida', 'Linha não reconhecida neste bloco de títulos.', linha));
  }

  if (!titulo) titulo = 'Histórico de títulos';
  if (!anoAtual && itens.length > 0) {
    avisos.push({
      tipo: 'ano-ausente',
      mensagem: 'O texto não tem cabeçalho de ano. Informe o ano na revisão.',
      linha: null,
      texto: null
    });
  }

  const numeros = new Map();
  for (const item of itens) {
    if (item.tipo !== 'edicao') continue;
    const chave = String(item.numero);
    numeros.set(chave, (numeros.get(chave) ?? 0) + 1);
  }
  for (const [numero, quantidade] of numeros) {
    if (quantidade < 2) continue;
    avisos.push({
      tipo: 'numero-repetido',
      mensagem: `O número de edição ${numero} aparece ${quantidade} vezes.`,
      linha: null,
      texto: null
    });
  }

  return {
    tipo: 'titulos',
    titulo,
    anos: [...anos.values()],
    itens,
    edicoes: itens.filter((item) => item.tipo === 'edicao'),
    eventos: itens.filter((item) => item.tipo === 'evento'),
    derivadas,
    avisos
  };
}

/**
 * Analisa o texto colado e devolve os blocos com o tipo sugerido. Nesta
 * primeira parte, o bloco de títulos já vem interpretado; os demais guardam o
 * texto e ficam para os parsers de ranking anual e de temporada.
 */
export function analisarTexto(texto) {
  const textoOriginal = String(texto ?? '');
  const linhas = analisarLinhas(textoOriginal);
  const blocos = dividirBlocos(linhas).map((bloco) => {
    if (bloco.tipo !== 'titulos') return { ...bloco, dados: null };
    return {
      ...bloco,
      dados: parsearTitulos(bloco.textoOriginal, { ano: bloco.ano })
    };
  });

  return {
    textoOriginal,
    linhas,
    blocos,
    avisos: blocos.flatMap((bloco) => bloco.dados?.avisos ?? [])
  };
}
