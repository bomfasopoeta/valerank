import { escaparHtml } from '../ui/componentes.js';

function contagem(valor, singular, plural) {
  const numero = Number(valor) || 0;
  return `${numero} ${numero === 1 ? singular : plural}`;
}

export function renderizarPainelBackup() {
  return `
    <section aria-labelledby="titulo-backup">
      <h2 class="sr-only" id="titulo-backup">Backup</h2>

      <article class="cartao admin-item" aria-labelledby="titulo-backup-geral">
        <div class="admin-item__topo">
          <div>
            <h3 class="admin-item__nome" id="titulo-backup-geral">Backup geral</h3>
            <p class="admin-item__email">Todas as batalhas e o registro dos perfis.</p>
          </div>
          <span class="selo selo--neon">Admin</span>
        </div>

        <p class="backup__texto">
          Baixa um único JSON com todas as batalhas não excluídas: regras, temporadas,
          MCs, edições, confrontos, ajustes e histórico importado. Os perfis entram
          apenas como registro (nome, e-mail, papel e tipo de conta).
        </p>

        <ul class="backup__lista">
          <li>Não inclui senhas, sessões nem a foto das batalhas.</li>
          <li>Guarde o arquivo em local seguro: ele tem nomes e e-mails.</li>
          <li>Para restaurar, use o arquivo na área abaixo.</li>
        </ul>

        <div class="admin-item__acoes">
          <button class="botao botao--principal" type="button" data-baixar-backup-geral>
            Baixar backup geral
          </button>
        </div>

        <p class="batalha__vazio" data-status-backup-geral role="status" aria-live="polite"></p>
      </article>

      <article class="cartao admin-item" aria-labelledby="titulo-restaurar">
        <div class="admin-item__topo">
          <div>
            <h3 class="admin-item__nome" id="titulo-restaurar">Restaurar dados de batalha</h3>
            <p class="admin-item__email">Cria cópias novas a partir de um backup em JSON.</p>
          </div>
          <span class="selo selo--demo">Cuidado</span>
        </div>

        <p class="backup__texto">
          A restauração não apaga nem altera nada: cada batalha do arquivo vira uma
          cópia nova, com slug próprio, e você fica como responsável. Contas de login,
          equipe, vínculos de conta dos MCs e foto ficam de fora.
        </p>

        <div class="campo backup__campo">
          <label class="campo__rotulo" for="backup-arquivo">Arquivo JSON do backup</label>
          <input
            class="campo__controle campo__controle--arquivo"
            id="backup-arquivo"
            type="file"
            accept="application/json,.json"
            data-backup-arquivo
          >
        </div>

        <div class="backup__previa" data-backup-previa></div>

        <div class="campo backup__campo">
          <label class="campo__rotulo" for="backup-confirmacao">
            Digite RESTAURAR para confirmar
          </label>
          <input
            class="campo__controle backup__confirmacao"
            id="backup-confirmacao"
            type="text"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            maxlength="20"
            data-backup-confirmacao
            disabled
          >
        </div>

        <div class="admin-item__acoes">
          <button class="botao botao--perigo" type="button" data-restaurar-backup disabled>
            Restaurar cópias
          </button>
        </div>

        <p class="batalha__vazio" data-status-restauracao role="status" aria-live="polite"></p>
      </article>
    </section>
  `;
}

