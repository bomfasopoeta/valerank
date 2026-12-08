import { temporadaAberta } from '../core/batalhas.js';
import { formatarData } from '../core/formato.js';
import { escaparHtml, estadoVazio } from '../ui/componentes.js';

function itemTemporada(temporada, temAberta) {
  const aberta = temporadaAberta(temporada);

  return `
    <article class="cartao temporada-item">
      <div class="temporada-item__topo">
        <div>
          <h2 class="temporada-item__nome">${escaparHtml(temporada.nome)}</h2>
          <p class="temporada-item__datas">
            Criada em ${escaparHtml(formatarData(temporada.criado_em))}
            ${temporada.encerrada_em
              ? ` · Encerrada em ${escaparHtml(formatarData(temporada.encerrada_em))}`
              : ''}
          </p>
        </div>
        <span class="selo ${aberta ? 'selo--verde' : 'selo--demo'}">
          ${aberta ? 'Aberta' : 'Encerrada'}
        </span>
      </div>
      <div class="temporada-item__acoes">
        ${aberta
          ? `
            <button
              class="botao botao--perigo botao--pequeno"
              type="button"
              data-acao="encerrar"
              data-id="${escaparHtml(temporada.id)}"
            >Encerrar temporada</button>
          `
          : temAberta
            ? '<span class="temporada-item__aviso">Encerre a temporada aberta para reabrir esta.</span>'
            : `
              <button
                class="botao botao--fantasma botao--pequeno"
                type="button"
                data-acao="reabrir"
                data-id="${escaparHtml(temporada.id)}"
              >Reabrir temporada</button>
            `}
      </div>
    </article>
  `;
}

export function renderizarTemporadas({ batalha, temporadas = [] } = {}) {
  const aberta = temporadas.find((temporada) => temporadaAberta(temporada)) ?? null;
  const lista = temporadas.length
    ? `<div class="temporadas__lista">${temporadas.map((temporada) => itemTemporada(temporada, Boolean(aberta))).join('')}</div>`
    : estadoVazio({
      titulo: 'Nenhuma temporada ainda',
      texto: 'Crie a primeira temporada quando quiser começar a registrar as edições desta batalha.'
    });

  const gerenciar = aberta
    ? `
      <section class="cartao temporadas__gerenciar" aria-labelledby="titulo-renomear">
        <h2 class="temporadas__subtitulo" id="titulo-renomear">Temporada aberta</h2>
        <p class="temporadas__texto">
          Enquanto ela estiver aberta, você pode renomear. Para criar outra, encerre esta primeiro.
        </p>
        <form class="formulario" novalidate data-form-renomear data-id="${escaparHtml(aberta.id)}">
          <div class="campo">
            <label class="campo__rotulo" for="temporada-nome">Nome da temporada</label>
            <input
              class="campo__controle"
              id="temporada-nome"
              name="nome"
              type="text"
              maxlength="80"
              value="${escaparHtml(aberta.nome)}"
              aria-describedby="temporada-nome-erro"
            >
            <p class="campo__erro" id="temporada-nome-erro" data-erro="nome" hidden></p>
          </div>
          <div class="formulario__acoes formulario__acoes--linha">
            <button class="botao botao--principal" type="submit" data-acao="renomear">
              Renomear temporada
            </button>
          </div>
        </form>
      </section>
    `
    : `
      <section class="cartao temporadas__gerenciar" aria-labelledby="titulo-criar">
        <h2 class="temporadas__subtitulo" id="titulo-criar">Criar temporada</h2>
        <p class="temporadas__texto">
          A temporada só é criada quando você quiser. Nada é criado automaticamente.
        </p>
        <form class="formulario" novalidate data-form-criar>
          <div class="campo">
            <label class="campo__rotulo" for="temporada-nome">Nome da temporada</label>
            <input
              class="campo__controle"
              id="temporada-nome"
              name="nome"
              type="text"
              maxlength="80"
              placeholder="Ex.: Temporada 2026"
              aria-describedby="temporada-nome-erro"
            >
            <p class="campo__erro" id="temporada-nome-erro" data-erro="nome" hidden></p>
          </div>
          <div class="formulario__acoes formulario__acoes--linha">
            <button class="botao botao--principal" type="submit" data-acao="criar">
              Criar temporada
            </button>
          </div>
        </form>
      </section>
    `;

  return `
    <div class="secao temporadas">
      <div class="secao__interno">
        <div class="temporadas__topo">
          <div>
            <span class="selo selo--neon">Temporadas</span>
            <h1 class="temporadas__titulo">${escaparHtml(batalha.nome)}</h1>
            <p class="temporadas__texto">
              Cada temporada reúne as edições registradas. Só pode existir uma aberta por batalha.
            </p>
          </div>
          <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}">
            Voltar à batalha
          </a>
        </div>

        <nav class="abas temporadas__abas" aria-label="Seções da batalha">
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}">Resumo</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/regras">Regras</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/temporadas" aria-current="page">Temporadas</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/edicoes">Edições</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/equipe">Equipe</a>
        </nav>

        <div class="temporadas__conteudo">
          ${gerenciar}
          ${lista}
        </div>

        <p class="temporadas__nota">
          Encerrar uma temporada não apaga as edições; só impede novas edições até ela ser reaberta.
        </p>
      </div>
    </div>
  `;
}
