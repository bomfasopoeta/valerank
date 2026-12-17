import {
  LIMITES_AJUSTE,
  TIPOS_AJUSTE,
  ajustePodeSerCorrigido,
  rotuloTipoAjuste,
  textoValorAjuste
} from '../core/ajustes.js';
import { temporadaAberta } from '../core/batalhas.js';
import { CIDADES_DDD_12, normalizarCidadeParaLista, rotuloCidade } from '../core/cidades.js';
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

function opcoesCidadeMc(cidadeAtual) {
  const atual = String(cidadeAtual ?? '').trim();
  const canonica = normalizarCidadeParaLista(atual);
  const foraDaLista = Boolean(atual) && !canonica;

  const opcoes = CIDADES_DDD_12.map((nome) => {
    const valor = rotuloCidade(nome);
    const selecionado = canonica === nome ? ' selected' : '';
    return `<option value="${escaparHtml(valor)}"${selecionado}>${escaparHtml(valor)}</option>`;
  }).join('');

  return `
    <option value="">Sem cidade</option>
    ${foraDaLista
      ? `<option value="${escaparHtml(atual)}" selected>Manter a cidade atual (${escaparHtml(atual)})</option>`
      : ''}
    ${opcoes}
  `;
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
        const linkPublico = aprovado && pedido.mc_id
          ? `
            <a
              class="mc-link"
              href="#/mc/${escaparHtml(pedido.mc_id)}"
            >Ver perfil geral</a>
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
      const linkPerfil = nome.mcId
        ? `
          <a
            class="mc-link"
            href="#/mc/${escaparHtml(nome.mcId)}"
          >Ver perfil geral</a>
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

function secaoDestaquesMc({ pendente = false, titulos = [], erro = null } = {}) {
  const lista = Array.isArray(titulos) ? titulos : [];

  let conteudo;
  if (pendente) {
    conteudo = '<p class="mc-vazio">Os destaques ficam disponíveis depois que sua conta de MC for aprovada.</p>';
  } else if (erro) {
    conteudo = '<p class="mc-vazio mc-vazio--erro" role="alert">Não foi possível carregar seus títulos agora. Tente de novo mais tarde.</p>';
  } else if (lista.length === 0) {
    conteudo = `
      <p class="mc-vazio">
        Nenhum título seu disponível para destaque ainda. Títulos de edições publicadas em que você
        foi campeão (inclusive avulsas) e do histórico importado aparecem aqui.
      </p>
    `;
  } else {
    conteudo = `
      <form class="mc-destaques-form" data-form="destaques-mc" novalidate>
        <ul class="mc-destaques">
          ${lista.map((titulo) => {
            const tipo = titulo?.tipo === 'titulo_historico' ? 'Histórico' : 'Sistema';
            const meta = [titulo?.batalha_nome, titulo?.ano].filter(Boolean).join(' · ');
            const data = titulo?.data ? formatarData(titulo.data) : '';
            const etiqueta = titulo?.etiqueta
              ? `<span class="selo">${escaparHtml(titulo.etiqueta)}</span>`
              : '';

            return `
              <li class="mc-destaques__item">
                <label class="campo__check">
                  <input
                    type="checkbox"
                    name="destaque"
                    value="${escaparHtml(titulo?.chave ?? '')}"
                    data-edicao-id="${escaparHtml(titulo?.edicao_id ?? '')}"
                    data-titulo-id="${escaparHtml(titulo?.titulo_historico_id ?? '')}"
                    ${titulo?.destaque ? 'checked' : ''}
                  >
                  <span class="mc-destaques__texto">
                    <strong>${escaparHtml(titulo?.titulo ?? 'Título')}</strong>
                    <span class="selo">${tipo}</span>
                    ${etiqueta}
                    ${meta
                      ? `<span class="mc-destaques__meta">${escaparHtml(meta)}${data ? ` · ${escaparHtml(data)}` : ''}</span>`
                      : ''}
                  </span>
                </label>
              </li>
            `;
          }).join('')}
        </ul>
        <p class="mc-vazio mc-vazio--erro" data-erro="destaques" role="alert" hidden></p>
        <button
          class="botao botao--principal botao--pequeno"
          type="submit"
          data-acao="salvar-destaques"
        >Salvar destaques</button>
      </form>
    `;
  }

  return `
    <section class="cartao mc__bloco" aria-labelledby="titulo-destaques-mc">
      <h2 class="mc__subtitulo" id="titulo-destaques-mc">Títulos em destaque</h2>
      <p class="mc__ajuda">
        Você decide o que aparece em destaque na aba Geral do seu perfil público.
        Marque os títulos de edições do sistema (inclusive avulsas) e do histórico importado que quer exibir.
      </p>
      ${conteudo}
    </section>
  `;
}

export function renderizarAreaMc({
  perfil = null,
  pendente = false,
  reivindicacoes = [],
  resumos = [],
  erroPedidos = null,
  titulosDestaques = [],
  erroTitulosDestaques = null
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
              <label class="campo__rotulo" for="mc-cidade">Cidade (DDD 12)</label>
              <select class="campo__controle" id="mc-cidade" name="cidade" autocomplete="address-level2">
                ${opcoesCidadeMc(perfil?.cidade)}
              </select>
              <p class="campo__dica">
                Opcional. Lista só com as cidades do DDD 12: Vale do Paraíba,
                Serra da Mantiqueira e Litoral Norte.
              </p>
              <p class="campo__erro" data-erro="cidade" hidden></p>
            </div>
            <button
              class="botao botao--principal botao--pequeno"
              type="submit"
              data-acao="salvar-cidade"
            >Salvar cidade</button>
          </form>
        </section>

        ${secaoDestaquesMc({
          pendente,
          titulos: titulosDestaques,
          erro: erroTitulosDestaques
        })}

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

function cartaoMcGerenciar(mc, podeGerenciar) {
  const apelidos = (Array.isArray(mc.apelidos) ? mc.apelidos : []).filter(Boolean);
  const vinculado = Boolean(mc.usuario_id);
  const conta = mc.conta_nome || 'Conta removida';
  const cidade = mc.conta_cidade || '';
  const edicoes = Number(mc.edicoes_total) || 0;
  const publicadas = Number(mc.edicoes_publicadas) || 0;
  const pendentes = Number(mc.pedidos_pendentes) || 0;
  const textoBusca = [
    mc.nome,
    ...apelidos,
    mc.conta_nome,
    mc.conta_cidade
  ].filter(Boolean).join(' ');

  return `
    <article class="mc-gerenciar__item" data-mc-item data-busca="${escaparHtml(textoBusca)}">
      <div class="mc-gerenciar__topo">
        <div>
          <h3 class="mc-gerenciar__nome">${escaparHtml(mc.nome)}</h3>
          ${apelidos.length
            ? `<p class="mc-gerenciar__apelidos">Também: ${escaparHtml(apelidos.join(', '))}</p>`
            : ''}
        </div>
        ${vinculado
          ? '<span class="selo selo--verde">Conta vinculada</span>'
          : '<span class="selo">Sem conta</span>'}
      </div>
      <dl class="mc-gerenciar__dados">
        <div>
          <dt>Conta</dt>
          <dd>${vinculado ? escaparHtml(conta) : 'Nenhuma'}</dd>
        </div>
        <div>
          <dt>Cidade</dt>
          <dd>${cidade ? escaparHtml(cidade) : 'Não informada'}</dd>
        </div>
        <div>
          <dt>Edições</dt>
          <dd>${edicoes === 0
            ? 'Nenhuma'
            : `${edicoes} (${publicadas} publicada${publicadas === 1 ? '' : 's'})`}</dd>
        </div>
        ${pendentes
          ? `<div><dt>Pedidos</dt><dd>${pendentes} aguardando</dd></div>`
          : ''}
      </dl>
      ${vinculado && mc.conta_aprovada === false
        ? '<p class="mc-gerenciar__aviso">A conta vinculada não está aprovada como MC.</p>'
        : ''}
      ${podeGerenciar && vinculado
        ? `
          <div class="mc-gerenciar__acoes">
            <button
              class="botao botao--fantasma botao--pequeno"
              type="button"
              data-desvincular="${escaparHtml(mc.mc_id)}"
              data-nome="${escaparHtml(mc.nome)}"
              data-conta="${escaparHtml(conta)}"
            >Desvincular conta</button>
          </div>
        `
        : ''}
    </article>
  `;
}

function opcoesDeMc(mcs, indiceSelecionado = -1) {
  return mcs.map((mc, indice) => {
    const cidade = mc.conta_cidade ? ` — ${mc.conta_cidade}` : '';
    const selecionado = indice === indiceSelecionado ? ' selected' : '';
    return `<option value="${escaparHtml(mc.mc_id)}" data-nome="${escaparHtml(mc.nome)}"${selecionado}>${escaparHtml(`${mc.nome}${cidade}`)}</option>`;
  }).join('');
}

function formularioUnirMcs(mcs) {
  return `
    <details class="mc-gerenciar__unir">
      <summary>Unir nomes duplicados</summary>
      <form class="mc-gerenciar__form" data-form="unir-mcs">
        <div class="campo">
          <label class="campo__rotulo" for="unir-principal">Nome que fica</label>
          <select class="campo__controle" id="unir-principal" name="principal" required>
            ${opcoesDeMc(mcs)}
          </select>
        </div>
        <div class="campo">
          <label class="campo__rotulo" for="unir-duplicado">Nome que some</label>
          <select class="campo__controle" id="unir-duplicado" name="duplicado" required>
            ${opcoesDeMc(mcs, 1)}
          </select>
        </div>
        <p class="campo__dica">
          As participações, apelidos, ajustes manuais e pedidos do nome que some passam
          para o nome que fica. A conta vinculada também, quando só um dos dois tem conta.
          Se os dois tiverem contas diferentes, desvincule uma antes.
        </p>
        <p class="campo__erro" data-erro="unir" role="alert"></p>
        <button class="botao botao--perigo botao--pequeno" type="submit">Unir nomes</button>
      </form>
    </details>
  `;
}

function secaoMcsDaBatalha({ mcs, podeGerenciar, erroLista }) {
  const lista = Array.isArray(mcs) ? mcs : [];

  return `
    <section class="mc-gerenciar" aria-labelledby="titulo-mcs-batalha">
      <div class="mc-gerenciar__cabecalho">
        <div>
          <h2 class="batalha__subtitulo" id="titulo-mcs-batalha">
            MCs da batalha (${lista.length})
          </h2>
          <p class="mc-gerenciar__ajuda">
            Nomes registrados nas edições, com a conta vinculada e a cidade.
          </p>
        </div>
        ${lista.length
          ? `
            <div class="mc-gerenciar__busca">
              <label class="campo__rotulo" for="busca-mcs-batalha">Buscar nome, conta ou cidade</label>
              <input
                class="campo__controle"
                id="busca-mcs-batalha"
                type="search"
                data-busca-mcs-lista
                autocomplete="off"
                placeholder="Ex.: bomfim ou Jacareí"
              >
            </div>
          `
          : ''}
      </div>

      ${erroLista
        ? `<div class="nota nota--erro" role="alert">${escaparHtml(erroLista)}</div>`
        : ''}

      ${podeGerenciar && lista.length >= 2 ? formularioUnirMcs(lista) : ''}

      ${lista.length === 0 && !erroLista
        ? '<p class="mc-vazio">Nenhum MC cadastrado nesta batalha ainda.</p>'
        : ''}

      ${lista.length
        ? `
          <div class="mc-gerenciar__lista" data-lista-mcs>
            ${lista.map((mc) => cartaoMcGerenciar(mc, podeGerenciar)).join('')}
          </div>
          <p class="mc-gerenciar__vazio" data-lista-mcs-vazia hidden>
            Nenhum MC encontrado para a busca.
          </p>
        `
        : ''}
    </section>
  `;
}

function formularioAjuste({ temporadasAbertas, mcs }) {
  return `
    <div class="ajustes-mc__form-bloco">
      <h3 class="mc-gerenciar__subtitulo" data-titulo-form-ajuste>Novo ajuste manual</h3>
      <form class="mc-gerenciar__form ajustes-mc__form" data-form="ajuste-mc" novalidate>
        <input type="hidden" name="ajuste_id" value="">
        <div class="campo">
          <label class="campo__rotulo" for="ajuste-temporada">Temporada</label>
          <select class="campo__controle" id="ajuste-temporada" name="temporada" required>
            ${temporadasAbertas.map((temporada) => `
              <option value="${escaparHtml(temporada.id)}">${escaparHtml(temporada.nome)}</option>
            `).join('')}
          </select>
        </div>
        <div class="campo">
          <label class="campo__rotulo" for="ajuste-mc">MC</label>
          <select class="campo__controle" id="ajuste-mc" name="mc" required>
            ${opcoesDeMc(mcs)}
          </select>
        </div>
        <div class="campo">
          <label class="campo__rotulo" for="ajuste-tipo">Tipo</label>
          <select class="campo__controle" id="ajuste-tipo" name="tipo" required>
            ${TIPOS_AJUSTE.map((item) => `
              <option value="${escaparHtml(item.valor)}">${escaparHtml(item.rotulo)}</option>
            `).join('')}
          </select>
          <p class="campo__erro" data-erro="ajuste-tipo" hidden></p>
        </div>
        <div class="campo">
          <label class="campo__rotulo" for="ajuste-valor">Valor (pontos)</label>
          <input
            class="campo__controle"
            id="ajuste-valor"
            name="valor"
            type="number"
            min="${LIMITES_AJUSTE.valorMin}"
            max="${LIMITES_AJUSTE.valorMax}"
            step="1"
            inputmode="numeric"
            placeholder="Ex.: 5"
            required
          >
          <p class="campo__dica">
            Bônus soma e punição subtrai. Use um inteiro de ${LIMITES_AJUSTE.valorMin} a ${LIMITES_AJUSTE.valorMax}.
          </p>
          <p class="campo__erro" data-erro="ajuste-valor" hidden></p>
        </div>
        <div class="campo campo--full">
          <label class="campo__rotulo" for="ajuste-motivo">Motivo (só a equipe vê)</label>
          <textarea
            class="campo__controle campo__controle--area"
            id="ajuste-motivo"
            name="motivo"
            maxlength="${LIMITES_AJUSTE.motivoMax}"
            rows="3"
            required
            placeholder="Ex.: Ajuste aprovado pela organização após revisão da edição 3."
          ></textarea>
          <p class="campo__dica">
            Obrigatório, de ${LIMITES_AJUSTE.motivoMin} a ${LIMITES_AJUSTE.motivoMax} caracteres. Não aparece no site público.
          </p>
          <p class="campo__erro" data-erro="ajuste-motivo" hidden></p>
        </div>
        <p class="campo__erro" data-erro="ajuste" role="alert" hidden></p>
        <div class="ajustes-mc__acoes">
          <button class="botao botao--principal botao--pequeno" type="submit" data-acao="salvar-ajuste">
            Lançar ajuste
          </button>
          <button
            class="botao botao--fantasma botao--pequeno"
            type="button"
            data-cancelar-edicao-ajuste
            hidden
          >Cancelar edição</button>
        </div>
      </form>
    </div>
  `;
}

function cartaoAjuste(ajuste, podeGerenciar) {
  const nomeMc = ajuste.mc_nome || 'MC removido';
  const nomeTemporada = ajuste.temporada_nome || 'Temporada';
  const encerrada = Boolean(ajuste.temporada_encerrada_em);
  const podeCorrigir = ajustePodeSerCorrigido(ajuste, podeGerenciar);
  const motivo = String(ajuste.motivo ?? '');
  const autor = ajuste.autor_nome || 'Conta removida';

  return `
    <article class="mc-gerenciar__item ajuste-item">
      <div class="mc-gerenciar__topo">
        <div>
          <h3 class="mc-gerenciar__nome">${escaparHtml(nomeMc)}</h3>
          <p class="mc-gerenciar__apelidos">
            ${escaparHtml(nomeTemporada)} ·
            ${encerrada ? 'Temporada encerrada' : 'Temporada aberta'}
          </p>
        </div>
        <span class="selo ${ajuste.tipo === 'bonus' ? 'selo--verde' : 'selo--demo'}">
          ${escaparHtml(rotuloTipoAjuste(ajuste.tipo))} ${escaparHtml(textoValorAjuste(ajuste))}
        </span>
      </div>
      <dl class="mc-gerenciar__dados">
        <div>
          <dt>Motivo (só a equipe vê)</dt>
          <dd>${escaparHtml(motivo || 'Sem motivo registrado')}</dd>
        </div>
        <div>
          <dt>Autor</dt>
          <dd>${escaparHtml(autor)}</dd>
        </div>
        <div>
          <dt>Lançado em</dt>
          <dd>${escaparHtml(formatarData(ajuste.criado_em))}</dd>
        </div>
      </dl>
      ${podeCorrigir
        ? `
          <div class="mc-gerenciar__acoes">
            <button
              class="botao botao--fantasma botao--pequeno"
              type="button"
              data-editar-ajuste="${escaparHtml(ajuste.id)}"
              data-temporada-id="${escaparHtml(ajuste.temporada_id)}"
              data-mc-id="${escaparHtml(ajuste.mc_id)}"
              data-tipo="${escaparHtml(ajuste.tipo)}"
              data-valor="${escaparHtml(ajuste.valor)}"
              data-motivo="${escaparHtml(motivo)}"
            >Editar</button>
            <button
              class="botao botao--perigo botao--pequeno"
              type="button"
              data-excluir-ajuste="${escaparHtml(ajuste.id)}"
              data-mc-nome="${escaparHtml(nomeMc)}"
              data-tipo="${escaparHtml(ajuste.tipo)}"
              data-valor="${escaparHtml(ajuste.valor)}"
            >Excluir</button>
          </div>
        `
        : podeGerenciar && encerrada
          ? `
            <p class="mc-gerenciar__aviso">
              Temporada encerrada. Reabra a temporada para editar ou excluir este ajuste.
            </p>
          `
          : ''}
    </article>
  `;
}

function secaoAjustesMc({
  batalha = null,
  temporadas = [],
  ajustes = [],
  mcs = [],
  podeGerenciar = false,
  erroAjustes = null,
  erroTemporadas = null
} = {}) {
  const lista = Array.isArray(ajustes) ? ajustes : [];
  const temporadasAbertas = (Array.isArray(temporadas) ? temporadas : [])
    .filter(temporadaAberta);
  const linkTemporadas = batalha?.id
    ? `#/batalhas/${escaparHtml(batalha.id)}/temporadas`
    : '#/painel';

  let conteudo;
  if (erroAjustes) {
    conteudo = `<div class="nota nota--erro" role="alert">${escaparHtml(erroAjustes)}</div>`;
  } else {
    let blocoFormulario = '';
    if (podeGerenciar) {
      if (erroTemporadas) {
        blocoFormulario = `<div class="nota nota--erro" role="alert">${escaparHtml(erroTemporadas)}</div>`;
      } else if (temporadasAbertas.length === 0) {
        blocoFormulario = `
          <div class="nota">
            Nenhuma temporada aberta. Abra ou reabra uma temporada na
            <a href="${linkTemporadas}">aba Temporadas</a> para lançar ou corrigir ajustes.
          </div>
        `;
      } else if (mcs.length === 0) {
        blocoFormulario = `
          <div class="nota">
            Cadastre os MCs da batalha para lançar ajustes manuais.
          </div>
        `;
      } else {
        blocoFormulario = formularioAjuste({ temporadasAbertas, mcs });
      }
    } else {
      blocoFormulario = `
        <div class="nota">
          Você pode acompanhar os ajustes e os motivos, mas só o responsável ou um
          co-organizador desta batalha pode lançar, editar ou excluir.
        </div>
      `;
    }

    const blocoLista = lista.length === 0
      ? '<p class="mc-vazio">Nenhum ajuste manual lançado nesta batalha ainda.</p>'
      : `<div class="mc-gerenciar__lista">${lista.map((ajuste) => cartaoAjuste(ajuste, podeGerenciar)).join('')}</div>`;

    conteudo = `${blocoFormulario}${blocoLista}`;
  }

  return `
    <section class="mc-gerenciar ajustes-mc" aria-labelledby="titulo-ajustes-mc">
      <div class="mc-gerenciar__cabecalho">
        <div>
          <h2 class="batalha__subtitulo" id="titulo-ajustes-mc">
            Ajustes manuais (${lista.length})
          </h2>
          <p class="mc-gerenciar__ajuda">
            Bônus e punições por temporada e MC. O público vê o valor e de onde veio;
            o motivo e o autor ficam só com a equipe.
          </p>
        </div>
      </div>
      ${conteudo}
    </section>
  `;
}

export function renderizarFilaMc({
  batalha = null,
  reivindicacoes = [],
  mcs = [],
  ajustes = [],
  temporadas = [],
  podeDecidir = false,
  podeGerenciar = false,
  erroFila = null,
  erroLista = null,
  erroAjustes = null,
  erroTemporadas = null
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
              Nomes registrados, contas vinculadas e pedidos de vínculo entre contas de MC
              e nomes das edições.
            </p>
          </div>
          <div class="batalha__topo-acoes">
            <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}">
              Voltar à batalha
            </a>
          </div>
        </div>

        ${abasBatalha(batalha.id, 'mcs', pendentes.length)}

        <div class="nota ${podeDecidir ? 'nota--aviso' : ''}">
          ${podeDecidir
            ? 'Você gerencia os MCs e decide os pedidos desta batalha. Aprovar ou escolher uma conta liga o nome à conta de MC; a conta em si é aprovada pelo administrador.'
            : 'Você pode acompanhar os MCs e os pedidos, mas só o responsável ou um co-organizador desta batalha pode aprovar, desvincular ou unir nomes.'}
        </div>

        ${secaoMcsDaBatalha({ mcs, podeGerenciar, erroLista })}

        ${secaoAjustesMc({
          batalha,
          temporadas,
          ajustes,
          mcs,
          podeGerenciar,
          erroAjustes,
          erroTemporadas
        })}

        ${erroFila
          ? `<div class="nota nota--erro" role="alert">${escaparHtml(erroFila)}</div>`
          : `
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
