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

function valorDoCabecalho(chave) {
  const achado = String(chave ?? '').match(/^(\d+)\s+/);
  return achado ? Number(achado[1]) : null;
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

  if (chave === 'anual') {
    return { tipo: 'anual', titulo: String(linhaLimpa).trim() };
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
    return {
      tipo: 'metrica',
      metrica: 'pontos',
      valor: valorDoCabecalho(chave),
      titulo: String(linhaLimpa).trim()
    };
  }

  if (
    /^(?:ranking\b.*?\b)?(?:titulos|titulo)$/.test(chave)
    || /^\d+ titulos?$/.test(chave)
  ) {
    return {
      tipo: 'metrica',
      metrica: 'titulos',
      valor: valorDoCabecalho(chave),
      titulo: String(linhaLimpa).trim()
    };
  }

  if (
    /^(?:ranking\b.*?\b)?(?:\d+ )?(?:two lala|twolala|2x0)$/.test(chave)
  ) {
    return {
      tipo: 'metrica',
      metrica: 'twolalas',
      valor: valorDoCabecalho(chave),
      titulo: String(linhaLimpa).trim()
    };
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

function blocoPareceTitulos(bloco) {
  if (!bloco) return false;
  if (bloco.tipo === 'titulos') return true;
  if (bloco.tipo !== 'indefinido') return false;
  return !bloco.linhas.some((linha) => (
    MEDALHAS.some((medalha) => linha.bruta.includes(medalha))
  ));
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

    // No histórico de títulos, cada ano abre um bloco próprio: a revisão
    // confirma o ano de todas as edições de uma vez e nada se mistura.
    const anoLinha = linha.vazia || linha.separador ? null : anoDaLinha(linha.limpa);
    if (anoLinha && blocoPareceTitulos(atual)) {
      const temConteudo = atual.linhas.filter((item) => item.limpa !== '').length > 1;
      if (temConteudo) {
        blocos.push(atual);
        atual = novoBloco('titulos', linha);
        atual.titulo = 'Histórico de títulos';
      } else {
        acrescentarLinha(atual, linha);
      }
      atual.ano = anoLinha;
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

const ORDINAIS_TEMPORADA = {
  primeira: 1,
  segunda: 2,
  terceira: 3,
  quarta: 4,
  quinta: 5,
  sexta: 6,
  setima: 7,
  oitava: 8,
  nona: 9,
  decima: 10
};

const MESES = {
  janeiro: 1,
  fevereiro: 2,
  marco: 3,
  abril: 4,
  maio: 5,
  junho: 6,
  julho: 7,
  agosto: 8,
  setembro: 9,
  outubro: 10,
  novembro: 11,
  dezembro: 12
};

function numeroDoTexto(texto) {
  const achado = String(texto ?? '').match(/\d{1,4}/);
  return achado ? Number(achado[0]) : null;
}

function doisDigitos(valor) {
  return String(valor).padStart(2, '0');
}

/**
 * Converte data escrita em português para AAAA-MM-DD. Sem ano no texto, usa o
 * ano do título; sem ano conhecido, devolve null e a revisão pede a data.
 */
export function converterData(texto, anoPadrao = null) {
  const valor = String(texto ?? '').trim();
  if (!valor) return null;

  let achado = valor.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (achado) {
    const dia = Number(achado[1]);
    const mes = Number(achado[2]);
    let ano = achado[3] ? Number(achado[3]) : Number(anoPadrao);
    if (ano < 100) ano += 2000;
    if (!ano || mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
    return `${ano}-${doisDigitos(mes)}-${doisDigitos(dia)}`;
  }

  achado = valor.match(/(\d{1,2})\s+de\s+([A-Za-zÀ-ÿ]+)(?:\s+de\s+(\d{4}))?/i);
  if (achado) {
    const dia = Number(achado[1]);
    const mes = MESES[chaveDeBusca(achado[2])];
    const ano = achado[3] ? Number(achado[3]) : Number(anoPadrao);
    if (!mes || !ano || dia < 1 || dia > 31) return null;
    return `${ano}-${doisDigitos(mes)}-${doisDigitos(dia)}`;
  }

  achado = valor.match(/(\d{1,2})\s+([A-Za-zÀ-ÿ]+)/);
  if (achado) {
    const dia = Number(achado[1]);
    const mes = MESES[chaveDeBusca(achado[2])];
    const ano = Number(anoPadrao);
    if (!mes || !ano || dia < 1 || dia > 31) return null;
    return `${ano}-${doisDigitos(mes)}-${doisDigitos(dia)}`;
  }

  return null;
}

export function ordemDaTemporada(rotulo) {
  const chave = chaveDeBusca(rotulo);
  const numerica = chave.match(/\b(\d+)\s+temporada\b/);
  if (numerica) {
    return { ordem: Number(numerica[1]), unica: false };
  }
  for (const [palavra, ordem] of Object.entries(ORDINAIS_TEMPORADA)) {
    if (new RegExp(`\\b${palavra}\\b`).test(chave)) {
      return { ordem, unica: false };
    }
  }
  if (/\bunica\b/.test(chave)) return { ordem: 1, unica: true };
  return { ordem: null, unica: false };
}

function valorDepoisDoRotulo(linhaLimpa) {
  const texto = String(linhaLimpa ?? '').trim();
  const doisPontos = texto.indexOf(':');
  if (doisPontos >= 0) return texto.slice(doisPontos + 1).trim();
  return texto.replace(/^[A-Za-zÀ-ÿ0-9 ]+?\s+(?=\d|$)/, '').trim();
}

/**
 * Lê uma linha de metadados do cabeçalho da temporada/anual. Devolve só os
 * campos encontrados; o restante fica em branco para a revisão preencher.
 */
export function metadadosDaLinha(linhaLimpa, anoPadrao = null) {
  const linha = String(linhaLimpa ?? '').trim();
  const chave = chaveDeBusca(linha);
  if (!chave) return null;
  const valor = valorDepoisDoRotulo(linha);
  const dados = { textoOriginal: linha };

  if (/^inicio\b/.test(chave)) {
    if (/\bedicao\b/.test(chave)) {
      dados.inicioEdicao = numeroDoTexto(valor);
    } else {
      dados.inicioTexto = valor;
      dados.inicioData = converterData(valor, anoPadrao);
    }
    return dados;
  }

  if (/^(?:finalizou|finalizacao)\b/.test(chave)) {
    dados.edicaoFinal = numeroDoTexto(valor);
    dados.finalizacaoTexto = valor;
    dados.finalizacaoData = converterData(valor, anoPadrao);
    return dados;
  }

  if (/^edicao de abertura\b/.test(chave)) {
    dados.inicioEdicao = numeroDoTexto(valor);
    return dados;
  }

  if (/^edicao final\b/.test(chave)) {
    dados.edicaoFinal = numeroDoTexto(valor);
    return dados;
  }

  if (/^data\b/.test(chave)) {
    dados.dataTexto = valor;
    dados.data = converterData(valor, anoPadrao);
    return dados;
  }

  return null;
}

function parsearMedalha(linha) {
  const medalha = medalhaDaLinha(linha);
  if (!medalha) return null;

  const semFormatacao = limparFormatacao(linha.bruta);
  const posicaoMedalha = semFormatacao.indexOf(medalha);
  let resto = semFormatacao.slice(posicaoMedalha + medalha.length).trim();
  resto = resto.replace(/^[-–—]\s*/, '').trim();

  if (!resto) {
    return {
      medalha,
      posicao: MEDALHAS.indexOf(medalha) + 1,
      nomes: [],
      valor: null,
      textoLivre: false,
      vazio: true,
      textoOriginal: linha.bruta
    };
  }

  let semValor = resto;
  let valor = null;
  const comValor = resto.match(
    /^(.*?)\s+(\d{1,4})\s*(?:pts?|pontos?|titulos?|t[ií]tulos?|twolalas?|2x0)?\s*$/i
  );
  if (comValor && comValor[1].trim()) {
    semValor = comValor[1].trim();
    valor = Number(comValor[2]);
  }

  const textoLivre = /\b(?:muitos|varias|varios|todos|todas)\s+mcs?\b/i.test(semValor);
  const nomes = textoLivre ? [] : separarNomes(semValor);

  return {
    medalha,
    posicao: MEDALHAS.indexOf(medalha) + 1,
    nomes,
    valor,
    textoLivre,
    vazio: nomes.length === 0,
    textoOriginal: linha.bruta
  };
}

function parsearLinhaUnica(linha) {
  const achado = linha.limpa.match(/^(\d{1,3})\s*[º°oª]?\s+(.+)$/i);
  if (!achado) return null;

  const posicao = Number(achado[1]);
  const resto = achado[2].trim();
  const pontos = resto.match(/\b(\d{1,4})\s*(?:pts?|pontos?)\b/i);
  const twolalas = resto.match(/\b(\d{1,4})\s*(?:twolalas?|two\s*lala|2x0)\b/i);
  const titulos = resto.match(/\b(\d{1,4})\s*(?:titulos?|t[ií]tulos?)\b/i);

  if (!pontos && !twolalas && !titulos) return null;

  const nome = resto
    .replace(/\s*[-–—]?\s*\(?\s*\d{1,4}\s*(?:twolalas?|two\s*lala|2x0)\s*\)?/gi, '')
    .replace(/\s*[-–—]?\s*\d{1,4}\s*(?:pts?|pontos?|titulos?|t[ií]tulos?)\b/gi, '')
    .replace(/\s*[-–—]\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    posicao,
    nome,
    pontos: pontos ? Number(pontos[1]) : null,
    twolalas: twolalas ? Number(twolalas[1]) : null,
    titulos: titulos ? Number(titulos[1]) : null,
    textoOriginal: linha.bruta
  };
}

function atualizarPosicoesDerivadas(lista) {
  if (lista.formato !== 'agrupada') return;
  let posicao = 0;
  let valorAnterior;
  lista.itens.forEach((item, indice) => {
    const semValor = item.valor === null || item.valor === undefined;
    if (indice === 0 || semValor || item.valor !== valorAnterior) posicao = indice + 1;
    item.posicao = posicao;
    item.posicaoDerivada = true;
    valorAnterior = item.valor;
  });
}

/**
 * Interpreta um bloco de ranking anual ou de temporada (seções 10.1 e 10.2).
 *
 * O parser não recalcula o ranking e não transforma histórico em saldo: só
 * mantém a ordem e os valores do texto. Cada lista guarda se é completa ou só
 * pódio (Top 3) e se a posição foi derivada do agrupamento por valor.
 */
export function parsearRanking(texto, opcoes = {}) {
  const linhas = analisarLinhas(texto);
  const anos = new Map();
  const avisos = [];
  let anoAtual = opcoes.ano ?? null;
  let anoObj = null;
  let grupoAtual = null;
  let metricaAtual = null;
  let listaAtual = null;
  let emDerivada = false;
  let titulo = opcoes.titulo ?? null;
  let contadorGrupos = 0;
  let contadorListas = 0;

  const garantirAno = (ano = anoAtual) => {
    const chave = ano ?? 'sem-ano';
    if (!anos.has(chave)) {
      anos.set(chave, {
        ano: ano ?? null,
        titulo: null,
        grupos: [],
        listas: [],
        metadados: {},
        avisos: [],
        temporadaUnica: false
      });
    }
    return anos.get(chave);
  };

  const criarGrupo = (tipo, rotulo, ordem = null, unica = false) => {
    contadorGrupos += 1;
    return {
      id: `grupo-${contadorGrupos}`,
      tipo,
      rotulo: rotulo ?? (tipo === 'temporada' ? 'Temporada' : 'Anual'),
      ordem,
      unica,
      listas: [],
      metadados: {},
      avisos: []
    };
  };

  const garantirGrupo = (tipo = 'anual', rotulo = 'Anual', ordem = null, unica = false) => {
    anoObj = garantirAno(anoAtual);
    if (!grupoAtual) {
      grupoAtual = criarGrupo(tipo, rotulo, ordem, unica);
      anoObj.grupos.push(grupoAtual);
      return grupoAtual;
    }
    if (tipo === 'temporada') {
      grupoAtual = criarGrupo(tipo, rotulo, ordem, unica);
      anoObj.grupos.push(grupoAtual);
      return grupoAtual;
    }
    if (grupoAtual.tipo !== tipo) {
      grupoAtual = criarGrupo(tipo, rotulo, ordem, unica);
      anoObj.grupos.push(grupoAtual);
    }
    return grupoAtual;
  };

  const criarLista = (dados) => {
    contadorListas += 1;
    const lista = {
      id: `lista-${contadorListas}`,
      metrica: dados.metrica ?? null,
      rotuloMetrica: dados.rotuloMetrica ?? null,
      valorCabecalho: dados.valorCabecalho ?? null,
      valorAtual: dados.valorCabecalho ?? null,
      completa: Boolean(dados.completa),
      formato: dados.formato ?? 'agrupada',
      posicaoDerivada: Boolean(dados.posicaoDerivada),
      pendenteMetrica: Boolean(dados.pendenteMetrica),
      itens: [],
      observacoes: [],
      faixas: [],
      vazia: false,
      textoOriginal: dados.textoOriginal ?? null
    };
    grupoAtual.listas.push(lista);
    return lista;
  };

  const listaDePodio = (metrica) => {
    const existente = grupoAtual.listas.find(
      (lista) => lista.formato === 'podio' && lista.metrica === metrica
    );
    if (existente) return existente;
    listaAtual = criarLista({
      metrica,
      rotuloMetrica: metricaAtual ? null : null,
      completa: false,
      formato: 'podio'
    });
    return listaAtual;
  };

  const listaDeLinhaUnica = (metrica) => {
    const existente = grupoAtual.listas.find(
      (lista) => lista.formato === 'linha_unica' && lista.metrica === metrica
    );
    if (existente) return existente;
    return criarLista({
      metrica,
      completa: true,
      formato: 'linha_unica',
      posicaoDerivada: false
    });
  };

  const listaAgrupada = (metrica, rotuloMetrica, valorCabecalho, textoOriginal) => {
    const existente = grupoAtual.listas.find(
      (lista) => lista.formato === 'agrupada' && lista.metrica === metrica
    );
    if (existente) {
      if (existente.valorCabecalho === null && valorCabecalho !== null) {
        existente.valorCabecalho = valorCabecalho;
      }
      if (valorCabecalho !== null) {
        existente.valorAtual = valorCabecalho;
        existente.faixas.push({ valor: valorCabecalho, nomes: 0 });
      }
      if (!existente.rotuloMetrica) existente.rotuloMetrica = rotuloMetrica;
      return existente;
    }
    const lista = criarLista({
      metrica,
      rotuloMetrica,
      valorCabecalho,
      completa: true,
      formato: 'agrupada',
      posicaoDerivada: true,
      textoOriginal
    });
    if (valorCabecalho !== null) {
      lista.faixas.push({ valor: valorCabecalho, nomes: 0 });
    }
    return lista;
  };

  for (const linha of linhas) {
    if (linha.vazia || linha.separador) continue;

    const anoDaLinhaAtual = anoDaLinha(linha.limpa);
    if (anoDaLinhaAtual) {
      anoAtual = anoDaLinhaAtual;
      anoObj = garantirAno(anoAtual);
      grupoAtual = null;
      metricaAtual = null;
      listaAtual = null;
      emDerivada = false;
      continue;
    }

    const cabecalho = classificarCabecalho(linha);

    if (cabecalho?.tipo === 'derivada') {
      emDerivada = true;
      continue;
    }

    if (emDerivada) {
      if (['anual', 'temporada', 'metrica', 'metadado'].includes(cabecalho?.tipo)) {
        emDerivada = false;
      } else {
        continue;
      }
    }

    if (cabecalho?.tipo === 'anual') {
      if (cabecalho.ano) anoAtual = cabecalho.ano;
      anoObj = garantirAno(anoAtual);
      anoObj.titulo = anoObj.titulo ?? cabecalho.titulo;
      titulo = titulo ?? cabecalho.titulo;
      grupoAtual = garantirGrupo('anual', 'Anual');
      metricaAtual = null;
      listaAtual = null;
      continue;
    }

    if (cabecalho?.tipo === 'temporada') {
      const chave = chaveDeBusca(cabecalho.titulo);
      if (/^unica temporada$/.test(chave)) {
        anoObj = garantirAno(anoAtual);
        anoObj.temporadaUnica = true;
        if (!grupoAtual) grupoAtual = garantirGrupo('anual', 'Anual');
        continue;
      }
      if (cabecalho.ano) anoAtual = cabecalho.ano;
      anoObj = garantirAno(anoAtual);
      titulo = titulo ?? cabecalho.titulo;
      const { ordem, unica } = ordemDaTemporada(cabecalho.titulo);
      grupoAtual = garantirGrupo('temporada', cabecalho.titulo, ordem, unica);
      metricaAtual = null;
      listaAtual = null;
      continue;
    }

    if (cabecalho?.tipo === 'metrica') {
      if (!grupoAtual) grupoAtual = garantirGrupo('anual', 'Anual');
      metricaAtual = cabecalho.metrica;
      if (cabecalho.valor !== null && cabecalho.valor !== undefined) {
        listaAtual = listaAgrupada(
          cabecalho.metrica,
          cabecalho.titulo,
          cabecalho.valor,
          linha.bruta
        );
      } else {
        listaAtual = null;
      }
      continue;
    }

    if (cabecalho?.tipo === 'metadado') {
      if (!grupoAtual) grupoAtual = garantirGrupo('anual', 'Anual');
      const dados = metadadosDaLinha(linha.limpa, anoAtual);
      if (dados) {
        grupoAtual.metadados = { ...grupoAtual.metadados, ...dados };
        anoObj.metadados = { ...anoObj.metadados, ...dados };
      }
      continue;
    }

    if (!grupoAtual) grupoAtual = garantirGrupo('anual', 'Anual');

    const medalha = parsearMedalha(linha);
    if (medalha) {
      const metrica = metricaAtual ?? listaAtual?.metrica ?? null;
      const lista = listaDePodio(metrica);
      if (!metrica) lista.pendenteMetrica = true;
      if (medalha.textoLivre) {
        lista.observacoes.push({
          linha: linha.numero,
          texto: medalha.textoOriginal
        });
        avisos.push(novAviso(
          'linha-livre',
          'Linha de pódio sem nomes de MC; guardada como observação.',
          linha
        ));
        continue;
      }
      if (medalha.vazio) {
        lista.vazia = true;
        avisos.push(novAviso('podio-vazio', 'Medalha sem nome de MC no texto.', linha));
        continue;
      }
      for (const nome of medalha.nomes) {
        lista.itens.push({
          posicao: medalha.posicao,
          posicaoDerivada: false,
          nome,
          valor: medalha.valor,
          textoOriginal: linha.bruta,
          linha: linha.numero
        });
      }
      continue;
    }

    const unica = parsearLinhaUnica(linha);
    if (unica) {
      const metricas = [
        unica.pontos !== null ? 'pontos' : null,
        unica.twolalas !== null ? 'twolalas' : null,
        unica.titulos !== null ? 'titulos' : null
      ].filter(Boolean);

      for (const metrica of metricas) {
        const lista = listaDeLinhaUnica(metrica);
        lista.itens.push({
          posicao: unica.posicao,
          posicaoDerivada: false,
          nome: unica.nome,
          valor: unica[metrica],
          textoOriginal: linha.bruta,
          linha: linha.numero
        });
      }
      metricaAtual = null;
      listaAtual = null;
      continue;
    }

    if (metricaAtual) {
      if (!listaAtual || listaAtual.formato !== 'agrupada') {
        listaAtual = listaAgrupada(
          metricaAtual,
          null,
          null,
          linha.bruta
        );
        avisos.push(novAviso(
          'metrica-sem-valor',
          'Lista sem valor no cabeçalho; confira o valor na revisão.',
          linha
        ));
      }
      const valorLinha = listaAtual.valorAtual;
      if (valorLinha === null || valorLinha === undefined) listaAtual.pendenteMetrica = true;
      const ultimaFaixa = listaAtual.faixas[listaAtual.faixas.length - 1];
      if (ultimaFaixa) ultimaFaixa.nomes += 1;
      listaAtual.itens.push({
        posicao: null,
        posicaoDerivada: true,
        nome: linha.limpa,
        valor: valorLinha,
        textoOriginal: linha.bruta,
        linha: linha.numero
      });
      continue;
    }

    avisos.push(novAviso(
      'linha-nao-reconhecida',
      'Linha não reconhecida neste bloco de ranking.',
      linha
    ));
  }

  for (const ano of anos.values()) {
    if (!ano.ano) {
      const data = ano.metadados.inicioData ?? ano.metadados.finalizacaoData;
      if (data) ano.ano = data.slice(0, 4);
    }
    if (!ano.grupos.length) {
      grupoAtual = criarGrupo('anual', 'Anual');
      ano.grupos.push(grupoAtual);
    }

    for (const grupo of ano.grupos) {
      for (const lista of grupo.listas) {
        atualizarPosicoesDerivadas(lista);
        if (lista.itens.length === 0) {
          lista.vazia = true;
          avisos.push({
            tipo: 'lista-vazia',
            mensagem: 'Lista sem nomes no texto.',
            linha: null,
            texto: lista.rotuloMetrica
          });
        }
        const nomes = lista.itens.map((item) => chaveDeBusca(item.nome));
        if (new Set(nomes).size < nomes.length) {
          avisos.push({
            tipo: 'nome-repetido',
            mensagem: 'O mesmo nome aparece mais de uma vez na mesma lista.',
            linha: null,
            texto: lista.rotuloMetrica
          });
        }
        for (const faixa of lista.faixas) {
          if (faixa.nomes > 0) continue;
          avisos.push({
            tipo: 'faixa-vazia',
            mensagem: `A faixa de ${faixa.valor} ficou sem nomes no texto.`,
            linha: null,
            texto: lista.rotuloMetrica
          });
        }
      }

      const metricas = grupo.listas.map((lista) => lista.metrica ?? 'pendente');
      const repetidas = metricas.filter((metrica, indice) => metricas.indexOf(metrica) !== indice);
      if (repetidas.length > 0) {
        avisos.push({
          tipo: 'metrica-repetida',
          mensagem: 'Há mais de uma lista para a mesma métrica; confira qual importar.',
          linha: null,
          texto: grupo.rotulo
        });
      }

      grupo.avisos = avisos.filter((aviso) => aviso.linha !== null);
    }

    ano.listas = ano.grupos.flatMap((grupo) => grupo.listas);
    if (!ano.ano) {
      avisos.push({
        tipo: 'ano-ausente',
        mensagem: 'O ranking não tem ano no texto. Informe o ano na revisão.',
        linha: null,
        texto: null
      });
    }
  }

  return {
    titulo: titulo ?? 'Ranking',
    anos: [...anos.values()],
    avisos
  };
}

export function parsearRankingAnual(texto, opcoes = {}) {
  const dados = parsearRanking(texto, opcoes);
  return {
    tipo: 'anual',
    titulo: dados.titulo,
    anos: dados.anos,
    avisos: dados.avisos
  };
}

export function parsearRankingTemporada(texto, opcoes = {}) {
  const dados = parsearRanking(texto, opcoes);
  const ano = dados.anos[0] ?? {
    ano: opcoes.ano ?? null,
    titulo: null,
    grupos: [],
    listas: [],
    metadados: {},
    avisos: [],
    temporadaUnica: false
  };
  const grupo = ano.grupos.find((item) => item.tipo === 'temporada') ?? ano.grupos[0] ?? null;
  const metadados = grupo?.metadados ?? ano.metadados ?? {};
  const encerrada = metadados.edicaoFinal != null && metadados.finalizacaoData != null
    ? true
    : null;

  return {
    tipo: 'temporada',
    titulo: dados.titulo,
    ano: ano.ano,
    rotulo: grupo?.rotulo ?? null,
    ordem: grupo?.ordem ?? null,
    unica: grupo?.unica ?? ano.temporadaUnica ?? false,
    metadados,
    listas: grupo?.listas ?? [],
    grupos: ano.grupos,
    temporadaSugerida: {
      nome: grupo?.rotulo ?? (ano.ano ? `Temporada ${ano.ano}` : 'Temporada'),
      ordem: grupo?.ordem ?? null,
      unica: grupo?.unica ?? ano.temporadaUnica ?? false,
      ano: ano.ano,
      inicio: metadados.inicioData ?? null,
      fim: metadados.finalizacaoData ?? null,
      encerrada
    },
    avisos: dados.avisos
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
 * Interpreta um texto com o tipo escolhido na revisão. É o mesmo parser dos
 * blocos automáticos, mas com o tipo forçado pelo organizador.
 */
export function interpretarBloco(texto, tipo, opcoes = {}) {
  if (tipo === 'titulos') return parsearTitulos(texto, opcoes);
  if (tipo === 'anual') return parsearRankingAnual(texto, opcoes);
  if (tipo === 'temporada') return parsearRankingTemporada(texto, opcoes);
  return null;
}

/**
 * Analisa o texto colado e devolve os blocos com o tipo sugerido e cada bloco
 * já interpretado pelo parser do próprio tipo.
 */
export function analisarTexto(texto) {
  const textoOriginal = String(texto ?? '');
  const linhas = analisarLinhas(textoOriginal);
  const blocos = dividirBlocos(linhas).map((bloco) => {
    if (bloco.tipo === 'titulos') {
      return {
        ...bloco,
        dados: parsearTitulos(bloco.textoOriginal, { ano: bloco.ano })
      };
    }
    if (bloco.tipo === 'anual') {
      return {
        ...bloco,
        dados: parsearRankingAnual(bloco.textoOriginal, { ano: bloco.ano })
      };
    }
    if (bloco.tipo === 'temporada') {
      return {
        ...bloco,
        dados: parsearRankingTemporada(bloco.textoOriginal, { ano: bloco.ano })
      };
    }
    return { ...bloco, dados: null };
  });

  return {
    textoOriginal,
    linhas,
    blocos,
    avisos: blocos.flatMap((bloco) => bloco.dados?.avisos ?? [])
  };
}
