import {
  anotarEstrutura,
  ehEdicaoAvulsa,
  limitesLadosChave,
  montarEntradaPontuacao,
  montarEstruturaChave,
  montarSnapshotRegras,
  pendenciasSnapshot,
  resultadoDoConfronto,
  resumoPublicacao,
  rotuloEdicao,
  rotuloFase,
  sincronizarVencedores,
  sugerirNumeroEdicao,
  validarEdicao,
  validarLadosRepetidos,
  validarParticipantes,
  validarRepescagem,
  validarSorteioDasFases,
  validarTotalDeMcs,
  validarVencedoresDaPreFase
} from '../core/edicao.js';
import { normalizarTexto } from '../core/batalhas.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
import {
  carregarContextoRegras,
  carregarEdicao,
  carregarEdicoes,
  carregarMcS,
  excluirEdicao,
  publicarEdicao,
  salvarEdicao,
  salvarMc
} from '../dados/edicao.js';
import {
  buscarMcsCadastrados,
  carregarCidadesMcs,
  vincularMcNaBatalha
} from '../dados/mc.js';
import { navegar, recarregarRota } from '../router.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import {
  aplicarErros,
  definirCarregando,
  limparErroGeral,
  limparErros,
  mostrarErroGeral
} from '../ui/formulario.js';
import { renderizarEdicao, textoLimites } from './batalha-edicao-html.js';
import { ligarSorteioFases } from './batalha-edicao-chave-html.js';

const CHAVE_NOVA = 'valerank:edicao-nova';

// Dados da tela atual, usados pelos manipuladores de evento.
let atual = null;

function telaErro(erro, id) {
  return `
    <div class="secao edicao">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível abrir a edição</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <a class="botao botao--fantasma" href="#/batalhas/${escaparHtml(id)}/edicoes">
            Voltar às edições
          </a>
        </div>
      </div>
    </div>
  `;
}

function irPara(batalhaId, edicaoId, passo) {
  navegar(`/batalhas/${batalhaId}/edicoes/${edicaoId}?passo=${passo}`);
}

function lerInteiro(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) ? numero : null;
}

function lerCabecalhoForm(form) {
  const avulsa = form.elements.namedItem('avulsa')?.value === 'avulsa';

  return {
    avulsa,
    numero: lerInteiro(form.elements.namedItem('numero')?.value),
    rotulo: normalizarTexto(form.elements.namedItem('rotulo')?.value ?? ''),
    data: form.elements.namedItem('data')?.value ?? '',
    temporada_id: avulsa ? '' : (form.elements.namedItem('temporada_id')?.value ?? ''),
    conta_pontos: Boolean(form.elements.namedItem('conta_pontos')?.checked)
  };
}

function validarCabecalho({
  avulsa = false,
  numero,
  rotulo,
  data,
  temporada_id: temporadaId
}) {
  const erros = {};

  if (avulsa) {
    const valorRotulo = normalizarTexto(rotulo ?? '');
    if (valorRotulo.length < 1 || valorRotulo.length > 80) {
      erros.rotulo = 'Informe o nome da edição avulsa (1 a 80 caracteres).';
    }
  } else {
    const valor = lerInteiro(numero);
    if (valor === null || valor < 1) {
      erros.numero = 'Informe um número inteiro maior que zero.';
    }
    if (!String(temporadaId ?? '').trim()) {
      erros.temporada_id = 'Escolha a temporada.';
    }
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data ?? ''))) {
    erros.data = 'Informe uma data válida.';
  }

  return erros;
}

function ligarTipoEdicao(form) {
  const select = form.elements.namedItem('avulsa');
  if (!select) return;

  const atualizar = () => {
    const avulsa = select.value === 'avulsa';
    const rotuloPontos = form.querySelector('[data-rotulo-pontos]');
    const dicaPontos = form.querySelector('[data-dica-pontos]');

    if (rotuloPontos) {
      rotuloPontos.textContent = avulsa
        ? 'Conta pontos no ranking anual'
        : 'Esta edição conta pontos no ranking';
    }
    if (dicaPontos) {
      dicaPontos.textContent = avulsa
        ? 'Desmarcado, a edição fica fora dos rankings, mas título, vice, twolalas e participações continuam no perfil e no histórico do MC.'
        : 'Desmarcado, a edição fica registrada e os twolalas, títulos e participações continuam valendo.';
    }

    form.querySelectorAll('[data-campos-normais]').forEach((campo) => {
      campo.hidden = avulsa;
    });
    form.querySelectorAll('[data-campos-avulsa]').forEach((campo) => {
      campo.hidden = !avulsa;
    });
  };

  select.addEventListener('change', atualizar);
  atualizar();
}

function montarPayload({ edicao, lados = [], confrontos = [] }) {
  const especial = Boolean(edicao.especial);
  const avulsa = ehEdicaoAvulsa(edicao);

  return {
    avulsa,
    rotulo: avulsa ? normalizarTexto(edicao.rotulo) : null,
    numero: avulsa ? null : Number(edicao.numero),
    data: String(edicao.data ?? '').slice(0, 10),
    temporada_id: avulsa ? null : edicao.temporada_id,
    tamanho_lado: Number(edicao.tamanho_lado),
    lados_por_confronto: 2,
    sorteio_fases: Boolean(edicao.sorteio_fases),
    rounds: Number(edicao.rounds),
    tamanho_chave: Number(edicao.tamanho_chave),
    formato_chave: edicao.formato_chave,
    conta_pontos: Boolean(edicao.conta_pontos),
    especial,
    especial_nome: especial ? edicao.especial_nome : null,
    especial_efeito: especial ? edicao.especial_efeito : null,
    especial_multiplicador: especial && edicao.especial_efeito === 'multiplicador'
      ? Number(edicao.especial_multiplicador)
      : null,
    especial_bonus: especial && edicao.especial_efeito === 'bonus'
      ? Number(edicao.especial_bonus)
      : null,
    especial_afeta_twolala: especial && edicao.especial_efeito === 'multiplicador'
      ? Boolean(edicao.especial_afeta_twolala)
      : false,
    wo_ausente_pontua: typeof edicao.wo_ausente_pontua === 'boolean'
      ? edicao.wo_ausente_pontua
      : null,
    wo_como_twolala: Boolean(edicao.wo_como_twolala),
    mvp_mc_id: edicao.mvp_mc_id || null,
    regras_snapshot: edicao.regras_snapshot,
    lados: (lados ?? []).map((lado, indice) => ({
      id: lado.id,
      nome: lado.nome || null,
      ordem: indice + 1,
      integrantes: [...(lado.integrantes ?? [])]
    })),
    confrontos: (confrontos ?? []).map((confronto) => ({
      id: confronto.id,
      fase: confronto.fase,
      ordem: Number(confronto.ordem),
      repescagem: Boolean(confronto.repescagem),
      lados: [confronto.lados?.[0] ?? null, confronto.lados?.[1] ?? null],
      vencedor: confronto.vencedor || null,
      placar: confronto.placar ?? {},
      rounds: Number(confronto.rounds ?? edicao.rounds ?? 3),
      wo: Boolean(confronto.wo),
      ausente: confronto.ausente || null,
      twolala: typeof confronto.twolala === 'boolean' ? confronto.twolala : null
    }))
  };
}

function vagasAbertas(confrontos = []) {
  return confrontos.reduce((total, confronto) => (
    total + (confronto.repescagem
      ? (confronto.lados ?? []).filter((lado) => !lado).length
      : 0)
  ), 0);
}

function calcularResumo(edicao, lados, confrontos, temporadas) {
  const temporadaAberta = Boolean(temporadas.find(
    (temporada) => temporada.id === edicao.temporada_id && !temporada.encerrada_em
  ));

  const resumo = resumoPublicacao({
    edicao,
    chave: { quantidadeRepescagem: vagasAbertas(confrontos) },
    confrontos,
    temporadaAberta
  });

  let pontos = null;
  let erroPontos = null;

  if (resumo.podePublicar || edicao.status === 'publicada') {
    try {
      pontos = montarEntradaPontuacao({ edicao, lados, confrontos });
    } catch (erro) {
      erroPontos = erro.message;
    }
  }

  return { resumo, pontos, erroPontos };
}

