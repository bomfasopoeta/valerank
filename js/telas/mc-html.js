import { formatarData } from '../core/formato.js';
import { podeCancelarReivindicacao, rotuloStatusReivindicacao } from '../core/mc.js';
import { escaparHtml } from '../ui/componentes.js';
import { resumoPerfil } from '../ui/perfil.js';
import { abasBatalha } from './batalha-html.js';

function seloStatus(status) {
  if (status === 'aprovada') return '<span class="selo selo--verde">Vinculado</span>';
  if (status === 'pendente') return '<span class="selo selo--demo">Aguardando o organizador</span>';
  if (status === 'recusada') return '<span class="selo">Recusado</span>';
  return '<span class="selo">Cancelado</span>';
}

function pluralEdicoes(total) {
  return `${total} ${total === 1 ? 'edição' : 'edições'} publicada${total === 1 ? '' : 's'}`;
}

function resultadoBusca(resultado, pendente) {
  const vinculadoAMim = resultado.vinculado_a_mim
    || resultado.minha_reivindicacao === 'aprovada';

  if (vinculadoAMim) {
    return {
      situacao: '<span class="selo selo--verde">Vinculado à sua conta</span>',
      acao: ''
    };
  }

  if (resultado.vinculado) {
    return {
      situacao: '<span class="selo">Já vinculado a outra conta</span>',
      acao: ''
    };
  }

  if (resultado.minha_reivindicacao === 'pendente') {
    return {
      situacao: '<span class="selo selo--demo">Pedido pendente</span>',
      acao: ''
    };
  }

  if (pendente) {
    return {
      situacao: '',
      acao: '<span class="mc-resultado__aviso">Aguarde a aprovação da conta para pedir o vínculo.</span>'
    };
  }

  const recusadoAntes = resultado.minha_reivindicacao === 'recusada'
    ? '<span class="mc-resultado__aviso">Um pedido anterior foi recusado; você pode pedir de novo.</span>'
    : '';

  return {
    situacao: '',
    acao: `
      ${recusadoAntes}
      <button
        class="botao botao--principal botao--pequeno"
        type="button"
        data-solicitar="${escaparHtml(resultado.mc_id)}"
        data-nome="${escaparHtml(resultado.mc_nome)}"
        data-batalha="${escaparHtml(resultado.batalha_nome)}"
      >Este sou eu</button>
    `
  };
}

export function renderizarBuscaNomes({
  termo = '',
  resultados = [],
  pendente = false,
  erro = null,
  buscou = false
} = {}) {
  if (erro) {
    return '<p class="mc-vazio mc-vazio--erro" role="alert">Não foi possível buscar agora. Tente de novo.</p>';
  }

  if (!buscou) {
    return '<p class="mc-vazio">Digite pelo menos 2 letras do nome ou apelido que aparece nas edições.</p>';
  }

  const lista = Array.isArray(resultados) ? resultados : [];

  if (lista.length === 0) {
    return `
      <p class="mc-vazio">
        Nenhum nome publicado encontrado para “${escaparHtml(termo)}”.
        Confira a escrita ou fale com o organizador da batalha.
      </p>
    `;
  }

  return `
    <ul class="mc-resultados">
      ${lista.map((resultado) => {
        const { situacao, acao } = resultadoBusca(resultado, pendente);

        return `
          <li class="mc-resultado">
            <div class="mc-resultado__info">
              <strong class="mc-resultado__nome">${escaparHtml(resultado.mc_nome)}</strong>
              <span class="mc-resultado__batalha">${escaparHtml(resultado.batalha_nome)}</span>
              <small class="mc-resultado__edicoes">
                ${escaparHtml(pluralEdicoes(Number(resultado.edicoes_publicadas) || 0))}
              </small>
            </div>
            <div class="mc-resultado__acoes">
              ${situacao}
              ${acao}
            </div>
          </li>
        `;
      }).join('')}
    </ul>
  `;
}

