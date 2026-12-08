import { CONFIG } from '../config.js';
import { obterEstado } from '../estado.js';
import { ligarSair } from '../ui/acoes-conta.js';
import { escaparHtml } from '../ui/componentes.js';
import { layoutAuth } from './auth-layout.js';

export const telaSemAcesso = {
  titulo: 'Conta não liberada — ValeRANK',
  render() {
    const { perfil } = obterEstado();

    return layoutAuth({
      selo: 'Sem liberação',
      titulo: 'Conta não liberada',
      texto: 'Sua conta existe, mas o pedido de organizador não foi aprovado. Você pode continuar navegando pelo site como público.',
      conteudo: `
        ${perfil?.email ? `<p class="tela-auth__texto"><strong>Conta:</strong> ${escaparHtml(perfil.email)}</p>` : ''}
        <div class="formulario__acoes">
          <a class="botao botao--principal botao--bloco" href="${CONFIG.contatoUrl}" target="_blank" rel="noopener noreferrer">
            Falar com o administrador
          </a>
          <a class="botao botao--fantasma botao--bloco" href="#/">Ver o site</a>
          <button class="botao botao--texto botao--bloco" type="button" data-acao="sair">Sair</button>
        </div>
      `
    });
  },
  montar(container) {
    ligarSair(container);
  }
};
