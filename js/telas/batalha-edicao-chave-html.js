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
  return lado?.nome || nomes || 'Sem MC';
}

function origemPadrao(confronto, edicao = null) {
  if (Array.isArray(confronto?.origem) && confronto.origem.length) {
    return confronto.origem;
  }
  if (confronto?.fase === 'pre' || confronto?.fase === 'primeira') {
    return confronto?.repescagem ? ['repescagem', 'repescagem'] : ['livre', 'livre'];
  }
  return edicao?.sorteio_fases ? ['sorteio', 'sorteio'] : ['vencedor', 'vencedor'];
}

function selectSorteio({ confronto, indice, ladoId, nomeAtual, sorteio }) {
  const vencedores = sorteio?.vencedores ?? [];
  const ids = new Set(vencedores.map((vencedor) => vencedor.ladoId));
  const valorAtual = ladoId ?? '';
  const invalida = Boolean(valorAtual) && !ids.has(valorAtual);
  const completa = Boolean(sorteio?.completa);
  const desabilitado = !completa && !valorAtual;
  const chaveVaga = `${confronto.id}:${indice}`;
  const usadoEmOutra = (valor) => {
    const vagas = sorteio?.usados?.get(valor);
    if (!vagas) return false;
    for (const chave of vagas) {
      if (chave !== chaveVaga) return true;
    }
    return false;
  };

  const opcoes = [];
  opcoes.push(`<option value="">${escaparHtml(
    completa ? 'Escolha o vencedor' : 'Aguardando a fase anterior'
  )}</option>`);

  if (invalida) {
    const nomeInvalido = nomeAtual || 'Escolha anterior';
    opcoes.push(`
      <option
        value="${escaparHtml(valorAtual)}"
        selected
        data-opcao-invalida="1"
        data-nome="${escaparHtml(nomeInvalido)}"
      >${escaparHtml(`Escolha anterior inválida — ${nomeInvalido}`)}</option>
    `);
  }

  for (const vencedor of vencedores) {
    const selecionado = valorAtual === vencedor.ladoId;
    const bloqueado = !selecionado && usadoEmOutra(vencedor.ladoId);
    opcoes.push(`
      <option
        value="${escaparHtml(vencedor.ladoId)}"
        data-nome="${escaparHtml(vencedor.nome)}"
        ${selecionado ? 'selected' : ''}
        ${bloqueado ? 'disabled' : ''}
      >${escaparHtml(vencedor.rotulo)}</option>
    `);
  }

  return `
    <select
      class="campo__controle chave-slot__sorteio${invalida ? ' chave-slot__sorteio--invalida' : ''}"
      data-sorteio-slot="${escaparHtml(chaveVaga)}"
      data-fase="${escaparHtml(confronto.fase)}"
      aria-label="Vencedor do espaço ${indice + 1} do confronto ${escaparHtml(confronto.ordem)}"
      ${invalida ? 'aria-invalid="true"' : ''}
      ${desabilitado ? 'disabled' : ''}
    >
      ${opcoes.join('')}
    </select>
  `;
}

function valorPlacar(confronto, ladoId) {
  const valor = confronto?.placar?.[ladoId];
  return valor == null ? '' : valor;
}

