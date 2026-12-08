import { navegar } from '../router.js';

export const telaNaoEncontrada = {
  titulo: 'Página não encontrada — ValeRANK',
  render() {
    return `
      <div class="secao tela-simples">
        <div class="secao__interno">
          <div class="cartao tela-simples__cartao">
            <span class="selo selo--demo tela-simples__selo">404</span>
            <h1 class="tela-simples__titulo">Essa página não existe</h1>
            <p class="tela-simples__texto">
              O link pode estar incompleto ou a página ainda não foi publicada.
            </p>
            <div class="tela-simples__acoes">
              <button class="botao botao--principal" type="button" data-caminho="/">Ir para o início</button>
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
