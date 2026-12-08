import { ehTwolalaConfronto, rotuloFase } from '../core/edicao.js';
import { escaparHtml } from '../ui/componentes.js';

const ORDEM_FASES = Object.freeze(['pre', 'primeira', 'segunda', 'semifinal', 'final']);

function nomesDoLado(lado, mcsPorId) {
  return (lado?.integrantes ?? [])
    .map((id) => mcsPorId.get(id)?.nome ?? 'MC removido')
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .join(' + ');
}

export function rotuloDoLadoChave(lado, mcsPorId) {
  const nomes = nomesDoLado(lado, mcsPorId);
  if (lado?.nome && nomes) return `${lado.nome} (${nomes})`;
  return lado?.nome || nomes || 'Lado sem MC';
}

function valorPlacar(confronto, ladoId) {
  const valor = confronto?.placar?.[ladoId];
  return valor == null ? '' : valor;
}

function campoMc({ confronto, indice, lado, mcsPorId, tamanhoLado }) {
  const integrantes = lado?.integrantes ?? [];
  return Array.from({ length: tamanhoLado }, (_, mcIndice) => {
    const mcId = integrantes[mcIndice] ?? '';
    const nome = mcsPorId.get(mcId)?.nome ?? '';
    return `
      <input
        class="campo__controle chave-slot__mc"
        list="lista-mcs-chave"
        data-mc-slot="${escaparHtml(confronto.id)}:${indice}:${mcIndice}"
        value="${escaparHtml(nome)}"
        placeholder="MC ${mcIndice + 1}"
        aria-label="MC ${mcIndice + 1} do lado ${indice + 1} do confronto ${escaparHtml(confronto.ordem)}"
        autocomplete="off"
      >
    `;
  }).join('');
}

function campoPlacar({ confronto, indice, ladoId, origem, somenteLeitura, maxPlacar }) {
  const desabilitado = somenteLeitura
    || Boolean(confronto.wo)
    || (origem !== 'livre' && origem !== 'repescagem' && !ladoId);

  return `
    <input
      class="campo__controle chave-slot__placar"
      type="number"
      inputmode="numeric"
      min="0"
      max="${maxPlacar}"
      step="1"
      data-placar="${escaparHtml(confronto.id)}:${indice}"
      data-origem="${escaparHtml(origem)}"
      data-tem-lado="${ladoId ? '1' : '0'}"
      value="${escaparHtml(ladoId ? valorPlacar(confronto, ladoId) : '')}"
      aria-label="Gols do lado ${indice + 1} do confronto ${escaparHtml(confronto.ordem)}"
      ${desabilitado ? 'disabled' : ''}
    >
  `;
}

function slot({
  confronto,
  indice,
  lado,
  origem,
  rotuloOrigem,
  mcsPorId,
  somenteLeitura,
  tamanhoLado,
  maxPlacar
}) {
  const ladoId = lado?.id ?? null;
  const vencedor = Boolean(ladoId && confronto.vencedor === ladoId);
  const nome = ladoId ? rotuloDoLadoChave(lado, mcsPorId) : '';
  const placar = campoPlacar({
    confronto,
    indice,
    ladoId,
    origem,
    somenteLeitura,
    maxPlacar
  });

  if (origem === 'pre' || origem === 'vencedor') {
    return `
      <div class="chave-slot ${vencedor ? 'chave-slot--vencedor' : ''}">
        <div class="chave-slot__linha">
          <span class="chave-slot__rotulo">${escaparHtml(rotuloOrigem)}</span>
          ${placar}
        </div>
        <p class="chave-slot__nome">${escaparHtml(nome || 'Aguardando…')}</p>
      </div>
    `;
  }

  const repescagem = origem === 'repescagem';
  const rotulo = repescagem ? 'Repescado' : `Lado ${indice + 1}`;

  return `
    <div class="chave-slot ${repescagem ? 'chave-slot--repescagem' : ''} ${vencedor ? 'chave-slot--vencedor' : ''}">
      <div class="chave-slot__linha">
        <span class="chave-slot__rotulo">${rotulo}</span>
        ${placar}
      </div>
      ${somenteLeitura
        ? `<p class="chave-slot__nome">${escaparHtml(nome || 'Vaga aberta')}</p>`
        : `<div class="chave-slot__edicao">${campoMc({
          confronto,
          indice,
          lado,
          mcsPorId,
          tamanhoLado
        })}</div>`}
      ${repescagem && !somenteLeitura
        ? '<p class="chave-slot__dica">Quem perdeu a primeira fase e voltou.</p>'
        : ''}
    </div>
  `;
}

