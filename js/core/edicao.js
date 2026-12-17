// Validação e montagem do registro de edição.
// Módulo puro: sem DOM e sem rede, para poder ser testado no Node.

import { normalizarTexto } from './batalhas.js';
import { gerarChaveamento, preencherRepescagem } from './chaveamento.js';
import { calcularPontuacao } from './pontuacao.js';

export const FORMATOS_LADO = Object.freeze([
  { valor: 1, rotulo: 'Solo' },
  { valor: 2, rotulo: 'Dupla' },
  { valor: 3, rotulo: 'Trio' },
  { valor: 4, rotulo: 'Quarteto' },
  { valor: 5, rotulo: 'Quinteto' }
]);

export const FORMATOS_CHAVE = Object.freeze([
  { valor: 'direta', rotulo: 'Direta' },
  { valor: 'pre-fase', rotulo: 'Pré-fase' },
  { valor: 'repescagem', rotulo: 'Repescagem' }
]);

export const EFEITOS_ESPECIAIS = Object.freeze([
  { valor: 'multiplicador', rotulo: 'Multiplicador' },
  { valor: 'bonus', rotulo: 'Bônus' }
]);

export const LIMITES_EDICAO = Object.freeze({
  nomeEspecialMin: 2,
  nomeEspecialMax: 80,
  nomeMcMin: 2,
  nomeMcMax: 80
});

function inteiro(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) ? numero : null;
}

function idDoLado(valor) {
  return String(typeof valor === 'object' && valor !== null ? valor.id : valor ?? '');
}

function nomeDoMc(id, nomesPorId) {
  if (!nomesPorId) return id;
  if (typeof nomesPorId.get === 'function') return nomesPorId.get(id) ?? id;
  return nomesPorId[id] ?? id;
}

function dataValida(valor) {
  if (valor instanceof Date) return !Number.isNaN(valor.getTime());
  if (!valor) return false;
  const data = new Date(`${valor}T00:00:00`);
  return !Number.isNaN(data.getTime());
}

export function rotuloFormatoLado(valor) {
  return FORMATOS_LADO.find((formato) => formato.valor === Number(valor))?.rotulo ?? '—';
}

export function rotuloFormatoChave(valor) {
  return FORMATOS_CHAVE.find((formato) => formato.valor === valor)?.rotulo ?? '—';
}

export function rotuloEfeitoEspecial(valor) {
  return EFEITOS_ESPECIAIS.find((efeito) => efeito.valor === valor)?.rotulo ?? '—';
}

export function ehEdicaoAvulsa(edicao = {}) {
  return Boolean(edicao?.avulsa);
}

/** Rótulo público: normal usa o número; avulsa usa o nome livre digitado. */
export function rotuloEdicao(edicao = {}) {
  if (ehEdicaoAvulsa(edicao)) {
    return normalizarTexto(edicao.rotulo) || 'Edição avulsa';
  }
  return `Edição ${edicao?.numero ?? ''}`.trim();
}

/** Parâmetro `edicao` da URL pública: número na normal, id na avulsa. */
export function parametroEdicaoPublica(edicao = {}) {
  return ehEdicaoAvulsa(edicao)
    ? String(edicao?.id ?? '')
    : String(edicao?.numero ?? '');
}

export function sugerirNumeroEdicao(edicoes = []) {
  let maior = 0;
  for (const edicao of Array.isArray(edicoes) ? edicoes : []) {
    const numero = Number(edicao?.numero);
    if (Number.isInteger(numero) && numero > maior) maior = numero;
  }
  return maior + 1;
}

export function validarEdicao(edicao = {}) {
  const erros = {};
  const avulsa = ehEdicaoAvulsa(edicao);

  if (avulsa) {
    const rotulo = normalizarTexto(edicao.rotulo);
    if (rotulo.length < 1 || rotulo.length > 80) {
      erros.rotulo = 'Informe o nome da edição avulsa (1 a 80 caracteres).';
    }
  } else {
    const numero = inteiro(edicao.numero);

    if (numero === null || numero < 1) {
      erros.numero = 'Informe um número inteiro maior que zero.';
    }

    if (!String(edicao.temporada_id ?? '').trim()) {
      erros.temporada_id = 'Escolha a temporada.';
    }
  }

  if (!dataValida(edicao.data)) {
    erros.data = 'Informe uma data válida.';
  }

  const tamanhoLado = inteiro(edicao.tamanho_lado);
  if (!FORMATOS_LADO.some((formato) => formato.valor === tamanhoLado)) {
    erros.tamanho_lado = 'Escolha o formato do lado.';
  }

  const ladosPorConfronto = inteiro(edicao.lados_por_confronto);
  if (ladosPorConfronto !== 2 && ladosPorConfronto !== 3) {
    erros.lados_por_confronto = 'Escolha 2 ou 3 lados por confronto.';
  }

  const rounds = inteiro(edicao.rounds);
  if (rounds !== 3 && rounds !== 5) {
    erros.rounds = 'Escolha 3 ou 5 rounds.';
  }

  const tamanhoChave = inteiro(edicao.tamanho_chave);
  if (tamanhoChave !== 8 && tamanhoChave !== 16) {
    erros.tamanho_chave = 'Escolha a chave de 8 ou 16.';
  }

  if (!FORMATOS_CHAVE.some((formato) => formato.valor === edicao.formato_chave)) {
    erros.formato_chave = 'Escolha o formato do chaveamento.';
  }

  if (typeof edicao.conta_pontos !== 'boolean') {
    erros.conta_pontos = 'Diga se a edição conta pontos.';
  }

  if (edicao.especial) {
    const nome = normalizarTexto(edicao.especial_nome);
    if (nome.length < LIMITES_EDICAO.nomeEspecialMin || nome.length > LIMITES_EDICAO.nomeEspecialMax) {
      erros.especial_nome = `O nome da edição especial precisa ter de ${LIMITES_EDICAO.nomeEspecialMin} a ${LIMITES_EDICAO.nomeEspecialMax} caracteres.`;
    }

    if (!EFEITOS_ESPECIAIS.some((efeito) => efeito.valor === edicao.especial_efeito)) {
      erros.especial_efeito = 'Escolha o efeito da edição especial.';
    }

    if (edicao.especial_efeito === 'multiplicador') {
      const multiplicador = inteiro(edicao.especial_multiplicador);
      if (multiplicador === null || multiplicador < 1) {
        erros.especial_multiplicador = 'O multiplicador precisa ser 1 ou mais.';
      }
    }

    if (edicao.especial_efeito === 'bonus') {
      const bonus = inteiro(edicao.especial_bonus);
      if (bonus === null || bonus < 0) {
        erros.especial_bonus = 'O bônus precisa ser zero ou mais.';
      }
    }

    if (typeof edicao.especial_afeta_twolala !== 'boolean') {
      erros.especial_afeta_twolala = 'Diga se o multiplicador vale para o twolala.';
    }
  }

  if (edicao.wo_ausente_pontua != null && typeof edicao.wo_ausente_pontua !== 'boolean') {
    erros.wo_ausente_pontua = 'Diga se o ausente em WO pontua.';
  }

  return erros;
}

