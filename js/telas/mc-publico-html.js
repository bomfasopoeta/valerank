// HTML do perfil público geral do MC (aba Geral e aba Histórico). Sem rede:
// recebe os grupos já carregados e monta a página.
import { formatarData, formatarDataSimples } from '../core/formato.js';
import { escaparHtml, estadoVazio } from '../ui/componentes.js';

const ROTULOS_METRICA = Object.freeze({
  pontos: 'Pontos',
  twolalas: 'Twolalas',
  titulos: 'Títulos'
});

function hrefBatalha(slug) {
  return escaparHtml(`#/batalha/${encodeURIComponent(slug)}`);
}

function hrefNaBatalha(slug, mcId) {
  return escaparHtml(`#/batalha/${encodeURIComponent(slug)}/mc/${encodeURIComponent(mcId)}`);
}

export function rotaMcGeral(mcId, aba = 'geral') {
  const rota = `/mc/${encodeURIComponent(mcId)}`;
  return aba === 'historico' ? `${rota}?aba=historico` : rota;
}

function hrefMcGeral(mcId, aba = 'geral') {
  return escaparHtml(`#${rotaMcGeral(mcId, aba)}`);
}

function abasDoPerfil(mcId, abaAtual) {
  return `
    <nav class="abas publico__abas" aria-label="Seções do perfil do MC">
      <a
        class="aba"
        href="${hrefMcGeral(mcId, 'geral')}"
        ${abaAtual === 'geral' ? 'aria-current="page"' : ''}
      >Geral</a>
      <a
        class="aba"
        href="${hrefMcGeral(mcId, 'historico')}"
        ${abaAtual === 'historico' ? 'aria-current="page"' : ''}
      >Histórico</a>
    </nav>
  `;
}

function cabecalho({ nome, cidade, apelidos = [], totalBatalhas = 0 }) {
  return `
    <header class="publico__topo publico__topo--mc">
      <div class="publico__topo-texto">
        <span class="selo selo--neon">MC</span>
        <h1 class="publico__titulo">${escaparHtml(nome)}</h1>
        ${cidade
          ? `<p class="publico__meta publico__mc-cidade">${escaparHtml(cidade)}</p>`
          : ''}
        ${apelidos.length
          ? `<p class="publico__meta">Também conhecido como ${escaparHtml(apelidos.join(', '))}</p>`
          : ''}
        <p class="publico__descricao">
          Perfil geral · ${totalBatalhas === 1 ? '1 batalha' : `${totalBatalhas} batalhas`}
        </p>
      </div>
    </header>
  `;
}

function numero(rotulo, valor) {
  return `
    <div class="publico__numero">
      <span>${escaparHtml(rotulo)}</span>
      <strong>${escaparHtml(String(valor))}</strong>
    </div>
  `;
}

function numerosDoNome(nome) {
  return `
    <div class="publico__numeros mc-geral__numeros">
      ${numero('Posição', nome.posicao ? `${nome.posicao}º` : '—')}
      ${numero('Pontos', nome.pontos)}
      ${numero('Twolalas', nome.twolalas)}
      ${numero('Títulos', nome.titulos)}
      ${numero('Vices', nome.vices)}
      ${numero('Participações', nome.participacoes)}
    </div>
  `;
}

function nomeNaDisputa({ grupo, nome }) {
  const detalhe = grupo.batalhaSlug
    ? `
      <a class="mc-link" href="${hrefNaBatalha(grupo.batalhaSlug, nome.mcId)}">
        Ver detalhes desta batalha
      </a>
    `
    : '';

  return `
    <div class="mc-geral__nome">
      <div class="mc-geral__nome-topo">
        <strong>${escaparHtml(nome.nome)}</strong>
        ${nome.encontrado ? '' : '<span class="selo">Sem campanha</span>'}
      </div>
      ${nome.encontrado
        ? numerosDoNome(nome)
        : '<p class="publico__nota">Ainda não há edição publicada com este nome nesta temporada.</p>'}
      ${detalhe}
    </div>
  `;
}