export function renderizarMinhasReivindicacoes(reivindicacoes = []) {
  const lista = Array.isArray(reivindicacoes) ? reivindicacoes : [];

  if (lista.length === 0) {
    return `
      <p class="mc-vazio">
        Você ainda não enviou pedidos de vínculo. Procure seu nome acima e use “Este sou eu”.
      </p>
    `;
  }

  return `
    <ul class="mc-pedidos">
      ${lista.map((pedido) => {
        const aprovado = pedido.status === 'aprovada';
        const linkPublico = aprovado && pedido.batalha_slug
          ? `
            <a
              class="mc-link"
              href="#/batalha/${escaparHtml(pedido.batalha_slug)}/mc/${escaparHtml(pedido.mc_id)}"
            >Ver perfil público</a>
          `
          : '';

        return `
          <li class="mc-pedido">
            <div class="mc-pedido__topo">
              <div>
                <strong class="mc-pedido__nome">${escaparHtml(pedido.mc_nome)}</strong>
                <span class="mc-pedido__batalha">${escaparHtml(pedido.batalha_nome)}</span>
              </div>
              ${seloStatus(pedido.status)}
            </div>
            <p class="mc-pedido__data">
              Pedido em ${escaparHtml(formatarData(pedido.criado_em))}
              <span aria-hidden="true">·</span>
              ${escaparHtml(rotuloStatusReivindicacao(pedido.status))}
            </p>
            ${pedido.motivo
              ? `<p class="mc-pedido__motivo">Motivo: ${escaparHtml(pedido.motivo)}</p>`
              : ''}
            ${linkPublico}
            ${podeCancelarReivindicacao(pedido.status)
              ? `
                <button
                  class="botao botao--fantasma botao--pequeno"
                  type="button"
                  data-cancelar="${escaparHtml(pedido.id)}"
                  data-nome="${escaparHtml(pedido.mc_nome)}"
                >Cancelar pedido</button>
              `
              : ''}
          </li>
        `;
      }).join('')}
    </ul>
  `;
}

function resumoDeUmaBatalha(grupo) {
  const linkBatalha = grupo.batalhaSlug
    ? `
      <a class="botao botao--fantasma botao--pequeno" href="#/batalha/${escaparHtml(grupo.batalhaSlug)}">
        Ver batalha
      </a>
    `
    : '';

  let conteudo = '';

  if (grupo.erro) {
    conteudo = `<p class="mc-batalha__vazio" role="alert">${escaparHtml(grupo.erro)}</p>`;
  } else if (grupo.semDados) {
    conteudo = '<p class="mc-batalha__vazio">Ainda não há edição publicada nesta batalha.</p>';
  } else {
    conteudo = grupo.nomes.map((nome) => {
      const linkPerfil = grupo.batalhaSlug
        ? `
          <a
            class="mc-link"
            href="#/batalha/${escaparHtml(grupo.batalhaSlug)}/mc/${escaparHtml(nome.mcId)}"
          >Ver perfil público</a>
        `
        : '';

      if (!nome.encontrado) {
        return `
          <div class="mc-batalha__mc">
            <div class="mc-batalha__mc-topo">
              <strong>${escaparHtml(nome.mcNome)}</strong>
              ${linkPerfil}
            </div>
            <p class="mc-batalha__vazio">
              Este nome ainda não tem campanha nas edições publicadas desta batalha.
            </p>
          </div>
        `;
      }

      return `
        <div class="mc-batalha__mc">
          <div class="mc-batalha__mc-topo">
            <strong>${escaparHtml(nome.mcNome)}</strong>
            ${linkPerfil}
          </div>
          <dl class="mc-numeros">
            <div>
              <dt>Posição</dt>
              <dd>${escaparHtml(nome.posicao)}º</dd>
            </div>
            <div>
              <dt>Pontos</dt>
              <dd>${escaparHtml(nome.pontos)}</dd>
            </div>
            <div>
              <dt>Twolalas</dt>
              <dd>${escaparHtml(nome.twolalas)}</dd>
            </div>
            <div>
              <dt>Títulos</dt>
              <dd>${escaparHtml(nome.titulos)}</dd>
            </div>
            <div>
              <dt>Vices</dt>
              <dd>${escaparHtml(nome.vices)}</dd>
            </div>
            <div>
              <dt>Participações</dt>
              <dd>${escaparHtml(nome.participacoes)}</dd>
            </div>
            <div>
              <dt>Edições</dt>
              <dd>${escaparHtml(nome.edicoes)}</dd>
            </div>
          </dl>
        </div>
      `;
    }).join('');
  }

  return `
    <article class="mc-batalha">
      <div class="mc-batalha__topo">
        <div>
          <h3 class="mc-batalha__nome">${escaparHtml(grupo.batalhaNome)}</h3>
          <p class="mc-batalha__nota">
            Resumo só desta batalha. Os pontos não são somados com outras batalhas.
          </p>
        </div>
        ${linkBatalha}
      </div>
      ${conteudo}
    </article>
  `;
}

