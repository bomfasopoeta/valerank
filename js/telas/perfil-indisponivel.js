import { carregarEstado, obterEstado } from '../estado.js';
import { caminhoInicial } from '../guards.js';
import { navegar, recarregarRota } from '../router.js';
import { toast } from '../ui/componentes.js';
import { ligarSair } from '../ui/acoes-conta.js';
import { layoutAuth } from './auth-layout.js';

export const telaPerfilIndisponivel = {
  titulo: 'Perfil não encontrado — ValeRANK',
  render() {
    const { erroPerfil } = obterEstado();

    return layoutAuth({
      selo: 'Configuração',
      titulo: 'Perfil não encontrado',
      texto: 'Sua conta entrou, mas o perfil não foi encontrado no banco. Se você é o administrador, confira se os scripts SQL da etapa 3 foram executados. Caso contrário, fale com o administrador.',
      conteudo: `
        ${erroPerfil ? '<p class="nota nota--aviso">O banco respondeu com erro ao buscar o perfil. O detalhe técnico está no console do navegador.</p>' : ''}
        <div class="formulario__acoes">
          <button class="botao botao--principal botao--bloco" type="button" data-acao="verificar">
            Tentar de novo
          </button>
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

        if (estado.perfil) {
          toast('Perfil encontrado.', 'sucesso');
          navegar(caminhoInicial(estado.perfil, Boolean(estado.erroPerfil)));
          return;
        }

        toast('O perfil ainda não aparece. Confira os scripts SQL.', 'erro');
        recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao recarregar o perfil.', erro);
        toast('Não foi possível verificar agora. Tente de novo.', 'erro');
        botao.disabled = false;
        botao.removeAttribute('aria-busy');
        botao.textContent = textoOriginal;
      }
    });
  }
};