export function validarParticipantes(
  lados = [],
  { tamanhoLado, nomesPorId } = {}
) {
  const erros = {};
  const lista = Array.isArray(lados) ? lados : [];

  if (lista.length === 0) {
    erros.geral = 'Informe os participantes.';
    return erros;
  }

  const ladosPorMc = new Map();

  lista.forEach((lado, indice) => {
    const nome = normalizarTexto(lado?.nome);
    if (nome && (nome.length < LIMITES_EDICAO.nomeMcMin || nome.length > LIMITES_EDICAO.nomeMcMax)) {
      erros[`lado_${indice}_nome`] = `O nome do lado precisa ter de ${LIMITES_EDICAO.nomeMcMin} a ${LIMITES_EDICAO.nomeMcMax} caracteres.`;
    }

    const integrantes = Array.isArray(lado?.integrantes) ? lado.integrantes : [];
    const esperado = inteiro(tamanhoLado);

    if (esperado && integrantes.length !== esperado) {
      erros[`lado_${indice}_integrantes`] = `O lado precisa de ${esperado} MC(s).`;
    } else if (integrantes.length < 1 || integrantes.length > 5) {
      erros[`lado_${indice}_integrantes`] = 'O lado precisa de 1 a 5 MCs.';
    }

    const vistos = new Set();
    for (const integrante of integrantes) {
      const id = idDoLado(integrante);
      if (!id) {
        erros[`lado_${indice}_integrantes`] = 'Todo MC precisa de um id.';
        continue;
      }

      if (vistos.has(id)) {
        erros[`lado_${indice}_integrantes`] = 'Há MC repetido no mesmo lado.';
      }
      vistos.add(id);

      const ladoDoMc = lado?.id ?? `__indice_${indice}`;
      const ladosDoMc = ladosPorMc.get(id) ?? new Set();
      ladosDoMc.add(ladoDoMc);
      ladosPorMc.set(id, ladosDoMc);
    }
  });

  for (const [mcId, ladosDoMc] of ladosPorMc) {
    if (ladosDoMc.size < 2) continue;
    const nome = nomeDoMc(mcId, nomesPorId);
    erros[`mc_${mcId}`] = `${nome} aparece em mais de um lado. Cada MC só pode estar em um lado da edição.`;
  }

  return erros;
}

/**
 * Quantos lados a edição deve ter ao todo.
 *
 * Na pré-fase, cada confronto de pré-fase acrescenta um lado ao total
 * (2 lados na pré-fase, 1 vaga na primeira fase): chave + pré-fase.
 * Na repescagem, as vagas abertas são preenchidas por quem já perdeu,
 * então o total continua sendo o de lados informados.
 */
export function totalLadosEsperado({
  tamanhoChave,
  formatoChave,
  confrontos = []
} = {}) {
  const chave = inteiro(tamanhoChave);
  if (!chave) return null;
  const lista = Array.isArray(confrontos) ? confrontos : [];

  if (formatoChave === 'pre-fase') {
    const pre = lista.filter((confronto) => confronto?.fase === 'pre').length;
    return chave + pre;
  }

  if (formatoChave === 'repescagem') {
    let abertas = 0;
    for (const confronto of lista) {
      if (confronto?.fase !== 'primeira') continue;
      const origens = Array.isArray(confronto.origem) ? confronto.origem : [];
      abertas += origens.filter((origem) => origem === 'repescagem').length;
    }
    return chave - abertas;
  }

  return chave;
}

/**
 * O vencedor de cada confronto de pré-fase precisa estar na primeira fase.
 * Como ele reutiliza o mesmo lado, o resultado e o twolala da pré-fase
 * continuam valendo na campanha.
 */
