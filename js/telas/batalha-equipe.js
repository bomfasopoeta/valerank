import { mensagemErroAuth, normalizarEmail, validarEmail } from '../core/validacao-auth.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
import { obterEstado } from '../estado.js';
import { recarregarRota } from '../router.js';
import { supabase } from '../supabase.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import { definirCarregando } from '../ui/formulario.js';
import { renderizarEquipe } from './batalha-equipe-html.js';

function telaErro(erro, id) {
  return `
    <div class="secao equipe">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível abrir a equipe</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <a class="botao botao--fantasma" href="#/batalhas/${escaparHtml(id)}">Voltar à batalha</a>
        </div>
      </div>
    </div>
  `;
}

function limparErroEmail(form) {
  const alvo = form.querySelector('[data-erro="email"]');
  if (alvo) {
    alvo.textContent = '';
    alvo.hidden = true;
  }
  form.elements.namedItem('email')?.removeAttribute('aria-invalid');
}

function mostrarErroEmail(form, mensagem) {
  const alvo = form.querySelector('[data-erro="email"]');
  if (alvo) {
    alvo.textContent = mensagem;
    alvo.hidden = false;
  }
  const input = form.elements.namedItem('email');
  input?.setAttribute('aria-invalid', 'true');
  input?.focus();
}

export const telaBatalhaEquipe = {
  titulo: 'Equipe — ValeRANK',
  async render({ params }) {
    const resultado = await carregarBatalhaComStatus(params.id);
    if (resultado.erro) return telaErro(resultado.erro, params.id);

    const { data, error } = await supabase.rpc('equipe_batalha', {
      p_batalha_id: params.id
    });
    if (error) return telaErro(error, params.id);

    const { perfil } = obterEstado();
    const podeGerenciar = perfil?.papel === 'admin'
      || perfil?.id === resultado.batalha.responsavel_id;

    return renderizarEquipe({
      batalha: resultado.batalha,
      equipe: data ?? [],
      podeGerenciar
    });
  },
  montar(container, { params }) {
    const form = container.querySelector('[data-form-equipe]');
    form?.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      limparErroEmail(form);

      const email = normalizarEmail(form.elements.namedItem('email')?.value);
      const erroEmail = validarEmail(email);
      if (erroEmail) {
        mostrarErroEmail(form, erroEmail);
        return;
      }

      const botao = form.querySelector('[data-acao="adicionar"]');
      definirCarregando(botao, true, 'Adicionando…');
      try {
        const { error } = await supabase.rpc('adicionar_coorganizador', {
          p_batalha_id: params.id,
          p_email: email
        });
        if (error) throw error;
        toast('Co-organizador adicionado.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao adicionar co-organizador.', erro);
        const mensagem = mensagemErroAuth(erro);
        mostrarErroEmail(form, mensagem);
        toast(mensagem, 'erro');
        definirCarregando(botao, false);
      }
    });

    container.querySelectorAll('[data-acao="remover"]').forEach((botao) => {
      botao.addEventListener('click', async () => {
        const ok = await confirmar({
          titulo: 'Remover da equipe?',
          texto: `${botao.dataset.nome} deixa de editar esta batalha. A conta continua existindo.`,
          rotuloConfirmar: 'Remover',
          perigoso: true
        });
        if (!ok) return;

        definirCarregando(botao, true, 'Removendo…');
        try {
          const { error } = await supabase.rpc('remover_coorganizador', {
            p_batalha_id: params.id,
            p_usuario_id: botao.dataset.id
          });
          if (error) throw error;
          toast('Co-organizador removido.', 'sucesso');
          await recarregarRota();
        } catch (erro) {
          console.error('[ValeRANK] Falha ao remover co-organizador.', erro);
          toast(mensagemErroAuth(erro), 'erro');
          definirCarregando(botao, false);
        }
      });
    });

    container.querySelectorAll('[data-acao="transferir"]').forEach((botao) => {
      botao.addEventListener('click', async () => {
        const ok = await confirmar({
          titulo: 'Transferir a responsabilidade?',
          texto: `${botao.dataset.nome} passa a responder pela batalha e a pessoa responsável atual vira co-organizadora.`,
          rotuloConfirmar: 'Transferir'
        });
        if (!ok) return;

        definirCarregando(botao, true, 'Transferindo…');
        try {
          const { error } = await supabase.rpc('transferir_responsavel', {
            p_batalha_id: params.id,
            p_novo_usuario_id: botao.dataset.id
          });
          if (error) throw error;
          toast('Responsabilidade transferida.', 'sucesso');
          await recarregarRota();
        } catch (erro) {
          console.error('[ValeRANK] Falha ao transferir a responsabilidade.', erro);
          toast(mensagemErroAuth(erro), 'erro');
          definirCarregando(botao, false);
        }
      });
    });
  }
};
