import { CONFIG } from '../config.js';
import { carregarEstado, obterEstado } from '../estado.js';
import { caminhoInicial } from '../guards.js';
import { navegar, recarregarRota } from '../router.js';
import { toast } from '../ui/componentes.js';
import { ligarSair } from '../ui/acoes-conta.js';
import { resumoPerfil } from '../ui/perfil.js';
import { layoutAuth } from './auth-layout.js';

function acoesPorPapel(perfil) {
  if (!perfil) {
    return `
      <button class="botao botao--principal botao--bloco" type="button" data-acao="verificar">
        Tentar de novo
      </button>
      <button class="botao botao--texto botao--bloco" type="button" data-acao="sair">Sair</button>
    `;
  }

  const partes = [];

  if (perfil.papel === 'pendente' || perfil.papel === 'mc_pendente') {
    partes.push('<a class="botao botao--principal botao--bloco" href="#/aguardando">Ver status da liberação</a>');
  } else if (perfil.papel === 'organizador') {
    partes.push('<a class="botao botao--principal botao--bloco" href="#/painel">Abrir painel do organizador</a>');
  } else if (perfil.papel === 'admin') {
    partes.push('<a class="botao botao--principal botao--bloco" href="#/admin">Painel do administrador</a>');
    partes.push('<a class="botao botao--fantasma botao--bloco" href="#/painel">Painel do organizador</a>');
  } else if (perfil.papel === 'mc') {
    partes.push('<a class="botao botao--principal botao--bloco" href="#/mc">Abrir meu perfil de MC</a>');
  } else {
    partes.push(`<a class="botao botao--principal botao--bloco" href="${CONFIG.contatoUrl}" target="_blank" rel="noopener noreferrer">Falar com o administrador</a>`);
  }

  partes.push('<a class="botao botao--fantasma botao--bloco" href="#/trocar-senha">Trocar senha</a>');
  partes.push('<button class="botao botao--texto botao--bloco" type="button" data-acao="sair">Sair</button>');

  return partes.join('');
}

export const telaConta = {
  titulo: 'Minha conta — ValeRANK',
  render() {
    const { perfil, erroPerfil } = obterEstado();

    return layoutAuth({
      selo: 'Conta',
      titulo: 'Minha conta',
      texto: perfil
        ? 'Seus dados de acesso ao ValeRANK.'
        : 'Não foi possível carregar seu perfil agora.',
      conteudo: `
        ${perfil ? resumoPerfil(perfil) : ''}
        ${erroPerfil ? '<p class="nota nota--aviso">O banco respondeu com erro ao buscar o perfil. O detalhe técnico está no console do navegador.</p>' : ''}
        <div class="formulario__acoes">
          ${acoesPorPapel(perfil)}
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
