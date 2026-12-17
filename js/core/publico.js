// Funções puras das páginas públicas: busca, ranking agregado, campeões e
// o texto do "Copiar ranking". Sem DOM e sem rede, para testar no Node.
import { efeitoDoAjuste } from './ajustes.js';
import { ehEdicaoAvulsa, montarEntradaPontuacao, rotuloEdicao } from './edicao.js';
import { formatarDataSimples, normalizarBusca } from './formato.js';
import { CRITERIOS_RANKING, ordenarRanking } from './ranking.js';

/**
 * Filtra as batalhas que podem aparecer na busca pública.
 * A busca olha só nome e cidade (decisão 15) e ignora acentos e caixa.
 * Batalhas de demonstração não aparecem na busca (decisão 19).
 */
export function filtrarBatalhasPublicas(batalhas = [], termo = '') {
  const lista = (Array.isArray(batalhas) ? batalhas : []).filter((batalha) => (
    batalha && !batalha.demo
  ));
  const busca = normalizarBusca(termo);
  if (!busca) return lista;

  return lista.filter((batalha) => (
    normalizarBusca(`${batalha.nome ?? ''} ${batalha.cidade ?? ''}`).includes(busca)
  ));
}

export function anoDaEdicao(edicao = {}) {
  const ano = String(edicao?.data ?? '').slice(0, 4);
  return /^\d{4}$/.test(ano) ? ano : 'Sem ano';
}

/**
 * Ordena edições públicas de forma estável, inclusive com avulsas (sem número).
 * Normais continuam ordenadas pelo número; empate ou avulsa caem em data/rótulo.
 */
export function compararEdicoesPublicas(a = {}, b = {}, { desc = false } = {}) {
  const numA = a?.numero == null ? null : Number(a.numero);
  const numB = b?.numero == null ? null : Number(b.numero);
  let cmp;

  if (numA !== null && numB !== null && numA !== numB) {
    cmp = numA - numB;
  } else {
    const dataA = String(a?.data ?? '');
    const dataB = String(b?.data ?? '');
    if (dataA !== dataB) cmp = dataA.localeCompare(dataB);
    else if (numA !== null && numB === null) cmp = -1;
    else if (numA === null && numB !== null) cmp = 1;
    else cmp = String(rotuloEdicao(a)).localeCompare(String(rotuloEdicao(b)), 'pt-BR')
      || String(a?.id ?? '').localeCompare(String(b?.id ?? ''));
  }

  return desc ? -cmp : cmp;
}

/**
 * Agrega o ranking de uma temporada ou do anual a partir das edições
 * publicadas e dos ajustes manuais. Cada item de `itens` é
 * `{ edicao, lados, confrontos }`. Os ajustes chegam em `opcoes.ajustes` já
 * filtrados pelo período escolhido, com `temporada_id`, `mc_id`, `tipo` e
 * `valor` (sem motivo nem autor: o público nunca recebe esses campos).
 *
 * O anual soma todas as edições do sistema; o histórico importado não entra
 * (decisão 21). Edição "somente registro" não soma pontos, mas mantém
 * twolalas, títulos, vices e participações (decisão 22). O ajuste não altera
 * twolalas, títulos, vices nem participações e pode fazer um MC aparecer no
 * ranking mesmo sem edição no período.
 */
