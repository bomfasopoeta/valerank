import { formatarBytes, mensagemErroBackup, nomeArquivoBackup } from '../core/backup.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { baixarJson, exportarBatalha } from '../dados/backup.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
import { obterEstado } from '../estado.js';
import { supabase } from '../supabase.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { renderizarPaginaExportarBatalha } from './batalha-exportar-html.js';

function telaErro(titulo, erro) {
  return `
    <div class="secao batalha">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">${escaparHtml(titulo)}</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <a class="botao botao--fantasma" href="#/painel">Voltar ao painel</a>
        </div>
      </div>
    </div>
  `;
}

export const telaBatalhaExportar = {
  titulo: 'Exportar dados — ValeRANK',
  async render({ params }) {
    const [resultado, equipe] = await Promise.all([
      carregarBatalhaComStatus(params.id),
      supabase.rpc('equipe_batalha', { p_batalha_id: params.id })
    ]);

    if (resultado.erro) {
      return telaErro('Não foi possível abrir a batalha', resultado.erro);
    }

    const { perfil } = obterEstado();
    const membro = (equipe.data ?? []).find((item) => item.usuario_id === perfil?.id);
    const podeExportar = perfil?.papel === 'admin'
      || resultado.batalha.responsavel_id === perfil?.id
      || membro?.papel === 'responsavel'
      || membro?.papel === 'coorganizador';

    if (!podeExportar) {
      return telaErro(
        'Sem acesso a esta batalha',
        new Error('Você não faz parte da equipe desta batalha.')
      );
    }

    return renderizarPaginaExportarBatalha({ batalha: resultado.batalha });
  },
  montar(container, { params }) {
    const botao = container.querySelector('[data-baixar-backup-batalha]');
    if (!botao) return;

    const status = container.querySelector('[data-status-backup]');

    botao.addEventListener('click', async () => {
      if (botao.disabled) return;

      botao.disabled = true;
      if (status) status.textContent = 'Montando o arquivo…';

      try {
        const { data, error } = await exportarBatalha(params.id);
        if (error) throw error;

        const arquivo = nomeArquivoBackup(data);
        const tamanho = baixarJson(data, arquivo);
        const mensagem = `Backup baixado: ${arquivo} (${formatarBytes(tamanho)}).`;

        if (status) status.textContent = mensagem;
        toast(mensagem, 'sucesso');
      } catch (erro) {
        console.error('[ValeRANK] Falha ao exportar a batalha.', erro);
        const mensagem = mensagemErroBackup(erro);
        if (status) status.textContent = mensagem;
        toast(mensagem, 'erro');
      } finally {
        botao.disabled = false;
      }
    });
  }
};
