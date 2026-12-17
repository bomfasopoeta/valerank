import {
  calcularRankingPublico,
  compararEdicoesPublicas,
  montarCampeoes,
  montarHistoricoPublico,
  montarTextoRanking,
  ultimaDataDasEdicoes
} from '../core/publico.js';
import { ehEdicaoAvulsa } from '../core/edicao.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { carregarBatalhaPublica, carregarDadosPublicos } from '../dados/publico.js';
import { navegar } from '../router.js';
import { toast } from '../ui/componentes.js';
import {
  renderizarAvisoPublico,
  renderizarBatalhaPublica,
  renderizarMcPublico
} from './batalha-publica-html.js';

let tituloAtual = null;
let nomeAtual = 'Batalha';

function temporadasParaExibir(temporadas = []) {
  return [...temporadas].sort((a, b) => (
    String(b.criado_em ?? '').localeCompare(String(a.criado_em ?? ''))
  ));
}

function escolherPeriodo({ query, temporadas = [], edicoes = [] }) {
  if (query.get('periodo') === 'anual') {
    return { periodo: 'anual', temporada: null };
  }

  const pedida = temporadas.find((temporada) => temporada.id === query.get('temporada'));
  if (pedida) return { periodo: 'temporada', temporada: pedida };

  const aberta = temporadas.find((temporada) => !temporada.encerrada_em);
  if (aberta) return { periodo: 'temporada', temporada: aberta };

  const ultima = [...edicoes]
    .filter((edicao) => !ehEdicaoAvulsa(edicao))
    .sort((a, b) => compararEdicoesPublicas(a, b, { desc: true }))
    .find(Boolean);
  const daUltima = ultima
    ? temporadas.find((temporada) => temporada.id === ultima.temporada_id)
    : null;
  if (daUltima) return { periodo: 'temporada', temporada: daUltima };

  if (temporadas.length > 0) return { periodo: 'temporada', temporada: temporadas[0] };
  return { periodo: 'anual', temporada: null };
}

function itensDoPeriodo(dados, temporadaId = null) {
  const edicoes = temporadaId
    ? dados.edicoes.filter((edicao) => edicao.temporada_id === temporadaId)
    : dados.edicoes;

  return edicoes
    .map((edicao) => dados.porEdicao.get(edicao.id))
    .filter(Boolean);
}

function ajustesDoPeriodo(dados, temporadaId = null) {
  const ajustes = Array.isArray(dados.ajustes) ? dados.ajustes : [];
  return temporadaId
    ? ajustes.filter((ajuste) => ajuste.temporada_id === temporadaId)
    : ajustes;
}

function linhasComNomes(linhas = [], nomesPorId = new Map(), cidadesPorMc = new Map()) {
  return linhas.map((linha) => ({
    ...linha,
    nome: nomesPorId.get(linha.mcId) ?? 'MC removido',
    cidade: cidadesPorMc.get(linha.mcId) ?? null
  }));
}

function periodoQuery(periodo, temporada) {
  return periodo === 'anual'
    ? 'periodo=anual'
    : `temporada=${encodeURIComponent(temporada?.id ?? '')}`;
}

function rotuloPeriodo(periodo, temporada) {
  return periodo === 'anual' ? 'ANUAL' : (temporada?.nome ?? 'Temporada');
}

async function carregarPagina(slug) {
  const batalhaResp = await carregarBatalhaPublica(slug);

  if (batalhaResp.erro?.status === 404) {
    return {
      aviso: {
        titulo: 'Batalha não encontrada',
        texto: 'Confira o endereço. A batalha pode ter sido desativada ou ainda não estar disponível no site público.'
      }
    };
  }
  if (batalhaResp.erro) return { erro: batalhaResp.erro };

  const batalha = batalhaResp.batalha;
  if (!batalha.ativa || batalha.excluida_em) {
    return {
      aviso: {
        titulo: 'Batalha indisponível',
        texto: 'Esta batalha está desativada e não mostra dados no site público.'
      }
    };
  }

  const dados = await carregarDadosPublicos(batalha.id);
  if (dados.erro) return { erro: dados.erro };

  return { batalha, dados };
}

function avisoDeErro(erro) {
  return renderizarAvisoPublico({
    titulo: 'Não foi possível abrir a batalha',
    texto: mensagemErroAuth(erro)
  });
}

