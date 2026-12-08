// Regras de tela das batalhas, regras e temporadas.
// Módulo puro: sem DOM e sem rede, para poder ser testado no Node.

import { CONFIG } from '../config.js';

export const LIMITES_BATALHA = Object.freeze({
  nomeMin: 2,
  nomeMax: 80,
  cidadeMin: 2,
  cidadeMax: 80,
  enderecoMin: 2,
  enderecoMax: 160,
  frequenciaDetalheMin: 2,
  frequenciaDetalheMax: 160,
  descricaoMax: 500
});

export const TAMANHO_MAX_FOTO = 2 * 1024 * 1024;

export const TIPOS_FOTO = Object.freeze(['image/jpeg', 'image/png', 'image/webp']);

export const DIAS = Object.freeze([
  { valor: 'segunda', rotulo: 'Segunda-feira' },
  { valor: 'terca', rotulo: 'Terça-feira' },
  { valor: 'quarta', rotulo: 'Quarta-feira' },
  { valor: 'quinta', rotulo: 'Quinta-feira' },
  { valor: 'sexta', rotulo: 'Sexta-feira' },
  { valor: 'sabado', rotulo: 'Sábado' },
  { valor: 'domingo', rotulo: 'Domingo' }
]);

export const FREQUENCIAS = Object.freeze([
  { valor: 'semanal', rotulo: 'Semanal' },
  { valor: 'quinzenal', rotulo: 'Quinzenal' },
  { valor: 'mensal', rotulo: 'Mensal' },
  { valor: 'outra', rotulo: 'Outra frequência' }
]);

export const CRITERIOS_DESEMPATE = Object.freeze([
  { valor: 'pontos', rotulo: 'Pontos' },
  { valor: 'twolalas', rotulo: 'Twolalas' },
  { valor: 'titulos', rotulo: 'Títulos' },
  { valor: 'vices', rotulo: 'Vices' },
  { valor: 'participacoes', rotulo: 'Participações' }
]);

export const FASES = Object.freeze({
  8: Object.freeze([
    { valor: 'primeira', rotulo: 'Primeira fase' },
    { valor: 'semifinal', rotulo: 'Semifinal' },
    { valor: 'vice', rotulo: 'Vice-campeão' },
    { valor: 'campeao', rotulo: 'Campeão' }
  ]),
  16: Object.freeze([
    { valor: 'primeira', rotulo: 'Primeira fase' },
    { valor: 'segunda', rotulo: 'Segunda fase' },
    { valor: 'semifinal', rotulo: 'Semifinal' },
    { valor: 'vice', rotulo: 'Vice-campeão' },
    { valor: 'campeao', rotulo: 'Campeão' }
  ])
});

export function normalizarTexto(valor) {
  return String(valor ?? '').trim().replace(/\s+/g, ' ');
}

export function rotuloDia(valor) {
  return DIAS.find((dia) => dia.valor === valor)?.rotulo ?? 'Sem dia fixo';
}

export function rotuloFrequencia(valor, detalhe) {
  const frequencia = FREQUENCIAS.find((item) => item.valor === valor);
  if (!frequencia) return '—';
  if (frequencia.valor === 'outra') {
    return detalhe ? `Outra: ${detalhe}` : 'Outra frequência';
  }
  return frequencia.rotulo;
}

export function rotuloPapelBatalha(papel) {
  if (papel === 'responsavel') return 'Responsável';
  if (papel === 'coorganizador') return 'Co-organizador';
  return 'Equipe';
}

export function urlFoto(path) {
  if (!path) return null;
  const base = CONFIG.supabaseUrl.replace(/\/+$/, '');
  const seguro = String(path)
    .split('/')
    .filter(Boolean)
    .map((parte) => encodeURIComponent(parte))
    .join('/');
  return `${base}/storage/v1/object/public/batalhas/${seguro}`;
}

export function caminhoFoto(batalhaId, nomeArquivo) {
  return `${batalhaId}/${nomeArquivo}`;
}

export function extensaoFoto(arquivo) {
  if (arquivo?.type === 'image/png') return 'png';
  if (arquivo?.type === 'image/webp') return 'webp';
  return 'jpg';
}

