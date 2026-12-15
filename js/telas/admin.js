import { normalizarBusca } from '../core/formato.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { recarregarRota } from '../router.js';
import { supabase } from '../supabase.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import { definirCarregando } from '../ui/formulario.js';
import { ligarBackup } from './admin-backup.js';
import { renderizarPainelTransferencia } from './admin-batalha-html.js';
import { renderizarAdmin } from './admin-html.js';

const ACOES = {
  aprovar: {
    rpc: 'aprovar_organizador',
    sucesso: 'Conta liberada como organizadora.',
    carregando: 'Liberando…'
  },
  liberar: {
    rpc: 'aprovar_organizador',
    sucesso: 'Conta liberada como organizadora.',
    carregando: 'Liberando…'
  },
  recusar: {
    rpc: 'recusar_organizador',
    sucesso: 'Conta recusada.',
    carregando: 'Recusando…'
  },
  revogar: {
    rpc: 'revogar_organizador',
    sucesso: 'Acesso de organizador revogado.',
    carregando: 'Revogando…'
  },
  'aprovar-mc': {
    rpc: 'aprovar_conta_mc',
    sucesso: 'Conta de MC aprovada.',
    carregando: 'Aprovando…'
  },
  'recusar-mc': {
    rpc: 'recusar_conta_mc',
    sucesso: 'Conta de MC recusada.',
    carregando: 'Recusando…'
  },
  'revogar-mc': {
    rpc: 'revogar_conta_mc',
    sucesso: 'Conta de MC suspensa.',
    carregando: 'Suspendendo…'
  }
};

const ACOES_BATALHA = {
  desativar: {
    rpc: 'desativar_batalha',
    sucesso: 'Batalha desativada.',
    carregando: 'Desativando…',
    titulo: 'Desativar a batalha?',
    texto: 'Ela deixa de aparecer no site público, mas os dados continuam salvos. Você pode reativar depois.',
    rotulo: 'Desativar',
    perigoso: true
  },
  reativar: {
    rpc: 'reativar_batalha',
    sucesso: 'Batalha reativada.',
    carregando: 'Reativando…',
    titulo: 'Reativar a batalha?',
    texto: 'Ela volta a aparecer no site público se não estiver excluída.',
    rotulo: 'Reativar'
  },
  restaurar: {
    rpc: 'restaurar_batalha',
    sucesso: 'Batalha restaurada.',
    carregando: 'Restaurando…',
    titulo: 'Restaurar a batalha?',
    texto: 'Ela volta a aparecer no painel do responsável e no site se estiver ativa.',
    rotulo: 'Restaurar'
  }
};

function telaErro(erro) {
  return `
    <div class="secao admin">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível carregar o painel</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <button class="botao botao--fantasma" type="button" data-acao="recarregar">
            Tentar de novo
          </button>
        </div>
      </div>
    </div>
  `;
}

async function executarAcao(botao, tipo) {
  if (botao.dataset.executando === 'true') return;

  const chave = tipo.replace(/-([a-z])/g, (_marca, letra) => letra.toUpperCase());
  const id = botao.dataset[chave];
  const nome = botao.dataset.nome || 'esta conta';
  const acao = ACOES[tipo];
  if (!id || !acao) return;

  botao.dataset.executando = 'true';

  if (tipo === 'liberar') {
    const ok = await confirmar({
      titulo: 'Liberar organizador?',
      texto: `A conta de ${nome} volta a poder organizar batalhas.`,
      rotuloConfirmar: 'Liberar'
    });
    if (!ok) {
      delete botao.dataset.executando;
      return;
    }
  }

  if (tipo === 'recusar') {
    const ok = await confirmar({
      titulo: 'Recusar conta?',
      texto: `A conta de ${nome} deixa de aparecer nos pendentes e não poderá organizar batalhas. Você pode liberá-la depois na aba Usuários.`,
      rotuloConfirmar: 'Recusar',
      perigoso: true
    });
    if (!ok) {
      delete botao.dataset.executando;
      return;
    }
  }

  if (tipo === 'revogar') {
    const ok = await confirmar({
      titulo: 'Revogar organizador?',
      texto: `A conta de ${nome} volta a ser pública e perde o acesso de organizar. As batalhas e os dados continuam salvos. Você pode liberar de novo na aba Usuários.`,
      rotuloConfirmar: 'Revogar',
      perigoso: true
    });
    if (!ok) {
      delete botao.dataset.executando;
      return;
    }
  }

  if (tipo === 'aprovar-mc') {
    const ok = await confirmar({
      titulo: 'Aprovar conta de MC?',
      texto: `A conta de ${nome} poderá usar o perfil de MC e enviar pedidos de vínculo com nomes já registrados.`,
      rotuloConfirmar: 'Aprovar'
    });
    if (!ok) {
      delete botao.dataset.executando;
      return;
    }
  }

  if (tipo === 'recusar-mc') {
    const ok = await confirmar({
      titulo: 'Recusar conta de MC?',
      texto: `A conta de ${nome} não poderá usar o perfil de MC. Você pode aprovar de novo pela aba MCs.`,
      rotuloConfirmar: 'Recusar',
      perigoso: true
    });
    if (!ok) {
      delete botao.dataset.executando;
      return;
    }
  }

  if (tipo === 'revogar-mc') {
    const ok = await confirmar({
      titulo: 'Suspender conta de MC?',
      texto: `A conta de ${nome} perde o acesso ao perfil de MC. Os vínculos com nomes continuam salvos, e você pode aprovar de novo pela aba MCs.`,
      rotuloConfirmar: 'Suspender',
      perigoso: true
    });
    if (!ok) {
      delete botao.dataset.executando;
      return;
    }
  }

  definirCarregando(botao, true, acao.carregando);

  try {
    const { error } = await supabase.rpc(acao.rpc, { p_usuario_id: id });
    if (error) throw error;
    toast(acao.sucesso, 'sucesso');
    await recarregarRota();
  } catch (erro) {
    console.error(`[ValeRANK] Falha ao executar ${tipo}.`, erro);
    toast(mensagemErroAuth(erro), 'erro');
    delete botao.dataset.executando;
    definirCarregando(botao, false);
  }
}