export function validarVencedoresDaPreFase(
  confrontos = [],
  { lados = [], nomesPorId } = {}
) {
  const lista = Array.isArray(confrontos) ? confrontos : [];
  const ladosPorId = new Map(
    (Array.isArray(lados) ? lados : []).map((lado) => [lado?.id, lado])
  );
  const ladosDaPrimeira = new Set();

  for (const confronto of lista) {
    if (confronto?.fase !== 'primeira') continue;
    for (const lado of confronto.lados ?? []) {
      const id = idDoLado(lado);
      if (id) ladosDaPrimeira.add(id);
    }
  }

  for (const confronto of lista) {
    if (confronto?.fase !== 'pre' || !confronto.vencedor) continue;
    const vencedor = idDoLado(confronto.vencedor);
    if (!vencedor || ladosDaPrimeira.has(vencedor)) continue;

    const lado = ladosPorId.get(vencedor);
    const nomes = (lado?.integrantes ?? [])
      .map((id) => nomeDoMc(idDoLado(id), nomesPorId))
      .filter(Boolean)
      .join(' + ');
    const sufixo = nomes ? ` (${nomes})` : '';
    return `O vencedor da pré-fase ${confronto.ordem}${sufixo} precisa ser colocado em um confronto da primeira fase.`;
  }

  return null;
}

/**
 * Confere a conta de MCs da edição: cada lado tem seu próprio MC (ou dupla),
 * então o total de MCs distintos é o total de lados vezes o tamanho do lado.
 * Um MC repetido em dois lados diminui a conta; um vencedor de pré-fase
 * esquecido fora da primeira fase aumenta.
 */
export function validarTotalDeMcs({ edicao = {}, confrontos = [], lados = [] } = {}) {
  const esperadoLados = totalLadosEsperado({
    tamanhoChave: edicao?.tamanho_chave,
    formatoChave: edicao?.formato_chave,
    confrontos
  });
  if (!esperadoLados) return null;

  const tamanhoLado = Number(edicao?.tamanho_lado) || 1;
  const esperadoMcs = esperadoLados * tamanhoLado;
  const ids = new Set();

  for (const lado of Array.isArray(lados) ? lados : []) {
    for (const integrante of lado?.integrantes ?? []) {
      const id = idDoLado(integrante);
      if (id) ids.add(id);
    }
  }

  if (ids.size === esperadoMcs) return null;

  return `A edição deve ter ${esperadoMcs} MCs distintos (${esperadoLados} lados), mas tem ${ids.size}.`;
}

export function montarChaveamento(edicao, lados, opcoes = {}) {
  if (Number(edicao?.lados_por_confronto) !== 2) {
    throw new Error('O chaveamento de 3 lados por confronto ainda não está disponível.');
  }

  return gerarChaveamento(lados, {
    tamanhoChave: Number(edicao?.tamanho_chave),
    formato: edicao?.formato_chave,
    ordem: opcoes.ordem,
    embaralhar: opcoes.embaralhar,
    aleatorio: opcoes.aleatorio
  });
}

/**
 * Lista os perdedores da primeira fase que ainda podem ser repescados.
 * Quem já entrou em um confronto de repescagem sai da lista, seja porque
 * venceu e voltou para a chave, seja porque perdeu e foi eliminado.
 */
export function listarPerdedoresDisponiveis(confrontos = []) {
  const emRepescagem = new Set();
  for (const confronto of confrontos) {
    if (!confronto?.repescagem) continue;
    for (const lado of confronto.lados ?? []) emRepescagem.add(idDoLado(lado));
  }

  const vistos = new Set();
  const disponiveis = [];

  for (const confronto of confrontos) {
    if (confronto?.fase !== 'primeira' || confronto.repescagem) continue;

    const vencedor = idDoLado(confronto.vencedor);
    if (!vencedor) continue;

    const ausente = confronto.ausente == null ? '' : idDoLado(confronto.ausente);

    for (const lado of confronto.lados ?? []) {
      const id = idDoLado(lado);
      if (!id || id === vencedor || emRepescagem.has(id) || vistos.has(id)) continue;

      vistos.add(id);
      disponiveis.push({
        ladoId: id,
        confrontoId: confronto.id ?? null,
        ausente: ausente === id
      });
    }
  }

  return disponiveis;
}

export function preencherRepescagemDaEdicao(chave, perdedores = [], selecionados = []) {
  const permitidos = (Array.isArray(perdedores) ? perdedores : []).map(idDoLado);
  return preencherRepescagem(chave, selecionados, { permitidos });
}

export function montarEntradaPontuacao({ edicao = {}, lados = [], confrontos = [] } = {}) {
  const snapshot = edicao.regras_snapshot ?? edicao.regras ?? {};
  const regras = {
    pontosPorFase: snapshot.pontosPorFase ?? {},
    pontosTwolala: Number(snapshot.pontosTwolala ?? 0),
    twolalaPreFase: Boolean(snapshot.twolalaPreFase),
    desempate: Array.isArray(snapshot.desempate) ? snapshot.desempate : []
  };

  const especial = Boolean(edicao.especial);
  const efeito = edicao.especial_efeito;
  const pontuacao = {
    contaPontos: edicao.conta_pontos !== false,
    multiplicador: especial && efeito === 'multiplicador'
      ? Math.max(1, Number(edicao.especial_multiplicador ?? 1))
      : 1,
    multiplicadorTwolala: especial && Boolean(edicao.especial_afeta_twolala),
    bonus: especial && efeito === 'bonus'
      ? Math.max(0, Number(edicao.especial_bonus ?? 0))
      : 0
  };

  const wo = {
    ausentePontos: Boolean(edicao.wo_ausente_pontua),
    comoTwolala: Boolean(edicao.wo_como_twolala)
  };

  const ladosEntrada = (Array.isArray(lados) ? lados : []).map((lado) => ({
    id: idDoLado(lado),
    integrantes: (lado.integrantes ?? []).map(idDoLado)
  }));

  const confrontosEntrada = (Array.isArray(confrontos) ? confrontos : []).map((confronto) => ({
    id: confronto.id,
    fase: confronto.fase,
    lados: (confronto.lados ?? []).map(idDoLado),
    vencedor: idDoLado(confronto.vencedor),
    placar: confronto.placar ?? {},
    rounds: Number(confronto.rounds ?? edicao.rounds ?? 3),
    wo: Boolean(confronto.wo),
    ausente: confronto.ausente == null ? null : idDoLado(confronto.ausente),
    twolala: confronto.twolala,
    repescagem: Boolean(confronto.repescagem)
  }));

  return calcularPontuacao({
    lados: ladosEntrada,
    confrontos: confrontosEntrada,
    regras,
    edicao: pontuacao,
    wo
  });
}

