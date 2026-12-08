import { montarBatalhaPayload } from '../core/batalhas.js';
import { navegar } from '../router.js';
import { supabase } from '../supabase.js';
import { toast } from '../ui/componentes.js';
import { enviarFotoBatalha } from '../ui/foto.js';
import { ligarFormularioBatalha, renderizarFormularioBatalha } from './batalha-form.js';

export const telaBatalhaNova = {
  titulo: 'Criar batalha — ValeRANK',
  render() {
    return renderizarFormularioBatalha({ modo: 'nova' });
  },
  montar(container) {
    ligarFormularioBatalha(container, {
      aoSalvar: async ({ valores, arquivo }) => {
        const { data, error } = await supabase.rpc(
          'criar_batalha',
          montarBatalhaPayload(valores)
        );

        if (error) throw error;

        const batalha = Array.isArray(data) ? data[0] : data;
        if (!batalha?.id) {
          throw new Error('A batalha foi criada, mas o banco não devolveu o identificador.');
        }

        let fotoFalhou = false;
        if (arquivo) {
          try {
            await enviarFotoBatalha(batalha.id, arquivo);
          } catch (erro) {
            fotoFalhou = true;
            console.error('[ValeRANK] Batalha criada, mas a foto não subiu.', erro);
          }
        }

        if (fotoFalhou) {
          toast('Batalha criada. A foto não subiu; tente enviar pela página da batalha.', 'erro');
        } else {
          toast('Batalha criada.', 'sucesso');
        }

        navegar(`/batalhas/${batalha.id}`);
      }
    });
  }
};
