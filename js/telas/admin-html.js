import { rotuloDia, urlFoto } from '../core/batalhas.js';
import { formatarData, normalizarBusca, rotuloPapel } from '../core/formato.js';
import { escaparHtml } from '../ui/componentes.js';

function seloPapel(papel) {
  if (papel === 'admin') return '<span class="selo selo--neon">Administrador</span>';
  if (papel === 'organizador') return '<span class="selo selo--verde">Organizador</span>';
  return '<span class="selo">Público</span>';
}

function cartaoPendente(perfil) {
  return `
    <article class="cartao admin-item">
      <div class="admin-item__topo">
        <div>
          <h2 class="admin-item__nome">${escaparHtml(perfil.nome)}</h2>
          <p class="admin-item__email">${escaparHtml(perfil.email)}</p>
        </div>
        <span class="selo selo--demo">Pendente</span>
      </div>
      <dl class="admin-item__dados">
        <div>
          <dt>Batalha pretendida</dt>
          <dd>${escaparHtml(perfil.batalha_pretendida || 'Não informada')}</dd>
        </div>
        <div>
          <dt>Cadastro</dt>
          <dd>${escaparHtml(formatarData(perfil.criado_em))}</dd>
        </div>
      </dl>
      <div class="admin-item__acoes">
        <button
          class="botao botao--principal botao--pequeno"
          type="button"
          data-aprovar="${escaparHtml(perfil.id)}"
          data-nome="${escaparHtml(perfil.nome)}"
        >Aprovar</button>
        <button
          class="botao botao--perigo botao--pequeno"
          type="button"
          data-recusar="${escaparHtml(perfil.id)}"
          data-nome="${escaparHtml(perfil.nome)}"
        >Recusar</button>
      </div>
    </article>
  `;
}

function cartaoUsuario(perfil) {
  let acoes = '<span class="admin-item__sem-acao">Conta de administrador</span>';

  if (perfil.papel === 'publico') {
    acoes = `
      <button
        class="botao botao--principal botao--pequeno"
        type="button"
        data-liberar="${escaparHtml(perfil.id)}"
        data-nome="${escaparHtml(perfil.nome)}"
      >Liberar organizador</button>
    `;
  } else if (perfil.papel === 'organizador') {
    acoes = `
      <button
        class="botao botao--perigo botao--pequeno"
        type="button"
        data-revogar="${escaparHtml(perfil.id)}"
        data-nome="${escaparHtml(perfil.nome)}"
      >Revogar</button>
    `;
  }

  return `
    <article class="cartao admin-item" data-busca="${escaparHtml(normalizarBusca(`${perfil.nome} ${perfil.email}`))}">
      <div class="admin-item__topo">
        <div>
          <h2 class="admin-item__nome">${escaparHtml(perfil.nome)}</h2>
          <p class="admin-item__email">${escaparHtml(perfil.email)}</p>
        </div>
        ${seloPapel(perfil.papel)}
      </div>
      <dl class="admin-item__dados">
        <div>
          <dt>Batalha pretendida</dt>
          <dd>${escaparHtml(perfil.batalha_pretendida || 'Não informada')}</dd>
        </div>
        <div>
          <dt>Cadastro</dt>
          <dd>${escaparHtml(formatarData(perfil.criado_em))}</dd>
        </div>
      </dl>
      <div class="admin-item__acoes">${acoes}</div>
    </article>
  `;
}

function cartaoBatalhaAdmin(batalha, responsavel) {
  const foto = urlFoto(batalha.foto_path);
  const excluida = Boolean(batalha.excluida_em);
  const situacao = excluida
    ? '<span class="selo selo--demo">Excluída</span>'
    : batalha.ativa
      ? '<span class="selo selo--verde">Ativa</span>'
      : '<span class="selo selo--demo">Desativada</span>';

  let acoes = '';
  if (excluida) {
    acoes = `
      <button
        class="botao botao--principal botao--pequeno"
        type="button"
        data-batalha-restaurar="${escaparHtml(batalha.id)}"
        data-nome="${escaparHtml(batalha.nome)}"
      >Restaurar</button>
    `;
  } else {
    acoes = `
      <button
        class="botao botao--${batalha.ativa ? 'perigo' : 'principal'} botao--pequeno"
        type="button"
        data-batalha-${batalha.ativa ? 'desativar' : 'reativar'}="${escaparHtml(batalha.id)}"
        data-nome="${escaparHtml(batalha.nome)}"
      >${batalha.ativa ? 'Desativar' : 'Reativar'}</button>
      <button
        class="botao botao--fantasma botao--pequeno"
        type="button"
        data-batalha-transferir="${escaparHtml(batalha.id)}"
        data-nome="${escaparHtml(batalha.nome)}"
      >Transferir responsabilidade</button>
    `;
  }

  return `
    <article
      class="cartao admin-item"
      data-busca="${escaparHtml(normalizarBusca(`${batalha.nome} ${batalha.cidade} ${responsavel?.nome ?? ''} ${responsavel?.email ?? ''}`))}"
    >
      <div class="admin-item__topo">
        <div class="admin-batalha__identidade">
          ${foto ? `<img class="admin-batalha__foto" src="${escaparHtml(foto)}" alt="" loading="lazy">` : ''}
          <div>
            <h2 class="admin-item__nome">${escaparHtml(batalha.nome)}</h2>
            <p class="admin-item__email">
              ${escaparHtml(batalha.cidade)}
              <span aria-hidden="true">·</span>
              ${escaparHtml(rotuloDia(batalha.dia_semana))}
            </p>
          </div>
        </div>
        ${situacao}
      </div>
      <dl class="admin-item__dados">
        <div>
          <dt>Responsável</dt>
          <dd>
            ${responsavel
              ? `${escaparHtml(responsavel.nome)} (${escaparHtml(responsavel.email)})`
              : 'Conta não encontrada'}
          </dd>
        </div>
        <div>
          <dt>Criada em</dt>
          <dd>${escaparHtml(formatarData(batalha.criado_em))}</dd>
        </div>
      </dl>
      <div class="admin-item__acoes">
        <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}">
          Abrir
        </a>
        ${acoes}
      </div>
      <div class="admin-batalha__transferir" data-painel-transferir="${escaparHtml(batalha.id)}" hidden></div>
    </article>
  `;
}

