import { montarBatalhaPayload } from '../core/batalhas.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
import { navegar } from '../router.js';
import { supabase } from '../supabase.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { ligarFormularioBatalha, renderizarFormularioBatalha } from './batalha-form.js';

function telaErro(erro, id) {
  return `
    <div class="secao batalha-form">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível editar a batalha</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <a class="botao botao--fantasma" href="#/batalhas/${escaparHtml(id)}">Voltar à batalha</a>
        </div>
      </div>
    </div>
  `;
}

export const telaBatalhaEditar = {
  titulo: 'Editar batalha — ValeRANK',
  async render({ params }) {
    const resultado = await carregarBatalhaComStatus(params.id);
    if (resultado.erro) return telaErro(resultado.erro, params.id);

    return renderizarFormularioBatalha({
      modo: 'editar',
      valores: resultado.batalha,
      voltarHref: `#/batalhas/${params.id}`,
      voltarRotulo: 'Voltar à batalha',
      cancelarHref: `#/batalhas/${params.id}`
    });
  },
  montar(container, { params }) {
    ligarFormularioBatalha(container, {
      aoSalvar: async ({ valores }) => {
        const { error } = await supabase.rpc('atualizar_batalha', {
          p_batalha_id: params.id,
          ...montarBatalhaPayload(valores)
        });

        if (error) throw error;
        toast('Batalha atualizada.', 'sucesso');
        navegar(`/batalhas/${params.id}`);
      }
    });
  }
};
