const rotas = [];
let renderizarAtual = null;
let containerAtual = null;
let telaNaoEncontrada = null;
let verificarAcesso = null;

export function registrarRota(padrao, tela, opcoes = {}) {
  rotas.push({ padrao, tela, acesso: opcoes.acesso || 'publico' });
}

export function navegar(caminho) {
  const normalizado = caminho.startsWith('/') ? caminho : `/${caminho}`;
  const alvo = `#${normalizado}`;
  if (window.location.hash === alvo) {
    if (renderizarAtual) renderizarAtual();
    return;
  }
  window.location.hash = normalizado;
}

function analisarHash() {
  const bruto = window.location.hash.replace(/^#/, '') || '/';
  const [caminhoBruto, consultaBruta = ''] = bruto.split('?');
  const caminho = caminhoBruto.startsWith('/') ? caminhoBruto : `/${caminhoBruto}`;
  return {
    caminho,
    query: new URLSearchParams(consultaBruta)
  };
}

export function casarRota(padrao, caminho) {
  const partesPadrao = padrao.split('/').filter(Boolean);
  const partesCaminho = caminho.split('/').filter(Boolean);
  if (partesPadrao.length !== partesCaminho.length) return null;

  const params = {};
  for (let i = 0; i < partesPadrao.length; i += 1) {
    const partePadrao = partesPadrao[i];
    const parteCaminho = partesCaminho[i];
    if (partePadrao.startsWith(':')) {
      params[partePadrao.slice(1)] = decodeURIComponent(parteCaminho);
    } else if (partePadrao !== parteCaminho) {
      return null;
    }
  }
  return params;
}

function encontrarRota(caminho) {
  for (const rota of rotas) {
    const params = casarRota(rota.padrao, caminho);
    if (params) return { rota, params };
  }
  return null;
}

async function renderizar() {
  if (!containerAtual) return;
  const { caminho, query } = analisarHash();
  const encontrada = encontrarRota(caminho);
  const tela = encontrada?.rota.tela ?? telaNaoEncontrada;
  const params = encontrada?.params ?? {};

  try {
    if (encontrada?.rota.acesso && encontrada.rota.acesso !== 'publico' && verificarAcesso) {
      const consulta = query.toString();
      const caminhoCompleto = consulta ? `${caminho}?${consulta}` : caminho;
      const destino = await verificarAcesso(encontrada.rota.acesso, {
        caminho: caminhoCompleto,
        params,
        query
      });

      if (destino && destino !== caminhoCompleto) {
        navegar(destino);
        return;
      }
    }

    const html = await tela.render({ params, query, caminho });
    containerAtual.innerHTML = html;
    tela.montar?.(containerAtual, { params, query, caminho });
    document.title = typeof tela.titulo === 'function'
      ? tela.titulo({ params, query, caminho })
      : (tela.titulo || 'ValeRANK');
    window.scrollTo({ top: 0, behavior: 'auto' });
    containerAtual.focus({ preventScroll: true });
  } catch (erro) {
    console.error('[ValeRANK] Falha ao renderizar a tela.', erro);
    containerAtual.innerHTML = `
      <div class="secao">
        <div class="secao__interno">
          <div class="estado estado--erro" role="alert">
            <p class="estado__titulo">Não foi possível abrir esta tela</p>
            <p class="estado__texto">Tente recarregar a página. Se o problema continuar, fale com o organizador.</p>
            <button class="botao botao--fantasma" type="button" data-acao="recarregar">Tentar de novo</button>
          </div>
        </div>
      </div>
    `;
    containerAtual.querySelector('[data-acao="recarregar"]')?.addEventListener('click', () => {
      window.location.reload();
    });
  }
}

export function iniciarRouter({ container, aoNaoEncontrar, verificarAcesso: verificador }) {
  containerAtual = container;
  telaNaoEncontrada = aoNaoEncontrar;
  verificarAcesso = verificador ?? null;
  renderizarAtual = renderizar;
  window.addEventListener('hashchange', renderizar);
  renderizar();
}

export function recarregarRota() {
  if (renderizarAtual) return renderizarAtual();
  return Promise.resolve();
}
