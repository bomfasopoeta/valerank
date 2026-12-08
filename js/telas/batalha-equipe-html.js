import { formatarData } from '../core/formato.js';
import { escaparHtml } from '../ui/componentes.js';

function itemEquipe(pessoa, { podeGerenciar, ehResponsavel }) {
  const cargo = pessoa.papel === 'responsavel' ? 'Responsável' : 'Co-organizador';
  const selo = pessoa.papel === 'responsavel' ? 'selo--verde' : 'selo';

  const acoes = pessoa.papel === 'coorganizador' && podeGerenciar
    ? `
      <button
        class="botao botao--fantasma botao--pequeno"
        type="button"
        data-acao="transferir"
        data-id="${escaparHtml(pessoa.usuario_id)}"
        data-nome="${escaparHtml(pessoa.nome)}"
      >Transferir responsabilidade</button>
      <button
        class="botao botao--perigo botao--pequeno"
        type="button"
        data-acao="remover"
        data-id="${escaparHtml(pessoa.usuario_id)}"
        data-nome="${escaparHtml(pessoa.nome)}"
      >Remover</button>
    `
    : ehResponsavel
      ? '<span class="equipe-item__aviso">Responsável pela batalha</span>'
      : '';

  return `
    <article class="cartao equipe-item">
      <div class="equipe-item__topo">
        <div>
          <h2 class="equipe-item__nome">${escaparHtml(pessoa.nome)}</h2>
          <p class="equipe-item__email">${escaparHtml(pessoa.email)}</p>
        </div>
        <span class="selo ${selo}">${cargo}</span>
      </div>
      <p class="equipe-item__desde">Na equipe desde ${escaparHtml(formatarData(pessoa.desde))}</p>
      ${acoes ? `<div class="equipe-item__acoes">${acoes}</div>` : ''}
    </article>
  `;
}

export function renderizarEquipe({
  batalha,
  equipe = [],
  podeGerenciar = false
} = {}) {
  const ordenada = [...equipe].sort((a, b) => {
    if (a.papel === b.papel) return String(a.nome).localeCompare(String(b.nome));
    return a.papel === 'responsavel' ? -1 : 1;
  });

  return `
    <div class="secao equipe">
      <div class="secao__interno">
        <div class="equipe__topo">
          <div>
            <span class="selo selo--neon">Equipe</span>
            <h1 class="equipe__titulo">${escaparHtml(batalha.nome)}</h1>
            <p class="equipe__texto">
              Quem pode editar a batalha, as regras, as temporadas e a foto.
            </p>
          </div>
          <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}">
            Voltar à batalha
          </a>
        </div>

        <nav class="abas equipe__abas" aria-label="Seções da batalha">
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}">Resumo</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/regras">Regras</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/temporadas">Temporadas</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/edicoes">Edições</a>
          <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/equipe" aria-current="page">Equipe</a>
        </nav>

        <div class="equipe__lista">
          ${ordenada.map((pessoa) => itemEquipe(pessoa, {
            podeGerenciar,
            ehResponsavel: pessoa.papel === 'responsavel'
          })).join('')}
        </div>

        ${podeGerenciar ? `
          <section class="cartao equipe__adicionar" aria-labelledby="titulo-adicionar">
            <h2 class="equipe__subtitulo" id="titulo-adicionar">Adicionar co-organizador</h2>
            <p class="equipe__texto">
              A conta precisa estar liberada como organizadora. Ela passa a editar esta batalha, mas não pode excluir.
            </p>
            <form class="formulario" novalidate data-form-equipe>
              <div class="campo">
                <label class="campo__rotulo" for="equipe-email">E-mail da conta</label>
                <input
                  class="campo__controle"
                  id="equipe-email"
                  name="email"
                  type="email"
                  autocomplete="off"
                  maxlength="254"
                  placeholder="nome@exemplo.com"
                  aria-describedby="equipe-email-erro"
                >
                <p class="campo__erro" id="equipe-email-erro" data-erro="email" hidden></p>
              </div>
              <div class="formulario__acoes formulario__acoes--linha">
                <button class="botao botao--principal" type="submit" data-acao="adicionar">
                  Adicionar
                </button>
              </div>
            </form>
          </section>

          <p class="equipe__nota">
            Transferir a responsabilidade mantém você na equipe como co-organizador. A pessoa que recebe passa a responder pela batalha.
          </p>
        ` : `
          <div class="nota">
            Só a pessoa responsável ou o administrador pode adicionar, remover ou transferir a equipe.
          </div>
        `}
      </div>
    </div>
  `;
}
