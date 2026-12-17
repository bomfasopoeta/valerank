import { rotuloTipoAjuste, textoValorAjuste } from '../core/ajustes.js';
import { rotuloDia, rotuloFrequencia } from '../core/batalhas.js';
import {
  anotarEstrutura,
  ehEdicaoAvulsa,
  parametroEdicaoPublica,
  rotuloEdicao,
  rotuloFase,
  rotuloFormatoChave,
  rotuloFormatoLado
} from '../core/edicao.js';
import { formatarDataSimples, normalizarBusca } from '../core/formato.js';
import {
  compararEdicoesPublicas,
  filtrarBatalhasPublicas,
  vencedoresDaEdicao
} from '../core/publico.js';
import { escaparHtml, estadoVazio } from '../ui/componentes.js';
import { renderizarChave } from './batalha-edicao-chave-html.js';

const ABAS = Object.freeze([
  { id: 'ranking', rotulo: 'Ranking' },
  { id: 'edicoes', rotulo: 'Edições' },
  { id: 'campeoes', rotulo: 'Campeões' },
  { id: 'historico', rotulo: 'Histórico anual' }
]);

export function rotaBatalha(slug, query = '') {
  return `/batalha/${encodeURIComponent(slug)}${query ? `?${query}` : ''}`;
}

// Os dois helpers abaixo devolvem o valor pronto para entrar em `href`,
// com o `&` já escapado para o HTML.
function hrefBatalha(slug, query = '') {
  return escaparHtml(`#${rotaBatalha(slug, query)}`);
}

function hrefMcGeral(mcId) {
  return escaparHtml(`#/mc/${encodeURIComponent(mcId)}`);
}

function abasPublicas(slug, abaAtual) {
  return `
    <nav class="abas publico__abas" aria-label="Seções da batalha">
      ${ABAS.map((aba) => `
        <a
          class="aba"
          href="${hrefBatalha(slug, `aba=${aba.id}`)}"
          ${aba.id === abaAtual ? 'aria-current="page"' : ''}
        >${escaparHtml(aba.rotulo)}</a>
      `).join('')}
    </nav>
  `;
}

function cabecalhoPublico(batalha) {
  const detalhe = [
    batalha.cidade,
    rotuloDia(batalha.dia_semana),
    rotuloFrequencia(batalha.frequencia, batalha.frequencia_detalhe)
  ].filter(Boolean).map((item) => escaparHtml(item)).join(' · ');

  return `
    <header class="publico__topo">
      <div class="publico__topo-texto">
        <span class="selo selo--neon">Batalha</span>
        ${batalha.demo ? '<span class="selo selo--demo">Demonstração</span>' : ''}
        <h1 class="publico__titulo">${escaparHtml(batalha.nome)}</h1>
        <p class="publico__meta">${detalhe}</p>
        ${batalha.descricao
          ? `<p class="publico__descricao">${escaparHtml(batalha.descricao)}</p>`
          : ''}
      </div>
      <div class="publico__topo-acoes">
        <button class="botao botao--fantasma botao--pequeno" type="button" data-acao="compartilhar">
          Compartilhar
        </button>
        <a class="botao botao--texto botao--pequeno" href="#/buscar">Buscar outra batalha</a>
      </div>
    </header>
  `;
}

function seletorPeriodo({ slug, temporadas, periodo, temporadaSelecionada, mcId = null }) {
  const base = (query) => {
    if (!mcId) return rotaBatalha(slug, `aba=ranking&${query}`);
    return `/batalha/${encodeURIComponent(slug)}/mc/${encodeURIComponent(mcId)}?${query}`;
  };

  const opcoes = [
    ...temporadas.map((temporada) => ({
      valor: base(`temporada=${encodeURIComponent(temporada.id)}`),
      rotulo: temporada.nome,
      atual: periodo !== 'anual' && temporada.id === temporadaSelecionada
    })),
    {
      valor: base('periodo=anual'),
      rotulo: 'Anual (calculado)',
      atual: periodo === 'anual'
    }
  ];

  return `
    <div class="campo publico__seletor">
      <label class="campo__rotulo" for="publico-temporada">Temporada</label>
      <select class="campo__controle" id="publico-temporada" data-seletor-temporada>
        ${opcoes.map((opcao) => `
          <option value="${escaparHtml(opcao.valor)}" ${opcao.atual ? 'selected' : ''}>
            ${escaparHtml(opcao.rotulo)}
          </option>
        `).join('')}
      </select>
    </div>
  `;
}

