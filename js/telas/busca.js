import { normalizarBusca } from '../core/formato.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { buscarMcsPublicos } from '../dados/mc.js';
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
  titulo: 'Buscar — ValeRANK',
  async render({ query }) {
    const aba = query.get('aba') === 'mcs' ? 'mcs' : 'batalhas';
    const termo = String(query.get('q') || '').trim();

    if (aba === 'mcs') {
      if (normalizarBusca(termo).length < 2) {
        return renderizarBuscaPublica({ aba, termo, mcs: [] });
      }

      const { data, error } = await buscarMcsPublicos(termo);
      return renderizarBuscaPublica({
        aba,
        termo,
        mcs: Array.isArray(data) ? data : [],
        erroMc: error ?? null
      });
    }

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
      const aba = dados.get('aba') === 'mcs' ? 'mcs' : 'batalhas';
      const params = new URLSearchParams();
      if (aba === 'mcs') params.set('aba', 'mcs');
      if (termo) params.set('q', termo);
      navegar(`/buscar${params.toString() ? `?${params}` : ''}`);
    });
  }
};
