import { mensagemErroAuth } from '../core/validacao-auth.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
import { carregarEdicoes, excluirEdicao } from '../dados/edicao.js';
import { recarregarRota } from '../router.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import { definirCarregando } from '../ui/formulario.js';
import { renderizarEdicoes } from './batalha-edicoes-html.js';

function telaErro(erro, id) {
  return `
    <div class="secao edicoes">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível abrir as edições</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <a class="botao botao--fantasma" href="#/batalhas/${escaparHtml(id)}">Voltar à batalha</a>
        </div>
      </div>
    </div>
  `;
}

export const telaBatalhaEdicoes = {
  titulo: 'Edições — ValeRANK',
  async render({ params }) {
    const resultado = await carregarBatalhaComStatus(params.id);
    if (resultado.erro) return telaErro(resultado.erro, params.id);

    const lista = await carregarEdicoes(params.id);
    if (lista.erro) return telaErro(lista.erro, params.id);

    return renderizarEdicoes({
      batalha: resultado.batalha,
      edicoes: lista.edicoes,
      temporadas: lista.temporadas
    });
  },
  montar(container) {
    container.querySelectorAll('[data-acao="excluir"]').forEach((botao) => {
      botao.addEventListener('click', async () => {
        const ok = await confirmar({
          titulo: `Excluir o rascunho da edição ${botao.dataset.numero}?`,
          texto: 'O rascunho e os confrontos dele são apagados. Edição publicada não é excluída por aqui.',
          rotuloConfirmar: 'Excluir rascunho',
          perigoso: true
        });
        if (!ok) return;

        definirCarregando(botao, true, 'Excluindo…');
        try {
          const { error } = await excluirEdicao({
            edicaoId: botao.dataset.id,
            confirmacao: 'excluir'
          });
          if (error) throw error;
          toast('Rascunho excluído.', 'sucesso');
          await recarregarRota();
        } catch (erro) {
          console.error('[ValeRANK] Falha ao excluir o rascunho.', erro);
          toast(mensagemErroAuth(erro), 'erro');
          definirCarregando(botao, false);
        }
      });
    });
  }
};
