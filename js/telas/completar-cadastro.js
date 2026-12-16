import { completarCadastroSocial } from '../auth.js';
import { carregarEstado, obterEstado } from '../estado.js';
import { caminhoInicial } from '../guards.js';
import { mensagemErroAuth, temErros, validarPerfilSocial } from '../core/validacao-auth.js';
import { navegar } from '../router.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { escolhaTipoConta, ligarEscolhaTipoConta } from '../ui/escolha-conta.js';
import {
  aplicarErros,
  campo,
  definirCarregando,
  limparErroGeral,
  limparErros,
  mostrarErroGeral,
  valores
} from '../ui/formulario.js';
import { layoutAuth } from './auth-layout.js';

export const telaCompletarCadastro = {
  titulo: 'Completar cadastro — ValeRANK',
  render() {
    const { perfil } = obterEstado();
    const nomeSugerido = perfil?.nome && perfil.nome !== 'Conta' ? perfil.nome : '';
    const email = perfil?.email
      ? `<p class="nota tela-auth__conta">Conta: <strong>${escaparHtml(perfil.email)}</strong></p>`
      : '';

    return layoutAuth({
      selo: 'Cadastro social',
      titulo: 'Complete seu cadastro',
      texto: 'Sua conta entrou com login social. Confirme seu nome, escolha o tipo de conta e, se for organizador, informe a batalha. A liberação continua dependendo do administrador.',
      conteudo: `
        ${email}
        <form class="formulario" novalidate data-form="completar-cadastro">
          ${escolhaTipoConta(null)}
          ${campo({
            id: 'completar-nome',
            nome: 'nome',
            rotulo: 'Seu nome',
            autocomplete: 'name',
            valor: nomeSugerido,
            maxlength: 80,
            enterkeyhint: 'next'
          })}
          <div data-campo-batalha hidden>
            ${campo({
              id: 'completar-batalha',
              nome: 'batalha',
              rotulo: 'Batalha que quer registrar',
              dica: 'Nome da batalha que você organiza ou quer registrar.',
              maxlength: 80,
              enterkeyhint: 'next'
            })}
          </div>
          <p class="nota nota--aviso" data-aviso-tipo>
            Uma conta é só de organizador ou só de MC. Para ter os dois, use outro e-mail.
          </p>
          <div class="formulario__erro" data-erro-geral role="alert" hidden></div>
          <button class="botao botao--principal botao--bloco" type="submit" data-acao="enviar">
            Concluir cadastro
          </button>
        </form>
      `
    });
  },
  montar(container) {
    const form = container.querySelector('[data-form="completar-cadastro"]');
    if (!form) return;

    const botao = form.querySelector('[data-acao="enviar"]');
    const rotuloNome = form.querySelector('label[for="completar-nome"]');
    ligarEscolhaTipoConta(form, { rotuloNome });

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      limparErroGeral(form);
      limparErros(form);

      const dados = valores(form);
      const erros = validarPerfilSocial(dados);
      if (temErros(erros)) {
        aplicarErros(form, erros);
        return;
      }

      definirCarregando(botao, true, 'Salvando…');

      try {
        await completarCadastroSocial({
          nome: dados.nome,
          batalha: dados.batalha,
          tipoConta: dados.tipo_conta
        });
        const estado = await carregarEstado({ forcar: true });
        const alvo = caminhoInicial(estado.perfil, Boolean(estado.erroPerfil));
        const ehMc = estado.perfil?.tipo_conta === 'mc' || dados.tipo_conta === 'mc';
        toast(
          ehMc
            ? 'Cadastro completo. Agora aguarde a aprovação.'
            : 'Cadastro completo. Agora aguarde a liberação.',
          'sucesso'
        );
        navegar(alvo);
      } catch (erro) {
        console.error('[ValeRANK] Falha ao completar o cadastro social.', erro);
        mostrarErroGeral(form, mensagemErroAuth(erro));
        definirCarregando(botao, false);
      }
    });
  }
};
