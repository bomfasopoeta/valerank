export function escaparHtml(valor) {
  return String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const ICONES = {
  erro: '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>',
  sucesso: '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  info: '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>'
};

export function toast(mensagem, tipo = 'info') {
  const regiao = document.querySelector('#toasts');
  if (!regiao) return;

  const item = document.createElement('div');
  item.className = `toast toast--${tipo}`;
  item.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');

  const icone = document.createElement('span');
  icone.className = 'toast__icone';
  icone.setAttribute('aria-hidden', 'true');
  icone.innerHTML = ICONES[tipo] || ICONES.info;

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
