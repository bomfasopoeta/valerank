import { navegar } from '../router.js';
import { escaparHtml } from '../ui/componentes.js';

export function criarTelaEmBreve({ titulo, selo = 'Em construção', texto, acoes = [] }) {
  const acoesPadrao = [
    { rotulo: 'Voltar ao início', caminho: '/', principal: false }
  ];
  const listaAcoes = acoes.length ? acoes : acoesPadrao;

  return {
    titulo: `${titulo} — ValeRANK`,
    render() {
      return `
        <div class="secao tela-simples">
          <div class="secao__interno">
            <div class="cartao tela-simples__cartao">
              <span class="selo selo--neon tela-simples__selo">${escaparHtml(selo)}</span>
              <h1 class="tela-simples__titulo">${escaparHtml(titulo)}</h1>
              <p class="tela-simples__texto">${escaparHtml(texto)}</p>
              <div class="tela-simples__acoes">
                ${listaAcoes.map((acao) => `
                  <button
                    class="botao ${acao.principal ? 'botao--principal' : 'botao--fantasma'}"
                    type="button"
                    data-caminho="${escaparHtml(acao.caminho)}"
                  >${escaparHtml(acao.rotulo)}</button>
                `).join('')}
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
}