function cartaoEmDisputa({ grupo, resumo }) {
  const meta = [grupo.batalhaCidade, grupo.temporada?.nome ?? 'Temporada aberta']
    .filter(Boolean)
    .map((texto) => escaparHtml(texto))
    .join(' · ');
  const titulo = grupo.batalhaSlug
    ? `<a href="${hrefBatalha(grupo.batalhaSlug)}">${escaparHtml(grupo.batalhaNome)}</a>`
    : escaparHtml(grupo.batalhaNome);

  let corpo = '';
  if (resumo?.erro) {
    corpo = `<p class="mc-vazio mc-vazio--erro" role="alert">${escaparHtml(resumo.erro)}</p>`;
  } else if (resumo?.semDados) {
    corpo = '<p class="publico__nota">A temporada abriu, mas ainda não há edição publicada.</p>';
  } else {
    corpo = (resumo?.nomes ?? []).map((nome) => nomeNaDisputa({ grupo, nome })).join('');
  }

  return `
    <article class="cartao mc-geral__batalha">
      <header class="mc-geral__batalha-topo">
        <div>
          <h3 class="mc-geral__batalha-titulo">${titulo}</h3>
          <p class="publico__meta">${meta}</p>
        </div>
        <span class="selo selo--neon">Em disputa</span>
      </header>
      ${corpo}
    </article>
  `;
}

function plural(valor, singular, pluralTexto) {
  return `${valor} ${valor === 1 ? singular : pluralTexto}`;
}

function linhaDaTemporada(temporada) {
  const rotulo = temporada.semDados
    ? 'Sem edição publicada'
    : temporada.semParticipacao
      ? 'Sem participação'
      : `${temporada.posicao ?? '—'}º lugar`;

  const detalhes = temporada.semDados || temporada.semParticipacao
    ? ''
    : `
      <p class="mc-geral__temporada-numeros">
        ${escaparHtml(temporada.mcNome)} ·
        ${temporada.pontos} pts ·
        ${plural(temporada.twolalas, 'twolala', 'twolalas')} ·
        ${plural(temporada.titulos, 'título', 'títulos')} ·
        ${plural(temporada.vices, 'vice', 'vices')} ·
        ${plural(temporada.participacoes, 'participação', 'participações')}
      </p>
    `;

  return `
    <div class="mc-geral__temporada-linha">
      <div class="mc-geral__temporada-topo">
        <strong>${escaparHtml(temporada.nome)}</strong>
        <span class="selo">${escaparHtml(rotulo)}</span>
      </div>
      ${detalhes}
      ${temporada.encerradaEm
        ? `<p class="publico__nota">Encerrada em ${escaparHtml(formatarData(temporada.encerradaEm))}</p>`
        : ''}
    </div>
  `;
}

function metricaImportada(item) {
  const rotulo = ROTULOS_METRICA[item.metrica] ?? item.metrica ?? 'Ranking';
  const posicao = item.posicao === null || item.posicao === undefined ? '—' : `${item.posicao}º`;
  const valor = item.valor === null || item.valor === undefined ? '' : ` (${item.valor})`;
  return `<li>${escaparHtml(rotulo)}: <strong>${escaparHtml(posicao)}</strong>${escaparHtml(valor)}</li>`;
}

function anoImportado(grupoAno) {
  const rankings = grupoAno.rankings.map((ranking) => `
    <div class="mc-geral__ranking">
      <p class="publico__meta">${escaparHtml(ranking.rotulo || 'Ranking')}</p>
      <ul class="mc-geral__metricas">
        ${ranking.itens.map(metricaImportada).join('')}
      </ul>
    </div>
  `).join('');

  const titulos = grupoAno.titulos.length > 0
    ? `
      <ul class="mc-geral__titulos">
        ${grupoAno.titulos.map((titulo) => `
          <li>
            <span class="selo">${escaparHtml(titulo.etiqueta || 'Título')}</span>
            ${escaparHtml(titulo.nomeEvento)}
          </li>
        `).join('')}
      </ul>
    `
    : '';

  return `
    <section class="mc-geral__ano">
      <h4 class="mc-geral__ano-titulo">${escaparHtml(grupoAno.ano)}</h4>
      ${rankings}
      ${titulos}
    </section>
  `;
}

