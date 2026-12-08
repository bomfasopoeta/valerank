import { rotuloFormatoChave, rotuloFormatoLado } from '../core/edicao.js';
import { formatarDataSimples } from '../core/formato.js';
import { escaparHtml, estadoVazio } from '../ui/componentes.js';

function abas(batalha) {
  return `
    <nav class="abas edicoes__abas" aria-label="Seções da batalha">
      <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}">Resumo</a>
      <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/regras">Regras</a>
      <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/temporadas">Temporadas</a>
      <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/edicoes" aria-current="page">Edições</a>
      <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/equipe">Equipe</a>
    </nav>
  `;
}

function itemEdicao(edicao, nomeTemporada, batalhaId) {
  const publicada = edicao.status === 'publicada';
  const especial = edicao.especial
    ? ` · Especial: ${escaparHtml(edicao.especial_nome || 'sem nome')}`
    : '';

  return `
    <article class="cartao edicao-item">
      <div class="edicao-item__topo">
        <div>
          <h2 class="edicao-item__titulo">Edição ${escaparHtml(edicao.numero)}</h2>
          <p class="edicao-item__detalhe">
            ${escaparHtml(formatarDataSimples(edicao.data))}
            <span aria-hidden="true">·</span>
            ${escaparHtml(nomeTemporada)}
          </p>
          <p class="edicao-item__detalhe">
            ${escaparHtml(rotuloFormatoLado(edicao.tamanho_lado))}
            <span aria-hidden="true">·</span>
            Chave ${escaparHtml(edicao.tamanho_chave)}
            <span aria-hidden="true">·</span>
            ${escaparHtml(rotuloFormatoChave(edicao.formato_chave))}
            ${especial}
          </p>
        </div>
        <span class="selo ${publicada ? 'selo--verde' : 'selo--demo'}">
          ${publicada ? 'Publicada' : 'Rascunho'}
        </span>
      </div>
      <div class="edicao-item__acoes">
        <a
          class="botao botao--principal botao--pequeno"
          href="#/batalhas/${escaparHtml(batalhaId)}/edicoes/${escaparHtml(edicao.id)}?passo=1"
        >${publicada ? 'Ver edição' : 'Continuar rascunho'}</a>
        ${publicada ? '' : `
          <button
            class="botao botao--perigo botao--pequeno"
            type="button"
            data-acao="excluir"
            data-id="${escaparHtml(edicao.id)}"
            data-numero="${escaparHtml(edicao.numero)}"
          >Excluir rascunho</button>
        `}
      </div>
    </article>
  `;
}

export function renderizarEdicoes({ batalha, edicoes = [], temporadas = [] } = {}) {
  const aberta = temporadas.find((temporada) => !temporada.encerrada_em) ?? null;
  const nomes = new Map(temporadas.map((temporada) => [temporada.id, temporada.nome]));

  const lista = edicoes.length
    ? `<div class="edicoes__lista">${edicoes.map((edicao) => itemEdicao(
      edicao,
      nomes.get(edicao.temporada_id) ?? 'Temporada removida',
      batalha.id
    )).join('')}</div>`
    : estadoVazio({
      titulo: 'Nenhuma edição registrada',
      texto: 'Comece uma edição nova quando a temporada estiver aberta.'
    });

  return `
    <div class="secao edicoes">
      <div class="secao__interno">
        <div class="edicoes__topo">
          <div>
            <span class="selo selo--neon">Edições</span>
            <h1 class="edicoes__titulo">${escaparHtml(batalha.nome)}</h1>
            <p class="edicoes__texto">
              Cada edição tem número, data e chave própria. O rascunho pode ficar incompleto;
              publicar exige a chave inteira decidida.
            </p>
          </div>
          <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}">
            Voltar à batalha
          </a>
        </div>

        ${abas(batalha)}

        <div class="edicoes__acao-topo">
          ${aberta
            ? `
              <a class="botao botao--principal" href="#/batalhas/${escaparHtml(batalha.id)}/edicoes/nova">
                Nova edição
              </a>
              <span class="edicoes__temporada">Temporada aberta: ${escaparHtml(aberta.nome)}</span>
            `
            : `
              <button class="botao botao--principal" type="button" disabled>Nova edição</button>
              <span class="edicoes__temporada">
                Nenhuma temporada aberta.
                <a href="#/batalhas/${escaparHtml(batalha.id)}/temporadas">Abra uma temporada</a>
                para registrar edições.
              </span>
            `}
        </div>

        ${lista}

        <p class="edicoes__nota">
          Edição publicada não é editada nesta etapa. Para corrigir depois, será preciso reabrir a
          temporada e usar a correção com recálculo do ranking.
        </p>
      </div>
    </div>
  `;
}