export function calcularRankingPublico(itens = [], opcoes = {}) {
  const lista = (Array.isArray(itens) ? itens : [])
    .filter((item) => item?.edicao)
    // Avulsa desmarcada ("fora do ranking") não entra em nenhum ranking.
    .filter((item) => !(ehEdicaoAvulsa(item.edicao) && item.edicao.conta_pontos === false))
    .sort((a, b) => compararEdicoesPublicas(a.edicao, b.edicao));
  const ajustes = Array.isArray(opcoes?.ajustes) ? opcoes.ajustes : [];

  const porMc = new Map();
  let criterios = null;

  const obterLinha = (mcId) => {
    let atual = porMc.get(mcId);
    if (!atual) {
      atual = {
        mcId,
        pontos: 0,
        twolalas: 0,
        titulos: 0,
        vices: 0,
        participacoes: 0,
        edicoes: [],
        ajustes: []
      };
      porMc.set(mcId, atual);
    }
    return atual;
  };

  for (const item of lista) {
    const resultado = montarEntradaPontuacao({
      edicao: item.edicao,
      lados: item.lados,
      confrontos: item.confrontos
    });

    for (const campanha of resultado.mcs) {
      const atual = obterLinha(campanha.mcId);

      atual.pontos += campanha.pontos;
      atual.twolalas += campanha.twolalas;
      atual.titulos += campanha.titulos;
      atual.vices += campanha.vices;
      atual.participacoes += campanha.participacoes;
      atual.edicoes.push({
        edicaoId: item.edicao.id,
        numero: item.edicao.numero,
        avulsa: ehEdicaoAvulsa(item.edicao),
        rotulo: item.edicao.rotulo ?? null,
        rotuloEdicao: rotuloEdicao(item.edicao),
        data: item.edicao.data,
        contaPontos: item.edicao.conta_pontos !== false,
        pontos: campanha.pontos,
        pontosFase: campanha.pontosFase,
        pontosTwolala: campanha.pontosTwolala,
        bonus: campanha.bonus,
        twolalas: campanha.twolalas,
        titulos: campanha.titulos,
        vices: campanha.vices,
        faseParou: campanha.faseParou
      });
    }

    const desempate = item.edicao?.regras_snapshot?.desempate;
    if (Array.isArray(desempate) && desempate.length > 0) {
      criterios = desempate;
    }
  }

  for (const ajuste of ajustes) {
    const mcId = ajuste?.mc_id ?? ajuste?.mcId ?? null;
    if (!mcId) continue;

    const efeito = efeitoDoAjuste(ajuste);
    if (!efeito) continue;

    const atual = obterLinha(mcId);
    atual.pontos += efeito;
    atual.ajustes.push({
      id: ajuste.id ?? null,
      temporadaId: ajuste.temporada_id ?? ajuste.temporadaId ?? null,
      tipo: ajuste.tipo,
      valor: Number(ajuste.valor),
      efeito
    });
  }

  const criteriosFinais = criterios ?? CRITERIOS_RANKING;
  return {
    criterios: criteriosFinais,
    linhas: ordenarRanking([...porMc.values()], criteriosFinais)
  };
}

/**
 * Nome do MC pelo mapa de ids. Aceita Map ou objeto simples.
 */
export function nomeDoMc(nomesPorId, mcId) {
  if (nomesPorId instanceof Map) return nomesPorId.get(mcId) ?? null;
  return nomesPorId?.[mcId] ?? null;
}

/**
 * MCs do lado vencedor da final, com ids e nomes.
 */
export function vencedoresDaEdicao({ confrontos = [], lados = [] } = {}) {
  const final = (Array.isArray(confrontos) ? confrontos : [])
    .find((confronto) => confronto?.fase === 'final');
  const lado = (Array.isArray(lados) ? lados : [])
    .find((item) => item?.id === final?.vencedor) ?? null;

  return {
    ladoId: lado?.id ?? null,
    mcIds: [...(lado?.integrantes ?? [])]
  };
}

/**
 * Agrupa os campeões das edições do sistema por ano e conta os títulos.
 * O histórico importado entra na etapa 8 e não é considerado aqui.
 */
export function montarCampeoes(itens = [], nomesPorId = new Map()) {
  const anos = new Map();
  const totais = new Map();

  for (const item of Array.isArray(itens) ? itens : []) {
    if (!item?.edicao) continue;
    const { mcIds } = vencedoresDaEdicao(item);
    if (mcIds.length === 0) continue;

    const ano = anoDaEdicao(item.edicao);
    if (!anos.has(ano)) anos.set(ano, []);
    anos.get(ano).push({
      ...item.edicao,
      rotuloEdicao: rotuloEdicao(item.edicao),
      campeoes: mcIds.map((mcId) => nomeDoMc(nomesPorId, mcId) ?? 'MC removido')
    });

    for (const mcId of mcIds) {
      const atual = totais.get(mcId) ?? {
        mcId,
        nome: nomeDoMc(nomesPorId, mcId) ?? 'MC removido',
        titulos: 0
      };
      atual.titulos += 1;
      totais.set(mcId, atual);
    }
  }

  return {
    anos: [...anos.entries()]
      .map(([ano, edicoes]) => ({
        ano,
        edicoes: edicoes.sort((a, b) => compararEdicoesPublicas(a, b, { desc: true }))
      }))
      .sort((a, b) => String(b.ano).localeCompare(String(a.ano), 'pt-BR')),
    totais: [...totais.values()].sort((a, b) => (
      b.titulos - a.titulos || a.nome.localeCompare(b.nome, 'pt-BR')
    ))
  };
}