function cartaoDestaque(destaque) {
  const batalha = destaque.batalha_slug
    ? `<a href="${hrefBatalha(destaque.batalha_slug)}">${escaparHtml(destaque.batalha_nome ?? 'Batalha')}</a>`
    : escaparHtml(destaque.batalha_nome ?? 'Batalha');
  const ano = destaque.ano ? ` · ${escaparHtml(destaque.ano)}` : '';
  const etiqueta = destaque.etiqueta
    ? `<span class="selo">${escaparHtml(destaque.etiqueta)}</span>`
    : '';

  return `
    <article class="mc-geral__destaque">
      <div class="mc-geral__destaque-topo">
        <span class="selo selo--neon">${destaque.tipo === 'edicao' ? 'Título' : 'Histórico'}</span>
        ${etiqueta}
      </div>
      <strong>${escaparHtml(destaque.titulo ?? 'Título')}</strong>
      <p class="publico__meta">${batalha}${ano}</p>
    </article>
  `;
}

function blocoDestaques(destaques = []) {
  return `
    <section class="mc-geral__secao" aria-labelledby="titulo-destaques-mc">
      <h2 class="publico__subtitulo" id="titulo-destaques-mc">Títulos em destaque</h2>
      <div class="mc-geral__destaques">
        ${destaques.map(cartaoDestaque).join('')}
      </div>
    </section>
  `;
}

function linhaTituloSistema(titulo) {
  return `
    <div class="mc-geral__temporada-linha">
      <div class="mc-geral__temporada-topo">
        <strong>${escaparHtml(titulo.rotulo)}</strong>
        <span class="selo selo--neon">Campeão</span>
      </div>
      <p class="mc-geral__temporada-numeros">
        ${escaparHtml(titulo.mcNome)} · ${escaparHtml(titulo.ano)}
      </p>
      ${titulo.data
        ? `<p class="publico__nota">${escaparHtml(formatarDataSimples(titulo.data))}</p>`
        : ''}
    </div>
  `;
}

function linhaAvulsa(avulsa) {
  const selo = avulsa.foraDoRanking
    ? '<span class="selo">Fora do ranking</span>'
    : '<span class="selo selo--verde">Pontua no anual</span>';

  return `
    <div class="mc-geral__temporada-linha">
      <div class="mc-geral__temporada-topo">
        <strong>${escaparHtml(avulsa.rotulo)}</strong>
        ${selo}
      </div>
      <p class="mc-geral__temporada-numeros">
        ${escaparHtml(avulsa.nome)} ·
        ${plural(avulsa.titulos, 'título', 'títulos')} ·
        ${plural(avulsa.vices, 'vice', 'vices')} ·
        ${plural(avulsa.twolalas, 'twolala', 'twolalas')} ·
        ${plural(avulsa.participacoes, 'participação', 'participações')}
      </p>
      ${avulsa.data
        ? `<p class="publico__nota">${escaparHtml(formatarDataSimples(avulsa.data))}</p>`
        : ''}
    </div>
  `;
}