export function renderizarPreviaBackup(previa, { arquivo = '', tamanho = '' } = {}) {
  const batalhas = Array.isArray(previa?.batalhas) ? previa.batalhas : [];
  const avisos = Array.isArray(previa?.avisos) ? previa.avisos : [];
  const total = Number(previa?.total_batalhas) || batalhas.length;

  const cartoes = batalhas.map((batalha) => `
    <article class="cartao admin-item">
      <div class="admin-item__topo">
        <div>
          <h4 class="admin-item__nome">${escaparHtml(batalha.nome)}</h4>
          <p class="admin-item__email">
            ${escaparHtml(batalha.cidade)}
            ${batalha.slug_original
              ? ` <span aria-hidden="true">·</span> ${escaparHtml(batalha.slug_original)}`
              : ''}
          </p>
        </div>
        <span class="selo selo--verde">Cópia</span>
      </div>

      <dl class="admin-item__dados">
        <div>
          <dt>Novo endereço</dt>
          <dd>${escaparHtml(batalha.slug_novo)}</dd>
        </div>
        <div>
          <dt>Temporadas</dt>
          <dd>${Number(batalha.temporadas) || 0}</dd>
        </div>
        <div>
          <dt>MCs</dt>
          <dd>${Number(batalha.mcs) || 0}</dd>
        </div>
        <div>
          <dt>Edições</dt>
          <dd>${Number(batalha.edicoes) || 0}</dd>
        </div>
        <div>
          <dt>Ajustes</dt>
          <dd>${Number(batalha.ajustes) || 0}</dd>
        </div>
        <div>
          <dt>Importações</dt>
          <dd>${Number(batalha.importacoes) || 0}</dd>
        </div>
      </dl>

      ${batalha.tinha_foto
        ? '<p class="admin-item__email">A foto original não será copiada.</p>'
        : ''}
    </article>
  `).join('');

  const perfis = Number(previa?.total_perfis_ignorados) || 0;

  return `
    <div class="cartao admin-item" aria-labelledby="titulo-previa">
      <div class="admin-item__topo">
        <div>
          <h3 class="admin-item__nome" id="titulo-previa">Prévia da restauração</h3>
          <p class="admin-item__email">
            ${arquivo ? escaparHtml(arquivo) : 'Arquivo selecionado'}
            ${tamanho ? ` <span aria-hidden="true">·</span> ${escaparHtml(tamanho)}` : ''}
          </p>
        </div>
        <span class="selo selo--verde">Válido</span>
      </div>

      <p class="backup__texto">
        ${contagem(total, 'batalha será criada como cópia nova', 'batalhas serão criadas como cópias novas')}.
        Nada existente será apagado.
        ${perfis
          ? ` ${contagem(perfis, 'perfil do arquivo será ignorado', 'perfis do arquivo serão ignorados')}.`
          : ''}
      </p>

      ${avisos.length
        ? `
          <ul class="backup__lista">
            ${avisos.map((aviso) => `<li>${escaparHtml(aviso)}</li>`).join('')}
          </ul>
        `
        : ''}

      <div class="admin__lista">
        ${cartoes}
      </div>
    </div>
  `;
}

export function renderizarResultadoRestauracao(resultado) {
  const batalhas = Array.isArray(resultado?.batalhas) ? resultado.batalhas : [];
  const total = Number(resultado?.total) || batalhas.length;

  return `
    <div class="cartao admin-item" aria-labelledby="titulo-restaurado">
      <div class="admin-item__topo">
        <div>
          <h3 class="admin-item__nome" id="titulo-restaurado">Backup restaurado</h3>
          <p class="admin-item__email">
            ${contagem(total, 'cópia foi criada', 'cópias foram criadas')}.
          </p>
        </div>
        <span class="selo selo--verde">Concluído</span>
      </div>

      <div class="admin__lista">
        ${batalhas.map((batalha) => `
          <article class="cartao admin-item">
            <h4 class="admin-item__nome">${escaparHtml(batalha.nome)}</h4>
            <p class="admin-item__email">${escaparHtml(batalha.slug)}</p>
            <div class="admin-item__acoes">
              <a class="botao botao--principal botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}">
                Abrir a cópia
              </a>
            </div>
          </article>
        `).join('')}
      </div>

      <p class="backup__texto">
        A cópia pertence a você como responsável. Se ela não puder ficar no site,
        exclua a cópia pelo painel da batalha.
      </p>
    </div>
  `;
}
