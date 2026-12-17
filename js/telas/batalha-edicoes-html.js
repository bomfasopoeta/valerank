import { ehEdicaoAvulsa, rotuloEdicao, rotuloFormatoChave, rotuloFormatoLado } from '../core/edicao.js';
import { compararEdicoesPublicas } from '../core/publico.js';
import { formatarDataSimples } from '../core/formato.js';
import { escaparHtml, estadoVazio } from '../ui/componentes.js';
import { abasBatalha } from './batalha-html.js';

function abas(batalha) {
  return abasBatalha(batalha.id, 'edicoes');
}

function itemEdicao(edicao, nomeTemporada, batalhaId) {
  const publicada = edicao.status === 'publicada';
  const avulsa = ehEdicaoAvulsa(edicao);
  const especial = edicao.especial
    ? ` · Especial: ${escaparHtml(edicao.especial_nome || 'sem nome')}`
    : '';
  const contaPontos = edicao.conta_pontos !== false;
  const selos = [
    avulsa
      ? (contaPontos
        ? '<span class="selo selo--verde">Avulsa · conta no anual</span>'
        : '<span class="selo">Avulsa · fora do ranking</span>')
      : ''
  ].join('');

  return `
    <article class="cartao edicao-item">
      <div class="edicao-item__topo">
        <div>
          <h2 class="edicao-item__titulo">${escaparHtml(rotuloEdicao(edicao))}</h2>
          <p class="edicao-item__detalhe">
            ${escaparHtml(formatarDataSimples(edicao.data))}
            <span aria-hidden="true">·</span>
            ${avulsa ? 'Avulsa (sem temporada)' : escaparHtml(nomeTemporada)}
          </p>
          <p class="edicao-item__detalhe">
            ${escaparHtml(rotuloFormatoLado(edicao.tamanho_lado))}
            <span aria-hidden="true">·</span>
            Chave ${escaparHtml(edicao.tamanho_chave)}
            <span aria-hidden="true">·</span>
            ${escaparHtml(rotuloFormatoChave(edicao.formato_chave))}
            ${especial}
            ${selos}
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
            data-rotulo="${escaparHtml(rotuloEdicao(edicao))}"
          >Excluir rascunho</button>
        `}
      </div>
    </article>
  `;
}

export function renderizarEdicoes({ batalha, edicoes = [], temporadas = [] } = {}) {
  const aberta = temporadas.find((temporada) => !temporada.encerrada_em) ?? null;
  const nomes = new Map(temporadas.map((temporada) => [temporada.id, temporada.nome]));
  const ordenadas = [...edicoes].sort((a, b) => compararEdicoesPublicas(a, b, { desc: true }));

  const lista = ordenadas.length
    ? `<div class="edicoes__lista">${ordenadas.map((edicao) => itemEdicao(
      edicao,
      nomes.get(edicao.temporada_id) ?? 'Temporada removida',
      batalha.id
    )).join('')}</div>`
    : estadoVazio({
      titulo: 'Nenhuma edição registrada',
      texto: 'Crie uma edição normal quando a temporada estiver aberta ou uma edição avulsa a qualquer momento.'
    });

  return `
    <div class="secao edicoes">
      <div class="secao__interno">
        <div class="edicoes__topo">
          <div>
            <span class="selo selo--neon">Edições</span>
            <h1 class="edicoes__titulo">${escaparHtml(batalha.nome)}</h1>
            <p class="edicoes__texto">
              Cada edição tem número (ou nome livre na avulsa), data e chave própria. O rascunho pode
              ficar incompleto; publicar exige a chave inteira decidida.
            </p>
          </div>
          <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}">
            Voltar à batalha
          </a>
        </div>

        ${abas(batalha)}

        <div class="edicoes__acao-topo">
          <a class="botao botao--principal" href="#/batalhas/${escaparHtml(batalha.id)}/edicoes/nova">
            Nova edição
          </a>
          ${aberta
            ? `<span class="edicoes__temporada">Temporada aberta: ${escaparHtml(aberta.nome)}</span>`
            : `
              <span class="edicoes__temporada">
                Nenhuma temporada aberta. Edições normais precisam de uma temporada aberta;
                <a href="#/batalhas/${escaparHtml(batalha.id)}/temporadas">abra uma temporada</a>
                ou crie uma edição avulsa.
              </span>
            `}
        </div>

        ${lista}

        <p class="edicoes__nota">
          Edição publicada não é editada nesta etapa. Para corrigir depois, será preciso reabrir a
          temporada e usar a correção com recálculo do ranking. A edição avulsa pode contar pontos só
          no ranking anual ou ficar fora dos rankings, mantendo as estatísticas no perfil do MC.
        </p>
      </div>
    </div>
  `;
}