function rotuloDaOrigem(origem, link, confrontosPorId) {
  const fonte = link ? confrontosPorId.get(link) : null;

  if (origem === 'pre') {
    return fonte ? `Vencedor da pré-fase ${fonte.ordem}` : 'Vencedor da pré-fase';
  }

  return fonte ? `Vencedor do confronto ${fonte.ordem}` : 'Vencedor do confronto anterior';
}

function cartaoConfronto({
  confronto,
  edicao,
  mcsPorId,
  ladosPorId,
  confrontosPorId,
  somenteLeitura,
  tamanhoLado
}) {
  const lados = (confronto.lados ?? []).map(
    (id) => ladosPorId.get(id) ?? (id ? { id } : null)
  );
  const origens = Array.isArray(confronto.origem) && confronto.origem.length
    ? confronto.origem
    : (confronto.fase === 'pre' || confronto.fase === 'primeira'
      ? (confronto.repescagem
        ? ['repescagem', 'repescagem']
        : ['livre', 'livre'])
      : ['vencedor', 'vencedor']);
  const completo = Boolean(confronto.lados?.[0] && confronto.lados?.[1]);
  const wo = Boolean(confronto.wo);
  const decidido = Boolean(confronto.vencedor);
  const rounds = Number(confronto.rounds ?? edicao?.rounds) === 5 ? 5 : 3;
  const maxPlacar = rounds === 5 ? 3 : 2;
  const twolala = ehTwolalaConfronto(
    {
      lados: confronto.lados,
      placar: confronto.placar,
      rounds,
      wo
    },
    { woComoTwolala: Boolean(edicao?.wo_como_twolala) }
  );
  const ausenteIndice = confronto.ausente
    ? (confronto.lados ?? []).findIndex((id) => id === confronto.ausente)
    : -1;
  const nomeAusente = confronto.ausente
    ? rotuloDoLadoChave(ladosPorId.get(confronto.ausente), mcsPorId)
    : '';
  const temPlacar = Object.keys(confronto.placar ?? {}).length > 0;

  return `
    <article class="chave-conf ${decidido ? 'chave-conf--decidido' : ''}" data-confronto-id="${escaparHtml(confronto.id)}">
      <header class="chave-conf__topo">
        <span class="chave-conf__titulo">Confronto ${escaparHtml(confronto.ordem)} · ${rounds} rounds</span>
        <span class="chave-conf__selos">
          ${twolala ? '<span class="selo selo--neon">Twolala</span>' : ''}
          ${wo ? '<span class="selo selo--demo">W.O.</span>' : ''}
          ${decidido ? '<span class="selo selo--verde">Decidido</span>' : ''}
        </span>
        ${somenteLeitura ? '' : `
          <label class="chave-conf__wo">
            <input type="checkbox" data-wo="${escaparHtml(confronto.id)}" ${wo ? 'checked' : ''}>
            <span>W.O.</span>
          </label>
        `}
      </header>

      ${[0, 1].map((indice) => slot({
        confronto,
        indice,
        lado: lados[indice],
        origem: origens[indice] ?? 'livre',
        rotuloOrigem: rotuloDaOrigem(
          origens[indice] ?? 'livre',
          Array.isArray(confronto.links) ? confronto.links[indice] : null,
          confrontosPorId
        ),
        mcsPorId,
        somenteLeitura,
        tamanhoLado,
        maxPlacar
      })).join('')}

      ${somenteLeitura ? `
        ${wo && nomeAusente
          ? `<p class="chave-conf__nota">W.O. — faltou ${escaparHtml(nomeAusente)}.</p>`
          : ''}
        ${completo && !decidido
          ? '<p class="chave-conf__nota">Sem resultado.</p>'
          : ''}
      ` : `
        <div class="campo chave-conf__ausente" data-campo-ausente="${escaparHtml(confronto.id)}" ${wo ? '' : 'hidden'}>
          <label class="campo__rotulo" for="ausente_${escaparHtml(confronto.id)}">Quem faltou?</label>
          <select
            class="campo__controle"
            id="ausente_${escaparHtml(confronto.id)}"
            data-ausente="${escaparHtml(confronto.id)}"
          >
            <option value="">Escolha</option>
            ${[0, 1].map((indice) => {
              const ladoId = confronto.lados?.[indice];
              const nome = ladoId
                ? rotuloDoLadoChave(ladosPorId.get(ladoId), mcsPorId)
                : `Lado ${indice + 1}`;
              return `
                <option value="${indice}" ${ausenteIndice === indice ? 'selected' : ''}>
                  ${escaparHtml(nome)}
                </option>
              `;
            }).join('')}
          </select>
        </div>
        ${completo && !decidido && temPlacar
          ? '<p class="chave-conf__aviso">Preencha o placar para definir quem passou.</p>'
          : ''}
      `}
    </article>
  `;
}

