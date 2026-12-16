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
  }
];

export function tipoContaValido(valor) {
  return TIPOS_CONTA.some((tipo) => tipo.valor === valor) ? valor : 'organizador';
}

export function escolhaTipoConta(tipoInicial = 'organizador') {
  const selecionado = TIPOS_CONTA.some((tipo) => tipo.valor === tipoInicial) ? tipoInicial : null;

  return `
    <fieldset class="escolha-conta" data-escolha-conta>
      <legend class="campo__rotulo">Tipo de conta</legend>
      ${TIPOS_CONTA.map((tipo) => {
        const ativo = tipo.valor === selecionado;
        return `
          <label class="escolha-conta__opcao${ativo ? ' escolha-conta__opcao--ativa' : ''}">
            <input
              type="radio"
              name="tipo_conta"
              value="${tipo.valor}"
              ${ativo ? 'checked' : ''}
            >
            <span class="escolha-conta__texto">
              <strong>${tipo.titulo}</strong>
              <small>${tipo.texto}</small>
            </span>
          </label>
        `;
      }).join('')}
    </fieldset>
    <p class="campo__erro" data-erro="tipo_conta" hidden></p>
  `;
}

export function ligarEscolhaTipoConta(form, { rotuloNome = null } = {}) {
  const campoBatalha = form.querySelector('[data-campo-batalha]');
  const inputBatalha = form.elements.namedItem('batalha');
  const opcoes = [...form.querySelectorAll('[data-escolha-conta] .escolha-conta__opcao')];

  function tipoAtual() {
    return form.elements.namedItem('tipo_conta')?.value || '';
  }

  function atualizar() {
    const tipo = tipoAtual();
    const ehOrganizador = tipo === 'organizador';

    if (campoBatalha) campoBatalha.hidden = !ehOrganizador;

    if (inputBatalha instanceof HTMLElement) {
      inputBatalha.required = ehOrganizador;
      if (!ehOrganizador) inputBatalha.value = '';
    }

    if (rotuloNome) {
      rotuloNome.textContent = tipo === 'mc' ? 'Nome de MC' : 'Seu nome';
    }

    for (const opcao of opcoes) {
      const radio = opcao.querySelector('input[type="radio"]');
      opcao.classList.toggle('escolha-conta__opcao--ativa', Boolean(radio?.checked));
    }
  }

  form.querySelectorAll('input[name="tipo_conta"]').forEach((radio) => {
    radio.addEventListener('change', atualizar);
  });
  atualizar();

  return { obterTipo: tipoAtual, atualizar };
}
