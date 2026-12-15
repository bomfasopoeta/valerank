import { mensagemErroAuth } from '../core/validacao-auth.js';
import { mensagensDaUniaoMc, normalizarTextoMc } from '../core/mc.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
import {
  desvincularMcDaBatalha,
  listarMcsDaBatalha,
  unirMcsDaBatalha
} from '../dados/mc.js';
import { obterEstado } from '../estado.js';
import { recarregarRota } from '../router.js';
import { supabase } from '../supabase.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import { renderizarFilaMc } from './mc-html.js';

function telaErro(erro) {
  return `
    <div class="secao batalha">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível abrir os pedidos de MC</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <a class="botao botao--fantasma" href="#/painel">Voltar ao painel</a>
        </div>
      </div>
    </div>
  `;
}

export const telaBatalhaMcs = {
  titulo: 'MCs da batalha — ValeRANK',
  async render({ params }) {
    const [resultado, fila, equipe, listaMcs] = await Promise.all([
      carregarBatalhaComStatus(params.id),
      supabase.rpc('listar_reivindicacoes_batalha', { p_batalha_id: params.id }),
      supabase.rpc('equipe_batalha', { p_batalha_id: params.id }),
      listarMcsDaBatalha(params.id)
    ]);

    if (resultado.erro) return telaErro(resultado.erro);

    const { perfil } = obterEstado();
    const reivindicacoes = fila.error ? [] : (fila.data ?? []);

    // Com pedidos, o próprio RPC diz quem decide. Na fila vazia, a equipe
    // resolve para o co-organizador não ver o aviso de "só acompanha".
    const meuPapel = equipe.error
      ? (perfil?.id === resultado.batalha.responsavel_id ? 'responsavel' : null)
      : (equipe.data ?? []).find((membro) => membro.usuario_id === perfil?.id)?.papel ?? null;
    const podeDecidir = reivindicacoes.length > 0
      ? reivindicacoes[0].pode_decidir === true
      : meuPapel === 'responsavel' || meuPapel === 'coorganizador';

    if (fila.error) {
      console.error('[ValeRANK] Falha ao carregar os pedidos de vínculo.', fila.error);
    }

    let mcs = [];
    let erroLista = null;

    if (listaMcs.error) {
      if (listaMcs.error.code === 'PGRST202') {
        // Compatibilidade durante a atualização: sem o SQL 12 a aba continua
        // abrindo com a fila de pedidos e mostra o aviso no lugar da lista.
        erroLista = 'O gerenciamento de MCs ainda não está ativo no banco. Rode sql/12_aba_mcs.sql no SQL Editor.';
      } else {
        console.error('[ValeRANK] Falha ao carregar os MCs da batalha.', listaMcs.error);
        erroLista = mensagemErroAuth(listaMcs.error);
      }
    } else {
      mcs = listaMcs.data ?? [];
    }

    const podeGerenciar = mcs.length > 0
      ? mcs[0].pode_gerenciar === true
      : podeDecidir;

    return renderizarFilaMc({
      batalha: resultado.batalha,
      reivindicacoes,
      mcs,
      podeDecidir,
      podeGerenciar,
      erroFila: fila.error ? mensagemErroAuth(fila.error) : null,
      erroLista
    });
  },
  montar(container) {
    const raiz = container.querySelector('[data-fila-mc]');
    if (!raiz) return;

    // Busca local: a lista inteira já está na tela.
    const busca = raiz.querySelector('[data-busca-mcs-lista]');
    if (busca) {
      const itens = [...raiz.querySelectorAll('[data-mc-item]')];
      const vazio = raiz.querySelector('[data-lista-mcs-vazia]');

      const aplicarBusca = () => {
        const termo = normalizarTextoMc(busca.value);
        let visiveis = 0;

        for (const item of itens) {
          const texto = normalizarTextoMc(item.dataset.busca ?? '');
          const mostrar = !termo || texto.includes(termo);
          item.hidden = !mostrar;
          if (mostrar) visiveis += 1;
        }

        if (vazio) vazio.hidden = visiveis > 0;
      };

      busca.addEventListener('input', aplicarBusca);
    }

    raiz.addEventListener('click', async (evento) => {
      const desvincular = evento.target.closest('[data-desvincular]');
      if (!desvincular) return;

      const id = desvincular.dataset.desvincular;
      const nome = desvincular.dataset.nome || 'este nome';
      const conta = desvincular.dataset.conta || 'esta conta';
      if (!id) return;

      const ok = await confirmar({
        titulo: 'Desvincular a conta?',
        texto: `O nome “${nome}” deixa de estar ligado à conta ${conta}. O histórico de pedidos é mantido e o nome continua na batalha.`,
        rotuloConfirmar: 'Desvincular',
        perigoso: true
      });
      if (!ok) return;

      desvincular.disabled = true;

      try {
        const { error } = await desvincularMcDaBatalha(id);
        if (error) throw error;

        toast('Conta desvinculada.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao desvincular a conta do MC.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        desvincular.disabled = false;
      }
    });

    const formUnir = raiz.querySelector('[data-form="unir-mcs"]');
    formUnir?.addEventListener('submit', async (evento) => {
      evento.preventDefault();

      const erroEl = formUnir.querySelector('[data-erro="unir"]');
      if (erroEl) erroEl.textContent = '';

      const principalId = formUnir.elements.principal?.value ?? '';
      const duplicadoId = formUnir.elements.duplicado?.value ?? '';

      if (!principalId || !duplicadoId) {
        if (erroEl) erroEl.textContent = 'Escolha os dois nomes.';
        return;
      }

      if (principalId === duplicadoId) {
        if (erroEl) erroEl.textContent = 'Escolha dois nomes diferentes para unir.';
        return;
      }

      const principalNome = formUnir.elements.principal.selectedOptions?.[0]?.dataset?.nome?.trim()
        || formUnir.elements.principal.selectedOptions?.[0]?.textContent?.trim()
        || 'nome principal';
      const duplicadoNome = formUnir.elements.duplicado.selectedOptions?.[0]?.dataset?.nome?.trim()
        || formUnir.elements.duplicado.selectedOptions?.[0]?.textContent?.trim()
        || 'nome duplicado';

      const ok = await confirmar({
        titulo: 'Unir os nomes?',
        texto: `“${principalNome}” fica e “${duplicadoNome}” some. As participações, apelidos e pedidos do nome que some passam para o que fica. Não dá para desfazer por aqui.`,
        rotuloConfirmar: 'Unir nomes',
        perigoso: true
      });
      if (!ok) return;

      const botao = formUnir.querySelector('button[type="submit"]');
      if (botao) botao.disabled = true;

      try {
        const { data, error } = await unirMcsDaBatalha(principalId, duplicadoId);
        if (error) throw error;

        for (const mensagem of mensagensDaUniaoMc(data ?? {})) {
          toast(mensagem.texto, mensagem.tipo);
        }
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao unir os nomes.', erro);
        const mensagem = mensagemErroAuth(erro);
        if (erroEl) erroEl.textContent = mensagem;
        toast(mensagem, 'erro');
        if (botao) botao.disabled = false;
      }
    });

    raiz.addEventListener('click', async (evento) => {
      const aprovar = evento.target.closest('[data-fila-aprovar]');
      const recusar = evento.target.closest('[data-fila-recusar]');
      const alvo = aprovar || recusar;
      if (!alvo) return;

      const id = aprovar ? aprovar.dataset.filaAprovar : recusar.dataset.filaRecusar;
      const nome = alvo.dataset.nome || 'este nome';
      const conta = alvo.dataset.conta || 'esta conta';
      if (!id) return;

      const ok = await confirmar({
        titulo: aprovar ? 'Aprovar o vínculo?' : 'Recusar o pedido?',
        texto: aprovar
          ? `O nome “${nome}” passa a ficar ligado à conta de ${conta} nesta batalha.`
          : `O pedido da conta de ${conta} para o nome “${nome}” será recusado.`,
        rotuloConfirmar: aprovar ? 'Aprovar vínculo' : 'Recusar',
        perigoso: !aprovar
      });
      if (!ok) return;

      alvo.disabled = true;

      try {
        const rpc = aprovar ? 'aprovar_vinculo_mc' : 'recusar_vinculo_mc';
        const { error } = await supabase.rpc(rpc, {
          p_reivindicacao_id: id,
          ...(aprovar ? {} : { p_motivo: null })
        });
        if (error) throw error;

        toast(aprovar ? 'Vínculo aprovado.' : 'Pedido recusado.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao decidir o pedido de vínculo.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        alvo.disabled = false;
      }
    });
  }
};
