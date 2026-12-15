import { analisarTexto, interpretarBloco, separarNomes } from '../core/importador.js';
import { normalizarTextoMc } from '../core/mc.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
import {
  desfazerImportacao,
  importarHistorico,
  listarImportacoesDaBatalha
} from '../dados/importador.js';
import { listarMcsDaBatalha } from '../dados/mc.js';
import { obterEstado } from '../estado.js';
import { recarregarRota } from '../router.js';
import { supabase } from '../supabase.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import {
  gruposDoBloco,
  renderizarPaginaImportar,
  renderizarRevisao
} from './batalha-importar-html.js';

const TIPOS_IMPORTAVEIS = ['titulos', 'anual', 'temporada'];

let contextoPagina = {
  batalhaId: null,
  mcs: [],
  temporadas: [],
  podeImportar: false
};

function telaErro(erro) {
  return `
    <div class="secao batalha">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível abrir o importador</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <a class="botao botao--fantasma" href="#/painel">Voltar ao painel</a>
        </div>
      </div>
    </div>
  `;
}

function numeroOuNulo(valor) {
  if (valor === '' || valor === null || valor === undefined) return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

function indiceDaColuna(elemento) {
  const pai = elemento?.parentElement;
  if (!pai) return -1;
  return [...pai.children].indexOf(elemento);
}

export const telaBatalhaImportar = {
  titulo: 'Importar histórico — ValeRANK',
  async render({ params }) {
    const [resultado, listaMcs, importacoesResp, temporadasResp, equipe] = await Promise.all([
      carregarBatalhaComStatus(params.id),
      listarMcsDaBatalha(params.id),
      listarImportacoesDaBatalha(params.id),
      supabase
        .from('temporadas')
        .select('id, nome, encerrada_em, criado_em')
        .eq('batalha_id', params.id)
        .order('criado_em', { ascending: false }),
      supabase.rpc('equipe_batalha', { p_batalha_id: params.id })
    ]);

    if (resultado.erro) return telaErro(resultado.erro);

    const { perfil } = obterEstado();
    const membro = (equipe.data ?? []).find((item) => item.usuario_id === perfil?.id);
    const podeImportar = resultado.batalha.responsavel_id === perfil?.id
      || membro?.papel === 'responsavel'
      || membro?.papel === 'coorganizador';

    const avisos = [];
    let mcs = [];
    let importacoes = [];
    let temporadas = [];

    if (listaMcs.error) {
      if (listaMcs.error.code === 'PGRST202') {
        avisos.push('A lista de MCs ainda não está ativa no banco. Rode sql/12_aba_mcs.sql no SQL Editor.');
      } else {
        console.error('[ValeRANK] Falha ao carregar os MCs da batalha.', listaMcs.error);
        avisos.push(mensagemErroAuth(listaMcs.error));
      }
    } else {
      mcs = listaMcs.data ?? [];
    }

    if (importacoesResp.error) {
      if (importacoesResp.error.code === 'PGRST202') {
        avisos.push('O importador ainda não está ativo no banco. Rode sql/14_importacoes_historico.sql no SQL Editor.');
      } else {
        console.error('[ValeRANK] Falha ao carregar as importações.', importacoesResp.error);
        avisos.push(mensagemErroAuth(importacoesResp.error));
      }
    } else {
      importacoes = importacoesResp.data ?? [];
    }

    if (temporadasResp.error) {
      console.error('[ValeRANK] Falha ao carregar as temporadas.', temporadasResp.error);
      avisos.push(mensagemErroAuth(temporadasResp.error));
    } else {
      temporadas = temporadasResp.data ?? [];
    }

    contextoPagina = {
      batalhaId: resultado.batalha.id,
      mcs,
      temporadas,
      podeImportar
    };

    return renderizarPaginaImportar({
      batalha: resultado.batalha,
      importacoes,
      avisos,
      podeImportar
    });
  },

  montar(container) {
    const raiz = container.querySelector('[data-importar]');
    if (!raiz) return;

    const textarea = raiz.querySelector('[data-texto-importacao]');
    const alvoRevisao = raiz.querySelector('[data-revisao]');
    const { batalhaId, mcs, temporadas, podeImportar } = contextoPagina;

    let blocos = [];
    let avisos = [];
    let texto = '';
    let ocupado = false;

    const prepararBloco = (bloco) => {
      if (!TIPOS_IMPORTAVEIS.includes(bloco.tipo)) {
        bloco.importar = false;
      } else if (bloco.importar === undefined) {
        bloco.importar = true;
      }

      if (bloco.tipo === 'titulos') {
        bloco.ano = bloco.ano ?? bloco.dados?.anos?.[0]?.ano ?? null;
        bloco.temporadaId = bloco.temporadaId ?? '';
        for (const item of bloco.dados?.itens ?? []) {
          item.campeoes = Array.isArray(item.campeoes) ? item.campeoes : [];
          item.especial = Boolean(item.especial);
          item.cancelada = Boolean(item.cancelada);
          item.semResultado = Boolean(item.semResultado);
        }
      }

      if (bloco.tipo === 'anual' || bloco.tipo === 'temporada') {
        for (const grupo of gruposDoBloco(bloco)) {
          for (const lista of grupo.listas ?? []) {
            lista.metrica = lista.metrica ?? 'pontos';
            lista.completa = Boolean(lista.completa);
            for (const item of lista.itens ?? []) {
              item.posicaoDerivada = Boolean(item.posicaoDerivada);
            }
          }
        }
      }
    };

    const desenharRevisao = () => {
      if (!alvoRevisao) return;
      alvoRevisao.innerHTML = renderizarRevisao({
        blocos,
        mcs,
        temporadas,
        avisos
      });
    };

    const blocoDoAlvo = (alvo) => {
      const artigo = alvo?.closest?.('[data-bloco]');
      if (!artigo) return null;
      const indice = Number(artigo.dataset.indice);
      return Number.isInteger(indice) ? blocos[indice] ?? null : null;
    };

    const grupoDoAlvo = (alvo, bloco) => {
      const elemento = alvo?.closest?.('[data-ranking-grupo]');
      const artigo = alvo?.closest?.('[data-bloco]');
      if (!elemento || !artigo) return null;
      const grupos = gruposDoBloco(bloco);
      const indice = [...artigo.querySelectorAll('[data-ranking-grupo]')].indexOf(elemento);
      return grupos[indice] ?? null;
    };

    const listaDoAlvo = (alvo, bloco) => {
      const elemento = alvo?.closest?.('[data-ranking-lista]');
      const grupoElemento = alvo?.closest?.('[data-ranking-grupo]');
      const grupo = grupoDoAlvo(alvo, bloco);
      if (!elemento || !grupoElemento || !grupo) return null;
      const indice = [...grupoElemento.querySelectorAll('[data-ranking-lista]')].indexOf(elemento);
      return grupo.listas?.[indice] ?? null;
    };

    const itemRankingDoAlvo = (alvo, bloco) => {
      const linha = alvo?.closest?.('[data-ranking-item]');
      const lista = listaDoAlvo(alvo, bloco);
      if (!linha || !lista) return null;
      return lista.itens?.[indiceDaColuna(linha)] ?? null;
    };

    const itemTituloDoAlvo = (alvo, bloco) => {
      const linha = alvo?.closest?.('[data-titulo-item]');
      if (!linha) return null;
      return bloco.dados?.itens?.[indiceDaColuna(linha)] ?? null;
    };

    const analisar = () => {
      const valor = textarea?.value ?? '';
      if (!valor.trim()) {
        toast('Cole o texto do histórico primeiro.', 'erro');
        return;
      }

      const resultado = analisarTexto(valor);
      texto = valor;
      blocos = resultado.blocos.map((bloco) => ({ ...bloco }));
      for (const bloco of blocos) prepararBloco(bloco);
      // Cada bloco mostra os próprios avisos. A lista do topo fica só com os
      // avisos que não pertencem a nenhum bloco, para não repetir tudo.
      const avisosDosBlocos = new Set(
        blocos.flatMap((bloco) => bloco.dados?.avisos ?? [])
      );
      avisos = (resultado.avisos ?? []).filter((aviso) => !avisosDosBlocos.has(aviso));
      desenharRevisao();

      if (blocos.length === 0) {
        toast('Nenhum bloco reconhecido. Confira o texto colado.', 'erro');
      } else {
        alvoRevisao?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      }
    };

    const limpar = () => {
      if (textarea) textarea.value = '';
      blocos = [];
      avisos = [];
      texto = '';
      if (alvoRevisao) alvoRevisao.innerHTML = '';
      textarea?.focus();
    };

    const aoEditar = (evento) => {
      const alvo = evento.target;
      if (!alvo?.matches?.('input, select')) return;

      const bloco = blocoDoAlvo(alvo);
      if (!bloco) return;

      if (alvo.matches('[data-tipo-bloco]')) {
        const novoTipo = alvo.value;
        if (novoTipo === bloco.tipo) return;

        bloco.tipo = novoTipo;
        bloco.dados = interpretarBloco(bloco.textoOriginal, novoTipo, {
          ano: bloco.ano,
          titulo: bloco.titulo
        });
        bloco.importar = TIPOS_IMPORTAVEIS.includes(novoTipo);
        prepararBloco(bloco);
        desenharRevisao();
        return;
      }

      if (alvo.matches('[data-importar-bloco]')) {
        bloco.importar = alvo.checked;
        desenharRevisao();
        return;
      }

      if (alvo.matches('[data-campo-bloco]')) {
        if (alvo.dataset.campoBloco === 'ano') {
          bloco.ano = numeroOuNulo(alvo.value);
        } else if (alvo.dataset.campoBloco === 'temporada') {
          bloco.temporadaId = alvo.value;
        }
        return;
      }

      if (alvo.matches('[data-campo-grupo]')) {
        const grupo = grupoDoAlvo(alvo, bloco);
        if (!grupo) return;

        switch (alvo.dataset.campoGrupo) {
          case 'ano':
            grupo.ano = numeroOuNulo(alvo.value);
            break;
          case 'rotulo':
            grupo.rotulo = alvo.value.trim() || (bloco.tipo === 'anual' ? 'Anual' : 'Temporada');
            break;
          case 'inicio':
            grupo.metadados = { ...(grupo.metadados ?? {}), inicioData: alvo.value || null };
            break;
          case 'fim':
            grupo.metadados = { ...(grupo.metadados ?? {}), finalizacaoData: alvo.value || null };
            break;
          case 'encerrada':
            grupo.encerrada = alvo.value === '' ? null : alvo.value === 'true';
            break;
          case 'temporada':
            grupo.temporadaId = alvo.value;
            break;
          case 'criar_temporada':
            grupo.criarTemporada = alvo.checked;
            break;
          default:
            break;
        }
        return;
      }

      if (alvo.matches('[data-campo-lista]')) {
        const lista = listaDoAlvo(alvo, bloco);
        if (!lista) return;
        if (alvo.dataset.campoLista === 'metrica') lista.metrica = alvo.value;
        if (alvo.dataset.campoLista === 'completa') lista.completa = alvo.checked;
        return;
      }

      if (alvo.matches('[data-campo-item]')) {
        if (bloco.tipo === 'titulos') {
          const item = itemTituloDoAlvo(alvo, bloco);
          if (!item) return;

          switch (alvo.dataset.campoItem) {
            case 'numero':
              item.numero = numeroOuNulo(alvo.value);
              break;
            case 'nomeEvento':
              item.nomeEvento = alvo.value.trim() || null;
              break;
            case 'campeoes':
              item.campeoes = separarNomes(alvo.value);
              break;
            case 'etiqueta':
              item.etiqueta = alvo.value.trim() || null;
              break;
            case 'especial':
              item.especial = alvo.checked;
              break;
            case 'cancelada':
              item.cancelada = alvo.checked;
              break;
            default:
              break;
          }
          return;
        }

        const item = itemRankingDoAlvo(alvo, bloco);
        if (!item) return;

        switch (alvo.dataset.campoItem) {
          case 'posicao':
            item.posicao = numeroOuNulo(alvo.value);
            break;
          case 'nome':
            item.nome = alvo.value.trim();
            break;
          case 'valor':
            item.valor = numeroOuNulo(alvo.value);
            break;
          case 'posicao_derivada':
            item.posicaoDerivada = alvo.checked;
            break;
          default:
            break;
        }
      }
    };

    const montarDados = () => {
      const mapa = new Map();
      for (const select of alvoRevisao?.querySelectorAll('[data-nome-mapa]') ?? []) {
        mapa.set(select.dataset.nomeChave, select.value || null);
      }

      const mcDe = (nome) => mapa.get(normalizarTextoMc(nome)) ?? null;
      const blocosEnvio = [];

      for (const bloco of blocos) {
        if (!bloco.importar || !TIPOS_IMPORTAVEIS.includes(bloco.tipo)) continue;

        if (bloco.tipo === 'titulos') {
          const itens = (bloco.dados?.itens ?? [])
            .map((item) => {
              const campeoes = (item.campeoes ?? []).filter(Boolean);
              const nomeEvento = String(item.nomeEvento ?? '').trim();
              const numero = item.numero ?? null;

              return {
                tipo: numero ? 'edicao' : (nomeEvento ? 'evento' : 'edicao'),
                numero,
                ano: null,
                data: item.data ?? null,
                temporada_id: bloco.temporadaId || null,
                nomeEvento: nomeEvento || null,
                etiqueta: String(item.etiqueta ?? '').trim() || null,
                especial: Boolean(item.especial),
                cancelada: Boolean(item.cancelada),
                semResultado: Boolean(item.semResultado)
                  || (campeoes.length === 0 && !item.cancelada),
                campeoes: campeoes.map((nome) => ({
                  nome,
                  mc_id: mcDe(nome)
                }))
              };
            })
            .filter((item) => item.numero || item.nomeEvento || item.campeoes.length > 0);

          if (itens.length > 0) {
            blocosEnvio.push({
              tipo: 'titulos',
              ano: Number(bloco.ano),
              itens
            });
          }
          continue;
        }

        for (const grupo of gruposDoBloco(bloco)) {
          const listas = (grupo.listas ?? [])
            .map((lista, indice) => ({
              metrica: lista.metrica,
              completa: Boolean(lista.completa),
              ordem: indice + 1,
              itens: (lista.itens ?? [])
                .filter((item) => String(item.nome ?? '').trim())
                .map((item, ordem) => ({
                  posicao: item.posicao ?? null,
                  posicao_derivada: Boolean(item.posicaoDerivada),
                  nome: String(item.nome).trim(),
                  valor: item.valor ?? null,
                  mc_id: mcDe(item.nome),
                  ordem: ordem + 1
                }))
            }))
            .filter((lista) => lista.itens.length > 0);

          if (listas.length === 0) continue;

          blocosEnvio.push({
            tipo: bloco.tipo,
            ranking: {
              escopo: bloco.tipo,
              ano: Number(grupo.ano ?? bloco.ano),
              rotulo: String(grupo.rotulo ?? '').trim()
                || (bloco.tipo === 'anual' ? 'Anual' : 'Temporada'),
              temporada_id: grupo.temporadaId || null,
              ordem: grupo.ordem ?? null,
              inicio: grupo.metadados?.inicioData ?? null,
              fim: grupo.metadados?.finalizacaoData ?? null,
              encerrada: grupo.encerrada ?? null,
              criar_temporada: Boolean(grupo.criarTemporada),
              listas
            }
          });
        }
      }

      return {
        texto_original: texto,
        confirmar_repetida: false,
        blocos: blocosEnvio
      };
    };

    const validarDados = (dados) => {
      if (!dados.blocos.length) {
        return 'Marque pelo menos um bloco com dados para importar.';
      }

      for (const bloco of dados.blocos) {
        if (bloco.tipo === 'titulos') {
          if (!Number.isInteger(bloco.ano) || bloco.ano < 1900 || bloco.ano > 2100) {
            return 'Informe o ano do histórico de títulos (1900 a 2100).';
          }
          continue;
        }

        const ranking = bloco.ranking;
        if (!Number.isInteger(ranking.ano) || ranking.ano < 1900 || ranking.ano > 2100) {
          return 'Informe o ano de cada ranking (1900 a 2100).';
        }
        if (!ranking.rotulo) {
          return 'Informe o rótulo de cada ranking.';
        }
        if (ranking.criar_temporada && ranking.encerrada !== true) {
          return 'Para criar uma temporada, confirme que ela está encerrada.';
        }
      }

      return null;
    };

    const importarSelecionados = async (botao) => {
      if (ocupado) return;
      if (!podeImportar) {
        toast('Só o responsável e os co-organizadores podem importar.', 'erro');
        return;
      }

      const dados = montarDados();
      const problema = validarDados(dados);
      if (problema) {
        toast(problema, 'erro');
        return;
      }

      const confirmado = await confirmar({
        titulo: 'Importar o histórico?',
        texto: `${dados.blocos.length} bloco(s) serão gravados como histórico. Isso não soma pontos no ranking calculado e pode ser desfeito depois.`,
        rotuloConfirmar: 'Importar',
        perigoso: false
      });
      if (!confirmado) return;

      ocupado = true;
      const textoBotao = botao.textContent;
      botao.disabled = true;
      botao.textContent = 'Importando...';

      const restaurar = () => {
        ocupado = false;
        botao.disabled = false;
        botao.textContent = textoBotao;
      };

      try {
        let resposta = await importarHistorico(batalhaId, dados);

        if (resposta.error && /já foi importado/i.test(resposta.error.message ?? '')) {
          const repetir = await confirmar({
            titulo: 'Este texto já foi importado',
            texto: 'O mesmo texto já está no histórico desta batalha. Importar de novo cria outra versão ativa. Deseja continuar?',
            rotuloConfirmar: 'Importar de novo',
            perigoso: true
          });

          if (!repetir) {
            restaurar();
            return;
          }

          resposta = await importarHistorico(batalhaId, {
            ...dados,
            confirmar_repetida: true
          });
        }

        if (resposta.error) throw resposta.error;

        const resumo = resposta.data ?? {};
        toast(
          `Histórico importado: ${Number(resumo.titulos) || 0} título(s), `
          + `${Number(resumo.rankings) || 0} ranking(s), `
          + `${Number(resumo.itens) || 0} item(ns).`,
          'sucesso'
        );
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao importar o histórico.', erro);
        const mensagem = erro?.code === 'PGRST202'
          ? 'O importador ainda não está ativo no banco. Rode sql/14_importacoes_historico.sql no SQL Editor.'
          : mensagemErroAuth(erro);
        toast(mensagem, 'erro');
        restaurar();
      }
    };

    const desfazer = async (botao) => {
      if (ocupado) return;
      if (!podeImportar) {
        toast('Só o responsável e os co-organizadores podem desfazer.', 'erro');
        return;
      }

      const id = botao.dataset.importacaoId;
      if (!id) return;

      const confirmado = await confirmar({
        titulo: 'Desfazer esta importação?',
        texto: 'O que esta importação gravou deixa de aparecer. Uma versão anterior da mesma lista é reativada quando existir. O texto original continua guardado.',
        rotuloConfirmar: 'Desfazer importação',
        perigoso: true
      });
      if (!confirmado) return;

      botao.disabled = true;

      try {
        const { data, error } = await desfazerImportacao(id);
        if (error) throw error;

        toast(
          data?.ja_desfeita
            ? 'Esta importação já estava desfeita.'
            : 'Importação desfeita.',
          data?.ja_desfeita ? 'info' : 'sucesso'
        );
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao desfazer a importação.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        botao.disabled = false;
      }
    };

    raiz.addEventListener('click', async (evento) => {
      const botao = evento.target.closest('[data-acao]');
      if (!botao) return;

      const acao = botao.dataset.acao;

      if (acao === 'analisar') {
        analisar();
        return;
      }
      if (acao === 'limpar') {
        limpar();
        return;
      }
      if (acao === 'desfazer-importacao') {
        await desfazer(botao);
        return;
      }
      if (acao === 'importar-selecionados') {
        await importarSelecionados(botao);
        return;
      }

      const bloco = blocoDoAlvo(botao);
      if (!bloco) return;

      if (acao === 'adicionar-titulo') {
        bloco.dados.itens.push({
          tipo: 'edicao',
          numero: null,
          ano: bloco.ano,
          campeoes: [],
          textoCampeoes: '',
          etiqueta: null,
          cancelada: false,
          semResultado: false,
          especial: false
        });
        desenharRevisao();
        return;
      }

      if (acao === 'remover-linha') {
        const item = itemTituloDoAlvo(botao, bloco);
        const indice = bloco.dados?.itens?.indexOf(item) ?? -1;
        if (indice >= 0) bloco.dados.itens.splice(indice, 1);
        desenharRevisao();
        return;
      }

      if (acao === 'adicionar-lista') {
        const grupo = grupoDoAlvo(botao, bloco);
        if (!grupo) return;
        grupo.listas = Array.isArray(grupo.listas) ? grupo.listas : [];
        grupo.listas.push({ metrica: 'pontos', completa: true, itens: [] });
        desenharRevisao();
        return;
      }

      if (acao === 'remover-lista') {
        const grupo = grupoDoAlvo(botao, bloco);
        const lista = listaDoAlvo(botao, bloco);
        if (!grupo || !lista) return;
        const indice = grupo.listas.indexOf(lista);
        if (indice >= 0) grupo.listas.splice(indice, 1);
        desenharRevisao();
        return;
      }

      if (acao === 'adicionar-item') {
        const lista = listaDoAlvo(botao, bloco);
        if (!lista) return;
        lista.itens = Array.isArray(lista.itens) ? lista.itens : [];
        lista.itens.push({ posicao: null, posicaoDerivada: false, nome: '', valor: null });
        desenharRevisao();
        return;
      }

      if (acao === 'remover-item') {
        const lista = listaDoAlvo(botao, bloco);
        const item = itemRankingDoAlvo(botao, bloco);
        if (!lista || !item) return;
        const indice = lista.itens.indexOf(item);
        if (indice >= 0) lista.itens.splice(indice, 1);
        desenharRevisao();
      }
    });

    raiz.addEventListener('input', aoEditar);
    raiz.addEventListener('change', aoEditar);
  }
};
