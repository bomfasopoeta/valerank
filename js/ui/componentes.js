export function escaparHtml(valor) {
  return String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function toast(mensagem, tipo = 'info') {
  const regiao = document.querySelector('#toasts');
  if (!regiao) return;

  const item = document.createElement('div');
  item.className = `toast toast--${tipo}`;
  item.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');

  const icone = document.createElement('span');
  icone.className = 'toast__icone';
  icone.setAttribute('aria-hidden', 'true');
  icone.textContent = tipo === 'erro' ? '!' : tipo === 'sucesso' ? '✓' : 'i';

  const texto = document.createElement('span');
  texto.textContent = mensagem;

  item.append(icone, texto);
  regiao.append(item);

  window.setTimeout(() => {
    item.style.opacity = '0';
    item.style.transform = 'translateY(6px)';
    window.setTimeout(() => item.remove(), 200);
  }, 4200);
}

export function estadoVazio({ titulo, texto, acao }) {
  return `
    <div class="estado">
      <p class="estado__titulo">${escaparHtml(titulo)}</p>
      <p class="estado__texto">${escaparHtml(texto)}</p>
      ${acao ? `<a class="botao botao--fantasma" href="${escaparHtml(acao.href)}">${escaparHtml(acao.rotulo)}</a>` : ''}
    </div>
  `;
}
