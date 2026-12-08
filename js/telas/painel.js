import { mensagemErroAuth } from '../core/validacao-auth.js';
import { obterEstado } from '../estado.js';
import { recarregarRota } from '../router.js';
import { supabase } from '../supabase.js';
import { escaparHtml } from '../ui/componentes.js';
import { renderizarPainel } from './painel-html.js';

function telaErro(erro) {
  return `
    <div class="secao painel">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível carregar suas batalhas</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <button class="botao botao--fantasma" type="button" data-acao="recarregar">
            Tentar de novo
          </button>
        </div>
      </div>
    </div>
  `;
}

export const telaPainel = {
  titulo: 'Minhas batalhas — ValeRANK',
  async render() {
    const { perfil } = obterEstado();
    const ehAdmin = perfil?.papel === 'admin';

    const { data, error } = await supabase.rpc('minhas_batalhas');
    if (error) return telaErro(error);

    return renderizarPainel({ batalhas: data ?? [], ehAdmin });
  },
  montar(container) {
    container.querySelector('[data-acao="recarregar"]')?.addEventListener('click', () => {
      recarregarRota();
    });
  }
};