async function carregarTela({ params }) {
  const batalhaResp = await carregarBatalhaComStatus(params.id);
  if (batalhaResp.erro) return { erro: batalhaResp.erro };

  const lista = await carregarEdicoes(params.id);
  if (lista.erro) return { erro: lista.erro };

  const novo = params.edicaoId === 'nova' || !params.edicaoId;

  if (novo) {
    return {
      batalha: batalhaResp.batalha,
      edicoes: lista.edicoes,
      temporadas: lista.temporadas,
      novo
    };
  }

  const detalhe = await carregarEdicao(params.edicaoId);
  if (detalhe.erro) return { erro: detalhe.erro };

  if (detalhe.edicao.batalha_id !== params.id) {
    return { erro: { message: 'Edição não encontrada nesta batalha.', status: 404 } };
  }

  const mcsResp = await carregarMcS(params.id);
  if (mcsResp.erro) return { erro: mcsResp.erro };

  // A cidade é opcional: se o SQL 11 ainda não foi rodado, a edição continua
  // abrindo e os MCs aparecem sem cidade.
  let cidades = new Map();
  if (mcsResp.mcs.length > 0) {
    const cidadesResp = await carregarCidadesMcs(params.id);
    if (!cidadesResp.erro) cidades = cidadesResp.cidades;
  }
  const mcs = mcsResp.mcs.map((mc) => ({
    ...mc,
    cidade: cidades.get(mc.id) ?? null
  }));

  return {
    batalha: batalhaResp.batalha,
    edicoes: lista.edicoes,
    temporadas: lista.temporadas,
    mcs,
    novo,
    ...detalhe
  };
}

export const telaBatalhaEdicao = {
  titulo: 'Edição — ValeRANK',
  async render({ params, query }) {
    const carregado = await carregarTela({ params });
    if (carregado.erro) return telaErro(carregado.erro, params.id);

    const novo = carregado.novo;
    let passo = Math.min(6, Math.max(1, Number(query?.get?.('passo')) || 1));

    if (novo && passo > 2) passo = 1;
    if (novo && passo === 2) {
      let cabecalho = null;
      try {
        cabecalho = JSON.parse(sessionStorage.getItem(CHAVE_NOVA) ?? 'null');
      } catch {
        cabecalho = null;
      }
      if (!cabecalho || cabecalho.batalha_id !== params.id) passo = 1;
    }

    const edicao = novo ? null : carregado.edicao;
    const lados = novo ? [] : carregado.lados;
    const mcs = novo ? [] : carregado.mcs;
    const configChave = novo ? null : lerConfigChave(edicao.id);
    let confrontos = novo ? [] : carregado.confrontos;

    if (edicao && confrontos.length) {
      confrontos = confrontos.some((confronto) => Array.isArray(confronto.origem))
        ? confrontos
        : anotarEstrutura(confrontos, {
          tamanhoChave: edicao.tamanho_chave,
          formatoChave: edicao.formato_chave,
          quantidadeLados: Number(configChave?.quantidadeLados) || lados.length || null,
          sorteioFases: Boolean(edicao.sorteio_fases)
        });
    }

    let dados = {
      passo,
      batalha: carregado.batalha,
      edicao,
      temporadas: carregado.temporadas,
      sugestaoNumero: sugerirNumeroEdicao(carregado.edicoes),
      lados,
      confrontos,
      mcs,
      configChave,
      resumo: { podePublicar: false, pendencias: [] },
      pontos: null
    };

    if (edicao && (passo >= 5 || edicao.status === 'publicada')) {
      dados = {
        ...dados,
        ...calcularResumo(edicao, lados, confrontos, carregado.temporadas)
      };
    }

    atual = {
      ...carregado,
      ...dados,
      novo,
      lados: [...lados],
      confrontos: [...confrontos]
    };

    return renderizarEdicao(dados);
  },

  montar(container, { params }) {
    if (!atual || atual.novo) {
      montarNovo(container, params);
      return;
    }
    montarExistente(container, params);
  }
};

async function salvarComBotao({ form, botao, payload, texto = 'Salvando…', aoConcluir }) {
  definirCarregando(botao, true, texto);
  try {
    const { data, error } = await salvarEdicao({
      batalhaId: atual.batalha.id,
      edicaoId: atual.edicao.id,
      versao: atual.edicao.versao,
      payload
    });
    if (error) throw error;
    toast('Rascunho salvo.', 'sucesso');
    aoConcluir(data);
  } catch (erro) {
    console.error('[ValeRANK] Falha ao salvar a edição.', erro);
    const mensagem = mensagemErroAuth(erro);
    mostrarErroGeral(form, mensagem);
    toast(mensagem, 'erro');
    definirCarregando(botao, false);
  }
}

function erroNoFormulario(form, mensagem) {
  mostrarErroGeral(form, mensagem);
  toast(mensagem, 'erro');
}

function ligarDicaFormato(form) {
  const atualizar = () => {
    const chave = lerInteiro(form.elements.namedItem('tamanho_chave')?.value) ?? 8;
    const formato = form.elements.namedItem('formato_chave')?.value ?? 'direta';
    const alvo = form.querySelector('[data-dica-lados]');
    if (alvo) alvo.textContent = textoLimites(chave, formato);
  };

  form.elements.namedItem('tamanho_chave')?.addEventListener('change', atualizar);
  form.elements.namedItem('formato_chave')?.addEventListener('change', atualizar);
  atualizar();
}

