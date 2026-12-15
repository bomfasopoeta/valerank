import { escaparHtml } from '../ui/componentes.js';
import { abasBatalha } from './batalha-html.js';

export function renderizarPaginaExportarBatalha({ batalha } = {}) {
  const id = batalha?.id ?? '';
  const nome = batalha?.nome ?? 'Batalha';
  const cidade = batalha?.cidade ?? '';

  return `
    <div class="secao batalha">
      <div class="secao__interno">
        <div class="batalha__topo">
          <div>
            <span class="selo selo--neon">Backup</span>
            <h1 class="batalha__titulo">Exportar dados</h1>
            <p class="batalha__texto">
              ${escaparHtml(nome)}${cidade ? ` <span aria-hidden="true">·</span> ${escaparHtml(cidade)}` : ''}
            </p>
          </div>
          <div class="batalha__topo-acoes">
            <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(id)}">
              Voltar à batalha
            </a>
          </div>
        </div>

        ${abasBatalha(id, 'exportar')}

        <section class="cartao batalha__bloco" aria-labelledby="titulo-exportar">
          <h2 class="batalha__subtitulo" id="titulo-exportar">Baixar backup desta batalha</h2>
          <p class="batalha__texto">
            O arquivo JSON guarda os dados desta batalha para consulta e para uma futura
            restauração feita pelo administrador.
          </p>

          <ul class="batalha__lista">
            <li>Dados da batalha, regras, pontos por fase e temporadas.</li>
            <li>MCs, edições, lados, confrontos, placares e campeões.</li>
            <li>Ajustes manuais e o histórico importado (rankings e títulos).</li>
          </ul>

          <div class="nota nota--aviso">
            O arquivo não inclui contas de login, a equipe, os vínculos de conta dos MCs
            nem a foto. Ele pode conter textos de importação e motivos de ajuste:
            guarde o JSON em local seguro.
          </div>

          <div class="batalha__acoes">
            <button
              class="botao botao--principal"
              type="button"
              data-baixar-backup-batalha="${escaparHtml(id)}"
            >Baixar backup desta batalha</button>
          </div>

          <p class="batalha__vazio" data-status-backup role="status" aria-live="polite"></p>
        </section>

        <p class="batalha__vazio">
          A restauração é feita pelo administrador em
          <a href="#/admin?aba=backup">Admin · Backup</a>. Ela cria cópias novas e não apaga nada.
        </p>
      </div>
    </div>
  `;
}