function campoMc({ confronto, indice, lado, mcsPorId, tamanhoLado }) {
  const integrantes = lado?.integrantes ?? [];
  return Array.from({ length: tamanhoLado }, (_, mcIndice) => {
    const mcId = integrantes[mcIndice] ?? '';
    const mc = mcsPorId.get(mcId);
    const nome = mc?.nome ?? '';
    const cidade = mc?.cidade ?? '';
    const slotId = `${confronto.id}:${indice}:${mcIndice}`;
    return `
      <div class="chave-slot__campo">
        <input
          class="campo__controle chave-slot__mc"
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="false"
          aria-controls="lista-mcs-busca"
          data-mc-slot="${escaparHtml(slotId)}"
          data-usuario-id="${escaparHtml(mc?.usuario_id ?? '')}"
          data-nome-vinculado="${escaparHtml(mc?.usuario_id ? nome : '')}"
          value="${escaparHtml(nome)}"
          placeholder="MC ${mcIndice + 1}"
          aria-label="MC ${mcIndice + 1} do espaço ${indice + 1} do confronto ${escaparHtml(confronto.ordem)}"
          autocomplete="off"
        >
        <span
          class="chave-slot__cidade"
          data-cidade-slot="${escaparHtml(slotId)}"
          ${cidade ? '' : 'hidden'}
        >${escaparHtml(cidade)}</span>
      </div>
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
      aria-label="Gols do espaço ${indice + 1} do confronto ${escaparHtml(confronto.ordem)}"
      ${desabilitado ? 'disabled' : ''}
    >
  `;
}

export function nomesDosVencedoresDaPre(
  preFase = [],
  ladosPorId = new Map(),
  mcsPorId = new Map()
) {
  const nomes = [];

  for (const confronto of preFase) {
    if (!confronto.vencedor) continue;
    const lado = ladosPorId.get(confronto.vencedor);
    for (const mcId of lado?.integrantes ?? []) {
      const nome = mcsPorId.get(mcId)?.nome;
      if (nome) nomes.push(nome);
    }
  }

  return [...new Set(nomes)];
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
  maxPlacar,
  sorteio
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

  if (origem === 'sorteio') {
    return `
      <div class="chave-slot ${vencedor ? 'chave-slot--vencedor' : ''}">
        <div class="chave-slot__linha chave-slot__linha--so-placar">
          ${placar}
        </div>
        ${somenteLeitura
          ? `<p class="chave-slot__nome">${escaparHtml(nome || 'Vaga aberta')}</p>`
          : selectSorteio({
            confronto,
            indice,
            ladoId,
            nomeAtual: nome,
            sorteio
          })}
      </div>
    `;
  }

  const repescagem = origem === 'repescagem';
  const rotulo = repescagem ? 'Repescado' : '';

  return `
    <div class="chave-slot ${repescagem ? 'chave-slot--repescagem' : ''} ${vencedor ? 'chave-slot--vencedor' : ''}">
      <div class="chave-slot__linha ${rotulo ? '' : 'chave-slot__linha--so-placar'}">
        ${rotulo ? `<span class="chave-slot__rotulo">${rotulo}</span>` : ''}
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
  return fonte ? `Vencedor do confronto ${fonte.ordem}` : 'Vencedor do confronto anterior';
}

function cartaoConfronto({
  confronto,
  edicao,
  mcsPorId,
  ladosPorId,
  confrontosPorId,
  somenteLeitura,
  tamanhoLado,
  sorteio
}) {
  const lados = (confronto.lados ?? []).map(
    (id) => ladosPorId.get(id) ?? (id ? { id } : null)
  );
  const origens = origemPadrao(confronto, edicao);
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
  const final = confronto.fase === 'final';

  return `
    <article class="chave-conf ${final ? 'chave-conf--final' : ''} ${decidido ? 'chave-conf--decidido' : ''}" data-confronto-id="${escaparHtml(confronto.id)}">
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
        maxPlacar,
        sorteio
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
                : `Espaço ${indice + 1}`;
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
  somenteLeitura,
  tamanhoLado,
  rotulo,
  final,
  sorteio
}) {
  const classes = ['chave__jogo', `chave__jogo--${coluna.lado}`];
  if (posicao.alvo) classes.push(`chave__jogo--alvo-${coluna.lado}`);

  const estilo = [
    `grid-column:${indiceColuna + 1}`,
    `grid-row:${posicao.inicio} / span ${posicao.span}`,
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
      ${rotulo
        ? `<span class="chave__coluna-rotulo ${final ? 'chave__coluna-rotulo--final' : ''}">${escaparHtml(rotulo)}</span>`
        : '<span class="chave__coluna-rotulo chave__coluna-rotulo--vazio" aria-hidden="true"></span>'}
      ${cartaoConfronto({
        confronto: posicao.confronto,
        edicao,
        mcsPorId,
        ladosPorId,
        confrontosPorId,
        somenteLeitura,
        tamanhoLado,
        sorteio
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
  const totalMcsPreFase = edicao?.formato_chave === 'pre-fase'
    ? (tamanhoChave + preFase.length) * tamanhoLado
    : null;
  const rotuloPre = preFase.length === 1 ? 'confronto' : 'confrontos';

  const faseAnteriorDe = (fase) => {
    if (fase === 'segunda') return 'primeira';
    if (fase === 'semifinal') return tamanhoChave === 16 ? 'segunda' : 'primeira';
    if (fase === 'final') return 'semifinal';
    return null;
  };
  const sorteioPorFase = new Map();
  for (const fase of ['segunda', 'semifinal', 'final']) {
    const anterior = faseAnteriorDe(fase);
    if (!anterior) continue;
    const daAnterior = confrontosDaFase(confrontos, anterior);
    const completa = daAnterior.length > 0 && daAnterior.every((confronto) => (
      Boolean(confronto.lados?.[0] && confronto.lados?.[1]) && Boolean(confronto.vencedor)
    ));
    const vencedores = daAnterior
      .filter((confronto) => confronto.vencedor)
      .map((confronto) => {
        const lado = ladosPorId.get(confronto.vencedor);
        const nome = rotuloDoLadoChave(lado, mcsPorId);
        return {
          ladoId: confronto.vencedor,
          confronto,
          nome,
          rotulo: `Vencedor do confronto ${confronto.ordem} — ${nome}`
        };
      });
    const usados = new Map();
    for (const confronto of confrontosDaFase(confrontos, fase)) {
      const origens = origemPadrao(confronto, edicao);
      for (let indice = 0; indice < 2; indice += 1) {
        if (origens[indice] !== 'sorteio') continue;
        const valor = confronto.lados?.[indice];
        if (!valor) continue;
        const chave = `${confronto.id}:${indice}`;
        if (!usados.has(valor)) usados.set(valor, new Set());
        usados.get(valor).add(chave);
      }
    }
    sorteioPorFase.set(fase, { anterior, completa, vencedores, usados });
  }

  const dica = edicao?.sorteio_fases
    ? `Preencha a primeira fase com MCs cadastrados ou digite um nome novo. Quem vence a
      pré-fase entra na lista de nomes para você colocar no confronto que quiser.
      ${totalMcsPreFase ? `A chave de ${tamanhoChave} com ${preFase.length} ${rotuloPre} de pré-fase tem ${totalMcsPreFase} MCs ao todo.` : ''}
      No sorteio em todas as fases, cada vaga das fases seguintes recebe um vencedor da
      fase anterior, sem repetir e sem deixar vencedor de fora; a fase seguinte só libera
      quando a anterior estiver completa. O twolala aparece no 2x0.`
    : `Preencha os espaços com MCs cadastrados ou digite um nome novo. Quem vence a
      pré-fase entra na lista de nomes para você colocar no confronto que quiser.
      ${totalMcsPreFase ? `A chave de ${tamanhoChave} com ${preFase.length} ${rotuloPre} de pré-fase tem ${totalMcsPreFase} MCs ao todo.` : ''}
      Nas fases seguintes, o vencedor avança sozinho quando o placar é salvo. Na
      repescagem, o espaço aceita quem perdeu a primeira fase. O twolala aparece no 2x0.`;

  return `
    ${somenteLeitura ? '' : `
      <div
        class="chave-busca"
        id="lista-mcs-busca"
        role="listbox"
        aria-label="Contas de MC cadastradas"
        data-busca-mcs
        hidden
      ></div>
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
          style="grid-template-columns:repeat(${totalColunas}, minmax(${tamanhoChave === 16 ? '9rem' : '10.75rem'}, 1fr));"
        >
          ${colunas.map((coluna, indiceColuna) => `
            ${posicoesDaColuna(coluna, linhas).map((posicao, indicePosicao) => cartaoDaColuna({
              posicao,
              coluna,
              indiceColuna,
              edicao,
              mcsPorId,
              ladosPorId,
              confrontosPorId,
              somenteLeitura,
              tamanhoLado,
              rotulo: indicePosicao === 0 ? rotuloFase(coluna.fase) : '',
              final: coluna.fase === 'final',
              sorteio: sorteioPorFase.get(coluna.fase)
            })).join('')}
          `).join('')}
        </div>
      </div>
      ${tamanhoChave === 16
        ? '<p class="chave__rolagem-dica">Deslize para o lado para ver a chave inteira.</p>'
        : ''}
    `}

    ${somenteLeitura ? '' : `
      <p class="chave__dica">
        ${dica}
      </p>
    `}
  `;
}

/**
 * Liga os selects do sorteio em todas as fases:
 * - habilita, desabilita e limpa o placar do espaço escolhido;
 * - atualiza os rótulos de quem faltou no W.O.;
 * - desabilita, nas outras vagas da mesma fase, um vencedor já usado.
 */
export function ligarSorteioFases(form) {
  if (!form) return;
  const selects = [...form.querySelectorAll('[data-sorteio-slot]')];
  if (selects.length === 0) return;

  const atualizarPlacar = (confrontoId, indice, temLado) => {
    const placar = form.querySelector(`[data-placar="${confrontoId}:${indice}"]`);
    if (!placar) return;
    const wo = Boolean(form.querySelector(`[data-wo="${confrontoId}"]`)?.checked);
    placar.dataset.temLado = temLado ? '1' : '0';
    if (!temLado) placar.value = '';
    placar.disabled = !temLado || wo;
  };

  const atualizarAusente = (confrontoId) => {
    const selectAusente = form.querySelector(`[data-ausente="${confrontoId}"]`);
    if (!selectAusente) return;
    for (let indice = 0; indice < 2; indice += 1) {
      const opcao = selectAusente.querySelector(`option[value="${indice}"]`);
      if (!opcao) continue;
      const select = form.querySelector(
        `[data-sorteio-slot="${confrontoId}:${indice}"]`
      );
      const escolhida = select?.options?.[select.selectedIndex] ?? null;
      const nome = escolhida?.value ? (escolhida.dataset.nome || '') : '';
      opcao.textContent = nome || `Espaço ${indice + 1}`;
    }
  };

  const atualizarUsados = (fase) => {
    const daFase = selects.filter((select) => select.dataset.fase === fase);
    const contagem = new Map();
    for (const select of daFase) {
      if (!select.value) continue;
      contagem.set(select.value, (contagem.get(select.value) ?? 0) + 1);
    }
    for (const select of daFase) {
      for (const opcao of select.querySelectorAll('option')) {
        if (!opcao.value) continue;
        let usadosEmOutros = contagem.get(opcao.value) ?? 0;
        if (select.value === opcao.value) usadosEmOutros -= 1;
        opcao.disabled = !opcao.selected && usadosEmOutros > 0;
      }
    }
  };

  const removerInvalidas = (select) => {
    for (const opcao of select.querySelectorAll('option[data-opcao-invalida]')) {
      if (opcao.value !== select.value) opcao.remove();
    }
  };

  for (const select of selects) {
    const [confrontoId, indiceBruto] = select.dataset.sorteioSlot.split(':');
    const indice = Number(indiceBruto);
    const temLado = Boolean(select.value);

    atualizarPlacar(confrontoId, indice, temLado);
    atualizarAusente(confrontoId);

    select.addEventListener('change', () => {
      removerInvalidas(select);
      atualizarPlacar(confrontoId, indice, Boolean(select.value));
      atualizarAusente(confrontoId);
      atualizarUsados(select.dataset.fase);
    });
  }

  for (const fase of new Set(selects.map((select) => select.dataset.fase))) {
    atualizarUsados(fase);
  }
}
