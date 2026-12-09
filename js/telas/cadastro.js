import { cadastrar } from '../auth.js';
import { carregarEstado } from '../estado.js';
import { mensagemErroAuth, temErros, validarCadastro } from '../core/validacao-auth.js';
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

const TIPOS_CONTA = [
  {
    valor: 'organizador',
    titulo: 'Organizador',
    texto: 'Para criar batalhas e registrar edições. Aguarda a aprovação do administrador.'
  },
  {
    valor: 'mc',
    titulo: 'MC',
    texto: 'Para acompanhar seus títulos e reivindicar seu nome. Aguarda a aprovação.'
  },
  {
    valor: 'publico',
    titulo: 'Público',
    texto: 'Para acompanhar rankings e batalhas, sem organizar nem reivindicar nome. Entra direto.'
  }
];

function escolhaTipo(tipoInicial) {
  return `
    <fieldset class="escolha-conta" data-escolha-conta>
      <legend class="campo__rotulo">Tipo de conta</legend>
      ${TIPOS_CONTA.map((tipo) => `
        <label class="escolha-conta__opcao${tipo.valor === tipoInicial ? ' escolha-conta__opcao--ativa' : ''}">
          <input
            type="radio"
            name="tipo_conta"
            value="${tipo.valor}"
            ${tipo.valor === tipoInicial ? 'checked' : ''}
          >
          <span class="escolha-conta__texto">
            <strong>${tipo.titulo}</strong>
            <small>${tipo.texto}</small>
          </span>
        </label>
      `).join('')}
    </fieldset>
    <p class="campo__erro" data-erro="tipo_conta" hidden></p>
  `;
}

function tipoValido(valor) {
  return TIPOS_CONTA.some((tipo) => tipo.valor === valor) ? valor : 'organizador';
}

export const telaCadastro = {
  titulo: 'Criar conta — ValeRANK',
  render({ query } = {}) {
    const tipoInicial = tipoValido(query?.get?.('tipo'));
    const ehMc = tipoInicial === 'mc';

    return layoutAuth({
      selo: 'Conta',
      titulo: 'Criar conta',
      texto: 'Escolha o tipo de conta. Organizador e MC aguardam a aprovação do administrador; a conta pública entra direto.',
      conteudo: `
        <form class="formulario" novalidate data-form="cadastro">
          ${escolhaTipo(tipoInicial)}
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
            Uma conta é só de organizador, MC ou público. Para ter mais de um tipo, use outro e-mail.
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
    const form = container.querySelector('[data-form="cadastro"]');
    if (!form) return;

    const botao = form.querySelector('[data-acao="enviar"]');
    const campoBatalha = form.querySelector('[data-campo-batalha]');
    const inputBatalha = form.elements.namedItem('batalha');
    const rotuloNome = form.querySelector('label[for="cadastro-nome"]');
    const opcoes = [...form.querySelectorAll('[data-escolha-conta] .escolha-conta__opcao')];

    function tipoAtual() {
      return tipoValido(form.elements.namedItem('tipo_conta')?.value);
    }

    function atualizarTipo() {
      const tipo = tipoAtual();
      const ehOrganizador = tipo === 'organizador';

      if (campoBatalha) campoBatalha.hidden = !ehOrganizador;

      if (inputBatalha instanceof HTMLElement) {
        inputBatalha.required = ehOrganizador;
        if (!ehOrganizador) inputBatalha.value = '';
      }

      if (rotuloNome) rotuloNome.textContent = tipo === 'mc' ? 'Nome de MC' : 'Seu nome';

      for (const opcao of opcoes) {
        const radio = opcao.querySelector('input[type="radio"]');
        opcao.classList.toggle('escolha-conta__opcao--ativa', Boolean(radio?.checked));
      }
    }

    form.querySelectorAll('input[name="tipo_conta"]').forEach((radio) => {
      radio.addEventListener('change', atualizarTipo);
    });
    atualizarTipo();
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
        const tipo = tipoValido(dados.tipo_conta);

        if (!resultado.session) {
          toast(
            tipo === 'mc'
              ? 'Conta de MC criada. Entre com seu e-mail e senha.'
              : tipo === 'publico'
                ? 'Conta pública criada. Entre com seu e-mail e senha.'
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

        if (tipo === 'publico') {
          toast('Conta pública criada. Você já pode entrar.', 'sucesso');
          navegar('/conta');
          return;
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