export function resumoPublicacao({
  edicao = {},
  chave = null,
  confrontos = [],
  temporadaAberta = false
} = {}) {
  const pendencias = [];

  if (ehEdicaoAvulsa(edicao)) {
    const rotulo = normalizarTexto(edicao.rotulo);
    if (rotulo.length < 1 || rotulo.length > 80) {
      pendencias.push('Informe o nome da edição avulsa.');
    }
  } else if (!temporadaAberta) {
    pendencias.push('A temporada precisa estar aberta.');
  }

  if (Number(chave?.quantidadeRepescagem) > 0) {
    pendencias.push(`Faltam ${chave.quantidadeRepescagem} vaga(s) de repescagem.`);
  }

  const lista = Array.isArray(confrontos) ? confrontos : [];
  if (lista.length === 0) {
    pendencias.push('Nenhum confronto foi montado.');
  }

  for (const confronto of lista) {
    const lados = (confronto.lados ?? []).filter(Boolean);
    if (lados.length < 2) {
      pendencias.push(`O confronto ${confronto.id ?? ''} está sem os dois lados.`);
    }
    if (!confronto.vencedor) {
      pendencias.push(`O confronto ${confronto.id ?? ''} está sem vencedor.`);
    }
  }

  const finais = lista.filter((confronto) => confronto.fase === 'final');
  if (finais.length !== 1 || !finais[0].vencedor) {
    pendencias.push('A final precisa ter um campeão definido.');
  }

  if (edicao.sorteio_fases) {
    const erroSorteio = validarSorteioDasFases({
      confrontos: lista,
      tamanhoChave: edicao.tamanho_chave
    });
    if (erroSorteio) pendencias.push(erroSorteio);
  }

  const temWo = lista.some((confronto) => confronto.wo);
  if (temWo && typeof edicao.wo_ausente_pontua !== 'boolean') {
    pendencias.push('Diga se o ausente em WO recebe os pontos da fase.');
  }

  const snapshot = edicao.regras_snapshot ?? edicao.regras ?? {};
  const pontos = snapshot.pontosPorFase ?? {};
  const fasesObrigatorias = Number(edicao.tamanho_chave) === 16
    ? ['primeira', 'segunda', 'semifinal', 'vice', 'campeao']
    : ['primeira', 'semifinal', 'vice', 'campeao'];

  for (const fase of fasesObrigatorias) {
    if (!Number.isFinite(Number(pontos[fase]))) {
      pendencias.push(`Faltam os pontos da fase ${fase}.`);
    }
  }

  return { podePublicar: pendencias.length === 0, pendencias };
}

// ----- Apoio das telas do registro de edição -----

export const FASES_PONTUACAO = Object.freeze({
  8: Object.freeze(['primeira', 'semifinal', 'vice', 'campeao']),
  16: Object.freeze(['primeira', 'segunda', 'semifinal', 'vice', 'campeao'])
});

export const ROTULOS_FASE = Object.freeze({
  pre: 'Pré-fase',
  primeira: 'Primeira fase',
  segunda: 'Segunda fase',
  semifinal: 'Semifinal',
  final: 'Final',
  vice: 'Vice-campeão',
  campeao: 'Campeão'
});

export function rotuloFase(fase) {
  return ROTULOS_FASE[fase] ?? fase ?? '—';
}

export function fasesDaChave(tamanhoChave) {
  return [...(FASES_PONTUACAO[Number(tamanhoChave)] ?? FASES_PONTUACAO[8])];
}

/**
 * Quantidade de lados aceita pelo formato, para orientar a tela.
 * Repete a regra do núcleo do chaveamento (chave de 8 ou 16).
 */
export function limitesLadosChave(tamanhoChave, formato) {
  const chave = Number(tamanhoChave);

  if (formato === 'direta') {
    return { minimo: chave, maximo: chave };
  }

  if (formato === 'pre-fase') {
    return { minimo: chave + 1, maximo: chave === 8 ? 16 : 26 };
  }

  if (formato === 'repescagem') {
    let minimo = 2;
    while (minimo < chave && chave - minimo > Math.floor(minimo / 2)) {
      minimo += 1;
    }
    return { minimo, maximo: chave - 1 };
  }

  return { minimo: 0, maximo: 0 };
}

/**
 * Monta o snapshot das regras para a chave escolhida.
 * Recebe a linha de `regras` e as linhas de `regras_fases` da batalha.
 */
export function montarSnapshotRegras({ regras = null, fases = [], tamanhoChave } = {}) {
  const pontosPorFase = {};
  for (const linha of Array.isArray(fases) ? fases : []) {
    if (Number(linha?.chave) !== Number(tamanhoChave)) continue;
    pontosPorFase[linha.fase] = Number(linha.pontos);
  }

  return {
    pontosPorFase,
    pontosTwolala: regras?.pontos_twolala == null ? null : Number(regras.pontos_twolala),
    twolalaPreFase: Boolean(regras?.twolala_pre_fase),
    desempate: Array.isArray(regras?.desempate) ? [...regras.desempate] : []
  };
}