function blocoDeHistorico(item) {
  const titulo = item.batalhaSlug
    ? `<a href="${hrefBatalha(item.batalhaSlug)}">${escaparHtml(item.batalhaNome)}</a>`
    : escaparHtml(item.batalhaNome);

  const temporadas = item.temporadas.length > 0
    ? `
      <section class="mc-geral__historico-secao">
        <h3 class="publico__subtitulo">Temporadas encerradas</h3>
        <div class="mc-geral__temporadas-lista">
          ${item.temporadas.map(linhaDaTemporada).join('')}
        </div>
      </section>
    `
    : '';

  const importado = item.importado.anos.length > 0
    ? `
      <section class="mc-geral__historico-secao">
        <h3 class="publico__subtitulo">Histórico importado</h3>
        ${item.importado.anos.map(anoImportado).join('')}
        <p class="publico__nota">
          O histórico importado é só registro: não entra no ranking calculado
          nem na contagem de títulos do sistema.
        </p>
      </section>
    `
    : '';

  const titulosSistema = Array.isArray(item.titulosSistema) && item.titulosSistema.length > 0
    ? `
      <section class="mc-geral__historico-secao">
        <h3 class="publico__subtitulo">Títulos do sistema</h3>
        <div class="mc-geral__temporadas-lista">
          ${item.titulosSistema.map(linhaTituloSistema).join('')}
        </div>
      </section>
    `
    : '';

  const avulsas = Array.isArray(item.avulsas) && item.avulsas.length > 0
    ? `
      <section class="mc-geral__historico-secao">
        <h3 class="publico__subtitulo">Edições avulsas</h3>
        <div class="mc-geral__temporadas-lista">
          ${item.avulsas.map(linhaAvulsa).join('')}
        </div>
        <p class="publico__nota">
          Edição avulsa sem a marcação de pontos continua no histórico, mas não entra em nenhum ranking.
        </p>
      </section>
    `
    : '';

  const nomes = Array.isArray(item.nomes) ? item.nomes : [];
  const detalhes = item.batalhaSlug && nomes.length > 0
    ? `
      <div class="mc-geral__detalhes">
        ${nomes.map((nome) => `
          <a class="mc-link" href="${hrefNaBatalha(item.batalhaSlug, nome.mcId)}">
            ${nomes.length === 1
              ? 'Ver detalhes na batalha'
              : `Ver ${escaparHtml(nome.nome)}`}
          </a>
        `).join('')}
      </div>
    `
    : '';

  return `
    <article class="cartao mc-geral__historico">
      <header class="mc-geral__batalha-topo">
        <div>
          <h2 class="mc-geral__batalha-titulo">${titulo}</h2>
          ${item.batalhaCidade
            ? `<p class="publico__meta">${escaparHtml(item.batalhaCidade)}</p>`
            : ''}
        </div>
      </header>
      ${item.erro
        ? '<p class="mc-vazio mc-vazio--erro" role="alert">Não foi possível carregar os dados desta batalha.</p>'
        : ''}
      ${temporadas}
      ${titulosSistema}
      ${avulsas}
      ${importado}
      ${detalhes}
    </article>
  `;
}

function abaGeral({ disputas = [], destaques = [] }) {
  if (disputas.length === 0 && destaques.length === 0) {
    return estadoVazio({
      titulo: 'Nenhuma batalha em disputa',
      texto: 'Quando uma batalha com o vínculo aprovado abrir uma temporada, ela aparece aqui com os números do MC.'
    });
  }

  const blocoDisputa = disputas.length > 0
    ? `
      <section class="mc-geral__secao" aria-labelledby="titulo-em-disputa">
        <h2 class="publico__subtitulo" id="titulo-em-disputa">Em disputa</h2>
        <div class="mc-geral__batalhas">
          ${disputas.map(cartaoEmDisputa).join('')}
        </div>
      </section>
    `
    : `
      <section class="mc-geral__secao" aria-labelledby="titulo-em-disputa">
        <h2 class="publico__subtitulo" id="titulo-em-disputa">Em disputa</h2>
        <p class="publico__nota">Nenhuma batalha com temporada aberta no momento.</p>
      </section>
    `;

  return `
    ${destaques.length > 0 ? blocoDestaques(destaques) : ''}
    ${blocoDisputa}
  `;
}

function abaHistorico({ historico = [] }) {
  if (historico.length === 0) {
    return estadoVazio({
      titulo: 'Nenhum histórico ainda',
      texto: 'Temporadas encerradas, títulos, edições avulsas e rankings importados aparecem aqui quando existirem.'
    });
  }

  return `
    <section class="mc-geral__secao" aria-labelledby="titulo-historico-mc">
      <h2 class="publico__subtitulo" id="titulo-historico-mc">Histórico</h2>
      <div class="mc-geral__historicos">
        ${historico.map(blocoDeHistorico).join('')}
      </div>
    </section>
  `;
}

export function renderizarMcGeral({
  mcId,
  nome = 'MC',
  cidade = null,
  apelidos = [],
  aba = 'geral',
  disputas = [],
  destaques = [],
  historico = [],
  totalBatalhas = 0
} = {}) {
  return `
    <div class="secao publico mc-geral">
      <div class="secao__interno">
        <a class="botao botao--texto botao--pequeno" href="#/buscar">Voltar à busca</a>

        ${cabecalho({ nome, cidade, apelidos, totalBatalhas })}
        ${abasDoPerfil(mcId, aba)}

        ${aba === 'historico'
          ? abaHistorico({ historico })
          : abaGeral({ disputas, destaques })}
      </div>
    </div>
  `;
}