export function renderizarResumoMc(resumos = []) {
  const lista = Array.isArray(resumos) ? resumos : [];

  if (lista.length === 0) {
    return `
      <p class="mc-vazio">
        Nenhum nome vinculado ainda. Quando o organizador aprovar um pedido, o resumo desta batalha aparece aqui.
      </p>
    `;
  }

  return `<div class="mc-batalhas">${lista.map(resumoDeUmaBatalha).join('')}</div>`;
}

export function renderizarAreaMc({
  perfil = null,
  pendente = false,
  reivindicacoes = [],
  resumos = [],
  erroPedidos = null
} = {}) {
  return `
    <div class="secao mc">
      <div class="secao__interno">
        <div class="mc__topo">
          <div>
            <span class="selo selo--neon">Perfil de MC</span>
            <h1 class="mc__titulo">Meu perfil de MC</h1>
            <p class="mc__texto">
              ${pendente
                ? 'Sua conta de MC aguarda a aprovação do administrador. Você já pode consultar nomes, mas só envia pedidos de vínculo depois da aprovação.'
                : 'Procure seu nome nas edições publicadas e acompanhe seus pedidos, títulos e twolalas em cada batalha.'}
            </p>
          </div>
          <div class="mc__topo-acoes">
            <a class="botao botao--fantasma botao--pequeno" href="#/conta">Minha conta</a>
            <button class="botao botao--texto botao--pequeno" type="button" data-acao="sair">Sair</button>
          </div>
        </div>

        ${pendente
          ? `
            <div class="nota nota--aviso">
              A conta de MC é aprovada pelo administrador. Enquanto isso, use a busca abaixo só para conferir se o seu nome já está registrado.
            </div>
          `
          : ''}

        <section class="cartao mc__bloco" aria-labelledby="titulo-dados-mc">
          <h2 class="mc__subtitulo" id="titulo-dados-mc">Dados da conta</h2>
          ${resumoPerfil(perfil)}
        </section>

        <section class="cartao mc__bloco" aria-labelledby="titulo-cidade-mc">
          <h2 class="mc__subtitulo" id="titulo-cidade-mc">Minha cidade</h2>
          <p class="mc__ajuda">
            A cidade aparece no seu perfil público e no ranking. O organizador
            também vê a cidade ao procurar você no chaveamento.
          </p>
          <form class="mc-cidade" data-form="cidade-mc" novalidate>
            <div class="campo mc-cidade__campo">
              <label class="campo__rotulo" for="mc-cidade">Cidade e UF</label>
              <input
                class="campo__controle"
                id="mc-cidade"
                name="cidade"
                type="text"
                maxlength="80"
                autocomplete="address-level2"
                placeholder="Ex.: Jacareí, SP"
                value="${escaparHtml(perfil?.cidade ?? '')}"
              >
              <p class="campo__dica">Opcional. Deixe em branco para não mostrar.</p>
              <p class="campo__erro" data-erro="cidade" hidden></p>
            </div>
            <button
              class="botao botao--principal botao--pequeno"
              type="submit"
              data-acao="salvar-cidade"
            >Salvar cidade</button>
          </form>
        </section>

        <section class="cartao mc__bloco" aria-labelledby="titulo-busca-mc">
          <h2 class="mc__subtitulo" id="titulo-busca-mc">Procurar meu nome</h2>
          <p class="mc__ajuda">
            A busca mostra só nomes que já aparecem em edição publicada de batalha ativa.
          </p>
          <form class="mc-busca" data-form="busca-mc" novalidate>
            <div class="campo mc-busca__campo">
              <label class="campo__rotulo" for="mc-busca">Nome ou apelido</label>
              <input
                class="campo__controle"
                id="mc-busca"
                name="termo"
                type="search"
                maxlength="80"
                autocomplete="off"
                placeholder="Ex.: nome que aparece na edição"
                enterkeyhint="search"
              >
            </div>
            <button class="botao botao--principal" type="submit" data-acao="buscar">Procurar</button>
          </form>
          <div class="mc-resultado-area" data-resultado-busca aria-live="polite">
            ${renderizarBuscaNomes({})}
          </div>
        </section>

        <section class="cartao mc__bloco" aria-labelledby="titulo-pedidos-mc" data-pedidos-mc>
          <h2 class="mc__subtitulo" id="titulo-pedidos-mc">Meus pedidos de vínculo</h2>
          ${erroPedidos
            ? '<p class="mc-vazio mc-vazio--erro" role="alert">Não foi possível carregar seus pedidos agora.</p>'
            : renderizarMinhasReivindicacoes(reivindicacoes)}
        </section>

        <section class="cartao mc__bloco" aria-labelledby="titulo-resumo-mc">
          <h2 class="mc__subtitulo" id="titulo-resumo-mc">Resumo por batalha</h2>
          <p class="mc__ajuda">
            Cada batalha tem regras próprias; os pontos de uma não entram no total de outra.
          </p>
          ${renderizarResumoMc(resumos)}
        </section>
      </div>
    </div>
  `;
}

