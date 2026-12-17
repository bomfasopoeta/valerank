import { valorCidade } from '../core/cidades.js';
import { montarResumoMc, normalizarCidade, validarCidade } from '../core/mc.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import {
  listarTitulosDoMc,
  salvarDestaquesMc,
  salvarMinhaCidade
} from '../dados/mc.js';
import { carregarDadosPublicos } from '../dados/publico.js';
import { carregarEstado, obterEstado } from '../estado.js';
import { recarregarRota } from '../router.js';
import { supabase } from '../supabase.js';
import { toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import { ligarSair } from '../ui/acoes-conta.js';
import { definirCarregando } from '../ui/formulario.js';
import { renderizarAreaMc, renderizarBuscaNomes } from './mc-html.js';

async function carregarPedidos() {
  const { data, error } = await supabase.rpc('listar_minhas_reivindicacoes_mc');
  if (error) return { erro: error, reivindicacoes: [] };
  return { erro: null, reivindicacoes: data ?? [] };
}

async function carregarResumos(reivindicacoes) {
  const ids = [...new Set(
    reivindicacoes
      .filter((pedido) => pedido.status === 'aprovada' && pedido.batalha_id)
      .map((pedido) => pedido.batalha_id)
  )];

  const dadosPorBatalha = new Map();

  await Promise.all(ids.map(async (id) => {
    const dados = await carregarDadosPublicos(id);
    dadosPorBatalha.set(id, dados);
  }));

  return montarResumoMc(reivindicacoes, dadosPorBatalha);
}

export const telaMc = {
  titulo: 'Meu perfil de MC — ValeRANK',
  async render() {
    const { perfil } = obterEstado();
    const pendente = perfil?.papel === 'mc_pendente';

    const podeEscolherDestaques = !pendente && perfil?.papel === 'mc';

    const [{ erro, reivindicacoes }, titulosResp] = await Promise.all([
      carregarPedidos(),
      podeEscolherDestaques
        ? listarTitulosDoMc()
        : Promise.resolve({ data: [], error: null })
    ]);
    if (erro) {
      console.error('[ValeRANK] Falha ao carregar os pedidos de vínculo.', erro);
    }
    if (titulosResp?.error) {
      console.error('[ValeRANK] Falha ao carregar os títulos para destaque.', titulosResp.error);
    }

    const resumos = erro ? [] : await carregarResumos(reivindicacoes);

    return renderizarAreaMc({
      perfil,
      pendente,
      reivindicacoes,
      resumos,
      erroPedidos: Boolean(erro),
      titulosDestaques: titulosResp?.error ? [] : (titulosResp?.data ?? []),
      erroTitulosDestaques: titulosResp?.error ?? null
    });
  },
  montar(container) {
    ligarSair(container);

    const { perfil } = obterEstado();
    const pendente = perfil?.papel === 'mc_pendente';
    const cidadeAtual = normalizarCidade(perfil?.cidade ?? '');

    const formCidade = container.querySelector('[data-form="cidade-mc"]');
    const inputCidade = formCidade?.elements.namedItem('cidade');
    const erroCidade = formCidade?.querySelector('[data-erro="cidade"]');
    const botaoCidade = formCidade?.querySelector('[data-acao="salvar-cidade"]');

    formCidade?.addEventListener('submit', async (evento) => {
      evento.preventDefault();

      const escolhida = String(inputCidade?.value ?? '').trim();
      const cidade = escolhida
        ? (escolhida === cidadeAtual ? cidadeAtual : valorCidade(escolhida))
        : '';
      const mensagem = escolhida && !cidade
        ? 'Escolha uma cidade da lista do DDD 12.'
        : validarCidade(cidade);

      if (mensagem) {
        if (erroCidade) {
          erroCidade.textContent = mensagem;
          erroCidade.hidden = false;
        }
        inputCidade?.focus();
        return;
      }

      if (erroCidade) {
        erroCidade.textContent = '';
        erroCidade.hidden = true;
      }

      definirCarregando(botaoCidade, true, 'Salvando…');

      try {
        const { error } = await salvarMinhaCidade(cidade);
        if (error) throw error;

        toast(cidade ? 'Cidade salva.' : 'Cidade removida.', 'sucesso');
        await carregarEstado({ forcar: true });
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao salvar a cidade.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        definirCarregando(botaoCidade, false);
      }
    });

    inputCidade?.addEventListener('change', () => {
      if (erroCidade) erroCidade.hidden = true;
    });

    const formDestaques = container.querySelector('[data-form="destaques-mc"]');
    formDestaques?.addEventListener('submit', async (evento) => {
      evento.preventDefault();

      const botao = formDestaques.querySelector('[data-acao="salvar-destaques"]');
      const erroDestaques = formDestaques.querySelector('[data-erro="destaques"]');
      if (erroDestaques) {
        erroDestaques.textContent = '';
        erroDestaques.hidden = true;
      }

      const edicoes = [];
      const titulos = [];
      formDestaques.querySelectorAll('input[name="destaque"]:checked').forEach((input) => {
        if (input.dataset.edicaoId) edicoes.push(input.dataset.edicaoId);
        if (input.dataset.tituloId) titulos.push(input.dataset.tituloId);
      });

      definirCarregando(botao, true, 'Salvando…');
      try {
        const { error } = await salvarDestaquesMc(edicoes, titulos);
        if (error) throw error;
        toast('Destaques salvos.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao salvar os destaques do MC.', erro);
        const mensagem = mensagemErroAuth(erro);
        if (erroDestaques) {
          erroDestaques.textContent = mensagem;
          erroDestaques.hidden = false;
        }
        toast(mensagem, 'erro');
        definirCarregando(botao, false);
      }
    });

    const form = container.querySelector('[data-form="busca-mc"]');
    const input = form?.querySelector('input[name="termo"]');
    const botao = form?.querySelector('[data-acao="buscar"]');
    const area = container.querySelector('[data-resultado-busca]');

    form?.addEventListener('submit', async (evento) => {
      evento.preventDefault();

      const termo = String(input?.value ?? '').trim();
      if (termo.length < 2) {
        if (area) {
          area.innerHTML = '<p class="mc-vazio">Digite pelo menos 2 letras para procurar.</p>';
        }
        input?.focus();
        return;
      }

      if (botao) {
        botao.disabled = true;
        botao.setAttribute('aria-busy', 'true');
        botao.textContent = 'Procurando…';
      }

      try {
        const { data, error } = await supabase.rpc('buscar_nomes_mc', { p_termo: termo });
        if (error) throw error;

        if (area) {
          area.innerHTML = renderizarBuscaNomes({
            termo,
            resultados: data ?? [],
            pendente,
            buscou: true
          });
        }
      } catch (erro) {
        console.error('[ValeRANK] Falha ao buscar nomes de MC.', erro);
        if (area) {
          area.innerHTML = renderizarBuscaNomes({ termo, erro, buscou: true });
        }
      } finally {
        if (botao) {
          botao.disabled = false;
          botao.removeAttribute('aria-busy');
          botao.textContent = 'Procurar';
        }
      }
    });

    area?.addEventListener('click', async (evento) => {
      const alvo = evento.target.closest('[data-solicitar]');
      if (!alvo) return;

      const id = alvo.dataset.solicitar;
      const nome = alvo.dataset.nome || 'este nome';
      const batalha = alvo.dataset.batalha || 'esta batalha';
      if (!id) return;

      const ok = await confirmar({
        titulo: 'Pedir vínculo com este nome?',
        texto: `O organizador de ${batalha} vai confirmar que “${nome}” é você. O pedido fica pendente até a resposta.`,
        rotuloConfirmar: 'Pedir vínculo'
      });
      if (!ok) return;

      alvo.disabled = true;
      try {
        const { error } = await supabase.rpc('solicitar_vinculo_mc', { p_mc_id: id });
        if (error) throw error;
        toast('Pedido enviado. Aguarde a resposta do organizador.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao pedir o vínculo.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        alvo.disabled = false;
      }
    });

    const pedidos = container.querySelector('[data-pedidos-mc]');
    pedidos?.addEventListener('click', async (evento) => {
      const alvo = evento.target.closest('[data-cancelar]');
      if (!alvo) return;

      const id = alvo.dataset.cancelar;
      const nome = alvo.dataset.nome || 'este nome';
      if (!id) return;

      const ok = await confirmar({
        titulo: 'Cancelar o pedido?',
        texto: `O pedido para “${nome}” deixa de aparecer para o organizador. Você pode pedir de novo depois.`,
        rotuloConfirmar: 'Cancelar pedido',
        perigoso: true
      });
      if (!ok) return;

      alvo.disabled = true;
      try {
        const { error } = await supabase.rpc('cancelar_reivindicacao_mc', {
          p_reivindicacao_id: id
        });
        if (error) throw error;
        toast('Pedido cancelado.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao cancelar o pedido.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        alvo.disabled = false;
      }
    });
  }
};