export function validarFoto(arquivo) {
  if (!arquivo) return 'Escolha uma foto.';
  if (!TIPOS_FOTO.includes(arquivo.type)) {
    return 'A foto precisa ser JPG, PNG ou WebP.';
  }
  if (!Number.isFinite(arquivo.size) || arquivo.size <= 0) {
    return 'O arquivo da foto está vazio.';
  }
  if (arquivo.size > TAMANHO_MAX_FOTO) {
    return 'A foto pode ter no máximo 2 MB.';
  }
  return null;
}

export function validarNomeTemporada(valor) {
  const nome = normalizarTexto(valor);
  if (nome.length < 2) return 'Informe o nome da temporada com pelo menos 2 caracteres.';
  if (nome.length > 80) return 'O nome da temporada pode ter no máximo 80 caracteres.';
  return null;
}

export function validarBatalha({
  nome,
  cidade,
  endereco,
  dia_semana: diaSemana,
  frequencia,
  frequencia_detalhe: frequenciaDetalhe,
  descricao
} = {}) {
  const erros = {};
  const nomeLimpo = normalizarTexto(nome);
  const cidadeLimpa = normalizarTexto(cidade);
  const enderecoLimpo = normalizarTexto(endereco);
  const dia = normalizarTexto(diaSemana);
  const freq = normalizarTexto(frequencia);
  const detalhe = normalizarTexto(frequenciaDetalhe);
  const textoDescricao = normalizarTexto(descricao);

  if (nomeLimpo.length < LIMITES_BATALHA.nomeMin) {
    erros.nome = 'Informe o nome da batalha com pelo menos 2 caracteres.';
  } else if (nomeLimpo.length > LIMITES_BATALHA.nomeMax) {
    erros.nome = 'O nome da batalha pode ter no máximo 80 caracteres.';
  }

  if (cidadeLimpa.length < LIMITES_BATALHA.cidadeMin) {
    erros.cidade = 'Informe a cidade com pelo menos 2 caracteres.';
  } else if (cidadeLimpa.length > LIMITES_BATALHA.cidadeMax) {
    erros.cidade = 'A cidade pode ter no máximo 80 caracteres.';
  }

  if (enderecoLimpo.length < LIMITES_BATALHA.enderecoMin) {
    erros.endereco = 'Informe o endereço com pelo menos 2 caracteres.';
  } else if (enderecoLimpo.length > LIMITES_BATALHA.enderecoMax) {
    erros.endereco = 'O endereço pode ter no máximo 160 caracteres.';
  }

  if (dia && !DIAS.some((item) => item.valor === dia)) {
    erros.dia_semana = 'Escolha um dia da semana válido ou "sem dia fixo".';
  }

  if (!freq) {
    erros.frequencia = 'Escolha a frequência da batalha.';
  } else if (!FREQUENCIAS.some((item) => item.valor === freq)) {
    erros.frequencia = 'Escolha uma frequência válida.';
  } else if (freq === 'outra') {
    if (detalhe.length < LIMITES_BATALHA.frequenciaDetalheMin) {
      erros.frequencia_detalhe = 'Explique a frequência com pelo menos 2 caracteres.';
    } else if (detalhe.length > LIMITES_BATALHA.frequenciaDetalheMax) {
      erros.frequencia_detalhe = 'A explicação pode ter no máximo 160 caracteres.';
    }
  }

  if (textoDescricao.length > LIMITES_BATALHA.descricaoMax) {
    erros.descricao = 'A descrição pode ter no máximo 500 caracteres.';
  }

  return erros;
}

export function montarBatalhaPayload(valores = {}) {
  const frequencia = normalizarTexto(valores.frequencia);
  return {
    p_nome: normalizarTexto(valores.nome),
    p_cidade: normalizarTexto(valores.cidade),
    p_endereco: normalizarTexto(valores.endereco),
    p_dia_semana: normalizarTexto(valores.dia_semana) || null,
    p_frequencia: frequencia,
    p_frequencia_detalhe: frequencia === 'outra'
      ? normalizarTexto(valores.frequencia_detalhe)
      : null,
    p_descricao: normalizarTexto(valores.descricao) || null
  };
}

