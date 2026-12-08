import {
  CRITERIOS_DESEMPATE,
  FASES,
  chaveDeLinhas
} from '../core/batalhas.js';
import { escaparHtml } from '../ui/componentes.js';

function campoPontos(id, rotulo, valor) {
  return `
    <div class="campo">
      <label class="campo__rotulo" for="${id}">${escaparHtml(rotulo)}</label>
      <input
        class="campo__controle"
        id="${id}"
        name="${id}"
        type="number"
        inputmode="numeric"
        min="0"
        step="1"
        value="${escaparHtml(valor)}"
        aria-describedby="${id}-erro"
      >
      <p class="campo__erro" id="${id}-erro" data-erro="${id}" hidden></p>
    </div>
  `;
}

function blocoChave({ quantidade, ativa, valores }) {
  const fases = FASES[quantidade];
  return `
    <div class="regras__chave" data-chave="${quantidade}" ${ativa ? '' : 'hidden'}>
      <h3 class="regras__subtitulo">Chave de ${quantidade} MCs</h3>
      <div class="formulario__grade formulario__grade--tres">
        ${fases.map((fase) => campoPontos(
          `chave${quantidade}_${fase.valor}`,
          fase.rotulo,
          valores[fase.valor] ?? ''
        )).join('')}
      </div>
    </div>
  `;
}

export function renderizarRegras({
  batalha,
  regras = null,
  fases = []
} = {}) {
  const desempate = Array.isArray(regras?.desempate) && regras.desempate.length === 5
    ? regras.desempate
    : ['', '', '', '', ''];
  const usa8 = fases.some((linha) => linha.chave === 8);
  const usa16 = fases.some((linha) => linha.chave === 16);
  const chave8 = chaveDeLinhas(fases.filter((linha) => linha.chave === 8), 8);
  const chave16 = chaveDeLinhas(fases.filter((linha) => linha.chave === 16), 16);

  return `
    <div class="secao regras">
      <div class="secao__interno">
        <div class="regras__topo">
          <div>
            <span class="selo selo--neon">Regras</span>
            <h1 class="regras__titulo">${escaparHtml(batalha.nome)}</h1>
            <p class="regras__texto">
              Modo único: colocação final. Os pontos valem por fase da chave e não há valores iniciais.
            </p>
          </div>
          <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}">
            Voltar à batalha
          </a>
        </div>

        <nav class="abas regras__abas" aria-label="Seções da batalha">
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}">Resumo</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/regras" aria-current="page">Regras</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/temporadas">Temporadas</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/edicoes">Edições</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/equipe">Equipe</a>
        </nav>

        <form class="formulario cartao regras__cartao" novalidate data-form-regras>
          ${regras ? '' : `
            <div class="nota nota--aviso">
              Esta batalha ainda não tem regras. Preencha os pontos — não existe valor padrão.
            </div>
          `}

          <fieldset class="regras__grupo">
            <legend class="regras__legenda">Twolalas</legend>
            <div class="formulario__grade">
              ${campoPontos('pontos_twolala', 'Pontos por twolala', regras?.pontos_twolala ?? '')}
              <label class="campo__check regras__check">
                <input type="checkbox" name="twolala_pre_fase" ${regras?.twolala_pre_fase ? 'checked' : ''}>
                <span>Twolalas da pré-fase contam</span>
              </label>
            </div>
            <p class="campo__dica">A pré-fase não tem pontos próprios; aqui você só decide se os twolalas dela contam.</p>
          </fieldset>

          <fieldset class="regras__grupo">
            <legend class="regras__legenda">Ordem de desempate</legend>
            <p class="campo__dica">Escolha os cinco critérios, do mais importante para o menos importante. Não repita.</p>
            <div class="formulario__grade formulario__grade--cinco">
              ${[0, 1, 2, 3, 4].map((indice) => `
                <div class="campo">
                  <label class="campo__rotulo" for="desempate_${indice + 1}">${indice + 1}º critério</label>
                  <select class="campo__controle" id="desempate_${indice + 1}" name="desempate_${indice + 1}">
                    <option value="">Escolha</option>
                    ${CRITERIOS_DESEMPATE.map((criterio) => `
                      <option value="${escaparHtml(criterio.valor)}" ${criterio.valor === desempate[indice] ? 'selected' : ''}>
                        ${escaparHtml(criterio.rotulo)}
                      </option>
                    `).join('')}
                  </select>
                </div>
              `).join('')}
            </div>
            <p class="campo__erro" data-erro="desempate" hidden></p>
          </fieldset>

          <fieldset class="regras__grupo">
            <legend class="regras__legenda">Chaves e pontos</legend>
            <p class="campo__dica">Marque pelo menos uma chave e preencha todas as fases dela.</p>

            <div class="regras__chaves">
              <label class="campo__check">
                <input type="checkbox" name="usa8" ${usa8 ? 'checked' : ''}>
                <span>Esta batalha usa chave de 8 MCs</span>
              </label>
              <label class="campo__check">
                <input type="checkbox" name="usa16" ${usa16 ? 'checked' : ''}>
                <span>Esta batalha usa chave de 16 MCs</span>
              </label>
            </div>
            <p class="campo__erro" data-erro="chaves" hidden></p>

            <div class="regras__lista-chaves">
              ${blocoChave({ quantidade: 8, ativa: usa8, valores: chave8 })}
              ${blocoChave({ quantidade: 16, ativa: usa16, valores: chave16 })}
            </div>
          </fieldset>

          <p class="formulario__erro" data-erro-geral hidden></p>

          <div class="formulario__acoes formulario__acoes--linha">
            <button class="botao botao--principal" type="submit" data-acao="salvar-regras">
              Salvar regras
            </button>
            <a class="botao botao--fantasma" href="#/batalhas/${escaparHtml(batalha.id)}">Cancelar</a>
          </div>
        </form>
      </div>
    </div>
  `;
}