export function renderizarAdmin({ perfis = [], batalhas = [], aba = 'pendentes' } = {}) {
  const pendentes = perfis.filter((perfil) => perfil.papel === 'pendente');
  const usuarios = perfis.filter((perfil) => perfil.papel !== 'pendente');
  const perfisPorId = new Map(perfis.map((perfil) => [perfil.id, perfil]));

  let painel = `
    <section aria-labelledby="titulo-pendentes">
      <h2 class="sr-only" id="titulo-pendentes">Contas pendentes</h2>
      ${
        pendentes.length
          ? `<div class="admin__lista">${pendentes.map(cartaoPendente).join('')}</div>`
          : `
            <div class="estado">
              <p class="estado__titulo">Nenhuma conta pendente</p>
              <p class="estado__texto">Quando alguém se cadastrar, a conta aparece aqui para você aprovar ou recusar.</p>
            </div>
          `
      }
    </section>
  `;

  if (aba === 'usuarios') {
    painel = `
      <section aria-labelledby="titulo-usuarios">
        <h2 class="sr-only" id="titulo-usuarios">Usuários</h2>
        ${
          usuarios.length
            ? `
              <div class="campo admin__busca">
                <label class="campo__rotulo" for="admin-busca">Buscar por nome ou e-mail</label>
                <input
                  class="campo__controle"
                  id="admin-busca"
                  type="search"
                  placeholder="Nome ou e-mail"
                  autocomplete="off"
                  maxlength="120"
                  data-busca-usuarios
                >
              </div>
              <div class="admin__lista" data-lista-usuarios>
                ${usuarios.map(cartaoUsuario).join('')}
              </div>
              <div class="estado" data-vazio-usuarios hidden>
                <p class="estado__titulo">Nenhum usuário encontrado</p>
                <p class="estado__texto">Tente outro nome ou e-mail.</p>
              </div>
            `
            : `
              <div class="estado">
                <p class="estado__titulo">Nenhum usuário ainda</p>
                <p class="estado__texto">Contas aprovadas, recusadas e revogadas aparecem aqui.</p>
              </div>
            `
        }
      </section>
    `;
  }

  if (aba === 'batalhas') {
    painel = `
      <section aria-labelledby="titulo-batalhas">
        <h2 class="sr-only" id="titulo-batalhas">Batalhas</h2>
        ${batalhas.length
          ? `
            <div class="campo admin__busca">
              <label class="campo__rotulo" for="admin-busca-batalhas">Buscar por nome, cidade ou responsável</label>
              <input
                class="campo__controle"
                id="admin-busca-batalhas"
                type="search"
                placeholder="Nome, cidade ou responsável"
                autocomplete="off"
                maxlength="120"
                data-busca-batalhas
              >
            </div>
            <div class="admin__lista" data-lista-batalhas>
              ${batalhas.map((batalha) => cartaoBatalhaAdmin(
                batalha,
                perfisPorId.get(batalha.responsavel_id)
              )).join('')}
            </div>
            <div class="estado" data-vazio-batalhas hidden>
              <p class="estado__titulo">Nenhuma batalha encontrada</p>
              <p class="estado__texto">Tente outro nome, cidade ou responsável.</p>
            </div>
          `
          : `
            <div class="estado">
              <p class="estado__titulo">Nenhuma batalha ainda</p>
              <p class="estado__texto">As batalhas criadas pelos organizadores aparecem aqui.</p>
            </div>
          `}
      </section>
    `;
  }

  return `
    <div class="secao admin">
      <div class="secao__interno">
        <div class="admin__topo">
          <div>
            <span class="selo selo--neon">Administração</span>
            <h1 class="admin__titulo">Painel do administrador</h1>
            <p class="admin__texto">
              Libere contas, acompanhe usuários, revogue organizadores e gerencie as batalhas.
            </p>
          </div>
          <a class="botao botao--fantasma botao--pequeno" href="#/painel">Painel do organizador</a>
        </div>

        <nav class="abas" aria-label="Seções do painel">
          <a
            class="aba"
            href="#/admin?aba=pendentes"
            ${aba === 'pendentes' ? 'aria-current="page"' : ''}
          >Pendentes (${pendentes.length})</a>
          <a
            class="aba"
            href="#/admin?aba=usuarios"
            ${aba === 'usuarios' ? 'aria-current="page"' : ''}
          >Usuários (${usuarios.length})</a>
          <a
            class="aba"
            href="#/admin?aba=batalhas"
            ${aba === 'batalhas' ? 'aria-current="page"' : ''}
          >Batalhas (${batalhas.length})</a>
        </nav>

        <div class="admin__painel">
          ${painel}
        </div>

        <p class="admin__nota">
          Aprovar uma conta libera o acesso de organizador. Revogar mantém os dados e volta a conta para pública; ela pode ser liberada de novo na aba Usuários.
        </p>
      </div>
    </div>
  `;
}
