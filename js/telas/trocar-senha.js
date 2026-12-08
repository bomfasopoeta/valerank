import { conferirSenha, trocarSenha } from '../auth.js';
import { obterEstado } from '../estado.js';
import { mensagemErroAuth, temErros, validarTrocaSenha } from '../core/validacao-auth.js';
import { navegar } from '../router.js';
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

export const telaTrocarSenha = {
  titulo: 'Trocar senha — ValeRANK',
  render() {
    return layoutAuth({
      selo: 'Segurança',
      titulo: 'Trocar senha',
      texto: 'Confirme a senha atual e escolha uma nova. Se você entrou com uma senha provisória, troque agora.',
      conteudo: `
        <form class="formulario" novalidate data-form="trocar-senha">
          ${campo({
            id: 'trocar-atual',
            nome: 'atual',
            rotulo: 'Senha atual',
            tipo: 'password',
            autocomplete: 'current-password',
            maxlength: 72,
            enterkeyhint: 'next'
          })}
          ${campo({
            id: 'trocar-nova',
            nome: 'nova',
            rotulo: 'Nova senha',
            tipo: 'password',
            autocomplete: 'new-password',
            dica: 'Pelo menos 8 caracteres.',
            maxlength: 72,
            enterkeyhint: 'next'
          })}
          ${campo({
            id: 'trocar-confirmacao',
            nome: 'confirmacao',
            rotulo: 'Repita a nova senha',
            tipo: 'password',
            autocomplete: 'new-password',
            maxlength: 72,
            enterkeyhint: 'go'
          })}
          ${caixaMostrarSenha()}
          <div class="formulario__erro" data-erro-geral role="alert" hidden></div>
          <button class="botao botao--principal botao--bloco" type="submit" data-acao="enviar">
            Salvar nova senha
          </button>
        </form>
      `,
      links: '<a href="#/conta">Voltar para minha conta</a>'
    });
  },
  montar(container) {
    const form = container.querySelector('[data-form="trocar-senha"]');
    if (!form) return;

    const botao = form.querySelector('[data-acao="enviar"]');
    ligarMostrarSenha(form);

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      limparErroGeral(form);
      limparErros(form);

      const dados = valores(form);
      const erros = validarTrocaSenha(dados);
      if (temErros(erros)) {
        aplicarErros(form, erros);
        return;
      }

      const email = obterEstado().sessao?.user?.email;
      if (!email) {
        mostrarErroGeral(form, 'Sua sessão expirou. Entre de novo.');
        return;
      }

      definirCarregando(botao, true, 'Salvando…');

      try {
        await conferirSenha({ email, senha: dados.atual });
      } catch (erro) {
        console.error('[ValeRANK] Senha atual incorreta.', erro);
        const mensagem = mensagemErroAuth(erro);
        if (mensagem === 'E-mail ou senha incorretos. Confira e tente de novo.') {
          aplicarErros(form, { atual: 'Senha atual incorreta.' });
        } else {
          mostrarErroGeral(form, mensagem);
        }
        definirCarregando(botao, false);
        return;
      }

      try {
        await trocarSenha(dados.nova);
        toast('Senha alterada.', 'sucesso');
        navegar('/conta');
      } catch (erro) {
        console.error('[ValeRANK] Falha ao trocar a senha.', erro);
        mostrarErroGeral(form, mensagemErroAuth(erro));
        definirCarregando(botao, false);
      }
    });
  }
};