function cartaoPendente(reivindicacao, podeDecidir) {
  const nome = reivindicacao.mc_nome || 'MC';
  const conta = reivindicacao.conta_nome || 'Conta removida';
  const contaAprovada = Boolean(reivindicacao.conta_aprovada);
  const vinculado = Boolean(reivindicacao.mc_vinculado);

  let acoes = '';

  if (!podeDecidir) {
    acoes = '<p class="mc-fila__nota">Só o responsável ou um co-organizador desta batalha pode decidir este pedido.</p>';
  } else if (vinculado) {
    acoes = `
      <p class="mc-fila__nota">
        Este nome já está vinculado${reivindicacao.vinculado_conta_nome
          ? ` à conta ${escaparHtml(reivindicacao.vinculado_conta_nome)}`
          : ' a outra conta'}.
      </p>
    `;
  } else if (!contaAprovada) {
    acoes = `
      <p class="mc-fila__nota">
        A conta de MC ainda não foi aprovada pelo administrador. Você pode recusar o pedido.
      </p>
      <button
        class="botao botao--perigo botao--pequeno"
        type="button"
        data-fila-recusar="${escaparHtml(reivindicacao.id)}"
        data-nome="${escaparHtml(nome)}"
        data-conta="${escaparHtml(conta)}"
      >Recusar</button>
    `;
  } else {
    acoes = `
      <button
        class="botao botao--principal botao--pequeno"
        type="button"
        data-fila-aprovar="${escaparHtml(reivindicacao.id)}"
        data-nome="${escaparHtml(nome)}"
        data-conta="${escaparHtml(conta)}"
      >Aprovar vínculo</button>
      <button
        class="botao botao--perigo botao--pequeno"
        type="button"
        data-fila-recusar="${escaparHtml(reivindicacao.id)}"
        data-nome="${escaparHtml(nome)}"
        data-conta="${escaparHtml(conta)}"
      >Recusar</button>
    `;
  }

  return `
    <article class="cartao mc-fila__item">
      <div class="mc-fila__topo">
        <div>
          <h3 class="mc-fila__nome">${escaparHtml(nome)}</h3>
          <p class="mc-fila__conta">Conta: ${escaparHtml(conta)}</p>
        </div>
        <span class="selo selo--demo">Aguardando</span>
      </div>
      <dl class="mc-fila__dados">
        <div>
          <dt>Pedido em</dt>
          <dd>${escaparHtml(formatarData(reivindicacao.criado_em))}</dd>
        </div>
        <div>
          <dt>Situação da conta</dt>
          <dd>${contaAprovada ? 'MC aprovado' : 'MC pendente ou suspenso'}</dd>
        </div>
      </dl>
      <div class="mc-fila__acoes">${acoes}</div>
    </article>
  `;
}

