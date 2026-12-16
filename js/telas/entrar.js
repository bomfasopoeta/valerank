import { entrar } from '../auth.js';
import { carregarEstado } from '../estado.js';
import { caminhoInicial, destinoSeguro } from '../guards.js';
import { mensagemErroAuth, temErros, validarLogin } from '../core/validacao-auth.js';
import { consumirMensagemOAuth } from '../oauth.js';
import { navegar } from '../router.js';
import { blocoSocial } from '../ui/auth-social.js';
import { ligarOAuth, mostrarErroSocial } from '../ui/acoes-sociais.js';
import { toast } from '../ui/componentes.js';
import {
  aplicarErros,
  caixaMostrarSenha,
  campo,
  definirCarregando,
  ligarMostrarSenha,
  limparErroGeral,
  limparErros,
  mostrarErroGeral,
  valores
} from '../ui/formulario.js';
import { layoutAuth } from './auth-layout.js';

export const telaEntrar = {
  titulo: 'Entrar — ValeRANK',
  render() {
    return layoutAuth({
      selo: 'Conta',
      titulo: 'Entrar no ValeRANK',
      texto: 'Use o Google, o Apple ou o e-mail e a senha da sua conta. Contas de organizador e de MC entram depois da aprovação do administrador.',
      conteudo: `
        ${blocoSocial({ modo: 'entrar' })}
        <form class="formulario" novalidate data-form="entrar">
          ${campo({
            id: 'entrar-email',
            nome: 'email',
            rotulo: 'E-mail',
            tipo: 'email',
            autocomplete: 'email',
            inputmode: 'email',
            maxlength: 254,
            enterkeyhint: 'next'
          })}
          ${campo({
            id: 'entrar-senha',
            nome: 'senha',
            rotulo: 'Senha',
            tipo: 'password',
            autocomplete: 'current-password',
            maxlength: 72,
            enterkeyhint: 'go'
          })}
          ${caixaMostrarSenha()}
          <div class="formulario__erro" data-erro-geral role="alert" hidden></div>
          <button class="botao botao--principal botao--bloco" type="submit" data-acao="enviar">
            Entrar
          </button>
        </form>
      `,
      links: `
        <a href="#/senha">Esqueci minha senha</a>
        <a href="#/cadastro">Criar conta</a>
      `
    });
  },
  montar(container, { query }) {
    ligarOAuth(container);
    const mensagemOAuth = consumirMensagemOAuth();
    if (mensagemOAuth) mostrarErroSocial(container, mensagemOAuth);

    const form = container.querySelector('[data-form="entrar"]');
    if (!form) return;

    const botao = form.querySelector('[data-acao="enviar"]');
    const destino = destinoSeguro(query.get('destino'), '');
    ligarMostrarSenha(form);

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      limparErroGeral(form);
      limparErros(form);

      const dados = valores(form);
      const erros = validarLogin(dados);
      if (temErros(erros)) {
        aplicarErros(form, erros);
        return;
      }

      definirCarregando(botao, true, 'Entrando…');

      try {
        await entrar(dados);
        const estado = await carregarEstado({ forcar: true });
        const alvo = destino || caminhoInicial(estado.perfil, Boolean(estado.erroPerfil));
        toast('Você entrou.', 'sucesso');
        navegar(alvo);
      } catch (erro) {
        console.error('[ValeRANK] Falha ao entrar.', erro);
        mostrarErroGeral(form, mensagemErroAuth(erro));
        definirCarregando(botao, false);
      }
    });
  }
};
