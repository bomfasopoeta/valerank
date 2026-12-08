import { CONFIG } from '../config.js';
import { obterEstado } from '../estado.js';
import { layoutAuth } from './auth-layout.js';

export const telaSenha = {
  titulo: 'Senha esquecida — ValeRANK',
  render() {
    const temSessao = Boolean(obterEstado().sessao);

    return layoutAuth({
      selo: 'Acesso',
      titulo: 'Senha esquecida',
      texto: 'O ValeRANK não envia e-mail de recuperação. O administrador define uma senha provisória para você.',
      conteudo: `
        <ol class="lista-passos">
          <li class="lista-passos__item">
            <span class="lista-passos__num" aria-hidden="true">1</span>
            <span>Fale com o administrador pelo Instagram e peça uma senha provisória.</span>
          </li>
          <li class="lista-passos__item">
            <span class="lista-passos__num" aria-hidden="true">2</span>
            <span>Entre com a senha provisória que ele enviar por um canal privado.</span>
          </li>
          <li class="lista-passos__item">
            <span class="lista-passos__num" aria-hidden="true">3</span>
            <span>Troque a senha em “Trocar senha” para usar uma senha só sua.</span>
          </li>
        </ol>

        <div class="formulario__acoes">
          <a class="botao botao--principal botao--bloco" href="${CONFIG.contatoUrl}" target="_blank" rel="noopener noreferrer">
            Falar com o administrador
          </a>
          ${
            temSessao
              ? '<a class="botao botao--fantasma botao--bloco" href="#/trocar-senha">Trocar minha senha</a>'
              : '<a class="botao botao--fantasma botao--bloco" href="#/entrar">Já tenho a senha provisória</a>'
          }
        </div>

        <p class="nota nota--aviso">
          Nunca peça ou envie senha por comentários, grupos ou canais públicos.
        </p>
      `
    });
  }
};
