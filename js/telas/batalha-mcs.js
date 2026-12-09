import { mensagemErroAuth } from '../core/validacao-auth.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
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
    const [resultado, fila, equipe] = await Promise.all([
      carregarBatalhaComStatus(params.id),
      supabase.rpc('listar_reivindicacoes_batalha', { p_batalha_id: params.id }),
      supabase.rpc('equipe_batalha', { p_batalha_id: params.id })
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

    return renderizarFilaMc({
      batalha: resultado.batalha,
      reivindicacoes,
      podeDecidir,
      erroFila: fila.error ? mensagemErroAuth(fila.error) : null
    });
  },
  montar(container) {
    const raiz = container.querySelector('[data-fila-mc]');
    raiz?.addEventListener('click', async (evento) => {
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
