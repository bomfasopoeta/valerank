import { escaparHtml } from '../ui/componentes.js';

export function layoutAuth({ selo, titulo, texto, conteudo = '', links = '' }) {
  return `
    <div class="secao tela-auth">
      <div class="secao__interno">
        <div class="cartao tela-auth__cartao">
          <span class="selo selo--neon tela-auth__selo">${escaparHtml(selo)}</span>
          <h1 class="tela-auth__titulo">${escaparHtml(titulo)}</h1>
          <p class="tela-auth__texto">${escaparHtml(texto)}</p>
          ${conteudo}
          ${links ? `<div class="formulario__links">${links}</div>` : ''}
        </div>
      </div>
    </div>
  `;
}