export function pendenciasSnapshot(snapshot = {}, tamanhoChave) {
  const pendencias = [];
  const pontos = snapshot?.pontosPorFase ?? {};

  for (const fase of fasesDaChave(tamanhoChave)) {
    if (!Number.isFinite(Number(pontos[fase]))) {
      pendencias.push(`Faltam os pontos da fase ${fase} nas regras da batalha.`);
    }
  }

  if (!Number.isFinite(Number(snapshot?.pontosTwolala))) {
    pendencias.push('Faltam os pontos por twolala nas regras da batalha.');
  }

  if (!Array.isArray(snapshot?.desempate) || snapshot.desempate.length !== 5) {
    pendencias.push('A ordem de desempate das regras da batalha está incompleta.');
  }

  return pendencias;
}

/**
 * Converte a chave gerada pelo núcleo em confrontos prontos para o banco.
 * Vagas de vencedor ficam nulas até o confronto anterior ser decidido.
 */
export function gerarConfrontosDaChave({ chave, rounds = 3, criarId } = {}) {
  const gerarId = typeof criarId === 'function'
    ? criarId
    : () => globalThis.crypto.randomUUID();

  const lista = [];

  for (const confronto of [...(chave?.preFase ?? []), ...(chave?.principal ?? [])]) {
    lista.push({
      id: gerarId(),
      fase: confronto.fase,
      ordem: Number(confronto.confronto),
      repescagem: Boolean(confronto.repescagem),
      lados: (confronto.vagas ?? []).map((vaga) => {
        if (typeof vaga === 'string') return idDoLado(vaga);
        if (vaga?.tipo === 'lado') return idDoLado(vaga.ref);
        return null;
      }),
      vencedor: null,
      placar: {},
      rounds: Number(rounds) === 5 ? 5 : 3,
      wo: false,
      ausente: null,
      twolala: null
    });
  }

  return lista;
}

/**
 * Monta a estrutura vazia da chave para o organizador preencher.
 *
 * Diferente de `gerarConfrontosDaChave`, aqui os lados começam nulos: o
 * organizador escolhe ou digita os MCs direto nos espaços do chaveamento.
 *
 * `origem` diz de onde cada espaço vem:
 * - `livre`: o organizador preenche;
 * - `vencedor`: vem do vencedor de um confronto anterior;
 * - `repescagem`: vaga aberta preenchida por quem perdeu.
 *
 * A pré-fase não reserva vaga na chave principal: o vencedor entra na lista
 * de nomes e o organizador escolhe em qual confronto livre ele joga.
 *
 * `links` guarda o id do confronto que alimenta cada espaço (quando houver).
 */
export function montarEstruturaChave({
  tamanhoChave,
  formatoChave,
  quantidadePreFase = 0,
  quantidadeLados = null,
  sorteioFases = false,
  rounds = 3,
  criarId
} = {}) {
  const chave = Number(tamanhoChave);
  const formato = formatoChave;
  const gerarId = typeof criarId === 'function'
    ? criarId
    : () => globalThis.crypto.randomUUID();

  if (![8, 16].includes(chave)) {
    throw new Error('A chave principal só pode ter 8 ou 16 lados.');
  }

  if (!['direta', 'pre-fase', 'repescagem'].includes(formato)) {
    throw new Error('Escolha o formato do chaveamento.');
  }

  let totalLados = chave;

  if (formato === 'pre-fase') {
    const pre = inteiro(quantidadePreFase);
    const maximo = limitesLadosChave(chave, 'pre-fase').maximo - chave;

    if (pre === null || pre < 1 || pre > maximo) {
      throw new Error(`Informe de 1 a ${maximo} confrontos de pré-fase.`);
    }

    totalLados = chave + pre;
  } else if (formato === 'repescagem') {
    const lados = inteiro(quantidadeLados);
    const limites = limitesLadosChave(chave, 'repescagem');

    if (lados === null || lados < limites.minimo || lados > limites.maximo) {
      throw new Error(
        `A repescagem desta chave aceita de ${limites.minimo} a ${limites.maximo} lados.`
      );
    }

    totalLados = lados;
  }

  const placeholders = Array.from({ length: totalLados }, (_, indice) => ({
    id: `__vaga_${indice + 1}`
  }));

  const gerada = gerarChaveamento(placeholders, {
    tamanhoChave: chave,
    formato,
    ordem: placeholders.map((item) => item.id),
    embaralhar: false
  });

  const ids = new Map();
  for (const confronto of [...gerada.preFase, ...gerada.principal]) {
    ids.set(confronto.id, gerarId());
  }

  const base = (confronto, origem, links) => ({
    id: ids.get(confronto.id),
    fase: confronto.fase,
    ordem: Number(confronto.confronto),
    repescagem: Boolean(confronto.repescagem),
    lados: [null, null],
    vencedor: null,
    placar: {},
    rounds: Number(rounds) === 5 ? 5 : 3,
    wo: false,
    ausente: null,
    twolala: null,
    origem,
    links
  });

  const preFase = gerada.preFase.map((confronto) => base(
    confronto,
    ['livre', 'livre'],
    [null, null]
  ));

  const principal = gerada.principal.map((confronto) => {
    const origem = [];
    const links = [];

    for (const vaga of confronto.vagas ?? []) {
      if (vaga?.tipo === 'repescagem') {
        origem.push('repescagem');
        links.push(null);
      } else if (vaga?.tipo === 'vencedor') {
        const daPreFase = gerada.preFase.some((pre) => pre.id === vaga.ref);
        if (daPreFase) {
          origem.push('livre');
          links.push(null);
        } else if (sorteioFases) {
          origem.push('sorteio');
          links.push(null);
        } else {
          origem.push('vencedor');
          links.push(ids.get(vaga.ref) ?? null);
        }
      } else {
        origem.push('livre');
        links.push(null);
      }
    }

    while (origem.length < 2) origem.push('livre');
    while (links.length < 2) links.push(null);

    return base(confronto, origem, links);
  });

  return [...preFase, ...principal];
}

