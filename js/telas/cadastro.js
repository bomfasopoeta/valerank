import { cadastrar } from '../auth.js';
import { carregarEstado } from '../estado.js';
import { mensagemErroAuth, temErros, validarCadastro } from '../core/validacao-auth.js';
import { navegar } from '../router.js';
import { blocoSocial } from '../ui/auth-social.js';
import { ligarOAuth } from '../ui/acoes-sociais.js';
import { toast } from '../ui/componentes.js';
import {
  escolhaTipoConta,
  ligarEscolhaTipoConta,
  tipoContaValido
} from '../ui/escolha-conta.js';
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

export const telaCadastro = {
  titulo: 'Criar conta — ValeRANK',
  render({ query } = {}) {
    const tipoInicial = tipoContaValido(query?.get?.('tipo'));
    const ehMc = tipoInicial === 'mc';

    return layoutAuth({
      selo: 'Conta',
      titulo: 'Criar conta',
      texto: 'Crie com Google, Apple ou e-mail e senha. Escolha o tipo de conta; as duas opções aguardam a aprovação do administrador.',
      conteudo: `
        ${blocoSocial({ modo: 'cadastro' })}
        <form class="formulario" novalidate data-form="cadastro">
          ${escolhaTipoConta(tipoInicial)}
          ${campo({
            id: 'cadastro-nome',
            nome: 'nome',
            rotulo: ehMc ? 'Nome de MC' : 'Seu nome',
            autocomplete: 'name',
            maxlength: 80,
            enterkeyhint: 'next'
          })}
          ${campo({
            id: 'cadastro-email',
            nome: 'email',
            rotulo: 'E-mail',
            tipo: 'email',
            autocomplete: 'email',
            inputmode: 'email',
            maxlength: 254,
            enterkeyhint: 'next'
          })}
          <div data-campo-batalha ${tipoInicial === 'organizador' ? '' : 'hidden'}>
            ${campo({
              id: 'cadastro-batalha',
              nome: 'batalha',
              rotulo: 'Batalha que quer registrar',
              dica: 'Nome da batalha que você organiza ou quer registrar.',
              maxlength: 80,
              enterkeyhint: 'next'
            })}
          </div>
          ${campo({
            id: 'cadastro-senha',
            nome: 'senha',
            rotulo: 'Senha',
            tipo: 'password',
            autocomplete: 'new-password',
            dica: 'Pelo menos 8 caracteres.',
            maxlength: 72,
            enterkeyhint: 'next'
          })}
          ${campo({
            id: 'cadastro-confirmacao',
            nome: 'confirmacao',
            rotulo: 'Repita a senha',
            tipo: 'password',
            autocomplete: 'new-password',
            maxlength: 72,
            enterkeyhint: 'go'
          })}
          ${caixaMostrarSenha()}
          <p class="nota nota--aviso" data-aviso-tipo>
            Uma conta é só de organizador ou só de MC. Para ter os dois, use outro e-mail.
          </p>
          <div class="formulario__erro" data-erro-geral role="alert" hidden></div>
          <button class="botao botao--principal botao--bloco" type="submit" data-acao="enviar">
            Criar conta
          </button>
        </form>
      `,
      links: '<a href="#/entrar">Já tenho conta</a>'
    });
  },
  montar(container) {
    ligarOAuth(container);

    const form = container.querySelector('[data-form="cadastro"]');
    if (!form) return;

    const botao = form.querySelector('[data-acao="enviar"]');
    const rotuloNome = form.querySelector('label[for="cadastro-nome"]');
    ligarEscolhaTipoConta(form, { rotuloNome });
    ligarMostrarSenha(form);

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      limparErroGeral(form);
      limparErros(form);

      const dados = valores(form);
      const erros = validarCadastro(dados);
      if (temErros(erros)) {
        aplicarErros(form, erros);
        return;
      }

      definirCarregando(botao, true, 'Criando…');

      try {
        const resultado = await cadastrar({
          nome: dados.nome,
          email: dados.email,
          senha: dados.senha,
          batalha: dados.batalha,
          tipoConta: dados.tipo_conta
        });
        const tipo = tipoContaValido(dados.tipo_conta);

        if (!resultado.session) {
          toast(
            tipo === 'mc'
              ? 'Conta de MC criada. Entre com seu e-mail e senha.'
              : 'Conta criada. Entre com seu e-mail e senha.',
            'sucesso'
          );
          navegar('/entrar');
          return;
        }

        try {
          await carregarEstado({ forcar: true });
        } catch (erro) {
          console.error('[ValeRANK] Conta criada, mas o estado não carregou.', erro);
        }

        toast(
          tipo === 'mc'
            ? 'Conta de MC criada. Agora aguarde a aprovação.'
            : 'Conta criada. Agora aguarde a liberação.',
          'sucesso'
        );
        navegar('/aguardando');
      } catch (erro) {
        console.error('[ValeRANK] Falha ao criar a conta.', erro);
        const mensagem = mensagemErroAuth(erro);
        if (erro?.code === 'user_already_exists' || erro?.code === 'email_exists') {
          mostrarErroGeral(form, 'Já existe uma conta com este e-mail. Tente entrar ou fale com o administrador.');
        } else {
          mostrarErroGeral(form, mensagem);
        }
        definirCarregando(botao, false);
      }
    });
  }
};
