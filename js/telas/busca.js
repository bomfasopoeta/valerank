import { navegar } from '../router.js';
import { escaparHtml } from '../ui/componentes.js';

export const telaBusca = {
  titulo: 'Buscar batalha — ValeRANK',
  render({ query }) {
    const termo = String(query.get('q') || '').trim();
    return `
      <div class="secao tela-simples">
        <div class="secao__interno">
          <div class="cartao tela-simples__cartao">
            <span class="selo selo--demo tela-simples__selo">Etapa 7</span>
            <h1 class="tela-simples__titulo">Busca pública</h1>
            <p class="tela-simples__texto">
              A busca por nome e cidade será ativada na etapa 7, junto com as páginas
              públicas das batalhas.
            </p>
            ${termo ? `<p class="tela-simples__texto"><strong>Você buscou:</strong> ${escaparHtml(termo)}</p>` : ''}
            <div class="tela-simples__acoes">
              <button class="botao botao--principal" type="button" data-caminho="/">Voltar ao início</button>
            </div>
          </div>
        </div>
      </div>
    `;
  },
  montar(container) {
    container.querySelectorAll('[data-caminho]').forEach((botao) => {
      botao.addEventListener('click', () => navegar(botao.dataset.caminho));
    });
  }
};