/**
 * Anotação de emergência quando a estrutura não pôde ser reconstruída.
 * Mantém as fases seguintes como somente leitura e trata a repescagem pelo
 * que dá para inferir dos lados já salvos.
 */
function anotarSemEstrutura(lista, sorteioFases = false) {
  const ladosNormais = new Set();
  for (const confronto of lista) {
    if (confronto.fase !== 'primeira' || confronto.repescagem) continue;
    for (const lado of confronto.lados ?? []) {
      if (lado) ladosNormais.add(idDoLado(lado));
    }
  }

  return lista.map((confronto) => {
    if (confronto.fase === 'pre') {
      return { ...confronto, origem: ['livre', 'livre'], links: [null, null] };
    }

    if (confronto.fase === 'primeira' && confronto.repescagem) {
      const temLadoDireto = (confronto.lados ?? []).some(
        (lado) => lado && !ladosNormais.has(idDoLado(lado))
      );
      return {
        ...confronto,
        origem: temLadoDireto ? ['livre', 'repescagem'] : ['repescagem', 'repescagem'],
        links: [null, null]
      };
    }

    if (confronto.fase === 'primeira') {
      return { ...confronto, origem: ['livre', 'livre'], links: [null, null] };
    }

    return {
      ...confronto,
      origem: sorteioFases ? ['sorteio', 'sorteio'] : ['vencedor', 'vencedor'],
      links: [null, null]
    };
  });
}

/**
 * Acrescenta `origem` e `links` aos confrontos já salvos, para a tela saber
 * quais espaços são editáveis e quais vêm de fases anteriores.
 */
export function anotarEstrutura(
  confrontos = [],
  { tamanhoChave, formatoChave, quantidadeLados = null, sorteioFases = false } = {}
) {
  const lista = Array.isArray(confrontos) ? confrontos : [];
  const chave = Number(tamanhoChave);

  const preFase = lista.filter((confronto) => confronto.fase === 'pre');
  const primeira = lista.filter((confronto) => confronto.fase === 'primeira');
  const abertas = primeira.reduce((total, confronto) => (
    total + (confronto.repescagem
      ? (confronto.lados ?? []).filter((lado) => !lado).length
      : 0)
  ), 0);

  const quantidadePreFase = preFase.length;
  const ladosInformados = Number(quantidadeLados);
  const quantidadeLadosRepescagem = formatoChave === 'repescagem'
    ? (Number.isInteger(ladosInformados) && ladosInformados > 0
      ? ladosInformados
      : chave - abertas)
    : null;

  let estrutura;
  try {
    estrutura = montarEstruturaChave({
      tamanhoChave: chave,
      formatoChave,
      quantidadePreFase,
      quantidadeLados: quantidadeLadosRepescagem,
      sorteioFases,
      rounds: lista[0]?.rounds ?? 3,
      criarId: (() => {
        let contador = 0;
        return () => `__estrutura_${++contador}`;
      })()
    });
  } catch {
    return anotarSemEstrutura(lista, sorteioFases);
  }

  const meta = new Map(estrutura.map((confronto) => [
    `${confronto.fase}:${confronto.ordem}`,
    confronto
  ]));
  const chavePorId = new Map(estrutura.map((confronto) => [
    confronto.id,
    `${confronto.fase}:${confronto.ordem}`
  ]));
  const idPersistido = new Map(lista.map((confronto) => [
    `${confronto.fase}:${confronto.ordem}`,
    confronto.id
  ]));

  return lista.map((confronto) => {
    const referencia = meta.get(`${confronto.fase}:${confronto.ordem}`);
    if (!referencia) return confronto;
    return {
      ...confronto,
      origem: [...referencia.origem],
      links: referencia.links.map((id) => (
        id ? idPersistido.get(chavePorId.get(id)) ?? null : null
      ))
    };
  });
}

/**
 * Decide o vencedor de um confronto a partir do placar ou do W.O.
 *
 * Devolve `{ vencedor, erro }`:
 * - sem placar, devolve vencedor nulo e nenhum erro (rascunho);
 * - placar incompleto ou inválido, devolve erro;
 * - W.O., o vencedor é o lado que não faltou.
 *
 * O placar depende dos rounds: 3 rounds vai de 0 a 2 e o vencedor precisa
 * fazer 2; 5 rounds vai de 0 a 3 e o vencedor precisa fazer 3.
 */