async function executarAcaoBatalha(botao, tipo) {
  if (botao.dataset.executando === 'true') return;

  const id = botao.dataset[`batalha${tipo.charAt(0).toUpperCase()}${tipo.slice(1)}`];
  const acao = ACOES_BATALHA[tipo];
  if (!id || !acao) return;

  const ok = await confirmar({
    titulo: acao.titulo,
    texto: acao.texto,
    rotuloConfirmar: acao.rotulo,
    perigoso: Boolean(acao.perigoso)
  });
  if (!ok) return;

  botao.dataset.executando = 'true';
  definirCarregando(botao, true, acao.carregando);

  try {
    const { error } = await supabase.rpc(acao.rpc, { p_batalha_id: id });
    if (error) throw error;
    toast(acao.sucesso, 'sucesso');
    await recarregarRota();
  } catch (erro) {
    console.error(`[ValeRANK] Falha ao executar ${tipo} na batalha.`, erro);
    toast(mensagemErroAuth(erro), 'erro');
    delete botao.dataset.executando;
    definirCarregando(botao, false);
  }
}

async function abrirTransferencia(container, botao) {
  const id = botao.dataset.batalhaTransferir;
  const painel = container.querySelector(`[data-painel-transferir="${id}"]`);
  if (!id || !painel) return;

  if (!painel.hidden) {
    painel.hidden = true;
    painel.innerHTML = '';
    return;
  }

  painel.hidden = false;
  painel.innerHTML = '<p class="admin-batalha__transferir-texto">Carregando equipe…</p>';

  try {
    const { data, error } = await supabase.rpc('equipe_batalha', { p_batalha_id: id });
    if (error) throw error;
    painel.innerHTML = renderizarPainelTransferencia(id, data ?? []);
  } catch (erro) {
    console.error('[ValeRANK] Falha ao carregar a equipe da batalha.', erro);
    painel.innerHTML = `<p class="admin-batalha__transferir-texto">${escaparHtml(mensagemErroAuth(erro))}</p>`;
  }
}

async function confirmarTransferencia(container, botao) {
  const id = botao.dataset.confirmarTransferir;
  const painel = container.querySelector(`[data-painel-transferir="${id}"]`);
  const select = painel?.querySelector('[data-novo-responsavel]');
  const novoId = select?.value;
  const nome = select?.selectedOptions?.[0]?.textContent?.trim() || 'esta conta';

  if (!id || !novoId) return;

  const ok = await confirmar({
    titulo: 'Transferir a responsabilidade?',
    texto: `${nome} passa a responder pela batalha. A pessoa responsável atual vira co-organizadora.`,
    rotuloConfirmar: 'Transferir'
  });
  if (!ok) return;

  definirCarregando(botao, true, 'Transferindo…');
  try {
    const { error } = await supabase.rpc('transferir_responsavel', {
      p_batalha_id: id,
      p_novo_usuario_id: novoId
    });
    if (error) throw error;
    toast('Responsabilidade transferida.', 'sucesso');
    await recarregarRota();
  } catch (erro) {
    console.error('[ValeRANK] Falha ao transferir a responsabilidade.', erro);
    toast(mensagemErroAuth(erro), 'erro');
    definirCarregando(botao, false);
  }
}

