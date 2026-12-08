import { ehTwolalaConfronto, rotuloFase } from '../core/edicao.js';
import { escaparHtml } from '../ui/componentes.js';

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

function opcoesClassificado({ preFase = [], ladoId, ladosPorId, mcsPorId }) {
  const vencedores = preFase
    .filter((pre) => pre.vencedor)
    .sort((a, b) => Number(a.ordem) - Number(b.ordem));

  const opcoes = ['<option value="">Escolha o classificado</option>'];

  for (const pre of vencedores) {
    const indice = (pre.lados ?? []).findIndex((id) => id === pre.vencedor);
    if (indice < 0) continue;

    const lado = ladosPorId.get(pre.vencedor);
    const nome = lado ? rotuloDoLadoChave(lado, mcsPorId) : '';
    const rotulo = nome
      ? `Pré-fase ${pre.ordem} · ${nome}`
      : `Vencedor da pré-fase ${pre.ordem}`;
    const valor = `${pre.id}:${indice}`;
    const selecionado = pre.vencedor === ladoId ? ' selected' : '';

    opcoes.push(`
      <option value="${escaparHtml(valor)}"${selecionado}>
        ${escaparHtml(rotulo)}
      </option>
    `);
  }

  return opcoes.join('');
}

function slot({
  confronto,
  indice,
  lado,
  origem,
  rotuloOrigem,
  preFase,
  ladosPorId,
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

  if (origem === 'pre') {
    if (somenteLeitura) {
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

    return `
      <div class="chave-slot ${vencedor ? 'chave-slot--vencedor' : ''}">
        <div class="chave-slot__linha">
          <span class="chave-slot__rotulo">${escaparHtml(rotuloOrigem)}</span>
          ${placar}
        </div>
        <div class="chave-slot__edicao">
          <select
            class="campo__controle chave-slot__mc"
            data-pre-slot="${escaparHtml(confronto.id)}:${indice}"
            aria-label="Quem passou da pré-fase para o lado ${indice + 1} do confronto ${escaparHtml(confronto.ordem)}"
          >
            ${opcoesClassificado({ preFase, ladoId, ladosPorId, mcsPorId })}
          </select>
        </div>
      </div>
    `;
  }

  if (origem === 'vencedor') {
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
  if (origem === 'pre') return 'Classificado da pré-fase';

  const fonte = link ? confrontosPorId.get(link) : null;
  return fonte ? `Vencedor do confronto ${fonte.ordem}` : 'Vencedor do confronto anterior';
}

function cartaoConfronto({
  confronto,
  edicao,
  mcsPorId,
  ladosPorId,
  confrontosPorId,
  preFase = [],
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
        preFase,
        ladosPorId,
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

const FASES_POR_CHAVE = Object.freeze({
  8: Object.freeze(['primeira', 'semifinal', 'final']),
  16: Object.freeze(['primeira', 'segunda', 'semifinal', 'final'])
});

function confrontosDaFase(confrontos, fase) {
  return confrontos
    .filter((confronto) => confronto.fase === fase)
    .sort((a, b) => Number(a.ordem) - Number(b.ordem));
}

function colunasDoBracket(tamanhoChave, confrontos) {
  const fases = FASES_POR_CHAVE[tamanhoChave] ?? FASES_POR_CHAVE[8];
  const fasesDosLados = fases.filter((fase) => fase !== 'final');
  const definicoes = [
    ...fasesDosLados.map((fase) => ({ fase, lado: 'esq' })),
    { fase: 'final', lado: 'centro' },
    ...[...fasesDosLados].reverse().map((fase) => ({ fase, lado: 'dir' }))
  ];

  const colunas = [];

  for (const definicao of definicoes) {
    const lista = confrontosDaFase(confrontos, definicao.fase);
    if (lista.length === 0) continue;

    let selecionados = lista;
    if (definicao.lado !== 'centro') {
      const metade = Math.ceil(lista.length / 2);
      selecionados = definicao.lado === 'esq'
        ? lista.slice(0, metade)
        : lista.slice(metade);
    }

    if (selecionados.length === 0) continue;
    colunas.push({ ...definicao, confrontos: selecionados });
  }

  return colunas;
}

function posicoesDaColuna(coluna, linhas) {
  const quantidade = coluna.confrontos.length;

  if (coluna.fase === 'primeira') {
    return coluna.confrontos.map((confronto, indice) => ({
      confronto,
      inicio: indice + 1,
      span: 1,
      alvo: false
    }));
  }

  if (coluna.lado === 'centro') {
    return coluna.confrontos.map((confronto) => ({
      confronto,
      inicio: 1,
      span: linhas,
      alvo: false
    }));
  }

  const span = Math.max(1, Math.floor(linhas / Math.max(1, quantidade)));
  return coluna.confrontos.map((confronto, indice) => ({
    confronto,
    inicio: indice * span + 1,
    span,
    alvo: span > 1
  }));
}

function cartaoDaColuna({
  posicao,
  coluna,
  indiceColuna,
  edicao,
  mcsPorId,
  ladosPorId,
  confrontosPorId,
  preFase,
  somenteLeitura,
  tamanhoLado
}) {
  const classes = ['chave__jogo', `chave__jogo--${coluna.lado}`];
  if (posicao.alvo) classes.push(`chave__jogo--alvo-${coluna.lado}`);

  const estilo = [
    `grid-column:${indiceColuna + 1}`,
    `grid-row:${posicao.inicio + 1} / span ${posicao.span}`,
    posicao.span > 1 ? `--chave-span:${posicao.span}` : ''
  ].filter(Boolean).join(';');

  return `
    <div
      class="${classes.join(' ')}"
      data-confronto-id="${escaparHtml(posicao.confronto.id)}"
      data-fase="${escaparHtml(coluna.fase)}"
      data-lado="${escaparHtml(coluna.lado)}"
      style="${estilo}"
    >
      ${cartaoConfronto({
        confronto: posicao.confronto,
        edicao,
        mcsPorId,
        ladosPorId,
        confrontosPorId,
        preFase,
        somenteLeitura,
        tamanhoLado
      })}
    </div>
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
  const preFase = confrontosDaFase(confrontos, 'pre');
  const principal = confrontos.filter((confronto) => confronto.fase !== 'pre');

  if (preFase.length === 0 && principal.length === 0) {
    return '<p class="edicao__vazio">A chave ainda não foi montada.</p>';
  }

  const tamanhoChave = Number(edicao?.tamanho_chave) === 16 ? 16 : 8;
  const primeira = confrontosDaFase(confrontos, 'primeira');
  const linhas = Math.max(1, Math.ceil(primeira.length / 2));
  const colunas = colunasDoBracket(tamanhoChave, principal);
  const totalColunas = Math.max(1, colunas.length);

  return `
    ${somenteLeitura ? '' : `
      <datalist id="lista-mcs-chave">
        ${mcs.map((mc) => `<option value="${escaparHtml(mc.nome)}"></option>`).join('')}
      </datalist>
    `}

    ${preFase.length === 0 ? '' : `
      <section class="chave__pre" aria-labelledby="chave-pre-titulo">
        <h3 class="chave__secao" id="chave-pre-titulo">
          <span>Pré-fase</span>
          <span class="chave__contagem">${preFase.length}</span>
        </h3>
        <div class="chave__pre-grade">
          ${preFase.map((confronto) => cartaoConfronto({
            confronto,
            edicao,
            mcsPorId,
            ladosPorId,
            confrontosPorId,
            preFase,
            somenteLeitura,
            tamanhoLado
          })).join('')}
        </div>
      </section>
    `}

    ${preFase.length > 0 && colunas.length > 0
      ? '<h3 class="chave__secao">Chave principal</h3>'
      : ''}

    ${colunas.length === 0 ? '' : `
      <div class="chave__rolagem">
        <div
          class="chave__bracket chave__bracket--${tamanhoChave}"
          style="grid-template-columns:repeat(${totalColunas}, minmax(10.75rem, 1fr));"
        >
          ${colunas.map((coluna, indiceColuna) => `
            <h3
              class="chave__fase"
              id="chave-fase-${escaparHtml(coluna.fase)}-${escaparHtml(coluna.lado)}"
              style="grid-column:${indiceColuna + 1};grid-row:1"
            >
              <span>${escaparHtml(rotuloFase(coluna.fase))}</span>
              <span class="chave__contagem">${coluna.confrontos.length}</span>
            </h3>
            ${posicoesDaColuna(coluna, linhas).map((posicao) => cartaoDaColuna({
              posicao,
              coluna,
              indiceColuna,
              edicao,
              mcsPorId,
              ladosPorId,
              confrontosPorId,
              preFase,
              somenteLeitura,
              tamanhoLado
            })).join('')}
          `).join('')}
        </div>
      </div>
    `}

    ${somenteLeitura ? '' : `
      <p class="chave__dica">
        Preencha os espaços com MCs cadastrados ou digite um nome novo. Quem vence a
        pré-fase aparece na lista para você escolher o confronto da chave principal. Nas
        fases seguintes, o vencedor avança sozinho quando o placar é salvo. Na repescagem,
        o espaço aceita quem perdeu a primeira fase. O twolala aparece no 2x0.
      </p>
    `}
  `;
}