export function resultadoDoConfronto({
  lados = [],
  placar = {},
  wo = false,
  ausente = null,
  rounds = 3
} = {}) {
  const [primeiro, segundo] = (Array.isArray(lados) ? lados : []).map(idDoLado);

  if (!primeiro || !segundo) {
    return { vencedor: null, erro: null };
  }

  if (wo) {
    const ausenteId = ausente == null ? '' : idDoLado(ausente);
    if (!ausenteId) {
      return { vencedor: null, erro: 'Diga quem faltou no W.O.' };
    }
    if (ausenteId !== primeiro && ausenteId !== segundo) {
      return {
        vencedor: null,
        erro: 'Quem faltou no W.O. precisa ser um dos lados do confronto.'
      };
    }
    return {
      vencedor: ausenteId === primeiro ? segundo : primeiro,
      erro: null
    };
  }

  const limite = Number(rounds) === 5 ? 3 : 2;

  const valores = [primeiro, segundo].map((id) => {
    const bruto = placar?.[id];
    if (bruto === undefined || bruto === null || bruto === '') return null;
    return Number(bruto);
  });

  const preenchidos = valores.filter((valor) => valor !== null);
  if (preenchidos.length === 0) return { vencedor: null, erro: null };
  if (preenchidos.length === 1) {
    return { vencedor: null, erro: 'Preencha o placar dos dois lados.' };
  }

  if (valores.some((valor) => !Number.isInteger(valor) || valor < 0 || valor > limite)) {
    return { vencedor: null, erro: `O placar de cada lado vai de 0 a ${limite}.` };
  }

  const [a, b] = valores;
  if (a === limite && b === limite) {
    return { vencedor: null, erro: `Um confronto não pode terminar ${limite}x${limite}.` };
  }
  if (a === limite) return { vencedor: primeiro, erro: null };
  if (b === limite) return { vencedor: segundo, erro: null };

  return {
    vencedor: null,
    erro: `O confronto precisa de um lado com ${limite} para definir o vencedor.`
  };
}

/**
 * Diz se o confronto conta como twolala (2x0 em 3 rounds).
 * No W.O., vale a regra da edição (`wo_como_twolala`).
 */
export function ehTwolalaConfronto(
  { lados = [], placar = {}, rounds = 3, wo = false } = {},
  { woComoTwolala = false } = {}
) {
  if (Number(rounds) !== 3) return false;
  if (wo) return Boolean(woComoTwolala);

  const [primeiro, segundo] = (Array.isArray(lados) ? lados : []).map(idDoLado);
  if (!primeiro || !segundo) return false;

  const a = Number(placar?.[primeiro]);
  const b = Number(placar?.[segundo]);
  return (a === 2 && b === 0) || (b === 2 && a === 0);
}

/**
 * Confere as vagas de repescagem já preenchidas.
 *
 * O repescado precisa ter jogado a primeira fase, não pode ter vencido e não
 * pode voltar em duas vagas.
 */
export function validarRepescagem(confrontos = []) {
  const jogaramNormal = new Set();
  const vencedores = new Set();

  for (const confronto of confrontos) {
    if (confronto.fase !== 'primeira' || confronto.repescagem) continue;
    for (const ladoId of confronto.lados ?? []) {
      if (!ladoId) continue;
      jogaramNormal.add(ladoId);
      if (confronto.vencedor === ladoId) vencedores.add(ladoId);
    }
  }

  const usados = new Set();

  for (const confronto of confrontos) {
    if (confronto.fase !== 'primeira' || !confronto.repescagem) continue;
    const origens = Array.isArray(confronto.origem)
      ? confronto.origem
      : ['repescagem', 'repescagem'];

    for (let indice = 0; indice < 2; indice += 1) {
      if (origens[indice] !== 'repescagem') continue;
      const ladoId = confronto.lados?.[indice];
      if (!ladoId) continue;

      if (!jogaramNormal.has(ladoId)) {
        return 'Um dos lados escolhidos para a repescagem não jogou a primeira fase.';
      }
      if (vencedores.has(ladoId)) {
        return 'Um dos lados escolhidos para a repescagem venceu a primeira fase e não pode voltar.';
      }
      if (usados.has(ladoId)) {
        return 'O mesmo lado não pode voltar em duas vagas de repescagem.';
      }
      usados.add(ladoId);
    }
  }

  return null;
}

/**
 * Recusa o mesmo lado duas vezes na mesma fase.
 *
 * O mesmo lado pode aparecer na pré-fase e na primeira fase: é o vencedor da
 * pré-fase avançando. As vagas de repescagem também são exceção: o repescado
 * já jogou a primeira fase.
 */
export function validarLadosRepetidos(confrontos = []) {
  const porFase = new Map();

  for (const confronto of confrontos) {
    const [primeiro, segundo] = confronto.lados ?? [];
    if (primeiro && primeiro === segundo) {
      return `O confronto ${confronto.ordem} tem o mesmo lado dos dois lados.`;
    }

    const origens = Array.isArray(confronto.origem)
      ? confronto.origem
      : (confronto.fase === 'pre' || confronto.fase === 'primeira'
        ? (confronto.repescagem ? ['repescagem', 'repescagem'] : ['livre', 'livre'])
        : ['vencedor', 'vencedor']);

    const vistos = porFase.get(confronto.fase) ?? new Set();

    for (let indice = 0; indice < (confronto.lados ?? []).length; indice += 1) {
      const ladoId = confronto.lados[indice];
      if (!ladoId) continue;

      const origem = origens[indice] ?? 'livre';
      if (origem === 'repescagem') continue;

      if (vistos.has(ladoId)) {
        return `O mesmo lado aparece duas vezes na ${rotuloFase(confronto.fase)}.`;
      }
      vistos.add(ladoId);
    }

    porFase.set(confronto.fase, vistos);
  }

  return null;
}

/**
 * Confere o sorteio em todas as fases: a fase seguinte só recebe vencedores
 * da anterior, cada um uma vez só, todos precisam ser usados e nada pode ser
 * escolhido enquanto a fase anterior não estiver completa.
 *
 * A pré-fase fica de fora: o vencedor dela já é colocado à mão na primeira
 * fase e é conferido por `validarVencedoresDaPreFase`.
 */