function validarPontos(valor) {
  const texto = String(valor ?? '').trim();
  if (!texto) return 'Informe os pontos.';
  if (!/^\d+$/.test(texto)) return 'Use um número inteiro igual ou maior que zero.';
  const numero = Number(texto);
  if (!Number.isSafeInteger(numero) || numero > 2147483647) {
    return 'Use um número inteiro igual ou maior que zero.';
  }
  return null;
}

export function validarChave(chave, quantidade) {
  const erros = {};
  for (const fase of FASES[quantidade]) {
    const erro = validarPontos(chave?.[fase.valor]);
    if (erro) erros[fase.valor] = erro;
  }
  return erros;
}

export function validarRegras({
  pontos_twolala: pontosTwolala,
  twolala_pre_fase: twolalaPreFase,
  desempate = [],
  usa8 = false,
  usa16 = false,
  chave8 = {},
  chave16 = {}
} = {}) {
  const erros = {};
  const erroTwolala = validarPontos(pontosTwolala);
  if (erroTwolala) erros.pontos_twolala = erroTwolala;

  if (typeof twolalaPreFase !== 'boolean') {
    erros.twolala_pre_fase = 'Diga se os twolalas da pré-fase contam.';
  }

  if (!Array.isArray(desempate) || desempate.length !== CRITERIOS_DESEMPATE.length) {
    erros.desempate = 'Ordene os cinco critérios de desempate.';
  } else if (new Set(desempate).size !== desempate.length) {
    erros.desempate = 'Não repita critérios no desempate.';
  } else if (!desempate.every((item) => CRITERIOS_DESEMPATE.some((c) => c.valor === item))) {
    erros.desempate = 'Use apenas os critérios de desempate disponíveis.';
  }

  if (!usa8 && !usa16) {
    erros.chaves = 'Preencha os pontos de pelo menos uma chave (8 ou 16).';
  }

  if (usa8) {
    const erros8 = validarChave(chave8, 8);
    for (const [fase, mensagem] of Object.entries(erros8)) {
      erros[`chave8_${fase}`] = mensagem;
    }
  }

  if (usa16) {
    const erros16 = validarChave(chave16, 16);
    for (const [fase, mensagem] of Object.entries(erros16)) {
      erros[`chave16_${fase}`] = mensagem;
    }
  }

  return erros;
}

function chaveParaJson(chave, quantidade) {
  return FASES[quantidade].map((fase) => ({
    fase: fase.valor,
    pontos: Number(String(chave?.[fase.valor] ?? '').trim())
  }));
}

export function montarRegrasPayload({
  batalhaId,
  pontos_twolala: pontosTwolala,
  twolala_pre_fase: twolalaPreFase,
  desempate = [],
  usa8 = false,
  usa16 = false,
  chave8 = {},
  chave16 = {}
} = {}) {
  return {
    p_batalha_id: batalhaId,
    p_pontos_twolala: Number(String(pontosTwolala ?? '').trim()),
    p_twolala_pre_fase: Boolean(twolalaPreFase),
    p_desempate: desempate,
    p_chave8: usa8 ? chaveParaJson(chave8, 8) : null,
    p_chave16: usa16 ? chaveParaJson(chave16, 16) : null
  };
}

export function chaveDeLinhas(linhas = [], quantidade) {
  const chave = {};
  for (const fase of FASES[quantidade]) chave[fase.valor] = '';
  for (const linha of linhas) {
    if (linha?.fase in chave) chave[linha.fase] = String(linha.pontos ?? '');
  }
  return chave;
}

export function resumoChecklist(status) {
  return {
    foto: Boolean(status?.tem_foto),
    pontos: Boolean(status?.pontos_ok),
    chaves: Array.isArray(status?.chaves_completas) ? status.chaves_completas : []
  };
}

export function temporadaAberta(temporada) {
  return Boolean(temporada) && !temporada.encerrada_em;
}
