import {
  gerarConfrontosDaChave,
  limitesLadosChave,
  montarChaveamento,
  montarEntradaPontuacao,
  montarSnapshotRegras,
  pendenciasSnapshot,
  resumoPublicacao,
  sincronizarVencedores,
  sugerirNumeroEdicao,
  validarEdicao,
  validarParticipantes
} from '../core/edicao.js';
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
import { renderizarEdicao, renderizarListaLados, textoLimites } from './batalha-edicao-html.js';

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

function validarCabecalho({ numero, data, temporada_id: temporadaId }) {
  const erros = {};
  const valor = lerInteiro(numero);

  if (valor === null || valor < 1) {
    erros.numero = 'Informe um número inteiro maior que zero.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data ?? ''))) {
    erros.data = 'Informe uma data válida.';
  }

  if (!String(temporadaId ?? '').trim()) {
    erros.temporada_id = 'Escolha a temporada.';
  }

  return erros;
}

function montarPayload({ edicao, lados = [], confrontos = [] }) {
  const especial = Boolean(edicao.especial);

  return {
    numero: Number(edicao.numero),
    data: String(edicao.data ?? '').slice(0, 10),
    temporada_id: edicao.temporada_id,
    tamanho_lado: Number(edicao.tamanho_lado),
    lados_por_confronto: 2,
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

  return {
    batalha: batalhaResp.batalha,
    edicoes: lista.edicoes,
    temporadas: lista.temporadas,
    mcs: mcsResp.mcs,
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
    const confrontos = novo ? [] : carregado.confrontos;
    const mcs = novo ? [] : carregado.mcs;

    let dados = {
      passo,
      batalha: carregado.batalha,
      edicao,
      temporadas: carregado.temporadas,
      sugestaoNumero: sugerirNumeroEdicao(carregado.edicoes),
      lados,
      confrontos,
      mcs,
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
      confrontos: [...confrontos],
      ladosMudou: false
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

function redesenharLados(container) {
  const alvo = container.querySelector('[data-lista-lados]');
  if (!alvo) return;
  alvo.innerHTML = renderizarListaLados({ lados: atual.lados, mcs: atual.mcs });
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
          tamanho_lado: tamanhoLado,
          lados_por_confronto: 2,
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

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limparErros(form);
    limparErroGeral(form);

    const dados = {
      numero: form.elements.namedItem('numero')?.value,
      data: form.elements.namedItem('data')?.value,
      temporada_id: form.elements.namedItem('temporada_id')?.value,
      conta_pontos: Boolean(form.elements.namedItem('conta_pontos')?.checked)
    };
    const erros = validarCabecalho(dados);
    if (Object.keys(erros).length) {
      aplicarErros(form, erros);
      return;
    }

    sessionStorage.setItem(CHAVE_NOVA, JSON.stringify({
      ...dados,
      numero: Number(dados.numero),
      batalha_id: params.id
    }));
    irPara(params.id, 'nova', 2);
  });
}

function montarPasso1(container, params) {
  const form = container.querySelector('[data-form-passo="1"]');
  if (!form) return;

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limparErros(form);
    limparErroGeral(form);

    const numero = lerInteiro(form.elements.namedItem('numero')?.value);
    const data = form.elements.namedItem('data')?.value;
    const temporadaId = form.elements.namedItem('temporada_id')?.value;
    const contaPontos = Boolean(form.elements.namedItem('conta_pontos')?.checked);

    const erros = validarCabecalho({ numero, data, temporada_id: temporadaId });
    if (Object.keys(erros).length) {
      aplicarErros(form, erros);
      return;
    }

    const edicaoAtualizada = {
      ...atual.edicao,
      numero,
      data,
      temporada_id: temporadaId,
      conta_pontos: contaPontos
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

      const edicaoAtualizada = {
        ...atual.edicao,
        tamanho_lado: tamanhoLado,
        lados_por_confronto: 2,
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
          confrontos: (mudouChave || mudouTamanhoLado) ? [] : atual.confrontos
        })
      });
      if (error) throw error;

      if (mudouTamanhoLado && atual.lados.length > 0) {
        toast('Formato do lado mudou: lados e confrontos apagados para montar de novo.', 'info');
      } else if (mudouChave) {
        toast('Chave e confrontos apagados para montar de novo.', 'info');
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

function montarPasso4(container, params) {
  const edicao = atual.edicao;

  const formMc = container.querySelector('[data-form-mc]');
  formMc?.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const campoNome = formMc.elements.namedItem('nome');
    const alvoErro = formMc.querySelector('[data-erro="nome"]');
    if (alvoErro) {
      alvoErro.textContent = '';
      alvoErro.hidden = true;
    }

    const nome = campoNome?.value.trim() ?? '';
    if (nome.length < 2 || nome.length > 80) {
      if (alvoErro) {
        alvoErro.textContent = 'O nome precisa ter de 2 a 80 caracteres.';
        alvoErro.hidden = false;
      }
      campoNome?.focus();
      return;
    }

    const apelidos = (formMc.elements.namedItem('apelidos')?.value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const botao = formMc.querySelector('[data-acao="salvar-mc"]');
    definirCarregando(botao, true, 'Salvando…');
    try {
      const { error } = await salvarMc({ batalhaId: params.id, nome, apelidos });
      if (error) throw error;
      toast('MC cadastrado.', 'sucesso');
      await recarregarRota();
    } catch (erro) {
      console.error('[ValeRANK] Falha ao cadastrar o MC.', erro);
      const mensagem = mensagemErroAuth(erro);
      if (alvoErro) {
        alvoErro.textContent = mensagem;
        alvoErro.hidden = false;
      }
      toast(mensagem, 'erro');
      definirCarregando(botao, false);
    }
  });

  const formLado = container.querySelector('[data-form-lado]');
  formLado?.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const alvoErro = formLado.querySelector('[data-erro="lado"]');
    const mostrar = (mensagem) => {
      if (alvoErro) {
        alvoErro.textContent = mensagem;
        alvoErro.hidden = false;
      }
    };
    if (alvoErro) alvoErro.hidden = true;

    const nome = (formLado.elements.namedItem('lado_nome')?.value ?? '').trim();
    const integrantes = [];
    for (let indice = 1; indice <= Number(edicao.tamanho_lado); indice += 1) {
      integrantes.push(formLado.elements.namedItem(`lado_mc_${indice}`)?.value ?? '');
    }

    if (integrantes.some((id) => !id)) {
      mostrar('Escolha todos os MCs do lado.');
      return;
    }
    if (new Set(integrantes).size !== integrantes.length) {
      mostrar('Há MC repetido no mesmo lado.');
      return;
    }

    const usados = new Set(atual.lados.flatMap((lado) => lado.integrantes));
    if (integrantes.some((id) => usados.has(id))) {
      mostrar('Um dos MCs já está em outro lado.');
      return;
    }

    atual.lados.push({
      id: crypto.randomUUID(),
      nome: nome || null,
      ordem: atual.lados.length + 1,
      integrantes
    });
    atual.ladosMudou = true;
    redesenharLados(container);
    formLado.reset();
  });

  container.querySelector('[data-lista-lados]')?.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-acao]');
    if (!botao) return;

    const acao = botao.dataset.acao;
    const indice = atual.lados.findIndex((lado) => lado.id === botao.dataset.id);
    if (indice < 0) return;

    if (acao === 'remover-lado') {
      atual.lados.splice(indice, 1);
    } else if (acao === 'subir-lado' && indice > 0) {
      [atual.lados[indice - 1], atual.lados[indice]] = [atual.lados[indice], atual.lados[indice - 1]];
    } else if (acao === 'descer-lado' && indice < atual.lados.length - 1) {
      [atual.lados[indice], atual.lados[indice + 1]] = [atual.lados[indice + 1], atual.lados[indice]];
    } else {
      return;
    }

    atual.lados.forEach((lado, posicao) => {
      lado.ordem = posicao + 1;
    });
    atual.ladosMudou = true;
    redesenharLados(container);
  });

  container.querySelector('[data-acao="salvar-lados"]')?.addEventListener('click', async (evento) => {
    limparErroChave(container);

    if (atual.lados.length > 0) {
      const erros = validarParticipantes(atual.lados, {
        tamanhoLado: Number(edicao.tamanho_lado)
      });
      if (Object.keys(erros).length) {
        erroChave(container, Object.values(erros).join(' '));
        return;
      }
    }

    const tinhaChave = atual.confrontos.length > 0;
    const confrontos = atual.ladosMudou ? [] : atual.confrontos;
    const botao = evento.currentTarget;
    definirCarregando(botao, true, 'Salvando…');

    try {
      const { error } = await salvarEdicao({
        batalhaId: params.id,
        edicaoId: edicao.id,
        versao: edicao.versao,
        payload: montarPayload({ edicao, lados: atual.lados, confrontos })
      });
      if (error) throw error;
      toast(
        atual.ladosMudou && tinhaChave
          ? 'Lados salvos. A chave foi apagada; gere de novo.'
          : 'Lados salvos.',
        'sucesso'
      );
      await recarregarRota();
    } catch (erro) {
      console.error('[ValeRANK] Falha ao salvar os lados.', erro);
      const mensagem = mensagemErroAuth(erro);
      erroChave(container, mensagem);
      definirCarregando(botao, false);
    }
  });

  container.querySelector('[data-acao="gerar-chave"]')?.addEventListener('click', async (evento) => {
    limparErroChave(container);

    const limite = limitesLadosChave(edicao.tamanho_chave, edicao.formato_chave);
    if (atual.lados.length < limite.minimo || atual.lados.length > limite.maximo) {
      erroChave(
        container,
        `Este formato pede de ${limite.minimo} a ${limite.maximo} lados. Você tem ${atual.lados.length}.`
      );
      return;
    }

    const erros = validarParticipantes(atual.lados, {
      tamanhoLado: Number(edicao.tamanho_lado)
    });
    if (Object.keys(erros).length) {
      erroChave(container, Object.values(erros).join(' '));
      return;
    }

    const modo = container.querySelector('#modo_sorteio')?.value ?? 'sorteio';
    let chave;
    try {
      chave = montarChaveamento(edicao, atual.lados, { embaralhar: modo === 'sorteio' });
    } catch (erro) {
      erroChave(container, erro.message);
      return;
    }

    const confrontos = gerarConfrontosDaChave({ chave, rounds: edicao.rounds });
    const botao = evento.currentTarget;
    definirCarregando(botao, true, 'Gerando…');

    try {
      const { error } = await salvarEdicao({
        batalhaId: params.id,
        edicaoId: edicao.id,
        versao: edicao.versao,
        payload: montarPayload({ edicao, lados: atual.lados, confrontos })
      });
      if (error) throw error;
      toast('Chave gerada.', 'sucesso');
      irPara(params.id, edicao.id, 5);
    } catch (erro) {
      console.error('[ValeRANK] Falha ao gerar a chave.', erro);
      const mensagem = mensagemErroAuth(erro);
      erroChave(container, mensagem);
      definirCarregando(botao, false);
    }
  });

  container.querySelector('[data-acao="apagar-chave"]')?.addEventListener('click', async (evento) => {
    const botao = evento.currentTarget;
    const ok = await confirmar({
      titulo: 'Apagar a chave?',
      texto: 'Os confrontos e os resultados já lançados são apagados. Os lados continuam.',
      rotuloConfirmar: 'Apagar chave',
      perigoso: true
    });
    if (!ok) return;

    definirCarregando(botao, true, 'Apagando…');
    try {
      const { error } = await salvarEdicao({
        batalhaId: params.id,
        edicaoId: edicao.id,
        versao: edicao.versao,
        payload: montarPayload({ edicao, lados: atual.lados, confrontos: [] })
      });
      if (error) throw error;
      toast('Chave apagada.', 'sucesso');
      await recarregarRota();
    } catch (erro) {
      console.error('[ValeRANK] Falha ao apagar a chave.', erro);
      const mensagem = mensagemErroAuth(erro);
      erroChave(container, mensagem);
      definirCarregando(botao, false);
    }
  });
}