function ligarCompartilhar(container, batalha) {
  const botao = container.querySelector('[data-acao="compartilhar"]');
  botao?.addEventListener('click', async () => {
    const url = window.location.href;
    const dados = {
      title: `${batalha.nome} — ValeRANK`,
      text: `Ranking da ${batalha.nome} no ValeRANK`,
      url
    };

    try {
      if (typeof navigator.share === 'function') {
        await navigator.share(dados);
        return;
      }
      await navigator.clipboard.writeText(url);
      toast('Link copiado.', 'sucesso');
    } catch (erro) {
      if (erro?.name === 'AbortError') return;
      toast('Não foi possível compartilhar. Copie o link da barra do navegador.', 'erro');
    }
  });
}

function ligarCopiarRanking(container) {
  const botao = container.querySelector('[data-acao="copiar-ranking"]');
  const texto = container.querySelector('[data-texto-ranking]');
  if (!botao || !texto) return;

  botao.addEventListener('click', async () => {
    const valor = texto.value;
    if (!valor) return;

    try {
      await navigator.clipboard.writeText(valor);
      toast('Ranking copiado.', 'sucesso');
      return;
    } catch {
      // Navegador antigo ou sem permissão: copia por um campo temporário.
    }

    const temporario = document.createElement('textarea');
    temporario.value = valor;
    temporario.setAttribute('readonly', '');
    temporario.style.position = 'fixed';
    temporario.style.opacity = '0';
    document.body.append(temporario);
    temporario.select();
    let copiou = false;
    try {
      copiou = document.execCommand('copy');
    } catch {
      copiou = false;
    }
    temporario.remove();
    toast(copiou ? 'Ranking copiado.' : 'Não foi possível copiar o ranking.', copiou ? 'sucesso' : 'erro');
  });
}

function ligarSeletorTemporada(container) {
  const select = container.querySelector('[data-seletor-temporada]');
  select?.addEventListener('change', () => {
    if (select.value) navegar(select.value);
  });
}

export const telaBatalhaPublica = {
  titulo: () => tituloAtual ?? 'Batalha — ValeRANK',
  async render({ params, query }) {
    const pagina = await carregarPagina(params.slug);
    if (pagina.aviso) {
      tituloAtual = pagina.aviso.titulo;
      return renderizarAvisoPublico(pagina.aviso);
    }
    if (pagina.erro) {
      tituloAtual = 'Batalha — ValeRANK';
      return avisoDeErro(pagina.erro);
    }

    const { batalha, dados } = pagina;
    const { temporadas, edicoes, mcs, porEdicao } = dados;
    const nomesPorId = new Map(mcs.map((mc) => [mc.id, mc.nome]));
    const cidadesPorMc = new Map(
      mcs.filter((mc) => mc.cidade).map((mc) => [mc.id, mc.cidade])
    );
    const aba = ['ranking', 'edicoes', 'campeoes', 'historico'].includes(query.get('aba'))
      ? query.get('aba')
      : 'ranking';
    const historico = aba === 'campeoes' || aba === 'historico'
      ? montarHistoricoPublico(dados.historico, nomesPorId)
      : null;

    tituloAtual = `${batalha.nome} — ValeRANK`;
    nomeAtual = batalha.nome;

    const escolha = escolherPeriodo({ query, temporadas, edicoes });
    const { periodo, temporada } = escolha;
    const queryPeriodo = periodoQuery(periodo, temporada);
    const rotulo = rotuloPeriodo(periodo, temporada);
    const itens = periodo === 'anual'
      ? edicoes.map((edicao) => porEdicao.get(edicao.id)).filter(Boolean)
      : itensDoPeriodo(dados, temporada?.id ?? null);
    const ajustes = ajustesDoPeriodo(
      dados,
      periodo === 'anual' ? null : (temporada?.id ?? null)
    );

    const avulsas = edicoes.filter((edicao) => ehEdicaoAvulsa(edicao));

    const ranking = aba === 'ranking'
      ? (() => {
        const calculado = calcularRankingPublico(itens, { ajustes });
        const linhas = linhasComNomes(calculado.linhas, nomesPorId, cidadesPorMc);
        const dataReferencia = ultimaDataDasEdicoes(itens);
        return {
          periodo,
          rotuloPeriodo: rotulo,
          linhas,
          dataReferencia,
          avulsasContam: avulsas.filter((edicao) => edicao.conta_pontos !== false).length,
          avulsasFora: avulsas.filter((edicao) => edicao.conta_pontos === false).length,
          texto: montarTextoRanking({
            batalha,
            rotuloPeriodo: rotulo,
            linhas,
            dataReferencia
          })
        };
      })()
      : null;

    const campeoes = aba === 'campeoes'
      ? montarCampeoes(
        edicoes.map((edicao) => porEdicao.get(edicao.id)).filter(Boolean),
        nomesPorId
      )
      : null;

    const parametroEdicao = query.get('edicao');
    const numeroParametro = parametroEdicao === null || parametroEdicao === ''
      ? null
      : Number(parametroEdicao);
    const edicaoSelecionada = aba === 'edicoes' && parametroEdicao !== null
      ? edicoes.find((edicao) => (
        ehEdicaoAvulsa(edicao)
          ? String(edicao.id) === parametroEdicao
          : Number.isInteger(numeroParametro) && Number(edicao.numero) === numeroParametro
      )) ?? null
      : null;

    return renderizarBatalhaPublica({
      batalha,
      slug: batalha.slug,
      temporadas: temporadasParaExibir(temporadas),
      aba,
      periodo,
      temporadaSelecionada: temporada?.id ?? null,
      ranking,
      campeoes,
      edicoes,
      porEdicao,
      edicaoSelecionada,
      edicaoPendente: parametroEdicao !== null,
      mcs,
      nomesPorId,
      historico,
      periodoQuery: queryPeriodo
    });
  },
  montar(container) {
    ligarCompartilhar(container, { nome: nomeAtual });
    ligarCopiarRanking(container);
    ligarSeletorTemporada(container);
  }
};