function tabelaRanking({ ranking }) {
  const linhas = ranking?.linhas ?? [];

  if (linhas.length === 0) {
    return estadoVazio({
      titulo: ranking?.periodo === 'anual'
        ? 'Nenhuma edição publicada ainda'
        : 'Nenhuma edição publicada nesta temporada',
      texto: ranking?.periodo === 'anual'
        ? 'O ranking anual aparece quando a primeira edição for publicada.'
        : 'Escolha outra temporada ou volte quando a primeira edição desta temporada for publicada.'
    });
  }

  return `
    <div class="publico__ranking-topo">
      <div>
        <h2 class="publico__subtitulo">${escaparHtml(ranking.rotuloPeriodo)}</h2>
        <p class="publico__nota">
          ${ranking.periodo === 'anual'
            ? `Soma das edições registradas no sistema e dos ajustes manuais. O histórico importado não entra no cálculo.${
              (ranking.avulsasContam ?? 0) + (ranking.avulsasFora ?? 0) > 0
                ? ` Edições avulsas que contam pontos entram neste ranking anual${
                  ranking.avulsasFora > 0
                    ? `; ${ranking.avulsasFora} ${ranking.avulsasFora === 1 ? 'avulsa sem pontos fica' : 'avulsas sem pontos ficam'} fora do ranking`
                    : ''
                }.`
                : ''
            }`
            : 'Calculado a partir das edições publicadas e dos ajustes manuais desta temporada.'}
          ${ranking.dataReferencia
            ? `Última edição: ${escaparHtml(formatarDataSimples(ranking.dataReferencia))}.`
            : ''}
        </p>
      </div>
      <button class="botao botao--principal botao--pequeno" type="button" data-acao="copiar-ranking">
        Copiar ranking
      </button>
    </div>

    <div class="tabela-wrap tabela-wrap--papel">
      <table class="tabela tabela--publica">
        <thead>
          <tr>
            <th scope="col">Pos.</th>
            <th scope="col">MC</th>
            <th scope="col" class="num">Pts</th>
            <th scope="col" class="num">2x0</th>
          </tr>
        </thead>
        <tbody>
          ${linhas.map((linha) => `
            <tr>
              <td class="pos">${linha.posicao}º</td>
              <td class="mc">
                <a class="publico__mc-link" href="${hrefMcGeral(linha.mcId)}">
                  ${escaparHtml(linha.nome)}
                </a>
                ${linha.cidade
                  ? `<span class="publico__mc-cidade">${escaparHtml(linha.cidade)}</span>`
                  : ''}
              </td>
              <td class="num destaque">${linha.pontos}</td>
              <td class="num">${linha.twolalas}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <textarea hidden data-texto-ranking>${escaparHtml(ranking.texto)}</textarea>
    <p class="publico__dica">Toque no nome do MC para ver de onde vieram os pontos.</p>
  `;
}

function itemEdicao({ item, nomesPorId, slug, temporadaNomes }) {
  const { edicao, lados, confrontos } = item;
  const { mcIds } = vencedoresDaEdicao({ confrontos, lados });
  const campeoes = mcIds.map((id) => nomesPorId.get(id) ?? 'MC removido');
  const avulsa = ehEdicaoAvulsa(edicao);
  const nomeTemporada = temporadaNomes.get(edicao.temporada_id) ?? 'Temporada removida';
  const selo = avulsa
    ? (edicao.conta_pontos === false
      ? '<span class="selo">Fora do ranking</span>'
      : '<span class="selo selo--verde">Pontua no anual</span>')
    : '';

  return `
    <article class="cartao publico__edicao">
      <div class="publico__edicao-topo">
        <div>
          <h2 class="publico__edicao-titulo">${escaparHtml(rotuloEdicao(edicao))}</h2>
          <p class="publico__meta">
            ${escaparHtml(formatarDataSimples(edicao.data))}
            <span aria-hidden="true">·</span>
            ${avulsa ? 'Avulsa (sem temporada)' : escaparHtml(nomeTemporada)}
          </p>
          <p class="publico__meta">
            ${escaparHtml(rotuloFormatoLado(edicao.tamanho_lado))}
            <span aria-hidden="true">·</span>
            Chave ${escaparHtml(edicao.tamanho_chave)}
            <span aria-hidden="true">·</span>
            ${escaparHtml(rotuloFormatoChave(edicao.formato_chave))}
          </p>
        </div>
        <div class="publico__edicao-selos">
          ${selo}
          ${edicao.especial
            ? `<span class="selo selo--neon">${escaparHtml(edicao.especial_nome || 'Especial')}</span>`
            : ''}
        </div>
      </div>
      <p class="publico__campeao-linha">
        <span class="publico__campeao-rotulo">Campeão${campeoes.length === 1 ? '' : 'es'}</span>
        <strong>${escaparHtml(campeoes.join(' + ') || 'Sem resultado')}</strong>
      </p>
      <a
        class="botao botao--fantasma botao--pequeno"
        href="${hrefBatalha(slug, `aba=edicoes&edicao=${encodeURIComponent(parametroEdicaoPublica(edicao))}`)}"
      >Ver chaveamento</a>
    </article>
  `;
}

const ORDEM_FASES_DA_CHAVE = Object.freeze([
  'pre',
  'primeira',
  'segunda',
  'semifinal',
  'final'
]);

function nomeDoLado(lado, mcsPorId) {
  const nomes = (lado?.integrantes ?? [])
    .map((mcId) => mcsPorId.get(mcId)?.nome ?? 'MC removido');
  return nomes.join(' + ');
}

function dueloPublico({ confronto, ladosPorId, mcsPorId }) {
  const lados = (confronto.lados ?? []).filter(Boolean);
  const vencedor = confronto.vencedor ?? null;
  const ausente = confronto.ausente ?? null;

  const linhas = lados.map((ladoId) => {
    const lado = ladosPorId.get(ladoId);
    const nome = nomeDoLado(lado, mcsPorId) || 'Vaga aberta';
    const placar = confronto.placar?.[ladoId];
    const venceu = vencedor === ladoId;
    return `
      <div class="publico__duelo-linha ${venceu ? 'publico__duelo-linha--vencedor' : ''}">
        <span class="publico__duelo-nome">
          ${escaparHtml(nome)}
          ${venceu ? '<span class="selo selo--verde">Venceu</span>' : ''}
          ${ausente === ladoId ? '<span class="selo selo--demo">Faltou</span>' : ''}
        </span>
        <span class="publico__duelo-placar">
          ${placar === undefined || placar === null ? '—' : escaparHtml(String(placar))}
        </span>
      </div>
    `;
  }).join('');

  return `
    <article class="publico__duelo">
      <div class="publico__duelo-topo">
        <span>Confronto ${escaparHtml(confronto.ordem)}</span>
        ${confronto.repescagem ? '<span class="selo selo--neon">Repescagem</span>' : ''}
        ${confronto.wo ? '<span class="selo selo--demo">W.O.</span>' : ''}
      </div>
      ${linhas}
      ${vencedor ? '' : '<p class="publico__duelo-nota">Sem resultado.</p>'}
      ${confronto.wo && ausente
        ? `<p class="publico__duelo-nota">W.O. — faltou ${escaparHtml(nomeDoLado(ladosPorId.get(ausente), mcsPorId) || 'um dos lados')}.</p>`
        : ''}
    </article>
  `;
}

// No celular, a chave vira fases empilhadas em acordeão, sem rolagem lateral.
function chaveEmAcordeao({ confrontos = [], lados = [], mcs = [] }) {
  const mcsPorId = new Map(mcs.map((mc) => [mc.id, mc]));
  const ladosPorId = new Map(lados.map((lado) => [lado.id, lado]));
  const grupos = ORDEM_FASES_DA_CHAVE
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

  const primeiraFase = grupos[0].fase;

  return `
    <div class="publico__chave-mobile" data-chave-mobile>
      ${grupos.map((grupo) => `
        <details class="publico__fase" ${grupo.fase === primeiraFase ? 'open' : ''}>
          <summary class="publico__fase-topo">
            <span>${escaparHtml(rotuloFase(grupo.fase))}</span>
            <span class="publico__fase-contagem">${grupo.confrontos.length}</span>
          </summary>
          <div class="publico__fase-jogos">
            ${grupo.confrontos.map((confronto) => dueloPublico({
              confronto,
              ladosPorId,
              mcsPorId
            })).join('')}
          </div>
        </details>
      `).join('')}
    </div>
  `;
}

function detalheEdicao({ item, mcs, slug }) {
  if (!item) {
    return estadoVazio({
      titulo: 'Edição não encontrada',
      texto: 'Ela pode ter sido removida ou ainda não foi publicada.'
    });
  }

  const { edicao, lados, confrontos } = item;
  const anotados = anotarEstrutura(confrontos, {
    tamanhoChave: edicao.tamanho_chave,
    formatoChave: edicao.formato_chave,
    quantidadeLados: lados.length,
    sorteioFases: Boolean(edicao.sorteio_fases)
  });

  return `
    <div class="publico__edicao-detalhe">
      <div class="publico__detalhe-topo">
        <div>
          <h2 class="publico__subtitulo">${escaparHtml(rotuloEdicao(edicao))}</h2>
          <p class="publico__meta">
            ${escaparHtml(formatarDataSimples(edicao.data))}
            ${ehEdicaoAvulsa(edicao)
              ? `<span aria-hidden="true">·</span> Avulsa (sem temporada)`
              : ''}
            <span aria-hidden="true">·</span>
            ${escaparHtml(rotuloFormatoLado(edicao.tamanho_lado))}
            <span aria-hidden="true">·</span>
            Chave ${escaparHtml(edicao.tamanho_chave)}
            <span aria-hidden="true">·</span>
            ${escaparHtml(rotuloFormatoChave(edicao.formato_chave))}
            ${edicao.sorteio_fases
              ? '<span aria-hidden="true">·</span> Sorteio em todas as fases'
              : ''}
          </p>
        </div>
        <a class="botao botao--fantasma botao--pequeno" href="${hrefBatalha(slug, 'aba=edicoes')}">
          Voltar às edições
        </a>
      </div>
      <div class="publico__chave-desktop">
        ${renderizarChave({
          edicao,
          confrontos: anotados,
          lados,
          mcs,
          somenteLeitura: true
        })}
      </div>
      ${chaveEmAcordeao({ confrontos: anotados, lados, mcs })}
    </div>
  `;
}

function abaEdicoes({
  edicoes,
  porEdicao,
  mcs,
  nomesPorId,
  temporadas,
  slug,
  edicaoSelecionada,
  edicaoPendente
}) {
  if (edicaoSelecionada) {
    return detalheEdicao({
      item: porEdicao.get(edicaoSelecionada.id),
      mcs,
      slug
    });
  }

  if (edicaoPendente) {
    return estadoVazio({
      titulo: 'Edição não encontrada',
      texto: 'Ela pode ter sido removida ou ainda não foi publicada.'
    });
  }

  if (edicoes.length === 0) {
    return estadoVazio({
      titulo: 'Nenhuma edição publicada',
      texto: 'As edições aparecem aqui depois de publicadas pelo organizador.'
    });
  }

  const temporadaNomes = new Map(temporadas.map((temporada) => [temporada.id, temporada.nome]));
  const lista = [...edicoes].sort((a, b) => compararEdicoesPublicas(a, b, { desc: true }));

  return `
    <div class="publico__edicoes">
      ${lista.map((edicao) => itemEdicao({
        item: porEdicao.get(edicao.id),
        nomesPorId,
        slug,
        temporadaNomes
      })).join('')}
    </div>
  `;
}

function tituloImportadoHtml(titulo) {
  const rotulo = Number.isInteger(titulo.numero)
    ? `Edição ${titulo.numero}`
    : (titulo.nome_evento || 'Evento');
  const campeoes = titulo.campeoes.length > 0
    ? titulo.campeoes.join(' + ')
    : 'Sem campeão registrado';

  return `
    <li class="publico__ano-item">
      <strong>${escaparHtml(rotulo)}</strong>
      ${titulo.data ? `<span class="publico__meta">${escaparHtml(formatarDataSimples(titulo.data))}</span>` : ''}
      <span>${escaparHtml(campeoes)}</span>
      ${titulo.etiqueta ? `<span class="publico__meta">${escaparHtml(titulo.etiqueta)}</span>` : ''}
      ${titulo.especial ? '<span class="selo selo--neon">Especial</span>' : ''}
      ${titulo.cancelada ? '<span class="selo selo--demo">Cancelada</span>' : ''}
    </li>
  `;
}

function titulosImportadosHtml(grupos) {
  return `
    <section class="publico__historico" aria-labelledby="titulo-titulos-importados">
      <h2 class="publico__subtitulo" id="titulo-titulos-importados">Títulos do histórico importado</h2>
      <p class="publico__nota">
        Registro do texto original do WhatsApp, sem recálculo. Não soma na tabela acima
        nem no ranking calculado.
      </p>
      <div class="publico__anos">
        ${grupos.map((grupo) => `
          <section class="cartao publico__ano" aria-labelledby="titulos-ano-${escaparHtml(grupo.ano)}">
            <h3 class="publico__ano-titulo" id="titulos-ano-${escaparHtml(grupo.ano)}">${escaparHtml(grupo.ano)}</h3>
            <ul class="publico__ano-lista">
              ${grupo.titulos.map(tituloImportadoHtml).join('')}
            </ul>
          </section>
        `).join('')}
      </div>
    </section>
  `;
}

function abaCampeoes({ campeoes, slug, historico = null }) {
  const anos = campeoes?.anos ?? [];
  const gruposImportados = (historico?.anos ?? [])
    .filter((grupo) => grupo.titulos.length > 0);

  if (anos.length === 0 && gruposImportados.length === 0) {
    return estadoVazio({
      titulo: 'Nenhum campeão registrado',
      texto: 'Os campeões aparecem aqui quando a primeira edição for publicada.'
    });
  }

  return `
    <p class="publico__nota">
      Campeões das edições registradas no sistema. O histórico importado do WhatsApp
      aparece numa lista separada e não entra nesta contagem nem no ranking calculado.
    </p>

    ${anos.length === 0
      ? '<p class="publico__nota">Nenhuma edição do sistema publicada ainda.</p>'
      : `
        <div class="publico__anos">
          ${anos.map((grupo) => `
            <section class="cartao publico__ano" aria-labelledby="ano-${escaparHtml(grupo.ano)}">
              <h2 class="publico__ano-titulo" id="ano-${escaparHtml(grupo.ano)}">${escaparHtml(grupo.ano)}</h2>
              <ul class="publico__ano-lista">
                ${grupo.edicoes.map((edicao) => `
                  <li class="publico__ano-item">
                    <a href="${hrefBatalha(slug, `aba=edicoes&edicao=${encodeURIComponent(parametroEdicaoPublica(edicao))}`)}">
                      ${escaparHtml(edicao.rotuloEdicao ?? rotuloEdicao(edicao))}
                    </a>
                    <span class="publico__meta">${escaparHtml(formatarDataSimples(edicao.data))}</span>
                    <strong>${escaparHtml(edicao.campeoes.join(' + '))}</strong>
                    ${ehEdicaoAvulsa(edicao)
                      ? (edicao.conta_pontos === false
                        ? '<span class="selo">Avulsa · fora do ranking</span>'
                        : '<span class="selo selo--verde">Avulsa · pontua no anual</span>')
                      : ''}
                    ${edicao.especial
                      ? `<span class="selo selo--neon">${escaparHtml(edicao.especial_nome || 'Especial')}</span>`
                      : ''}
                  </li>
                `).join('')}
              </ul>
            </section>
          `).join('')}
        </div>

        <section class="cartao publico__totais" aria-labelledby="titulo-totais">
          <h2 class="publico__subtitulo" id="titulo-totais">Títulos por MC</h2>
          <div class="tabela-wrap">
            <table class="tabela">
              <thead>
                <tr><th scope="col">MC</th><th scope="col" class="num">Títulos</th></tr>
              </thead>
              <tbody>
                ${campeoes.totais.map((linha) => `
                  <tr>
                    <td class="mc">${escaparHtml(linha.nome)}</td>
                    <td class="num destaque">${linha.titulos}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
      `}

    ${gruposImportados.length > 0 ? titulosImportadosHtml(gruposImportados) : ''}
  `;
}

const ROTULOS_METRICA = Object.freeze({
  pontos: 'Pontos',
  twolalas: 'Twolalas',
  titulos: 'Títulos'
});

function listaImportadaHtml(lista) {
  const metrica = ROTULOS_METRICA[lista.metrica] ?? lista.metrica ?? 'Ranking';
  const itens = Array.isArray(lista.itens) ? lista.itens : [];

  return `
    <div class="publico__historico-lista">
      <div class="publico__historico-lista-topo">
        <span class="publico__meta">Ranking por ${escaparHtml(metrica)}</span>
        <span class="selo">${lista.completa ? 'Lista completa' : 'Top 3'}</span>
      </div>
      ${itens.length === 0
        ? '<p class="publico__nota">Nenhum item nesta lista.</p>'
        : `
          <div class="tabela-wrap">
            <table class="tabela">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">MC</th>
                  <th scope="col" class="num">${escaparHtml(metrica)}</th>
                </tr>
              </thead>
              <tbody>
                ${itens.map((item) => `
                  <tr>
                    <td>${item.posicao ?? '—'}</td>
                    <td class="mc">${escaparHtml(item.nome)}</td>
                    <td class="num destaque">${item.valor ?? '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
    </div>
  `;
}

function rankingImportadoHtml(ranking) {
  const rotulo = String(ranking.rotulo ?? '').trim() || 'Ranking';
  return `
    <article class="publico__historico-ranking">
      <h3 class="publico__historico-titulo">${escaparHtml(rotulo)}</h3>
      ${(ranking.listas ?? []).map(listaImportadaHtml).join('')}
    </article>
  `;
}

function abaHistorico({ historico = null } = {}) {
  const grupos = (historico?.anos ?? [])
    .filter((grupo) => grupo.rankings.length > 0);

  if (grupos.length === 0) {
    return estadoVazio({
      titulo: 'Nenhum ranking importado',
      texto: 'Quando o organizador importar o histórico do WhatsApp, os rankings anuais '
        + 'e de temporada aparecem aqui como registro. Eles não somam no ranking calculado.'
    });
  }

  return `
    <p class="publico__nota">
      Rankings anuais e de temporada importados do texto do WhatsApp. É o registro
      do que foi publicado na época: não recalcula pontos e não entra no ranking calculado.
    </p>

    <div class="publico__anos">
      ${grupos.map((grupo) => `
        <section class="cartao publico__ano" aria-labelledby="ranking-ano-${escaparHtml(grupo.ano)}">
          <h2 class="publico__ano-titulo" id="ranking-ano-${escaparHtml(grupo.ano)}">${escaparHtml(grupo.ano)}</h2>
          ${grupo.rankings.map(rankingImportadoHtml).join('')}
        </section>
      `).join('')}
    </div>
  `;
}

export function renderizarBatalhaPublica({
  batalha,
  slug,
  temporadas = [],
  aba = 'ranking',
  periodo = 'temporada',
  temporadaSelecionada = null,
  ranking = null,
  campeoes = null,
  edicoes = [],
  porEdicao = new Map(),
  edicaoSelecionada = null,
  edicaoPendente = false,
  mcs = [],
  nomesPorId = new Map(),
  historico = null,
  periodoQuery = ''
} = {}) {
  const conteudo = aba === 'edicoes'
    ? abaEdicoes({
      edicoes,
      porEdicao,
      mcs,
      nomesPorId,
      temporadas,
      slug,
      edicaoSelecionada,
      edicaoPendente
    })
    : aba === 'campeoes'
      ? abaCampeoes({ campeoes, slug, historico })
      : aba === 'historico'
        ? abaHistorico({ historico })
        : tabelaRanking({ ranking });

  return `
    <div class="secao publico">
      <div class="secao__interno">
        ${cabecalhoPublico(batalha)}
        ${abasPublicas(slug, aba)}
        ${aba === 'ranking'
          ? seletorPeriodo({
            slug,
            temporadas,
            periodo,
            temporadaSelecionada
          })
          : ''}
        ${conteudo}
      </div>
    </div>
  `;
}

function hrefBuscaPublica(aba, termo) {
  const params = new URLSearchParams();
  if (aba === 'mcs') params.set('aba', 'mcs');
  if (termo) params.set('q', termo);
  const sufixo = params.toString();
  return escaparHtml(`#/buscar${sufixo ? `?${sufixo}` : ''}`);
}

function abasDaBusca(abaAtual, termo) {
  return `
    <nav class="abas publico__abas" aria-label="Tipos de busca">
      <a
        class="aba"
        href="${hrefBuscaPublica('batalhas', termo)}"
        ${abaAtual === 'batalhas' ? 'aria-current="page"' : ''}
      >Batalhas</a>
      <a
        class="aba"
        href="${hrefBuscaPublica('mcs', termo)}"
        ${abaAtual === 'mcs' ? 'aria-current="page"' : ''}
      >MCs</a>
    </nav>
  `;
}

function cartaoMc(mc = {}) {
  const nome = escaparHtml(mc.nome ?? 'MC');
  const cidade = String(mc.cidade ?? '').trim();
  const outros = (Array.isArray(mc.outros_nomes) ? mc.outros_nomes : [])
    .map((valor) => String(valor ?? '').trim())
    .filter(Boolean);
  const batalhas = Number.isFinite(Number(mc.batalhas)) ? Math.max(0, Number(mc.batalhas)) : 0;

  const meta = [
    cidade,
    batalhas > 0 ? `${batalhas} ${batalhas === 1 ? 'batalha' : 'batalhas'}` : ''
  ].filter(Boolean).join(' · ');

  const aliases = outros.length
    ? `<p class="publico__batalha-texto">Também: ${escaparHtml(outros.slice(0, 4).join(', '))}${outros.length > 4 ? ` e mais ${outros.length - 4}` : ''}</p>`
    : '';

  if (mc.mc_id) {
    return `
      <a class="cartao publico__batalha" href="${hrefMcGeral(mc.mc_id)}">
        <h3 class="publico__batalha-titulo">${nome}</h3>
        ${meta ? `<p class="publico__meta">${escaparHtml(meta)}</p>` : ''}
        ${aliases}
        <span class="publico__batalha-seta">Ver perfil</span>
      </a>
    `;
  }

  return `
    <article class="cartao publico__batalha publico__mc-sem-perfil">
      <h3 class="publico__batalha-titulo">${nome}</h3>
      ${meta ? `<p class="publico__meta">${escaparHtml(meta)}</p>` : ''}
      ${aliases}
      <span class="publico__batalha-seta">Ainda sem perfil público</span>
    </article>
  `;
}

function conteudoMcs({ termo, mcs, erroMc }) {
  if (erroMc) {
    return estadoVazio({
      titulo: 'Busca de MCs indisponível',
      texto: 'Não foi possível consultar os MCs agora. Tente de novo em instantes.'
    });
  }

  if (normalizarBusca(termo).length < 2) {
    return estadoVazio({
      titulo: termo ? 'Digite pelo menos 2 letras' : 'Procure um MC',
      texto: 'A busca de MCs procura por nome, apelido ou cidade. Digite pelo menos 2 letras.'
    });
  }

  if (mcs.length === 0) {
    return estadoVazio({
      titulo: 'Nenhum MC encontrado',
      texto: 'Tente outro nome, apelido ou cidade.'
    });
  }

  return `
    <div class="publico__lista">
      ${mcs.map(cartaoMc).join('')}
    </div>
  `;
}

export function renderizarBuscaPublica({
  termo = '',
  batalhas = [],
  aba = 'batalhas',
  mcs = [],
  erroMc = null
} = {}) {
  const naAbaDeMcs = aba === 'mcs';
  const listaMcs = Array.isArray(mcs) ? mcs : [];
  const encontradas = naAbaDeMcs ? [] : filtrarBatalhasPublicas(batalhas, termo);
  const quantidade = naAbaDeMcs ? listaMcs.length : encontradas.length;
  const termoCurto = normalizarBusca(termo).length < 2;

  const tituloResultado = naAbaDeMcs
    ? (erroMc || termoCurto
      ? 'Busca de MCs'
      : `${quantidade} MC${quantidade === 1 ? '' : 's'} encontrado${quantidade === 1 ? '' : 's'}`)
    : (termo
      ? `${quantidade} batalha${quantidade === 1 ? '' : 's'} encontrada${quantidade === 1 ? '' : 's'}`
      : 'Batalhas no ValeRANK');

  return `
    <div class="secao publico publico--busca">
      <div class="secao__interno">
        <header class="publico__topo">
          <div class="publico__topo-texto">
            <span class="selo selo--neon">Busca</span>
            <h1 class="publico__titulo">${naAbaDeMcs ? 'Encontre um MC' : 'Encontre a sua batalha'}</h1>
            <p class="publico__descricao">
              ${naAbaDeMcs
                ? 'Busque pelo nome do MC, apelido ou cidade. A busca ignora acentos e maiúsculas.'
                : 'Busque pelo nome da batalha ou pela cidade. A busca ignora acentos e maiúsculas.'}
            </p>
          </div>
        </header>

        ${abasDaBusca(naAbaDeMcs ? 'mcs' : 'batalhas', termo)}

        <form class="publico__busca" role="search" data-form="busca-publica">
          <label class="sr-only" for="busca-publica">${naAbaDeMcs ? 'Buscar MC por nome, apelido ou cidade' : 'Buscar batalha por nome ou cidade'}</label>
          ${naAbaDeMcs ? '<input type="hidden" name="aba" value="mcs">' : ''}
          <div class="busca">
            <input
              class="busca__campo"
              id="busca-publica"
              name="q"
              type="search"
              placeholder="${naAbaDeMcs ? 'Nome do MC, apelido ou cidade' : 'Nome da batalha ou cidade'}"
              autocomplete="off"
              enterkeyhint="search"
              maxlength="80"
              value="${escaparHtml(termo)}"
            >
            <button class="botao botao--principal" type="submit">Buscar</button>
          </div>
        </form>

        <h2 class="publico__subtitulo publico__resultado-titulo">${escaparHtml(tituloResultado)}</h2>

        ${naAbaDeMcs
          ? conteudoMcs({ termo, mcs: listaMcs, erroMc })
          : (quantidade === 0
            ? estadoVazio({
              titulo: termo ? 'Nenhuma batalha encontrada' : 'Nenhuma batalha ativa ainda',
              texto: termo
                ? 'Tente outro nome ou cidade. Se a batalha acabou de ser criada, ela pode ainda não aparecer.'
                : 'Quando a primeira batalha for cadastrada, ela aparece aqui.'
            })
            : `
              <div class="publico__lista">
                ${encontradas.map((batalha) => `
                  <a class="cartao publico__batalha" href="${hrefBatalha(batalha.slug)}">
                    <h3 class="publico__batalha-titulo">${escaparHtml(batalha.nome)}</h3>
                    <p class="publico__meta">${escaparHtml(batalha.cidade)}</p>
                    ${batalha.descricao
                      ? `<p class="publico__batalha-texto">${escaparHtml(batalha.descricao)}</p>`
                      : ''}
                    <span class="publico__batalha-seta" aria-hidden="true">Ver ranking</span>
                  </a>
                `).join('')}
              </div>
            `)}
      </div>
    </div>
  `;
}

export function renderizarAvisoPublico({ titulo, texto }) {
  return `
    <div class="secao publico">
      <div class="secao__interno">
        <div class="cartao publico__aviso">
          <h1 class="publico__titulo">${escaparHtml(titulo)}</h1>
          <p class="publico__descricao">${escaparHtml(texto)}</p>
          <a class="botao botao--fantasma" href="#/buscar">Buscar batalha</a>
        </div>
      </div>
    </div>
  `;
}

export function renderizarMcPublico({
  batalha,
  slug,
  mc,
  linha = null,
  rotuloPeriodo = 'ANUAL',
  periodoQuery = '',
  temporadas = [],
  periodo = 'temporada',
  temporadaSelecionada = null
} = {}) {
  const totais = linha ?? {
    pontos: 0,
    twolalas: 0,
    titulos: 0,
    vices: 0,
    participacoes: 0,
    edicoes: [],
    ajustes: []
  };
  const edicoes = Array.isArray(totais.edicoes) ? totais.edicoes : [];
  const ajustes = Array.isArray(totais.ajustes) ? totais.ajustes : [];
  const temporadasPorId = new Map(
    (Array.isArray(temporadas) ? temporadas : [])
      .map((temporada) => [temporada.id, temporada.nome])
  );
  const temPontos = edicoes.length > 0 || ajustes.length > 0;

  return `
    <div class="secao publico">
      <div class="secao__interno">
        <div class="publico__voltar">
          <a class="botao botao--texto botao--pequeno" href="${hrefBatalha(slug, ['aba=ranking', periodoQuery].filter(Boolean).join('&'))}">
            Voltar ao ranking
          </a>
          <a class="botao botao--texto botao--pequeno" href="${hrefMcGeral(mc.id)}">
            Ver perfil geral
          </a>
        </div>

        <header class="publico__topo publico__topo--mc">
          <div class="publico__topo-texto">
            <span class="selo selo--neon">MC</span>
            <h1 class="publico__titulo">${escaparHtml(mc.nome)}</h1>
            ${mc.cidade
              ? `<p class="publico__meta publico__mc-cidade">${escaparHtml(mc.cidade)}</p>`
              : ''}
            ${(mc.apelidos ?? []).length
              ? `<p class="publico__meta">Também conhecido como ${escaparHtml((mc.apelidos ?? []).join(', '))}</p>`
              : ''}
            <p class="publico__descricao">
              ${escaparHtml(batalha.nome)} · ${escaparHtml(rotuloPeriodo)}
            </p>
          </div>
        </header>

        ${seletorPeriodo({
          slug,
          temporadas,
          periodo,
          temporadaSelecionada,
          mcId: mc.id
        })}

        <div class="publico__numeros">
          <div class="cartao publico__numero"><span>Pontos</span><strong>${totais.pontos}</strong></div>
          <div class="cartao publico__numero"><span>Twolalas</span><strong>${totais.twolalas}</strong></div>
          <div class="cartao publico__numero"><span>Títulos</span><strong>${totais.titulos}</strong></div>
          <div class="cartao publico__numero"><span>Vices</span><strong>${totais.vices}</strong></div>
          <div class="cartao publico__numero"><span>Participações</span><strong>${totais.participacoes}</strong></div>
        </div>

        ${!temPontos
          ? estadoVazio({
            titulo: 'Sem campanha neste período',
            texto: 'Este MC não tem edição publicada nem ajuste manual neste período.'
          })
          : `
            <section class="cartao publico__campanhas" aria-labelledby="titulo-campanhas">
              <h2 class="publico__subtitulo" id="titulo-campanhas">De onde vieram os pontos</h2>
              ${edicoes.length === 0
                ? '<p class="publico__nota">Nenhuma edição publicada neste período.</p>'
                : `
                  <div class="tabela-wrap">
                    <table class="tabela tabela--campanhas">
                      <thead>
                        <tr>
                          <th scope="col">Edição</th>
                          <th scope="col">Parou em</th>
                          <th scope="col" class="num">Pts</th>
                          <th scope="col" class="num">2x0</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${edicoes.map((campanha) => `
                          <tr>
                            <td>
                              <a href="${hrefBatalha(slug, `aba=edicoes&edicao=${encodeURIComponent(campanha.avulsa ? campanha.edicaoId : campanha.numero)}`)}">
                                ${escaparHtml(campanha.rotuloEdicao ?? `Edição ${campanha.numero}`)}
                              </a>
                              <span class="publico__meta">${escaparHtml(formatarDataSimples(campanha.data))}</span>
                            </td>
                            <td>
                              ${escaparHtml(rotuloFase(campanha.faseParou))}
                              ${campanha.titulos ? '<span class="selo selo--verde">Título</span>' : ''}
                              ${campanha.vices ? '<span class="selo selo--demo">Vice</span>' : ''}
                              ${campanha.avulsa
                                ? (campanha.contaPontos
                                  ? '<span class="selo selo--verde">Pontua no anual</span>'
                                  : '<span class="selo">Fora do ranking</span>')
                                : (campanha.contaPontos ? '' : '<span class="selo selo--demo">Somente registro</span>')}
                            </td>
                            <td class="num destaque">${campanha.pontos}</td>
                            <td class="num">${campanha.twolalas}</td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                `}

              ${ajustes.length > 0
                ? `
                  <div class="publico__ajustes-bloco">
                    <h3 class="publico__subtitulo">Ajustes manuais</h3>
                    <p class="publico__nota">
                      O público vê o valor; o motivo fica só com a equipe.
                    </p>
                    <div class="tabela-wrap">
                      <table class="tabela">
                        <thead>
                          <tr>
                            <th scope="col">Temporada</th>
                            <th scope="col">Tipo</th>
                            <th scope="col" class="num">Valor</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${ajustes.map((ajuste) => {
                            const nomeTemporada = temporadasPorId.get(ajuste.temporadaId) ?? 'Temporada';
                            const negativo = Number(ajuste.efeito) < 0;
                            return `
                              <tr>
                                <td>${escaparHtml(nomeTemporada)}</td>
                                <td>${escaparHtml(rotuloTipoAjuste(ajuste.tipo))}</td>
                                <td class="num ${negativo ? 'publico__ajuste-negativo' : 'destaque'}">${escaparHtml(textoValorAjuste(ajuste))}</td>
                              </tr>
                            `;
                          }).join('')}
                        </tbody>
                      </table>
                    </div>
                  </div>
                `
                : ''}
            </section>
          `}
      </div>
    </div>
  `;
}
