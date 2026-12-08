import { validarNomeTemporada } from '../core/batalhas.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
import { recarregarRota } from '../router.js';
import { supabase } from '../supabase.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import { definirCarregando } from '../ui/formulario.js';
import { renderizarTemporadas } from './batalha-temporadas-html.js';

function telaErro(erro, id) {
  return `
    <div class="secao temporadas">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível abrir as temporadas</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <a class="botao botao--fantasma" href="#/batalhas/${escaparHtml(id)}">Voltar à batalha</a>
        </div>
      </div>
    </div>
  `;
}

function limparErroNome(form) {
  const alvo = form.querySelector('[data-erro="nome"]');
  if (alvo) {
    alvo.textContent = '';
    alvo.hidden = true;
  }
  form.elements.namedItem('nome')?.removeAttribute('aria-invalid');
}

function mostrarErroNome(form, mensagem) {
  const alvo = form.querySelector('[data-erro="nome"]');
  if (alvo) {
    alvo.textContent = mensagem;
    alvo.hidden = false;
  }
  const input = form.elements.namedItem('nome');
  input?.setAttribute('aria-invalid', 'true');
  input?.focus();
}

async function executar(botao, acao, sucesso) {
  botao.disabled = true;
  try {
    const { error } = await acao();
    if (error) throw error;
    toast(sucesso, 'sucesso');
    await recarregarRota();
  } catch (erro) {
    console.error('[ValeRANK] Falha na temporada.', erro);
    toast(mensagemErroAuth(erro), 'erro');
    definirCarregando(botao, false);
  }
}

export const telaBatalhaTemporadas = {
  titulo: 'Temporadas — ValeRANK',
  async render({ params }) {
    const resultado = await carregarBatalhaComStatus(params.id);
    if (resultado.erro) return telaErro(resultado.erro, params.id);

    const { data, error } = await supabase
      .from('temporadas')
      .select('id, nome, encerrada_em, criado_em')
      .eq('batalha_id', params.id)
      .order('criado_em', { ascending: false });

    if (error) return telaErro(error, params.id);

    return renderizarTemporadas({
      batalha: resultado.batalha,
      temporadas: data ?? []
    });
  },
  montar(container, { params }) {
    const formCriar = container.querySelector('[data-form-criar]');
    formCriar?.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      limparErroNome(formCriar);

      const nome = formCriar.elements.namedItem('nome')?.value ?? '';
      const erroNome = validarNomeTemporada(nome);
      if (erroNome) {
        mostrarErroNome(formCriar, erroNome);
        return;
      }

      const botao = formCriar.querySelector('[data-acao="criar"]');
      definirCarregando(botao, true, 'Criando…');
      await executar(
        botao,
        () => supabase.rpc('criar_temporada', {
          p_batalha_id: params.id,
          p_nome: nome
        }),
        'Temporada criada.'
      );
    });

    const formRenomear = container.querySelector('[data-form-renomear]');
    formRenomear?.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      limparErroNome(formRenomear);

      const nome = formRenomear.elements.namedItem('nome')?.value ?? '';
      const erroNome = validarNomeTemporada(nome);
      if (erroNome) {
        mostrarErroNome(formRenomear, erroNome);
        return;
      }

      const botao = formRenomear.querySelector('[data-acao="renomear"]');
      definirCarregando(botao, true, 'Renomeando…');
      await executar(
        botao,
        () => supabase.rpc('renomear_temporada', {
          p_temporada_id: formRenomear.dataset.id,
          p_nome: nome
        }),
        'Temporada renomeada.'
      );
    });

    container.querySelectorAll('[data-acao="encerrar"]').forEach((botao) => {
      botao.addEventListener('click', async () => {
        const ok = await confirmar({
          titulo: 'Encerrar a temporada?',
          texto: 'Nada é apagado. Você pode reabrir depois, mas só uma temporada pode ficar aberta por vez.',
          rotuloConfirmar: 'Encerrar'
        });
        if (!ok) return;

        await executar(
          botao,
          () => supabase.rpc('encerrar_temporada', {
            p_temporada_id: botao.dataset.id
          }),
          'Temporada encerrada.'
        );
      });
    });

    container.querySelectorAll('[data-acao="reabrir"]').forEach((botao) => {
      botao.addEventListener('click', async () => {
        const ok = await confirmar({
          titulo: 'Reabrir a temporada?',
          texto: 'Ela volta a aceitar edições. Se outra temporada estiver aberta, encerre-a antes.',
          rotuloConfirmar: 'Reabrir'
        });
        if (!ok) return;

        await executar(
          botao,
          () => supabase.rpc('reabrir_temporada', {
            p_temporada_id: botao.dataset.id
          }),
          'Temporada reaberta.'
        );
      });
    });
  }
};
