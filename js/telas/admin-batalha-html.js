import { escaparHtml } from '../ui/componentes.js';

export function renderizarPainelTransferencia(batalhaId, equipe = []) {
  const coorganizadores = (equipe ?? []).filter(
    (pessoa) => pessoa.papel === 'coorganizador'
  );

  if (!coorganizadores.length) {
    return `
      <div class="admin-batalha__transferir-caixa">
        <p class="admin-batalha__transferir-texto">
          Esta batalha não tem co-organizador. Adicione um na equipe antes de transferir.
        </p>
        <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalhaId)}/equipe">
          Abrir equipe da batalha
        </a>
      </div>
    `;
  }

  return `
    <div class="admin-batalha__transferir-caixa">
      <label class="campo__rotulo" for="transferir-${escaparHtml(batalhaId)}">Novo responsável</label>
      <select class="campo__controle" id="transferir-${escaparHtml(batalhaId)}" data-novo-responsavel>
        ${coorganizadores.map((pessoa) => `
          <option value="${escaparHtml(pessoa.usuario_id)}">
            ${escaparHtml(pessoa.nome)} (${escaparHtml(pessoa.email)})
          </option>
        `).join('')}
      </select>
      <div class="admin-batalha__transferir-acoes">
        <button class="botao botao--principal botao--pequeno" type="button" data-confirmar-transferir="${escaparHtml(batalhaId)}">
          Transferir
        </button>
        <button class="botao botao--texto botao--pequeno" type="button" data-cancelar-transferir="${escaparHtml(batalhaId)}">
          Cancelar
        </button>
      </div>
    </div>
  `;
}