/**
 * Organiza o histórico importado para as abas públicas. O nome atual do MC
 * (quando `mc_id` existe) tem prioridade sobre o texto gravado na importação,
 * para acompanhar renomeações e uniões. Nada aqui entra no ranking calculado
 * nem na contagem de títulos do sistema: é só registro.
 */
export function montarHistoricoPublico(historico = {}, nomesPorId = new Map()) {
  const nomeDoHistorico = (item) => {
    if (item?.mc_id && nomesPorId.has(item.mc_id)) return nomesPorId.get(item.mc_id);
    return String(item?.nome ?? '').trim() || 'MC removido';
  };

  const rankings = (Array.isArray(historico?.rankings) ? historico.rankings : [])
    .map((ranking) => ({
      ...ranking,
      listas: (Array.isArray(ranking.listas) ? ranking.listas : []).map((lista) => ({
        ...lista,
        itens: (Array.isArray(lista.itens) ? lista.itens : []).map((item) => ({
          ...item,
          nome: nomeDoHistorico(item)
        }))
      }))
    }));

  const titulos = (Array.isArray(historico?.titulos) ? historico.titulos : [])
    .map((titulo) => ({
      ...titulo,
      campeoes: (Array.isArray(titulo.mcs) ? titulo.mcs : [])
        .map((mc) => nomeDoHistorico(mc))
    }))
    .sort((a, b) => {
      const numeroA = Number.isInteger(a.numero) ? a.numero : null;
      const numeroB = Number.isInteger(b.numero) ? b.numero : null;
      if (numeroA !== null && numeroB !== null) {
        return numeroA - numeroB || (Number(a.ordem) || 0) - (Number(b.ordem) || 0);
      }
      if (numeroA !== null) return -1;
      if (numeroB !== null) return 1;
      return String(a.data ?? '').localeCompare(String(b.data ?? ''))
        || (Number(a.ordem) || 0) - (Number(b.ordem) || 0);
    });

  const anos = new Map();
  const grupoDoAno = (ano) => {
    const chave = String(ano ?? 'Sem ano');
    if (!anos.has(chave)) anos.set(chave, { ano: chave, rankings: [], titulos: [] });
    return anos.get(chave);
  };

  for (const ranking of rankings) {
    grupoDoAno(ranking.ano).rankings.push(ranking);
  }
  for (const titulo of titulos) {
    grupoDoAno(titulo.ano).titulos.push(titulo);
  }

  const listaAnos = [...anos.values()].sort((a, b) => {
    const numeroA = Number(a.ano);
    const numeroB = Number(b.ano);
    if (Number.isFinite(numeroA) && Number.isFinite(numeroB)) return numeroB - numeroA;
    if (Number.isFinite(numeroA)) return -1;
    if (Number.isFinite(numeroB)) return 1;
    return String(a.ano).localeCompare(String(b.ano), 'pt-BR');
  });

  return { rankings, titulos, anos: listaAnos };
}

/**
 * Última data (AAAA-MM-DD) entre as edições, para o cabeçalho do ranking.
 */
export function ultimaDataDasEdicoes(itens = []) {
  let maior = null;
  for (const item of Array.isArray(itens) ? itens : []) {
    const data = item?.edicao?.data;
    if (data && (!maior || String(data) > String(maior))) maior = data;
  }
  return maior;
}

function pluralTwolala(quantidade) {
  return `${quantidade} twolala${quantidade === 1 ? '' : 's'}`;
}

/**
 * Texto do botão "Copiar ranking", no formato aprovado na dúvida 14:
 * cabeçalho, data e uma linha por MC (posição, nome, pontos e twolalas).
 */
export function montarTextoRanking({
  batalha = {},
  rotuloPeriodo = 'ANUAL',
  linhas = [],
  dataReferencia = null
} = {}) {
  const nomeBatalha = String(batalha?.nome ?? 'Batalha').trim() || 'Batalha';
  const linhasTexto = (Array.isArray(linhas) ? linhas : []).map((linha) => (
    `${Number(linha.posicao) || 0}º ${linha.nome ?? 'MC'} — `
    + `${Number(linha.pontos) || 0} pts — ${pluralTwolala(Number(linha.twolalas) || 0)}`
  ));

  return [
    `RANKING — ${nomeBatalha} — ${rotuloPeriodo}`,
    dataReferencia ? formatarDataSimples(dataReferencia) : null,
    ...linhasTexto
  ].filter(Boolean).join('\n');
}