function montarNovo(container, params) {
  if (atual.passo === 2) {
    const form = container.querySelector('[data-form-passo="2"]');
    if (!form) return;
    ligarDicaFormato(form);

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      limparErros(form);
      limparErroGeral(form);

      const tamanhoLado = lerInteiro(form.elements.namedItem('tamanho_lado')?.value);
      const rounds = lerInteiro(form.elements.namedItem('rounds')?.value);
      const tamanhoChave = lerInteiro(form.elements.namedItem('tamanho_chave')?.value);
      const formatoChave = form.elements.namedItem('formato_chave')?.value;
      const sorteioFases = Boolean(form.elements.namedItem('sorteio_fases')?.checked);

      if (![1, 2, 3, 4, 5].includes(tamanhoLado)) {
        erroNoFormulario(form, 'Escolha o formato do lado.');
        return;
      }
      if (![3, 5].includes(rounds)) {
        erroNoFormulario(form, 'Escolha 3 ou 5 rounds.');
        return;
      }
      if (![8, 16].includes(tamanhoChave)) {
        erroNoFormulario(form, 'Escolha a chave de 8 ou 16.');
        return;
      }
      if (!['direta', 'pre-fase', 'repescagem'].includes(formatoChave)) {
        erroNoFormulario(form, 'Escolha o formato do chaveamento.');
        return;
      }

      let cabecalho = null;
      try {
        cabecalho = JSON.parse(sessionStorage.getItem(CHAVE_NOVA) ?? 'null');
      } catch {
        cabecalho = null;
      }
      if (!cabecalho) {
        toast('Recomece pelo cabeçalho da edição.', 'erro');
        irPara(params.id, 'nova', 1);
        return;
      }

      if (cabecalho.batalha_id !== params.id) {
        toast('O cabeçalho salvo é de outra batalha. Recomece por esta.', 'erro');
        irPara(params.id, 'nova', 1);
        return;
      }

      const botao = form.querySelector('[data-acao="salvar-passo"]');
      definirCarregando(botao, true, 'Criando…');

      try {
        const contexto = await carregarContextoRegras(params.id);
        if (contexto.erro) throw contexto.erro;

        const snapshot = montarSnapshotRegras({
          regras: contexto.regras,
          fases: contexto.fases,
          tamanhoChave
        });
        const pendencias = pendenciasSnapshot(snapshot, tamanhoChave);
        if (pendencias.length) {
          erroNoFormulario(
            form,
            `As regras da batalha ainda não têm os pontos desta chave. ${pendencias[0]} Abra a aba Regras e preencha.`
          );
          definirCarregando(botao, false);
          return;
        }

        const edicao = {
          ...cabecalho,
          numero: cabecalho.avulsa ? null : cabecalho.numero,
          rotulo: cabecalho.avulsa ? normalizarTexto(cabecalho.rotulo) : null,
          temporada_id: cabecalho.avulsa ? null : cabecalho.temporada_id,
          tamanho_lado: tamanhoLado,
          lados_por_confronto: 2,
          sorteio_fases: sorteioFases,
          rounds,
          tamanho_chave: tamanhoChave,
          formato_chave: formatoChave,
          conta_pontos: Boolean(cabecalho.conta_pontos),
          especial: false,
          especial_nome: null,
          especial_efeito: null,
          especial_multiplicador: null,
          especial_bonus: null,
          especial_afeta_twolala: false,
          wo_ausente_pontua: null,
          wo_como_twolala: false,
          mvp_mc_id: null,
          regras_snapshot: snapshot
        };

        const payload = montarPayload({ edicao, lados: [], confrontos: [] });
        const { data, error } = await salvarEdicao({
          batalhaId: params.id,
          edicaoId: null,
          versao: null,
          payload
        });
        if (error) throw error;

        sessionStorage.removeItem(CHAVE_NOVA);
        toast('Rascunho criado.', 'sucesso');
        navegar(`/batalhas/${params.id}/edicoes/${data.id}?passo=3`);
      } catch (erro) {
        console.error('[ValeRANK] Falha ao criar o rascunho.', erro);
        const mensagem = mensagemErroAuth(erro);
        mostrarErroGeral(form, mensagem);
        toast(mensagem, 'erro');
        definirCarregando(botao, false);
      }
    });
    return;
  }

  const form = container.querySelector('[data-form-passo="1"]');
  if (!form) return;
  ligarTipoEdicao(form);

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limparErros(form);
    limparErroGeral(form);

    const dados = lerCabecalhoForm(form);
    const erros = validarCabecalho(dados);
    if (Object.keys(erros).length) {
      aplicarErros(form, erros);
      return;
    }

    sessionStorage.setItem(CHAVE_NOVA, JSON.stringify({
      ...dados,
      numero: dados.avulsa ? null : dados.numero,
      rotulo: dados.avulsa ? dados.rotulo : null,
      temporada_id: dados.avulsa ? null : dados.temporada_id,
      batalha_id: params.id
    }));
    irPara(params.id, 'nova', 2);
  });
}

function montarPasso1(container, params) {
  const form = container.querySelector('[data-form-passo="1"]');
  if (!form) return;
  ligarTipoEdicao(form);

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limparErros(form);
    limparErroGeral(form);

    const dados = lerCabecalhoForm(form);
    const erros = validarCabecalho(dados);
    if (Object.keys(erros).length) {
      aplicarErros(form, erros);
      return;
    }

    const edicaoAtualizada = {
      ...atual.edicao,
      avulsa: dados.avulsa,
      rotulo: dados.avulsa ? dados.rotulo : null,
      numero: dados.avulsa ? null : dados.numero,
      data: dados.data,
      temporada_id: dados.avulsa ? null : dados.temporada_id,
      conta_pontos: dados.conta_pontos
    };

    salvarComBotao({
      form,
      botao: form.querySelector('[data-acao="salvar-passo"]'),
      payload: montarPayload({
        edicao: edicaoAtualizada,
        lados: atual.lados,
        confrontos: atual.confrontos
      }),
      aoConcluir: () => irPara(params.id, atual.edicao.id, 2)
    });
  });
}

function montarPasso2(container, params) {
  const form = container.querySelector('[data-form-passo="2"]');
  if (!form) return;
  ligarDicaFormato(form);

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparErros(form);
    limparErroGeral(form);

    const tamanhoLado = lerInteiro(form.elements.namedItem('tamanho_lado')?.value);
    const rounds = lerInteiro(form.elements.namedItem('rounds')?.value);
    const tamanhoChave = lerInteiro(form.elements.namedItem('tamanho_chave')?.value);
    const formatoChave = form.elements.namedItem('formato_chave')?.value;
    const sorteioFases = Boolean(form.elements.namedItem('sorteio_fases')?.checked);

    if (![1, 2, 3, 4, 5].includes(tamanhoLado)) {
      erroNoFormulario(form, 'Escolha o formato do lado.');
      return;
    }
    if (![3, 5].includes(rounds)) {
      erroNoFormulario(form, 'Escolha 3 ou 5 rounds.');
      return;
    }
    if (![8, 16].includes(tamanhoChave)) {
      erroNoFormulario(form, 'Escolha a chave de 8 ou 16.');
      return;
    }
    if (!['direta', 'pre-fase', 'repescagem'].includes(formatoChave)) {
      erroNoFormulario(form, 'Escolha o formato do chaveamento.');
      return;
    }

    const botao = form.querySelector('[data-acao="salvar-passo"]');
    definirCarregando(botao, true, 'Salvando…');

    try {
      const contexto = await carregarContextoRegras(params.id);
      if (contexto.erro) throw contexto.erro;

      const snapshot = montarSnapshotRegras({
        regras: contexto.regras,
        fases: contexto.fases,
        tamanhoChave
      });
      const pendencias = pendenciasSnapshot(snapshot, tamanhoChave);
      if (pendencias.length) {
        erroNoFormulario(
          form,
          `As regras da batalha ainda não têm os pontos desta chave. ${pendencias[0]} Abra a aba Regras e preencha.`
        );
        definirCarregando(botao, false);
        return;
      }

      const mudouChave = Number(atual.edicao.tamanho_chave) !== tamanhoChave
        || atual.edicao.formato_chave !== formatoChave;
      const mudouTamanhoLado = Number(atual.edicao.tamanho_lado) !== tamanhoLado;
      const mudouRounds = Number(atual.edicao.rounds) !== rounds;

      const edicaoAtualizada = {
        ...atual.edicao,
        tamanho_lado: tamanhoLado,
        lados_por_confronto: 2,
        sorteio_fases: sorteioFases,
        rounds,
        tamanho_chave: tamanhoChave,
        formato_chave: formatoChave,
        regras_snapshot: snapshot
      };

      const { data, error } = await salvarEdicao({
        batalhaId: params.id,
        edicaoId: atual.edicao.id,
        versao: atual.edicao.versao,
        payload: montarPayload({
          edicao: edicaoAtualizada,
          lados: mudouTamanhoLado ? [] : atual.lados,
          confrontos: (mudouChave || mudouTamanhoLado)
            ? []
            : (mudouRounds
              ? atual.confrontos.map((confronto) => ({ ...confronto, rounds }))
              : atual.confrontos)
        })
      });
      if (error) throw error;

      if (mudouTamanhoLado && atual.lados.length > 0) {
        toast('Formato do lado mudou: lados e confrontos apagados para montar de novo.', 'info');
      } else if (mudouChave) {
        toast('Chave e confrontos apagados para montar de novo.', 'info');
      } else if (mudouRounds && atual.confrontos.length > 0) {
        toast('Rounds atualizados em todos os confrontos.', 'info');
      }
      toast('Rascunho salvo.', 'sucesso');
      irPara(params.id, data.id, 3);
    } catch (erro) {
      console.error('[ValeRANK] Falha ao salvar o formato.', erro);
      const mensagem = mensagemErroAuth(erro);
      mostrarErroGeral(form, mensagem);
      toast(mensagem, 'erro');
      definirCarregando(botao, false);
    }
  });
}

