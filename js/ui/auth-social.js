import { escaparHtml } from './componentes.js';

const TEXTOS = {
  entrar: {
    google: 'Continuar com Google',
    divisor: 'ou entre com e-mail'
  },
  cadastro: {
    google: 'Cadastrar com Google',
    divisor: 'ou preencha com e-mail'
  }
};

export function blocoSocial({ modo = 'entrar', mensagem = '' } = {}) {
  const textos = TEXTOS[modo] ?? TEXTOS.entrar;
  const erro = String(mensagem ?? '').trim();

  return `
    <div class="auth-social" data-auth-social>
      <div class="auth-social__botoes">
        <button class="botao botao--social" type="button" data-acao="oauth" data-provedor="google">
          ${escaparHtml(textos.google)}
        </button>
      </div>
      <p class="auth-social__erro" data-erro-social role="alert"${erro ? '' : ' hidden'}>${escaparHtml(erro)}</p>
      <p class="auth-social__divisor"><span>${escaparHtml(textos.divisor)}</span></p>
    </div>
  `;
}
