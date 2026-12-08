import { escaparHtml } from './componentes.js';

export function confirmar({
  titulo,
  texto,
  rotuloConfirmar = 'Confirmar',
  rotuloCancelar = 'Cancelar',
  perigoso = false
}) {
  return new Promise((resolve) => {
    const dialogo = document.createElement('dialog');
    dialogo.className = 'dialogo';
    dialogo.innerHTML = `
      <div class="dialogo__caixa">
        <h2 class="dialogo__titulo">${escaparHtml(titulo)}</h2>
        <p class="dialogo__texto">${escaparHtml(texto)}</p>
        <div class="dialogo__acoes">
          <button class="botao botao--fantasma botao--pequeno" type="button" data-dialogo="cancelar">
            ${escaparHtml(rotuloCancelar)}
          </button>
          <button class="botao ${perigoso ? 'botao--perigo' : 'botao--principal'} botao--pequeno" type="button" data-dialogo="confirmar">
            ${escaparHtml(rotuloConfirmar)}
          </button>
        </div>
      </div>
    `;

    const fechar = (resultado) => {
      dialogo.close();
      dialogo.remove();
      resolve(resultado);
    };

    dialogo.addEventListener('cancel', (evento) => {
      evento.preventDefault();
      fechar(false);
    });

    dialogo.addEventListener('click', (evento) => {
      if (evento.target === dialogo) fechar(false);
    });

    dialogo.querySelector('[data-dialogo="cancelar"]')?.addEventListener('click', () => fechar(false));
    dialogo.querySelector('[data-dialogo="confirmar"]')?.addEventListener('click', () => fechar(true));

    document.body.append(dialogo);
    dialogo.showModal();
    dialogo.querySelector('[data-dialogo="cancelar"]')?.focus();
  });
}
