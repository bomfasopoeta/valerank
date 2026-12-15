import {
  confirmacaoValida,
  formatarBytes,
  mensagemErroBackup,
  nomeArquivoBackup,
  validarBackup
} from '../core/backup.js';
import {
  baixarJson,
  exportarTudo,
  previaRestauracao,
  restaurarBackup
} from '../dados/backup.js';
import { toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import {
  renderizarPreviaBackup,
  renderizarResultadoRestauracao
} from './admin-backup-html.js';

export function ligarBackup(container) {
  ligarBackupGeral(container);
  ligarRestauracao(container);
}

function ligarBackupGeral(container) {
  const botao = container.querySelector('[data-baixar-backup-geral]');
  if (!botao) return;

  const status = container.querySelector('[data-status-backup-geral]');

  botao.addEventListener('click', async () => {
    if (botao.disabled) return;

    botao.disabled = true;
    if (status) status.textContent = 'Montando o backup geral…';

    try {
      const { data, error } = await exportarTudo();
      if (error) throw error;

      const arquivo = nomeArquivoBackup(data);
      const tamanho = baixarJson(data, arquivo);
      const mensagem = `Backup geral baixado: ${arquivo} (${formatarBytes(tamanho)}).`;

      if (status) status.textContent = mensagem;
      toast(mensagem, 'sucesso');
    } catch (erro) {
      console.error('[ValeRANK] Falha ao exportar o backup geral.', erro);
      const mensagem = mensagemErroBackup(erro);
      if (status) status.textContent = mensagem;
      toast(mensagem, 'erro');
    } finally {
      botao.disabled = false;
    }
  });
}

function ligarRestauracao(container) {
  const arquivoInput = container.querySelector('[data-backup-arquivo]');
  const previaEl = container.querySelector('[data-backup-previa]');
  const confirmacao = container.querySelector('[data-backup-confirmacao]');
  const botao = container.querySelector('[data-restaurar-backup]');
  const status = container.querySelector('[data-status-restauracao]');

  if (!arquivoInput || !confirmacao || !botao) return;

  let backup = null;
  let previa = null;

  const limparSelecao = () => {
    backup = null;
    previa = null;
    if (previaEl) previaEl.innerHTML = '';
    confirmacao.value = '';
    confirmacao.disabled = true;
    botao.disabled = true;
  };

  const atualizarBotao = () => {
    botao.disabled = !(backup && previa && confirmacaoValida(confirmacao.value));
  };

  arquivoInput.addEventListener('change', async () => {
    const arquivo = arquivoInput.files?.[0];
    limparSelecao();
    if (status) status.textContent = '';
    if (!arquivo) return;

    arquivoInput.disabled = true;
    if (status) status.textContent = 'Lendo o arquivo…';

    try {
      let dados;

      try {
        dados = JSON.parse(await arquivo.text());
      } catch {
        throw new Error('O arquivo escolhido não é um JSON válido.');
      }

      const local = validarBackup(dados);
      if (!local.ok) throw new Error(local.erro);

      if (status) status.textContent = 'Conferindo o backup no banco…';

      const { data, error } = await previaRestauracao(dados);
      if (error) throw error;

      backup = dados;
      previa = data;

      if (previaEl) {
        previaEl.innerHTML = renderizarPreviaBackup(data, {
          arquivo: arquivo.name,
          tamanho: formatarBytes(arquivo.size)
        });
      }

      confirmacao.disabled = false;
      confirmacao.focus();
      atualizarBotao();

      if (status) status.textContent = 'Confira a prévia e digite RESTAURAR para liberar o botão.';
    } catch (erro) {
      console.error('[ValeRANK] Falha ao conferir o backup.', erro);
      const mensagem = mensagemErroBackup(erro);
      if (status) status.textContent = mensagem;
      toast(mensagem, 'erro');
    } finally {
      arquivoInput.disabled = false;
    }
  });

  confirmacao.addEventListener('input', atualizarBotao);

  botao.addEventListener('click', async () => {
    if (!backup || !previa || !confirmacaoValida(confirmacao.value)) return;

    const total = Number(previa.total_batalhas) || 0;

    const ok = await confirmar({
      titulo: 'Restaurar backup?',
      texto: `${total} ${total === 1 ? 'batalha será criada como cópia nova' : 'batalhas serão criadas como cópias novas'}. Nada existente será apagado.`,
      rotuloConfirmar: 'Restaurar',
      perigoso: true
    });

    if (!ok) return;

    botao.disabled = true;
    confirmacao.disabled = true;
    arquivoInput.disabled = true;
    if (status) status.textContent = 'Restaurando…';

    try {
      const { data, error } = await restaurarBackup(
        backup,
        confirmacao.value.trim().toUpperCase()
      );
      if (error) throw error;

      if (previaEl) {
        previaEl.innerHTML = renderizarResultadoRestauracao(data);
      }

      const mensagem = data?.total === 1
        ? 'Backup restaurado: 1 cópia criada.'
        : `Backup restaurado: ${Number(data?.total) || 0} cópias criadas.`;

      if (status) status.textContent = mensagem;
      toast(mensagem, 'sucesso');

      backup = null;
      previa = null;
      confirmacao.value = '';
      arquivoInput.value = '';
    } catch (erro) {
      console.error('[ValeRANK] Falha ao restaurar o backup.', erro);
      const mensagem = mensagemErroBackup(erro);
      if (status) status.textContent = mensagem;
      toast(mensagem, 'erro');
      confirmacao.disabled = false;
      atualizarBotao();
    } finally {
      arquivoInput.disabled = false;
    }
  });
}
