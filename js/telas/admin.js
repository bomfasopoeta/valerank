import { normalizarBusca } from '../core/formato.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { recarregarRota } from '../router.js';
import { supabase } from '../supabase.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import { definirCarregando } from '../ui/formulario.js';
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
  }
};

function telaErro(erro) {
  return `
    <div class="secao admin">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível carregar as contas</p>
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

  const id = botao.dataset[tipo];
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

function ligarAcoes(container) {
  for (const tipo of Object.keys(ACOES)) {
    container.querySelectorAll(`[data-${tipo}]`).forEach((botao) => {
      botao.addEventListener('click', () => executarAcao(botao, tipo));
    });
  }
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

export const telaAdmin = {
  titulo: 'Painel do administrador — ValeRANK',
  async render({ query }) {
    const aba = query.get('aba') === 'usuarios' ? 'usuarios' : 'pendentes';

    const { data, error } = await supabase
      .from('perfis')
      .select('id, nome, email, batalha_pretendida, papel, criado_em')
      .order('criado_em', { ascending: true });

    if (error) return telaErro(error);

    return renderizarAdmin({ perfis: data ?? [], aba });
  },
  montar(container) {
    container.querySelector('[data-acao="recarregar"]')?.addEventListener('click', () => {
      recarregarRota();
    });

    ligarBusca(container);
    ligarAcoes(container);
  }
};
