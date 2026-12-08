import { rotuloPapelBatalha, urlFoto } from '../core/batalhas.js';
import { formatarData } from '../core/formato.js';
import { escaparHtml, estadoVazio } from '../ui/componentes.js';

function cartaoBatalha(batalha) {
  const foto = urlFoto(batalha.foto_path);
  const selo = batalha.ativa
    ? '<span class="selo selo--verde">Ativa</span>'
    : '<span class="selo selo--demo">Desativada</span>';

  return `
    <article class="cartao batalha-card">
      <a class="batalha-card__foto" href="#/batalhas/${escaparHtml(batalha.id)}" tabindex="-1" aria-hidden="true">
        ${foto
          ? `<img src="${escaparHtml(foto)}" alt="" loading="lazy">`
          : '<span class="batalha-card__sem-foto">Sem foto</span>'}
      </a>
      <div class="batalha-card__corpo">
        <div class="batalha-card__topo">
          <h2 class="batalha-card__nome">
            <a href="#/batalhas/${escaparHtml(batalha.id)}">${escaparHtml(batalha.nome)}</a>
          </h2>
          ${selo}
        </div>
        <p class="batalha-card__meta">
          ${escaparHtml(batalha.cidade)}
          <span aria-hidden="true">·</span>
          ${escaparHtml(rotuloPapelBatalha(batalha.papel_na_batalha))}
        </p>
        <p class="batalha-card__desde">
          Desde ${escaparHtml(formatarData(batalha.criado_em))}
        </p>
        <div class="batalha-card__acoes">
          <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}">
            Abrir batalha
          </a>
        </div>
      </div>
    </article>
  `;
}

export function renderizarPainel({ batalhas = [], ehAdmin = false } = {}) {
  const lista = batalhas.length
    ? `<div class="painel__lista">${batalhas.map(cartaoBatalha).join('')}</div>`
    : estadoVazio({
      titulo: 'Nenhuma batalha ainda',
      texto: 'Crie a primeira batalha para começar a montar a equipe, as regras e as temporadas.',
      acao: { href: '#/batalhas/nova', rotulo: 'Criar batalha' }
    });

  return `
    <div class="secao painel">
      <div class="secao__interno">
        <div class="painel__topo">
          <div>
            <span class="selo selo--neon">Painel do organizador</span>
            <h1 class="painel__titulo">Minhas batalhas</h1>
            <p class="painel__texto">
              Batalhas em que você é responsável ou co-organizador. A foto e os pontos ficam no checklist de cada uma.
            </p>
          </div>
          <div class="painel__acoes">
            <a class="botao botao--principal" href="#/batalhas/nova">Nova batalha</a>
            ${ehAdmin ? '<a class="botao botao--fantasma" href="#/admin?aba=batalhas">Painel do administrador</a>' : ''}
          </div>
        </div>

        ${lista}

        <p class="painel__nota">
          O checklist de uma batalha só fica completo com a foto e com os pontos de pelo menos uma chave.
        </p>
      </div>
    </div>
  `;
}