function montarPasso5(container, params) {
  const form = container.querySelector('[data-form-passo="5"]');
  if (!form) return;

  form.querySelectorAll('[data-wo]').forEach((caixa) => {
    caixa.addEventListener('change', () => {
      const bloco = form.querySelector(`[data-campo-ausente="${caixa.dataset.wo}"]`);
      if (bloco) bloco.hidden = !caixa.checked;
    });
  });

  const selectsRepescagem = [...form.querySelectorAll('[data-repescagem]')];
  const sincronizarRepescagem = () => {
    const escolhidos = new Set(selectsRepescagem.map((select) => select.value).filter(Boolean));
    for (const select of selectsRepescagem) {
      for (const opcao of select.options) {
        if (!opcao.value) continue;
        opcao.disabled = escolhidos.has(opcao.value) && select.value !== opcao.value;
      }
    }
  };
  selectsRepescagem.forEach((select) => select.addEventListener('change', sincronizarRepescagem));
  sincronizarRepescagem();

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparErroGeral(form);

    const edicao = atual.edicao;
    const confrontos = atual.confrontos.map((confronto) => {
      const selectsRepescagem = [
        ...form.querySelectorAll(`[data-repescagem="${confronto.id}"]`)
      ].filter((select) => select.value);

      if (selectsRepescagem.length > 0) {
        const lados = [...confronto.lados];
        for (const select of selectsRepescagem) {
          lados[Number(select.dataset.indice)] = select.value;
        }
        return { ...confronto, lados };
      }

      if (!confronto.lados[0] || !confronto.lados[1]) return confronto;

      const vencedor = form.querySelector(`input[name="vencedor_${confronto.id}"]:checked`)?.value ?? null;
      const placar = {};
      confronto.lados.forEach((ladoId, indice) => {
        const valor = form.querySelector(`[name="placar_${confronto.id}_${indice}"]`)?.value ?? '';
        if (valor !== '') placar[ladoId] = Number(valor);
      });
      const rounds = Number(
        form.querySelector(`[name="rounds_${confronto.id}"]`)?.value ?? edicao.rounds
      );
      const wo = Boolean(form.querySelector(`[name="wo_${confronto.id}"]`)?.checked);
      const ausente = wo
        ? (form.querySelector(`[name="ausente_${confronto.id}"]`)?.value || null)
        : null;

      return { ...confronto, vencedor, placar, rounds, wo, ausente };
    });

    for (const confronto of confrontos) {
      if (confronto.wo && !confronto.ausente) {
        erroNoFormulario(form, 'Diga quem faltou no W.O. de um confronto.');
        return;
      }
      if (confronto.wo && confronto.vencedor && confronto.ausente === confronto.vencedor) {
        erroNoFormulario(form, 'Quem faltou no W.O. não pode ser o vencedor.');
        return;
      }
      for (const valor of Object.values(confronto.placar ?? {})) {
        if (!Number.isInteger(valor) || valor < 0) {
          erroNoFormulario(form, 'Os gols do placar precisam ser números inteiros, zero ou mais.');
          return;
        }
      }
    }

    const sincronizados = sincronizarVencedores({ edicao, confrontos });
    const botao = form.querySelector('[data-acao="salvar-resultados"]');
    definirCarregando(botao, true, 'Salvando…');

    try {
      const { error } = await salvarEdicao({
        batalhaId: params.id,
        edicaoId: edicao.id,
        versao: edicao.versao,
        payload: montarPayload({ edicao, lados: atual.lados, confrontos: sincronizados })
      });
      if (error) throw error;
      toast('Resultados salvos.', 'sucesso');
      await recarregarRota();
    } catch (erro) {
      console.error('[ValeRANK] Falha ao salvar os resultados.', erro);
      const mensagem = mensagemErroAuth(erro);
      mostrarErroGeral(form, mensagem);
      toast(mensagem, 'erro');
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
      titulo: `Excluir o rascunho da edição ${edicao.numero}?`,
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
  else if (atual.passo === 5) montarPasso5(container, params);
  else montarPasso6(container, params);
}