function cartaoHistorico(reivindicacao) {
  const nome = reivindicacao.mc_nome || 'MC';
  const conta = reivindicacao.conta_nome || 'Conta removida';

  return `
    <article class="cartao mc-fila__item mc-fila__item--historico">
      <div class="mc-fila__topo">
        <div>
          <h3 class="mc-fila__nome">${escaparHtml(nome)}</h3>
          <p class="mc-fila__conta">Conta: ${escaparHtml(conta)}</p>
        </div>
        ${seloStatus(reivindicacao.status)}
      </div>
      <dl class="mc-fila__dados">
        <div>
          <dt>Pedido em</dt>
          <dd>${escaparHtml(formatarData(reivindicacao.criado_em))}</dd>
        </div>
        <div>
          <dt>Decidido em</dt>
          <dd>${escaparHtml(formatarData(reivindicacao.decidido_em))}</dd>
        </div>
      </dl>
      ${reivindicacao.motivo
        ? `<p class="mc-fila__motivo">Motivo: ${escaparHtml(reivindicacao.motivo)}</p>`
        : ''}
    </article>
  `;
}

export function renderizarFilaMc({
  batalha = null,
  reivindicacoes = [],
  podeDecidir = false,
  erroFila = null
} = {}) {
  if (!batalha) {
    return `
      <div class="secao batalha">
        <div class="secao__interno">
          <div class="estado estado--erro" role="alert">
            <p class="estado__titulo">Não foi possível abrir os pedidos de MC</p>
            <p class="estado__texto">${escaparHtml(erroFila || 'Batalha não encontrada.')}</p>
            <a class="botao botao--fantasma" href="#/painel">Voltar ao painel</a>
          </div>
        </div>
      </div>
    `;
  }

  const lista = Array.isArray(reivindicacoes) ? reivindicacoes : [];
  const pendentes = lista.filter((pedido) => pedido.status === 'pendente');
  const historico = lista.filter((pedido) => pedido.status !== 'pendente');

  return `
    <div class="secao batalha" data-fila-mc>
      <div class="secao__interno">
        <div class="batalha__topo">
          <div>
            <span class="selo selo--neon">MCs da batalha</span>
            <h1 class="batalha__titulo">${escaparHtml(batalha.nome)}</h1>
            <p class="batalha__texto">
              Pedidos de vínculo entre contas de MC e nomes registrados nas edições.
            </p>
          </div>
          <div class="batalha__topo-acoes">
            <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}">
              Voltar à batalha
            </a>
          </div>
        </div>

        ${abasBatalha(batalha.id, 'mcs', pendentes.length)}

        ${erroFila
          ? `<div class="nota nota--erro" role="alert">${escaparHtml(erroFila)}</div>`
          : `
            <div class="nota ${podeDecidir ? 'nota--aviso' : ''}">
              ${podeDecidir
                ? 'Você decide os pedidos desta batalha. Aprovar o vínculo liga o nome à conta de MC; a conta em si é aprovada pelo administrador.'
                : 'Você pode acompanhar os pedidos, mas só o responsável ou um co-organizador desta batalha pode aprovar ou recusar.'}
            </div>

            <section class="mc-fila__secao" aria-labelledby="titulo-pendentes-mc">
              <h2 class="batalha__subtitulo" id="titulo-pendentes-mc">
                Aguardando decisão (${pendentes.length})
              </h2>
              ${pendentes.length
                ? `<div class="mc-fila">${pendentes.map((pedido) => cartaoPendente(pedido, podeDecidir)).join('')}</div>`
                : `
                  <div class="estado">
                    <p class="estado__titulo">Nenhum pedido pendente</p>
                    <p class="estado__texto">Quando um MC pedir vínculo com um nome desta batalha, o pedido aparece aqui.</p>
                  </div>
                `}
            </section>

            ${historico.length
              ? `
                <section class="mc-fila__secao" aria-labelledby="titulo-historico-mc">
                  <h2 class="batalha__subtitulo" id="titulo-historico-mc">Histórico</h2>
                  <div class="mc-fila">${historico.map(cartaoHistorico).join('')}</div>
                </section>
              `
              : ''}
          `}
      </div>
    </div>
  `;
}