function ligarAcoes(container) {
  for (const tipo of Object.keys(ACOES)) {
    container.querySelectorAll(`[data-${tipo}]`).forEach((botao) => {
      botao.addEventListener('click', () => executarAcao(botao, tipo));
    });
  }
}

export function ligarAcoesBatalhas(container) {
  for (const tipo of Object.keys(ACOES_BATALHA)) {
    const atributo = `data-batalha-${tipo}`;
    container.querySelectorAll(`[${atributo}]`).forEach((botao) => {
      botao.addEventListener('click', () => executarAcaoBatalha(botao, tipo));
    });
  }

  // Delegação: o painel de transferência é criado depois, com botões próprios.
  container.addEventListener('click', (evento) => {
    const alvo = evento.target;

    const abrir = alvo?.closest?.('[data-batalha-transferir]');
    if (abrir) {
      abrirTransferencia(container, abrir);
      return;
    }

    const confirmar = alvo?.closest?.('[data-confirmar-transferir]');
    if (confirmar) {
      confirmarTransferencia(container, confirmar);
      return;
    }

    const cancelar = alvo?.closest?.('[data-cancelar-transferir]');
    if (cancelar) {
      const id = cancelar.dataset.cancelarTransferir;
      const painel = container.querySelector(`[data-painel-transferir="${id}"]`);
      if (painel) {
        painel.hidden = true;
        painel.innerHTML = '';
      }
    }
  });
}

export function ligarBusca(container) {
  const input = container.querySelector('[data-busca-usuarios]');
  const lista = container.querySelector('[data-lista-usuarios]');
  if (!input || !lista) return;

  const cartoes = [...lista.querySelectorAll('[data-busca]')];
  const vazio = container.querySelector('[data-vazio-usuarios]');

  input.addEventListener('input', () => {
    const termo = normalizarBusca(input.value);
    let visiveis = 0;

    for (const cartao of cartoes) {
      const combina = !termo || cartao.dataset.busca.includes(termo);
      cartao.hidden = !combina;
      if (combina) visiveis += 1;
    }

    if (vazio) vazio.hidden = visiveis > 0;
  });
}

export function ligarBuscaBatalhas(container) {
  const input = container.querySelector('[data-busca-batalhas]');
  const lista = container.querySelector('[data-lista-batalhas]');
  if (!input || !lista) return;

  const cartoes = [...lista.querySelectorAll('[data-busca]')];
  const vazio = container.querySelector('[data-vazio-batalhas]');

  input.addEventListener('input', () => {
    const termo = normalizarBusca(input.value);
    let visiveis = 0;

    for (const cartao of cartoes) {
      const combina = !termo || cartao.dataset.busca.includes(termo);
      cartao.hidden = !combina;
      if (combina) visiveis += 1;
    }

    if (vazio) vazio.hidden = visiveis > 0;
  });
}

export const telaAdmin = {
  titulo: 'Painel do administrador — ValeRANK',
  async render({ query }) {
    const abaBruta = query.get('aba');
    const aba = ['usuarios', 'batalhas', 'mcs', 'backup'].includes(abaBruta)
      ? abaBruta
      : 'pendentes';

    const [perfisResp, batalhasResp] = await Promise.all([
      supabase
        .from('perfis')
        .select('id, nome, email, batalha_pretendida, papel, tipo_conta, criado_em')
        .order('criado_em', { ascending: true }),
      supabase
        .from('batalhas')
        .select('id, nome, cidade, dia_semana, ativa, excluida_em, responsavel_id, foto_path, criado_em')
        .order('criado_em', { ascending: false })
    ]);

    if (perfisResp.error) return telaErro(perfisResp.error);
    if (batalhasResp.error) return telaErro(batalhasResp.error);

    return renderizarAdmin({
      perfis: perfisResp.data ?? [],
      batalhas: batalhasResp.data ?? [],
      aba
    });
  },
  montar(container) {
    container.querySelector('[data-acao="recarregar"]')?.addEventListener('click', () => {
      recarregarRota();
    });

    ligarBusca(container);
    ligarBuscaBatalhas(container);
    ligarAcoes(container);
    ligarAcoesBatalhas(container);
    ligarBackup(container);
  }
};