export function validarSorteioDasFases({ confrontos = [], tamanhoChave = 8 } = {}) {
  const lista = Array.isArray(confrontos) ? confrontos : [];
  const chave = Number(tamanhoChave) === 16 ? 16 : 8;
  const transicoes = chave === 16
    ? [['primeira', 'segunda'], ['segunda', 'semifinal'], ['semifinal', 'final']]
    : [['primeira', 'semifinal'], ['semifinal', 'final']];

  for (const [anterior, seguinte] of transicoes) {
    const daAnterior = lista
      .filter((confronto) => confronto?.fase === anterior)
      .sort((a, b) => Number(a.ordem) - Number(b.ordem));
    const daSeguinte = lista
      .filter((confronto) => confronto?.fase === seguinte)
      .sort((a, b) => Number(a.ordem) - Number(b.ordem));

    if (daSeguinte.length === 0) continue;

    const preenchidos = daSeguinte.flatMap((confronto) => (
      (confronto.lados ?? []).filter(Boolean)
    ));
    const anteriorCompleta = daAnterior.length > 0 && daAnterior.every((confronto) => (
      Boolean(confronto.lados?.[0] && confronto.lados?.[1]) && Boolean(confronto.vencedor)
    ));

    if (preenchidos.length > 0 && !anteriorCompleta) {
      return `Feche os resultados da ${rotuloFase(anterior)} antes de preencher a ${rotuloFase(seguinte)}.`;
    }

    const vencedores = new Map();
    for (const confronto of daAnterior) {
      if (!confronto.vencedor) continue;
      const ladoId = idDoLado(confronto.vencedor);
      if (ladoId && !vencedores.has(ladoId)) vencedores.set(ladoId, confronto);
    }

    const usados = new Set();
    for (const confronto of daSeguinte) {
      for (let indice = 0; indice < 2; indice += 1) {
        const bruto = confronto.lados?.[indice];
        if (!bruto) continue;
        const ladoId = idDoLado(bruto);

        if (!vencedores.has(ladoId)) {
          return `A ${rotuloFase(seguinte)} só aceita vencedores da ${rotuloFase(anterior)}.`;
        }

        if (usados.has(ladoId)) {
          const origem = vencedores.get(ladoId);
          return `O vencedor do confronto ${origem?.ordem ?? ''} da ${rotuloFase(anterior)} já foi usado na ${rotuloFase(seguinte)}.`;
        }

        usados.add(ladoId);
      }
    }

    if (preenchidos.length > 0 && usados.size !== vencedores.size) {
      const faltam = vencedores.size - usados.size;
      return `Coloque todos os vencedores da ${rotuloFase(anterior)} na ${rotuloFase(seguinte)} (falta${faltam === 1 ? '' : 'm'} ${faltam}).`;
    }
  }

  return null;
}

function faseSeguinte(fase, tamanhoChave) {
  if (fase === 'primeira') return Number(tamanhoChave) === 16 ? 'segunda' : 'semifinal';
  if (fase === 'segunda') return 'semifinal';
  if (fase === 'semifinal') return 'final';
  return null;
}

function limparConfronto(confronto) {
  if (confronto.vencedor && !confronto.lados.includes(confronto.vencedor)) {
    confronto.vencedor = null;
    confronto.wo = false;
    confronto.ausente = null;
    confronto.twolala = null;
    confronto.placar = {};
  }

  if (confronto.ausente && !confronto.lados.includes(confronto.ausente)) {
    confronto.ausente = null;
    confronto.wo = false;
  }

  for (const chave of Object.keys(confronto.placar ?? {})) {
    if (!confronto.lados.includes(chave)) delete confronto.placar[chave];
  }
}

/**
 * Propaga os vencedores para as vagas da fase seguinte.
 * A pré-fase não tem vaga reservada: o organizador coloca o classificado em
 * qualquer confronto livre da primeira fase e a função preserva a escolha.
 * Na repescagem, as vagas resgatadas são mantidas como estão; só o vencedor
 * do confronto de repescagem avança.
 * Devolve uma cópia da lista, sem alterar a entrada.
 */
export function sincronizarVencedores({ edicao = {}, confrontos = [] } = {}) {
  const lista = (Array.isArray(confrontos) ? confrontos : []).map((confronto) => ({
    ...confronto,
    lados: [confronto?.lados?.[0] ?? null, confronto?.lados?.[1] ?? null],
    placar: { ...(confronto?.placar ?? {}) }
  }));

  const porFase = (fase) => lista
    .filter((confronto) => confronto.fase === fase)
    .sort((a, b) => Number(a.ordem) - Number(b.ordem));

  const pre = porFase('pre');
  for (const confronto of pre) limparConfronto(confronto);

  // No sorteio em todas as fases, quem escolhe os vencedores da fase seguinte
  // é o organizador; o sistema não propaga por posição.
  const sorteio = Boolean(edicao?.sorteio_fases);

  for (const fase of ['primeira', 'segunda', 'semifinal', 'final']) {
    const atual = porFase(fase);
    if (atual.length === 0) continue;

    for (const confronto of atual) limparConfronto(confronto);
    if (fase === 'final') break;
    if (sorteio) continue;

    const seguinte = porFase(faseSeguinte(fase, edicao.tamanho_chave));
    for (const confronto of atual) {
      const ordem = Number(confronto.ordem);
      const alvo = seguinte.find((item) => Number(item.ordem) === Math.ceil(ordem / 2));
      if (!alvo) continue;
      alvo.lados[(ordem - 1) % 2] = confronto.vencedor ?? null;
    }
  }

  return lista;
}