function montarPasso3(container, params) {
  const form = container.querySelector('[data-form-passo="3"]');
  if (!form) return;

  const caixaEspecial = form.elements.namedItem('especial');
  const blocoEspecial = form.querySelector('[data-bloco-especial]');
  const seletorEfeito = form.elements.namedItem('especial_efeito');
  const campoMultiplicador = form.querySelector('[data-campo-multiplicador]');
  const campoBonus = form.querySelector('[data-campo-bonus]');
  const campoTwolala = form.querySelector('[data-campo-twolala-especial]');

  const alternarEspecial = () => {
    if (blocoEspecial) blocoEspecial.hidden = !caixaEspecial?.checked;
  };
  const alternarEfeito = () => {
    const multiplicador = seletorEfeito?.value === 'multiplicador';
    if (campoMultiplicador) campoMultiplicador.hidden = !multiplicador;
    if (campoBonus) campoBonus.hidden = multiplicador;
    if (campoTwolala) campoTwolala.hidden = !multiplicador;
  };

  caixaEspecial?.addEventListener('change', alternarEspecial);
  seletorEfeito?.addEventListener('change', alternarEfeito);
  alternarEspecial();
  alternarEfeito();

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limparErros(form);
    limparErroGeral(form);

    const especial = Boolean(caixaEspecial?.checked);
    const efeito = seletorEfeito?.value ?? 'multiplicador';
    const woValor = form.elements.namedItem('wo_ausente_pontua')?.value ?? '';

    const edicaoAtualizada = {
      ...atual.edicao,
      especial,
      especial_nome: especial ? (form.elements.namedItem('especial_nome')?.value ?? '') : null,
      especial_efeito: especial ? efeito : null,
      especial_multiplicador: especial && efeito === 'multiplicador'
        ? form.elements.namedItem('especial_multiplicador')?.value
        : null,
      especial_bonus: especial && efeito === 'bonus'
        ? form.elements.namedItem('especial_bonus')?.value
        : null,
      especial_afeta_twolala: especial && efeito === 'multiplicador'
        ? Boolean(form.elements.namedItem('especial_afeta_twolala')?.checked)
        : false,
      wo_ausente_pontua: woValor === 'sim' ? true : woValor === 'nao' ? false : null,
      wo_como_twolala: Boolean(form.elements.namedItem('wo_como_twolala')?.checked)
    };

    const erros = validarEdicao(edicaoAtualizada);
    if (Object.keys(erros).length) {
      aplicarErros(form, erros);
      return;
    }

    salvarComBotao({
      form,
      botao: form.querySelector('[data-acao="salvar-passo"]'),
      payload: montarPayload({
        edicao: edicaoAtualizada,
        lados: atual.lados,
        confrontos: atual.confrontos
      }),
      aoConcluir: () => irPara(params.id, atual.edicao.id, 4)
    });
  });
}

function limparErroChave(container) {
  const alvo = container.querySelector('[data-erro-chave]');
  if (alvo) {
    alvo.textContent = '';
    alvo.hidden = true;
  }
}

function erroChave(container, mensagem) {
  const alvo = container.querySelector('[data-erro-chave]');
  if (alvo) {
    alvo.textContent = mensagem;
    alvo.hidden = false;
  }
  toast(mensagem, 'erro');
}

// ----- Chave visual do passo 4 -----

const LETRAS_SEM_ACENTO = Object.freeze({
  á: 'a', à: 'a', â: 'a', ã: 'a', ä: 'a',
  é: 'e', è: 'e', ê: 'e', ë: 'e',
  í: 'i', ì: 'i', î: 'i', ï: 'i',
  ó: 'o', ò: 'o', ô: 'o', õ: 'o', ö: 'o',
  ú: 'u', ù: 'u', û: 'u', ü: 'u',
  ç: 'c', ñ: 'n'
});

function normalizarNomeMc(valor) {
  return String(valor ?? '')
    .toLowerCase()
    .replace(/[áàâãäéèêëíìîïóòôõöúùûüçñ]/g, (letra) => LETRAS_SEM_ACENTO[letra] ?? letra)
    .replace(/\s+/g, ' ')
    .trim();
}