export const telaMcPublico = {
  titulo: () => tituloAtual ?? 'MC — ValeRANK',
  async render({ params, query }) {
    const pagina = await carregarPagina(params.slug);
    if (pagina.aviso) {
      tituloAtual = pagina.aviso.titulo;
      return renderizarAvisoPublico(pagina.aviso);
    }
    if (pagina.erro) {
      tituloAtual = 'MC — ValeRANK';
      return avisoDeErro(pagina.erro);
    }

    const { batalha, dados } = pagina;
    const { temporadas, edicoes, mcs, porEdicao } = dados;
    const mc = mcs.find((item) => item.id === params.mcId);
    if (!mc) {
      tituloAtual = 'MC não encontrado';
      return renderizarAvisoPublico({
        titulo: 'MC não encontrado',
        texto: 'Este MC não participa desta batalha ou o link está incorreto.'
      });
    }

    const nomesPorId = new Map(mcs.map((item) => [item.id, item.nome]));
    const cidadesPorMc = new Map(
      mcs.filter((item) => item.cidade).map((item) => [item.id, item.cidade])
    );
    const escolha = escolherPeriodo({ query, temporadas, edicoes });
    const { periodo, temporada } = escolha;
    const queryPeriodo = periodoQuery(periodo, temporada);
    const rotulo = rotuloPeriodo(periodo, temporada);
    const itens = periodo === 'anual'
      ? edicoes.map((edicao) => porEdicao.get(edicao.id)).filter(Boolean)
      : itensDoPeriodo(dados, temporada?.id ?? null);
    const ajustes = ajustesDoPeriodo(
      dados,
      periodo === 'anual' ? null : (temporada?.id ?? null)
    );

    const calculado = calcularRankingPublico(itens, { ajustes });
    const linha = linhasComNomes(calculado.linhas, nomesPorId, cidadesPorMc)
      .find((item) => item.mcId === mc.id) ?? null;

    tituloAtual = `${mc.nome} — ${batalha.nome} — ValeRANK`;

    return renderizarMcPublico({
      batalha,
      slug: batalha.slug,
      mc,
      linha,
      rotuloPeriodo: rotulo,
      periodoQuery: queryPeriodo,
      temporadas: temporadasParaExibir(temporadas),
      periodo,
      temporadaSelecionada: temporada?.id ?? null
    });
  },
  montar(container) {
    ligarSeletorTemporada(container);
  }
};
