import { mensagemErroAuth } from '../core/validacao-auth.js';
import { buscarBatalhasPublicas } from '../dados/publico.js';
import { navegar } from '../router.js';
import { escaparHtml } from '../ui/componentes.js';
import { renderizarBuscaPublica } from './batalha-publica-html.js';

function telaErro(erro) {
  return `
    <div class="secao publico publico--busca">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível carregar a busca</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <button class="botao botao--fantasma" type="button" data-acao="recarregar">
            Tentar de novo
          </button>
        </div>
      </div>
    </div>
  `;
}

export const telaBusca = {
  titulo: 'Buscar batalha — ValeRANK',
  async render({ query }) {
    const termo = String(query.get('q') || '').trim();
    const resultado = await buscarBatalhasPublicas();
    if (resultado.erro) return telaErro(resultado.erro);

    return renderizarBuscaPublica({ termo, batalhas: resultado.batalhas });
  },
  montar(container) {
    container.querySelectorAll('[data-caminho]').forEach((botao) => {
      botao.addEventListener('click', () => navegar(botao.dataset.caminho));
    });

    container.querySelector('[data-acao="recarregar"]')?.addEventListener('click', () => {
      window.location.reload();
    });

    const form = container.querySelector('[data-form="busca-publica"]');
    form?.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const dados = new FormData(evento.currentTarget);
      const termo = String(dados.get('q') || '').trim();
      navegar(termo ? `/buscar?q=${encodeURIComponent(termo)}` : '/buscar');
    });
  }
};