function lerConfigChave(edicaoId) {
  if (!edicaoId) return null;
  try {
    const bruto = sessionStorage.getItem(`valerank:chave:${edicaoId}`);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

function salvarConfigChave(edicaoId, config) {
  if (!edicaoId) return;
  try {
    sessionStorage.setItem(`valerank:chave:${edicaoId}`, JSON.stringify(config));
  } catch {
    // Sem sessionStorage, a chave continua salva no banco.
  }
}

function apagarConfigChave(edicaoId) {
  if (!edicaoId) return;
  try {
    sessionStorage.removeItem(`valerank:chave:${edicaoId}`);
  } catch {
    // Nada a fazer.
  }
}

function chaveDosIntegrantes(integrantes = []) {
  return [...integrantes].map(String).sort().join('|');
}

function criarLado({ lados, integrantes }) {
  const lado = {
    id: crypto.randomUUID(),
    nome: null,
    ordem: lados.length + 1,
    integrantes: [...integrantes]
  };
  lados.push(lado);
  return lado;
}

async function resolverMcs(slots) {
  const mapa = new Map();
  const mapear = () => {
    mapa.clear();
    for (const mc of atual.mcs) {
      mapa.set(normalizarNomeMc(mc.nome), mc);
    }
  };
  mapear();

  const ids = [];

  for (const slot of slots) {
    const nome = String(slot?.nome ?? '').trim();
    const usuarioId = slot?.usuarioId || null;
    const normalizado = normalizarNomeMc(nome);

    if (normalizado.length < 2) {
      throw new Error('O nome do MC precisa ter pelo menos 2 letras ou números.');
    }

    let mc = mapa.get(normalizado);

    // Conta escolhida na busca do chaveamento: o vínculo é gravado na hora.
    if (usuarioId) {
      if (mc?.usuario_id === usuarioId) {
        ids.push(mc.id);
        continue;
      }

      const { data, error } = await vincularMcNaBatalha(
        atual.batalha.id,
        usuarioId
      );

      if (error) {
        if (error.code === '23505') {
          throw new Error('Este nome já está vinculado a outra conta nesta batalha.');
        }
        throw error;
      }

      const vinculado = data ?? {};
      mc = atual.mcs.find((item) => item.id === vinculado.mc_id);

      if (mc) {
        mc.nome = vinculado.nome ?? mc.nome;
        mc.usuario_id = usuarioId;
        mc.cidade = vinculado.cidade ?? mc.cidade ?? null;
      } else {
        mc = {
          id: vinculado.mc_id,
          nome: vinculado.nome ?? nome,
          apelidos: [],
          usuario_id: usuarioId,
          cidade: vinculado.cidade ?? null
        };
        atual.mcs.push(mc);
      }

      mapear();
      ids.push(mc.id);
      continue;
    }

    if (!mc) {
      const { data, error } = await salvarMc({
        batalhaId: atual.batalha.id,
        nome
      });

      if (error) {
        if (error.code === '23505') {
          const cidadesAtuais = new Map(
            atual.mcs.map((item) => [item.id, item.cidade])
          );
          const recarregado = await carregarMcS(atual.batalha.id);
          if (recarregado.erro) throw recarregado.erro;
          atual.mcs = recarregado.mcs.map((item) => ({
            ...item,
            cidade: cidadesAtuais.get(item.id) ?? null
          }));
          mapear();
          mc = mapa.get(normalizado);
          if (!mc) throw error;
        } else {
          throw error;
        }
      } else {
        mc = { id: data, nome, apelidos: [], usuario_id: null, cidade: null };
        atual.mcs.push(mc);
        mapa.set(normalizado, mc);
      }
    }

    ids.push(mc.id);
  }

  if (new Set(ids).size !== ids.length) {
    throw new Error('Há MC repetido no mesmo lado.');
  }

  return ids;
}

function origensDoConfronto(confronto, edicao = null) {
  if (Array.isArray(confronto.origem)) return confronto.origem;
  if (confronto.fase === 'pre' || confronto.fase === 'primeira') {
    return confronto.repescagem ? ['repescagem', 'repescagem'] : ['livre', 'livre'];
  }
  return edicao?.sorteio_fases ? ['sorteio', 'sorteio'] : ['vencedor', 'vencedor'];
}

async function preencherSlots(form, confrontos, edicao) {
  const tamanhoLado = Number(edicao.tamanho_lado) || 1;
  const entradas = [];

  // No sorteio em todas as fases, as vagas das fases seguintes vêm de um select
  // com vencedores da fase anterior, em vez do combobox de MCs.
  for (const confronto of confrontos) {
    const origens = origensDoConfronto(confronto, edicao);
    for (let indice = 0; indice < 2; indice += 1) {
      if (origens[indice] !== 'sorteio') continue;
      const select = form.querySelector(
        `[data-sorteio-slot="${confronto.id}:${indice}"]`
      );
      if (!select) continue;
      const valor = select.value || null;
      confronto.lados[indice] = valor && atual.lados.some((lado) => lado.id === valor)
        ? valor
        : null;
    }
  }

  for (const confronto of confrontos) {
    const origens = origensDoConfronto(confronto, edicao);
    for (let indice = 0; indice < 2; indice += 1) {
      const origem = origens[indice] ?? 'livre';
      if (origem !== 'livre' && origem !== 'repescagem') continue;
      entradas.push({ confronto, indice });
    }
  }

  // Dados antigos podiam reaproveitar o mesmo lado quando o MC era repetido.
  // Conta as ocorrências para separar cada aparição em um lado próprio.
  const ocorrencias = new Map();
  for (const { confronto, indice } of entradas) {
    const ladoId = confronto.lados?.[indice];
    if (!ladoId) continue;
    ocorrencias.set(ladoId, (ocorrencias.get(ladoId) ?? 0) + 1);
  }

  // O vencedor da pré-fase entra na lista de nomes e pode ser colocado em
  // qualquer espaço livre da primeira fase. Nesse caso ele continua sendo o
  // mesmo lado, para o resultado da pré-fase não se perder.
  const ladoVencedorDoPre = (confronto) => {
    const [primeiro, segundo] = confronto.lados ?? [];
    if (!primeiro || !segundo) return null;

    const wo = Boolean(form.querySelector(`[data-wo="${confronto.id}"]`)?.checked);
    if (wo) {
      const ausente = form.querySelector(`[data-ausente="${confronto.id}"]`)?.value ?? '';
      if (ausente !== '0' && ausente !== '1') return null;
      return Number(ausente) === 0 ? segundo : primeiro;
    }

    const rounds = Number(confronto.rounds ?? edicao.rounds) === 5 ? 5 : 3;
    const limite = rounds === 5 ? 3 : 2;
    const a = Number(form.querySelector(`[data-placar="${confronto.id}:0"]`)?.value ?? '');
    const b = Number(form.querySelector(`[data-placar="${confronto.id}:1"]`)?.value ?? '');
    if (!Number.isInteger(a) || !Number.isInteger(b)) return null;
    if (a === limite && b !== limite) return primeiro;
    if (b === limite && a !== limite) return segundo;
    return null;
  };

  let vencedoresPre = null;
  const obterVencedoresPre = () => {
    if (vencedoresPre) return vencedoresPre;

    vencedoresPre = [];
    for (const confronto of confrontos) {
      if (confronto.fase !== 'pre') continue;
      const ladoId = ladoVencedorDoPre(confronto);
      if (!ladoId) continue;
      const lado = atual.lados.find((item) => item.id === ladoId);
      if (lado) vencedoresPre.push({ lado, promovido: false });
    }

    return vencedoresPre;
  };

  const usados = new Set();
  const ordenadas = [...entradas].sort((a, b) => (
    (a.confronto.fase === 'pre' ? 0 : 1) - (b.confronto.fase === 'pre' ? 0 : 1)
  ));

  for (const { confronto, indice } of ordenadas) {
    const slots = [];
    for (let mcIndice = 0; mcIndice < tamanhoLado; mcIndice += 1) {
      const input = form.querySelector(
        `[data-mc-slot="${confronto.id}:${indice}:${mcIndice}"]`
      );
      slots.push({
        nome: input?.value.trim() ?? '',
        usuarioId: input?.dataset.usuarioId || null
      });
    }

    if (slots.every((slot) => !slot.nome)) {
      confronto.lados[indice] = null;
      continue;
    }

    if (slots.some((slot) => !slot.nome)) {
      throw new Error(
        `Preencha os ${tamanhoLado} MCs do espaço ${indice + 1} do confronto ${confronto.ordem}.`
      );
    }

    const integrantes = await resolverMcs(slots);

    if (confronto.fase === 'primeira') {
      const vencedores = obterVencedoresPre();

      const daPreAtual = vencedores.find((item) => (
        !item.promovido
        && item.lado.id === confronto.lados?.[indice]
        && chaveDosIntegrantes(item.lado.integrantes ?? []) === chaveDosIntegrantes(integrantes)
      ));

      if (daPreAtual) {
        daPreAtual.promovido = true;
        usados.add(daPreAtual.lado.id);
        continue;
      }

      if (!confronto.lados?.[indice]) {
        const chave = chaveDosIntegrantes(integrantes);
        const daPre = vencedores.find((item) => (
          !item.promovido
          && chaveDosIntegrantes(item.lado.integrantes ?? []) === chave
        ));

        if (daPre) {
          daPre.promovido = true;
          usados.add(daPre.lado.id);
          confronto.lados[indice] = daPre.lado.id;
          continue;
        }
      }
    }

    const atualId = confronto.lados?.[indice];
    const ladoAtual = atual.lados.find((lado) => lado.id === atualId);
    const mesmoConteudo = ladoAtual
      && chaveDosIntegrantes(ladoAtual.integrantes ?? []) === chaveDosIntegrantes(integrantes);
    const repetido = Boolean(atualId && (ocorrencias.get(atualId) ?? 0) > 1);
    const podeReaproveitar = mesmoConteudo && !(repetido && usados.has(atualId));

    const lado = podeReaproveitar
      ? ladoAtual
      : criarLado({ lados: atual.lados, integrantes });

    usados.add(lado.id);
    confronto.lados[indice] = lado.id;
  }
}

function lerResultadoDoFormulario(form, confronto, roundsPadrao = 3) {
  const wo = Boolean(form.querySelector(`[data-wo="${confronto.id}"]`)?.checked);
  const ausenteIndice = form.querySelector(`[data-ausente="${confronto.id}"]`)?.value ?? '';
  const rounds = Number(confronto.rounds ?? roundsPadrao) === 5 ? 5 : 3;

  if (wo) {
    const [primeiro, segundo] = confronto.lados;
    if (!primeiro || !segundo) {
      return { erro: 'Preencha os dois lados antes de marcar W.O.' };
    }
    if (ausenteIndice !== '0' && ausenteIndice !== '1') {
      return { erro: 'Diga quem faltou no W.O.' };
    }

    const indice = Number(ausenteIndice);
    return {
      vencedor: confronto.lados[1 - indice],
      placar: {},
      wo: true,
      ausente: confronto.lados[indice]
    };
  }

  const placar = {};
  for (let indice = 0; indice < 2; indice += 1) {
    const ladoId = confronto.lados[indice];
    if (!ladoId) continue;
    const input = form.querySelector(`[data-placar="${confronto.id}:${indice}"]`);
    const bruto = input?.value.trim() ?? '';
    if (bruto !== '') placar[ladoId] = Number(bruto);
  }

  const resultado = resultadoDoConfronto({ lados: confronto.lados, placar, rounds });
  if (resultado.erro) return { erro: resultado.erro };

  return {
    vencedor: resultado.vencedor,
    placar,
    wo: false,
    ausente: null
  };
}

function montarLadosUsados(confrontos) {
  const porId = new Map(atual.lados.map((lado) => [lado.id, lado]));
  const usados = new Map();

  for (const confronto of confrontos) {
    for (const ladoId of confronto.lados ?? []) {
      if (!ladoId) continue;
      const lado = porId.get(ladoId);
      if (!lado) {
        throw new Error('Um lado da chave não foi encontrado. Recomece a chave.');
      }
      usados.set(ladoId, lado);
    }
  }

  return [...usados.values()].map((lado, indice) => ({
    ...lado,
    ordem: indice + 1
  }));
}

function ligarControlesChave(form) {
  const atualizarPlacar = (input, wo) => {
    if (!input) return;
    if (wo) {
      input.disabled = true;
      return;
    }
    const origem = input.dataset.origem;
    const temLado = input.dataset.temLado === '1';
    input.disabled = !(origem === 'livre' || origem === 'repescagem' || temLado);
  };

  form.querySelectorAll('[data-wo]').forEach((caixa) => {
    const id = caixa.dataset.wo;
    const atualizar = () => {
      const bloco = form.querySelector(`[data-campo-ausente="${id}"]`);
      if (bloco) bloco.hidden = !caixa.checked;
      form.querySelectorAll(`[data-placar^="${id}:"]`).forEach((input) => {
        if (caixa.checked) input.value = '';
        atualizarPlacar(input, caixa.checked);
      });
    };

    caixa.addEventListener('change', atualizar);
    atualizar();
  });
}

let limparBuscaMcs = null;

function ligarBuscaMcs(form, confrontos, edicao) {
  limparBuscaMcs?.();
  limparBuscaMcs = null;

  const painel = form.querySelector('[data-busca-mcs]');
  if (!painel) return;

  let inputAtual = null;
  let resultados = [];
  let ativo = -1;
  let timer = null;
  let sequencia = 0;
  let vinculando = false;

  const nomesDaPreFase = () => {
    const pre = confrontos
      .filter((confronto) => confronto.fase === 'pre')
      .sort((a, b) => Number(a.ordem) - Number(b.ordem));
    if (pre.length === 0) return [];

    const vencedorDoPre = (confronto) => {
      const wo = Boolean(form.querySelector(`[data-wo="${confronto.id}"]`)?.checked);

      if (wo) {
        const ausente = form.querySelector(`[data-ausente="${confronto.id}"]`)?.value ?? '';
        if (ausente !== '0' && ausente !== '1') return null;
        return 1 - Number(ausente);
      }

      const rounds = Number(confronto.rounds ?? edicao.rounds) === 5 ? 5 : 3;
      const limite = rounds === 5 ? 3 : 2;
      const primeiro = form.querySelector(`[data-placar="${confronto.id}:0"]`)?.value.trim() ?? '';
      const segundo = form.querySelector(`[data-placar="${confronto.id}:1"]`)?.value.trim() ?? '';
      if (primeiro === '' || segundo === '') return null;

      const a = Number(primeiro);
      const b = Number(segundo);
      if (!Number.isInteger(a) || !Number.isInteger(b)) return null;
      if (a < 0 || b < 0 || a > limite || b > limite) return null;
      if (a === limite && b !== limite) return 0;
      if (b === limite && a !== limite) return 1;
      return null;
    };

    const nomes = [];
    for (const confronto of pre) {
      const indice = vencedorDoPre(confronto);
      if (indice === null) continue;
      nomes.push(...[...form.querySelectorAll(
        `[data-mc-slot^="${confronto.id}:${indice}:"]`
      )]
        .map((input) => input.value.trim())
        .filter(Boolean));
    }

    return [...new Set(nomes)];
  };

  const posicionar = () => {
    if (!inputAtual || painel.hidden) return;
    const rect = inputAtual.getBoundingClientRect();
    const largura = Math.min(360, Math.max(rect.width, 250));
    let esquerda = rect.left;
    if (esquerda + largura > window.innerWidth - 8) {
      esquerda = Math.max(8, window.innerWidth - largura - 8);
    }

    painel.style.width = `${largura}px`;
    painel.style.left = `${esquerda}px`;
    painel.style.transform = 'none';

    const espacoAbaixo = window.innerHeight - rect.bottom - 14;
    if (espacoAbaixo >= 140 || rect.top < 220) {
      painel.style.top = `${rect.bottom + 6}px`;
      painel.style.maxHeight = `${Math.max(120, Math.min(300, espacoAbaixo))}px`;
    } else {
      painel.style.top = `${rect.top - 6}px`;
      painel.style.transform = 'translateY(-100%)';
      painel.style.maxHeight = `${Math.max(120, Math.min(300, rect.top - 14))}px`;
    }
  };

  const fechar = ({ limpar = true } = {}) => {
    clearTimeout(timer);
    painel.hidden = true;
    if (limpar) painel.innerHTML = '';
    inputAtual?.setAttribute('aria-expanded', 'false');
    inputAtual?.removeAttribute('aria-activedescendant');
    resultados = [];
    ativo = -1;
  };

  const atualizarCidade = (input, cidade) => {
    const alvo = form.querySelector(
      `[data-cidade-slot="${input.dataset.mcSlot}"]`
    );
    if (!alvo) return;
    alvo.textContent = cidade ?? '';
    alvo.hidden = !cidade;
  };

  const definirAtivo = (indice) => {
    const itens = [...painel.querySelectorAll('[role="option"]')];
    const proximo = Math.max(0, Math.min(itens.length - 1, indice));
    itens.forEach((item, posicao) => {
      item.setAttribute('aria-selected', posicao === proximo ? 'true' : 'false');
    });

    const alvo = itens[proximo];
    if (!alvo) {
      ativo = -1;
      inputAtual?.removeAttribute('aria-activedescendant');
      return;
    }

    ativo = proximo;
    alvo.scrollIntoView({ block: 'nearest' });
    inputAtual?.setAttribute('aria-activedescendant', alvo.id);
  };

  const mostrar = (input, lista, { erro = null, nota = null } = {}) => {
    inputAtual = input;
    resultados = lista;
    ativo = -1;
    input.removeAttribute('aria-activedescendant');

    const itens = lista.map((resultado, indice) => `
      <button
        class="chave-busca__item"
        type="button"
        role="option"
        id="busca-mc-${indice}"
        tabindex="-1"
        aria-selected="false"
        data-busca-indice="${indice}"
      >
        <span class="chave-busca__nome">${escaparHtml(resultado.nome)}</span>
        <span class="chave-busca__cidade">${escaparHtml(
          resultado.cidade || (resultado.local ? 'Sem conta vinculada' : 'Sem cidade informada')
        )}</span>
      </button>
    `);

    const aviso = erro
      ? `<p class="chave-busca__nota chave-busca__nota--erro" role="alert">${escaparHtml(erro)}</p>`
      : (nota ? `<p class="chave-busca__nota">${escaparHtml(nota)}</p>` : '');

    painel.innerHTML = `${itens.join('')}${aviso}`;
    painel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    posicionar();
  };

  const locais = (termo) => {
    const busca = normalizarNomeMc(termo);
    return nomesDaPreFase()
      .filter((nome) => !busca || normalizarNomeMc(nome).includes(busca))
      .map((nome) => ({ id: null, nome, cidade: null, local: true }));
  };

  const buscar = async (input) => {
    const termo = input.value.trim();
    const locaisAgora = locais(termo);

    if (termo.length < 2) {
      if (locaisAgora.length === 0) {
        fechar();
        return;
      }
      mostrar(input, locaisAgora, {
        nota: 'Digite pelo menos 2 letras para procurar contas de MC.'
      });
      return;
    }

    const minhaSequencia = (sequencia += 1);
    mostrar(input, locaisAgora, { nota: 'Buscando contas de MC…' });

    let resposta;
    try {
      resposta = await buscarMcsCadastrados(termo);
    } catch (erro) {
      resposta = { data: null, error: erro };
    }

    if (minhaSequencia !== sequencia || inputAtual !== input) return;

    if (resposta.error) {
      console.error('[ValeRANK] Falha na busca de MCs cadastrados.', resposta.error);
      mostrar(input, locaisAgora, {
        erro: 'Não foi possível buscar as contas de MC agora.'
      });
      return;
    }

    const contas = (resposta.data ?? []).filter(Boolean);
    const nomesContas = new Set(
      contas.map((conta) => normalizarNomeMc(conta.nome))
    );
    const lista = [
      ...contas.map((conta) => ({ ...conta, local: false })),
      ...locaisAgora.filter((local) => !nomesContas.has(normalizarNomeMc(local.nome)))
    ];

    mostrar(input, lista, {
      nota: lista.length
        ? null
        : 'Nenhuma conta encontrada. Salve o nome digitado para cadastrar sem vínculo.'
    });
  };

  const escolher = async (input, resultado) => {
    if (!input || !resultado) return;

    if (!resultado.id) {
      input.value = resultado.nome;
      input.dataset.usuarioId = '';
      delete input.dataset.nomeVinculado;
      atualizarCidade(input, '');
      fechar();
      input.focus();
      return;
    }

    if (vinculando) return;
    vinculando = true;
    const valorAnterior = input.value;
    input.value = resultado.nome;
    input.readOnly = true;
    fechar({ limpar: false });

    try {
      const { data, error } = await vincularMcNaBatalha(
        atual.batalha.id,
        resultado.id
      );

      if (error) {
        console.error('[ValeRANK] Falha ao vincular o MC ao nome.', error);
        input.value = valorAnterior;
        toast(
          error.code === '23505'
            ? 'Este nome já está vinculado a outra conta nesta batalha.'
            : 'Não foi possível vincular esta conta agora.',
          'erro'
        );
        input.focus();
        return;
      }

      const dados = data ?? {};
      const nome = dados.nome ?? resultado.nome;
      const cidade = dados.cidade ?? resultado.cidade ?? null;

      input.value = nome;
      input.dataset.usuarioId = resultado.id;
      input.dataset.nomeVinculado = nome;

      const existente = atual.mcs.find((mc) => mc.id === dados.mc_id);
      if (existente) {
        existente.nome = nome;
        existente.usuario_id = resultado.id;
        existente.cidade = cidade;
      } else {
        atual.mcs.push({
          id: dados.mc_id,
          nome,
          apelidos: [],
          usuario_id: resultado.id,
          cidade
        });
      }

      atualizarCidade(input, cidade);
      toast(`MC vinculado: ${nome}.`, 'sucesso');
      input.focus();
    } finally {
      input.readOnly = false;
      vinculando = false;
    }
  };

  form.addEventListener('input', (evento) => {
    const input = evento.target.closest('[data-mc-slot]');
    if (!input) return;

    // Digitou de novo: o vínculo antigo deixa de valer até escolher na lista.
    const vinculado = input.dataset.nomeVinculado;
    if (vinculado && input.value.trim() !== vinculado) {
      input.dataset.usuarioId = '';
      delete input.dataset.nomeVinculado;
      atualizarCidade(input, '');
    }

    clearTimeout(timer);
    timer = setTimeout(() => buscar(input), 250);
  });

  form.addEventListener('focusin', (evento) => {
    const input = evento.target.closest('[data-mc-slot]');
    if (!input) return;
    if (input.dataset.usuarioId && input.value.trim() === input.dataset.nomeVinculado) {
      return;
    }
    buscar(input);
  });

  form.addEventListener('keydown', (evento) => {
    const input = evento.target.closest('[data-mc-slot]');
    if (!input || painel.hidden) return;

    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      definirAtivo(ativo + 1);
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      definirAtivo(ativo < 0 ? resultados.length - 1 : ativo - 1);
    } else if (evento.key === 'Enter' && ativo >= 0) {
      evento.preventDefault();
      escolher(input, resultados[ativo]);
    } else if (evento.key === 'Escape') {
      fechar();
    }
  });

  painel.addEventListener('pointerdown', (evento) => {
    const item = evento.target.closest('[data-busca-indice]');
    if (!item) return;
    evento.preventDefault();
    escolher(inputAtual, resultados[Number(item.dataset.buscaIndice)]);
  });

  form.addEventListener('focusout', () => {
    setTimeout(() => {
      if (painel.contains(document.activeElement)) return;
      fechar();
    }, 150);
  });

  const aoRedimensionar = () => posicionar();
  const aoRolar = (evento) => {
    if (painel.contains(evento.target)) return;
    fechar();
  };

  window.addEventListener('resize', aoRedimensionar);
  window.addEventListener('scroll', aoRolar, true);

  limparBuscaMcs = () => {
    clearTimeout(timer);
    sequencia += 1;
    window.removeEventListener('resize', aoRedimensionar);
    window.removeEventListener('scroll', aoRolar, true);
  };
}

function ligarRotulosAusente(form) {
  const atualizar = (confrontoId) => {
    const select = form.querySelector(`[data-ausente="${confrontoId}"]`);
    if (!select) return;

    for (const opcao of select.querySelectorAll('option[value="0"], option[value="1"]')) {
      const indice = Number(opcao.value);
      const nomes = [...form.querySelectorAll(
        `[data-mc-slot^="${confrontoId}:${indice}:"]`
      )]
        .map((input) => input.value.trim())
        .filter(Boolean);

      opcao.textContent = nomes.length ? nomes.join(' + ') : `Espaço ${indice + 1}`;
    }
  };

  form.querySelectorAll('[data-mc-slot]').forEach((input) => {
    const [confrontoId] = input.dataset.mcSlot.split(':');
    input.addEventListener('input', () => atualizar(confrontoId));
  });
}

function montarPasso4(container, params) {
  const edicao = atual.edicao;
  const formSetup = container.querySelector('[data-form-setup-chave]');

  formSetup?.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparErroChave(container);

    const tamanhoChave = Number(edicao.tamanho_chave);
    const formato = edicao.formato_chave;
    let quantidadePreFase = 0;
    let quantidadeLados = null;

    if (formato === 'pre-fase') {
      quantidadePreFase = lerInteiro(
        formSetup.elements.namedItem('quantidade_pre_fase')?.value
      );
      const maximo = limitesLadosChave(tamanhoChave, 'pre-fase').maximo - tamanhoChave;

      if (quantidadePreFase === null || quantidadePreFase < 1 || quantidadePreFase > maximo) {
        erroChave(container, `Informe de 1 a ${maximo} confrontos de pré-fase.`);
        return;
      }
    } else if (formato === 'repescagem') {
      quantidadeLados = lerInteiro(
        formSetup.elements.namedItem('quantidade_lados')?.value
      );
      const limites = limitesLadosChave(tamanhoChave, 'repescagem');

      if (
        quantidadeLados === null
        || quantidadeLados < limites.minimo
        || quantidadeLados > limites.maximo
      ) {
        erroChave(
          container,
          `A repescagem desta chave aceita de ${limites.minimo} a ${limites.maximo} lados.`
        );
        return;
      }
    }

    let estrutura;
    try {
      estrutura = montarEstruturaChave({
        tamanhoChave,
        formatoChave: formato,
        quantidadePreFase,
        quantidadeLados,
        sorteioFases: Boolean(edicao.sorteio_fases),
        rounds: edicao.rounds
      });
    } catch (erro) {
      erroChave(container, erro.message);
      return;
    }

    if (atual.confrontos.length > 0) {
      const ok = await confirmar({
        titulo: 'Montar a chave de novo?',
        texto: 'Os confrontos, os lados e os resultados atuais são apagados. Os MCs continuam cadastrados.',
        rotuloConfirmar: 'Montar de novo',
        perigoso: true
      });
      if (!ok) return;
    }

    const botao = formSetup.querySelector('[data-acao="montar-chave"]');
    definirCarregando(botao, true, 'Montando…');

    try {
      const { error } = await salvarEdicao({
        batalhaId: params.id,
        edicaoId: edicao.id,
        versao: edicao.versao,
        payload: montarPayload({
          edicao,
          lados: [],
          confrontos: estrutura
        })
      });
      if (error) throw error;

      salvarConfigChave(edicao.id, {
        tamanhoChave,
        formatoChave: formato,
        quantidadePreFase,
        quantidadeLados
      });

      toast('Chave montada.', 'sucesso');
      await recarregarRota();
    } catch (erro) {
      console.error('[ValeRANK] Falha ao montar a chave.', erro);
      erroChave(container, mensagemErroAuth(erro));
      definirCarregando(botao, false);
    }
  });

  container.querySelector('[data-acao="recomecar-chave"]')?.addEventListener(
    'click',
    async (evento) => {
      const ok = await confirmar({
        titulo: 'Recomeçar a chave?',
        texto: 'Os confrontos, os lados e os resultados desta chave são apagados. Os MCs continuam cadastrados.',
        rotuloConfirmar: 'Recomeçar',
        perigoso: true
      });
      if (!ok) return;

      const botao = evento.currentTarget;
      definirCarregando(botao, true, 'Apagando…');

      try {
        const { error } = await salvarEdicao({
          batalhaId: params.id,
          edicaoId: edicao.id,
          versao: edicao.versao,
          payload: montarPayload({ edicao, lados: [], confrontos: [] })
        });
        if (error) throw error;

        apagarConfigChave(edicao.id);
        toast('Chave apagada.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao apagar a chave.', erro);
        erroChave(container, mensagemErroAuth(erro));
        definirCarregando(botao, false);
      }
    }
  );

  const form = container.querySelector('[data-form-chave]');
  if (!form) return;

  ligarControlesChave(form);
  ligarRotulosAusente(form);
  ligarSorteioFases(form);
  ligarBuscaMcs(form, atual.confrontos, edicao);

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparErroChave(container);

    const confrontos = atual.confrontos.map((confronto) => ({
      ...confronto,
      lados: [confronto.lados?.[0] ?? null, confronto.lados?.[1] ?? null],
      placar: { ...(confronto.placar ?? {}) }
    }));

    try {
      await preencherSlots(form, confrontos, edicao);
    } catch (erro) {
      erroChave(container, mensagemErroAuth(erro));
      return;
    }

    for (const confronto of confrontos) {
      const resultado = lerResultadoDoFormulario(form, confronto, edicao.rounds);
      if (resultado.erro) {
        erroChave(
          container,
          `Confronto ${confronto.ordem} (${rotuloFase(confronto.fase)}): ${resultado.erro}`
        );
        return;
      }

      confronto.vencedor = resultado.vencedor;
      confronto.placar = resultado.placar;
      confronto.wo = resultado.wo;
      confronto.ausente = resultado.ausente;
      confronto.rounds = Number(confronto.rounds ?? edicao.rounds);
      confronto.twolala = null;
    }

    const sincronizados = sincronizarVencedores({ edicao, confrontos });

    const incompleto = sincronizados
      .filter((confronto) => confronto.fase === 'pre' || confronto.fase === 'primeira')
      .find((confronto) => !confronto.lados[0] || !confronto.lados[1]);

    if (incompleto) {
      erroChave(
        container,
        `Preencha os dois lados do confronto ${incompleto.ordem} da ${rotuloFase(incompleto.fase)}.`
      );
      return;
    }

    if (edicao.sorteio_fases) {
      const erroSorteio = validarSorteioDasFases({
        confrontos: sincronizados,
        tamanhoChave: edicao.tamanho_chave
      });
      if (erroSorteio) {
        erroChave(container, erroSorteio);
        return;
      }
    }

    let lados;
    try {
      lados = montarLadosUsados(sincronizados);
    } catch (erro) {
      erroChave(container, erro.message);
      return;
    }

    const nomesPorId = new Map(atual.mcs.map((mc) => [mc.id, mc.nome]));

    const erros = validarParticipantes(lados, {
      tamanhoLado: Number(edicao.tamanho_lado),
      nomesPorId
    });
    if (Object.keys(erros).length) {
      erroChave(container, Object.values(erros).join(' '));
      return;
    }

    const erroVencedores = validarVencedoresDaPreFase(sincronizados, {
      lados,
      nomesPorId
    });
    if (erroVencedores) {
      erroChave(container, erroVencedores);
      return;
    }

    const erroTotal = validarTotalDeMcs({
      edicao,
      confrontos: sincronizados,
      lados
    });
    if (erroTotal) {
      erroChave(container, erroTotal);
      return;
    }

    const erroRepescagem = validarRepescagem(sincronizados);
    if (erroRepescagem) {
      erroChave(container, erroRepescagem);
      return;
    }

    const erroRepetido = validarLadosRepetidos(sincronizados);
    if (erroRepetido) {
      erroChave(container, erroRepetido);
      return;
    }

    const botao = form.querySelector('[data-acao="salvar-chave"]');
    definirCarregando(botao, true, 'Salvando…');

    try {
      const { data, error } = await salvarEdicao({
        batalhaId: params.id,
        edicaoId: edicao.id,
        versao: edicao.versao,
        payload: montarPayload({
          edicao,
          lados,
          confrontos: sincronizados
        })
      });
      if (error) throw error;

      atual.edicao.versao = data?.versao ?? atual.edicao.versao;
      toast('Chave e resultados salvos.', 'sucesso');
      await recarregarRota();
    } catch (erro) {
      console.error('[ValeRANK] Falha ao salvar a chave.', erro);
      erroChave(container, mensagemErroAuth(erro));
      definirCarregando(botao, false);
    }
  });
}

