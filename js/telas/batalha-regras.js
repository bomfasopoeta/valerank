import {
  FASES,
  montarRegrasPayload,
  validarRegras
} from '../core/batalhas.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
import { recarregarRota } from '../router.js';
import { supabase } from '../supabase.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import {
  aplicarErros,
  definirCarregando,
  limparErroGeral,
  limparErros,
  mostrarErroGeral
} from '../ui/formulario.js';
import { renderizarRegras } from './batalha-regras-html.js';

function telaErro(erro, id) {
  return `
    <div class="secao regras">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível abrir as regras</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <a class="botao botao--fantasma" href="#/batalhas/${escaparHtml(id)}">Voltar à batalha</a>
        </div>
      </div>
    </div>
  `;
}

function lerChave(form, quantidade) {
  const chave = {};
  for (const fase of FASES[quantidade]) {
    chave[fase.valor] = form.elements.namedItem(`chave${quantidade}_${fase.valor}`)?.value ?? '';
  }
  return chave;
}

function lerRegras(form) {
  return {
    pontos_twolala: form.elements.namedItem('pontos_twolala')?.value ?? '',
    twolala_pre_fase: Boolean(form.elements.namedItem('twolala_pre_fase')?.checked),
    desempate: [1, 2, 3, 4, 5].map(
      (numero) => form.elements.namedItem(`desempate_${numero}`)?.value ?? ''
    ),
    usa8: Boolean(form.elements.namedItem('usa8')?.checked),
    usa16: Boolean(form.elements.namedItem('usa16')?.checked),
    chave8: lerChave(form, 8),
    chave16: lerChave(form, 16)
  };
}

function alternarChave(form, quantidade) {
  const caixa = form.elements.namedItem(`usa${quantidade}`);
  const bloco = form.querySelector(`[data-chave="${quantidade}"]`);
  if (!caixa || !bloco) return;

  bloco.hidden = !caixa.checked;
  bloco.querySelectorAll('input').forEach((input) => {
    input.required = caixa.checked;
  });
}

export const telaBatalhaRegras = {
  titulo: 'Regras — ValeRANK',
  async render({ params }) {
    const resultado = await carregarBatalhaComStatus(params.id);
    if (resultado.erro) return telaErro(resultado.erro, params.id);

    const [regrasResp, fasesResp] = await Promise.all([
      supabase.from('regras').select('*').eq('batalha_id', params.id).maybeSingle(),
      supabase
        .from('regras_fases')
        .select('chave, fase, pontos')
        .eq('batalha_id', params.id)
        .order('chave')
        .order('fase')
    ]);

    if (regrasResp.error) return telaErro(regrasResp.error, params.id);
    if (fasesResp.error) return telaErro(fasesResp.error, params.id);

    return renderizarRegras({
      batalha: resultado.batalha,
      regras: regrasResp.data,
      fases: fasesResp.data ?? []
    });
  },
  montar(container, { params }) {
    const form = container.querySelector('[data-form-regras]');
    if (!form) return;

    alternarChave(form, 8);
    alternarChave(form, 16);
    form.elements.namedItem('usa8')?.addEventListener('change', () => alternarChave(form, 8));
    form.elements.namedItem('usa16')?.addEventListener('change', () => alternarChave(form, 16));

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      limparErros(form);
      limparErroGeral(form);

      const dados = lerRegras(form);
      const erros = validarRegras(dados);
      if (Object.keys(erros).length) {
        aplicarErros(form, erros);
        return;
      }

      const botao = form.querySelector('[data-acao="salvar-regras"]');
      definirCarregando(botao, true, 'Salvando…');

      try {
        const { error } = await supabase.rpc('salvar_regras', montarRegrasPayload({
          batalhaId: params.id,
          ...dados
        }));
        if (error) throw error;
        toast('Regras salvas.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao salvar as regras.', erro);
        const mensagem = mensagemErroAuth(erro);
        mostrarErroGeral(form, mensagem);
        toast(mensagem, 'erro');
        definirCarregando(botao, false);
      }
    });
  }
};
