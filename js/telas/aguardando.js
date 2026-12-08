import { CONFIG } from '../config.js';
import { carregarEstado, obterEstado } from '../estado.js';
import { caminhoInicial } from '../guards.js';
import { navegar, recarregarRota } from '../router.js';
import { toast } from '../ui/componentes.js';
import { ligarSair } from '../ui/acoes-conta.js';
import { resumoPerfil } from '../ui/perfil.js';
import { layoutAuth } from './auth-layout.js';

export const telaAguardando = {
  titulo: 'Aguardando liberação — ValeRANK',
  render() {
    const { perfil } = obterEstado();

    return layoutAuth({
      selo: 'Pendente',
      titulo: 'Aguardando liberação',
      texto: 'Sua conta foi criada. O administrador precisa liberar o acesso antes de você organizar batalhas.',
      conteudo: `
        <div class="nota nota--aviso">
          Enquanto a conta está pendente, você pode entrar no site e consultar o que é público, mas ainda não pode organizar batalhas.
        </div>
        ${resumoPerfil(perfil, { mostrarPapel: false })}
        <div class="formulario__acoes">
          <button class="botao botao--principal botao--bloco" type="button" data-acao="verificar">
            Verificar de novo
          </button>
          <a class="botao botao--fantasma botao--bloco" href="${CONFIG.contatoUrl}" target="_blank" rel="noopener noreferrer">
            Falar com o administrador
          </a>
          <button class="botao botao--texto botao--bloco" type="button" data-acao="sair">Sair</button>
        </div>
      `
    });
  },
  montar(container) {
    ligarSair(container);

    const botao = container.querySelector('[data-acao="verificar"]');
    botao?.addEventListener('click', async () => {
      botao.disabled = true;
      botao.setAttribute('aria-busy', 'true');
      const textoOriginal = botao.textContent;
      botao.textContent = 'Verificando…';

      try {
        const estado = await carregarEstado({ forcar: true });

        if (estado.perfil?.papel && estado.perfil.papel !== 'pendente') {
          toast('Sua conta foi liberada.', 'sucesso');
          navegar(caminhoInicial(estado.perfil, Boolean(estado.erroPerfil)));
          return;
        }

        if (estado.erroPerfil || !estado.perfil) {
          navegar('/perfil-indisponivel');
          return;
        }

        toast('Sua conta ainda está pendente.', 'info');
        recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao verificar a liberação.', erro);
        toast('Não foi possível verificar agora. Tente de novo.', 'erro');
        botao.disabled = false;
        botao.removeAttribute('aria-busy');
        botao.textContent = textoOriginal;
      }
    });
  }
};