function montarPasso6(container, params) {
  const form = container.querySelector('[data-form-passo="6"]');
  if (!form) return;

  const edicao = atual.edicao;
  const lerMvp = () => form.elements.namedItem('mvp_mc_id')?.value || null;

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limparErroGeral(form);

    salvarComBotao({
      form,
      botao: form.querySelector('[data-acao="salvar-rascunho"]'),
      payload: montarPayload({
        edicao: { ...edicao, mvp_mc_id: lerMvp() },
        lados: atual.lados,
        confrontos: atual.confrontos
      }),
      aoConcluir: () => recarregarRota()
    });
  });

  form.querySelector('[data-acao="publicar"]')?.addEventListener('click', async () => {
    limparErroGeral(form);
    const botao = form.querySelector('[data-acao="publicar"]');
    definirCarregando(botao, true, 'Publicando…');

    try {
      const { data, error } = await salvarEdicao({
        batalhaId: params.id,
        edicaoId: edicao.id,
        versao: edicao.versao,
        payload: montarPayload({
          edicao: { ...edicao, mvp_mc_id: lerMvp() },
          lados: atual.lados,
          confrontos: atual.confrontos
        })
      });
      if (error) throw error;

      const publicacao = await publicarEdicao({ edicaoId: edicao.id, versao: data.versao });
      if (publicacao.error) throw publicacao.error;

      toast('Edição publicada.', 'sucesso');
      await recarregarRota();
    } catch (erro) {
      console.error('[ValeRANK] Falha ao publicar a edição.', erro);
      toast(mensagemErroAuth(erro), 'erro');
      await recarregarRota();
    }
  });

  form.querySelector('[data-acao="excluir-rascunho"]')?.addEventListener('click', async (evento) => {
    const botao = evento.currentTarget;
    const ok = await confirmar({
      titulo: `Excluir o rascunho de ${rotuloEdicao(edicao)}?`,
      texto: 'O rascunho e os confrontos dele são apagados.',
      rotuloConfirmar: 'Excluir rascunho',
      perigoso: true
    });
    if (!ok) return;

    definirCarregando(botao, true, 'Excluindo…');
    try {
      const { error } = await excluirEdicao({ edicaoId: edicao.id, confirmacao: 'excluir' });
      if (error) throw error;
      toast('Rascunho excluído.', 'sucesso');
      navegar(`/batalhas/${params.id}/edicoes`);
    } catch (erro) {
      console.error('[ValeRANK] Falha ao excluir o rascunho.', erro);
      toast(mensagemErroAuth(erro), 'erro');
      definirCarregando(botao, false);
    }
  });
}

function montarExistente(container, params) {
  if (atual.edicao?.status === 'publicada') return;

  if (atual.passo === 1) montarPasso1(container, params);
  else if (atual.passo === 2) montarPasso2(container, params);
  else if (atual.passo === 3) montarPasso3(container, params);
  else if (atual.passo === 4) montarPasso4(container, params);
  else if (atual.passo === 5) return;
  else montarPasso6(container, params);
}