export function renderizarChave({
  edicao,
  confrontos = [],
  lados = [],
  mcs = [],
  somenteLeitura = false
} = {}) {
  const mcsPorId = new Map(mcs.map((mc) => [mc.id, mc]));
  const ladosPorId = new Map(lados.map((lado) => [lado.id, lado]));
  const confrontosPorId = new Map(confrontos.map((confronto) => [confronto.id, confronto]));
  const tamanhoLado = Number(edicao?.tamanho_lado) || 1;
  const grupos = ORDEM_FASES
    .map((fase) => ({
      fase,
      confrontos: confrontos
        .filter((confronto) => confronto.fase === fase)
        .sort((a, b) => Number(a.ordem) - Number(b.ordem))
    }))
    .filter((grupo) => grupo.confrontos.length > 0);

  if (grupos.length === 0) {
    return '<p class="edicao__vazio">A chave ainda não foi montada.</p>';
  }

  return `
    ${somenteLeitura ? '' : `
      <datalist id="lista-mcs-chave">
        ${mcs.map((mc) => `<option value="${escaparHtml(mc.nome)}"></option>`).join('')}
      </datalist>
    `}

    <div class="chave__rolagem">
      <div class="chave__colunas">
        ${grupos.map((grupo, indice) => {
          const anterior = grupos[indice - 1]?.fase;
          return `
            ${grupo.fase === 'primeira' && anterior === 'pre'
              ? '<div class="chave__divisor" aria-hidden="true"><span>Chave principal</span></div>'
              : ''}
            <section class="chave__coluna" aria-labelledby="chave-fase-${escaparHtml(grupo.fase)}">
              <h3 class="chave__fase" id="chave-fase-${escaparHtml(grupo.fase)}">
                <span>${escaparHtml(rotuloFase(grupo.fase))}</span>
                <span class="chave__contagem">${grupo.confrontos.length}</span>
              </h3>
              <div class="chave__confrontos">
                ${grupo.confrontos.map((confronto) => cartaoConfronto({
                  confronto,
                  edicao,
                  mcsPorId,
                  ladosPorId,
                  confrontosPorId,
                  somenteLeitura,
                  tamanhoLado
                })).join('')}
              </div>
            </section>
          `;
        }).join('')}
      </div>
    </div>

    ${somenteLeitura ? '' : `
      <p class="chave__dica">
        Preencha os espaços com MCs cadastrados ou digite um nome novo. O vencedor avança
        sozinho quando o placar é salvo. Na repescagem, o espaço aceita quem perdeu a
        primeira fase. O twolala aparece no 2x0.
      </p>
    `}
  `;
}
