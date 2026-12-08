import { escaparHtml } from './componentes.js';

export function campo({
  id,
  nome = id,
  rotulo,
  tipo = 'text',
  autocomplete,
  inputmode,
  placeholder,
  dica,
  valor = '',
  maxlength,
  minlength,
  enterkeyhint,
  required = true
}) {
  const idErro = `${id}-erro`;
  const idDica = `${id}-dica`;
  const descrito = [dica ? idDica : null, idErro].filter(Boolean).join(' ');
  const ehSenha = tipo === 'password';

  return `
    <div class="campo">
      <label class="campo__rotulo" for="${escaparHtml(id)}">${escaparHtml(rotulo)}</label>
      <input
        class="campo__controle"
        id="${escaparHtml(id)}"
        name="${escaparHtml(nome)}"
        type="${escaparHtml(tipo)}"
        value="${escaparHtml(valor)}"
        ${autocomplete ? `autocomplete="${escaparHtml(autocomplete)}"` : ''}
        ${inputmode ? `inputmode="${escaparHtml(inputmode)}"` : ''}
        ${placeholder ? `placeholder="${escaparHtml(placeholder)}"` : ''}
        ${enterkeyhint ? `enterkeyhint="${escaparHtml(enterkeyhint)}"` : ''}
        ${Number.isInteger(maxlength) ? `maxlength="${maxlength}"` : ''}
        ${Number.isInteger(minlength) ? `minlength="${minlength}"` : ''}
        ${ehSenha ? 'data-senha="true"' : ''}
        ${required ? 'required' : ''}
        aria-describedby="${escaparHtml(descrito)}"
      >
      ${dica ? `<p class="campo__dica" id="${escaparHtml(idDica)}">${escaparHtml(dica)}</p>` : ''}
      <p class="campo__erro" id="${escaparHtml(idErro)}" data-erro="${escaparHtml(nome)}" hidden></p>
    </div>
  `;
}

export function caixaMostrarSenha() {
  return `
    <label class="campo__check">
      <input type="checkbox" data-acao="mostrar-senha">
      <span>Mostrar senhas</span>
    </label>
  `;
}

export function ligarMostrarSenha(form) {
  const caixa = form.querySelector('[data-acao="mostrar-senha"]');
  if (!caixa) return;

  const senhas = [...form.querySelectorAll('[data-senha]')];
  caixa.addEventListener('change', () => {
    for (const input of senhas) {
      input.type = caixa.checked ? 'text' : 'password';
    }
  });
}

export function valores(form) {
  return Object.fromEntries(new FormData(form).entries());
}

export function limparErros(form) {
  form.querySelectorAll('[data-erro]').forEach((alvo) => {
    alvo.textContent = '';
    alvo.hidden = true;
  });

  form.querySelectorAll('[aria-invalid="true"]').forEach((controle) => {
    controle.removeAttribute('aria-invalid');
  });
}

export function aplicarErros(form, erros = {}) {
  limparErros(form);
  let primeiro = null;

  for (const nome of Object.keys(erros)) {
    const alvo = [...form.querySelectorAll('[data-erro]')]
      .find((elemento) => elemento.dataset.erro === nome);
    if (!alvo) continue;

    alvo.textContent = erros[nome];
    alvo.hidden = false;

    const controle = form.elements.namedItem(nome);
    if (controle instanceof HTMLElement) {
      controle.setAttribute('aria-invalid', 'true');
      if (!primeiro) primeiro = controle;
    }
  }

  primeiro?.focus();
  return primeiro;
}

export function mostrarErroGeral(form, mensagem) {
  const alvo = form.querySelector('[data-erro-geral]');
  if (!alvo) return;
  alvo.textContent = mensagem;
  alvo.hidden = false;
}

export function limparErroGeral(form) {
  const alvo = form.querySelector('[data-erro-geral]');
  if (!alvo) return;
  alvo.textContent = '';
  alvo.hidden = true;
}

export function definirCarregando(botao, ativo, texto = 'Aguarde…') {
  if (!botao) return;

  if (ativo) {
    if (!botao.dataset.textoOriginal) botao.dataset.textoOriginal = botao.textContent;
    botao.textContent = texto;
    botao.disabled = true;
    botao.setAttribute('aria-busy', 'true');
    return;
  }

  botao.textContent = botao.dataset.textoOriginal || botao.textContent;
  delete botao.dataset.textoOriginal;
  botao.disabled = false;
  botao.removeAttribute('aria-busy');
}
