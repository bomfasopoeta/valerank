import { validarFoto } from '../core/batalhas.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
import { obterEstado } from '../estado.js';
import { navegar, recarregarRota } from '../router.js';
import { supabase } from '../supabase.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import { enviarFotoBatalha, removerFotoBatalha } from '../ui/foto.js';
import { renderizarBatalha } from './batalha-html.js';

function telaErro(erro) {
  return `
    <div class="secao batalha">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível abrir a batalha</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <a class="botao botao--fantasma" href="#/painel">Voltar ao painel</a>
        </div>
      </div>
    </div>
  `;
}

export const telaBatalha = {
  titulo: 'Batalha — ValeRANK',
  async render({ params }) {
    const [resultado, fila] = await Promise.all([
      carregarBatalhaComStatus(params.id),
      supabase.rpc('listar_reivindicacoes_batalha', { p_batalha_id: params.id })
    ]);
    if (resultado.erro) return telaErro(resultado.erro);

    // Se o SQL 10 ainda não foi rodado, a contagem fica em zero e a aba
    // continua abrindo a tela, que mostra o erro no lugar da fila.
    const mcsPendentes = fila.error
      ? 0
      : (fila.data ?? []).filter((pedido) => pedido.status === 'pendente').length;

    const { perfil } = obterEstado();
    return renderizarBatalha({
      batalha: resultado.batalha,
      status: resultado.status,
      perfilId: perfil?.id ?? null,
      ehAdmin: perfil?.papel === 'admin',
      mcsPendentes
    });
  },
  montar(container, { params }) {
    const id = params?.id;
    if (!id) return;

    const fotoInput = container.querySelector('[data-foto-batalha]');
    fotoInput?.addEventListener('change', async () => {
      const arquivo = fotoInput.files?.[0];
      if (!arquivo) return;

      const erroFoto = validarFoto(arquivo);
      if (erroFoto) {
        toast(erroFoto, 'erro');
        fotoInput.value = '';
        return;
      }

      fotoInput.disabled = true;
      try {
        await enviarFotoBatalha(id, arquivo);
        toast('Foto enviada.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao enviar a foto.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        fotoInput.disabled = false;
        fotoInput.value = '';
      }
    });

    container.querySelector('[data-acao="remover-foto"]')?.addEventListener('click', async (evento) => {
      const botao = evento.currentTarget;
      const ok = await confirmar({
        titulo: 'Remover a foto?',
        texto: 'A batalha fica sem foto até você enviar outra.',
        rotuloConfirmar: 'Remover',
        perigoso: true
      });
      if (!ok) return;

      botao.disabled = true;
      try {
        const { data: batalha } = await supabase
          .from('batalhas')
          .select('foto_path')
          .eq('id', id)
          .maybeSingle();
        await removerFotoBatalha(id, batalha?.foto_path ?? null);
        toast('Foto removida.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao remover a foto.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        botao.disabled = false;
      }
    });

    container.querySelector('[data-acao="excluir"]')?.addEventListener('click', async (evento) => {
      const botao = evento.currentTarget;
      const ok = await confirmar({
        titulo: 'Excluir a batalha?',
        texto: 'Ela sai do painel e do site. O administrador pode restaurar depois.',
        rotuloConfirmar: 'Excluir',
        perigoso: true
      });
      if (!ok) return;

      botao.disabled = true;
      try {
        const { error } = await supabase.rpc('excluir_batalha', { p_batalha_id: id });
        if (error) throw error;
        toast('Batalha excluída.', 'sucesso');
        navegar('/painel');
      } catch (erro) {
        console.error('[ValeRANK] Falha ao excluir a batalha.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        botao.disabled = false;
      }
    });

    container.querySelector('[data-acao="restaurar"]')?.addEventListener('click', async (evento) => {
      const botao = evento.currentTarget;
      const ok = await confirmar({
        titulo: 'Restaurar a batalha?',
        texto: 'Ela volta a aparecer no painel e no site se estiver ativa.',
        rotuloConfirmar: 'Restaurar'
      });
      if (!ok) return;

      botao.disabled = true;
      try {
        const { error } = await supabase.rpc('restaurar_batalha', { p_batalha_id: id });
        if (error) throw error;
        toast('Batalha restaurada.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao restaurar a batalha.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        botao.disabled = false;
      }
    });
  }
};
