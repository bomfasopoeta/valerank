import { entrarComProvedor } from '../auth.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { definirCarregando } from './formulario.js';

export function mostrarErroSocial(container, mensagem) {
  const alvo = container?.querySelector?.('[data-erro-social]');
  if (!alvo) return;
  const texto = String(mensagem ?? '').trim();
  alvo.textContent = texto;
  alvo.hidden = !texto;
}

export function limparErroSocial(container) {
  mostrarErroSocial(container, '');
}

function mensagemErroLoginSocial(erro) {
  if (erro?.code === 'provedor_nao_ativado' && erro?.message) {
    return erro.message;
  }
  return mensagemErroAuth(erro);
}

export function ligarOAuth(container) {
  const botoes = [...(container?.querySelectorAll?.('[data-acao="oauth"]') ?? [])];

  for (const botao of botoes) {
    botao.addEventListener('click', async () => {
      const provedor = botao.dataset.provedor ?? '';
      limparErroSocial(container);

      for (const outro of botoes) {
        if (outro !== botao) outro.disabled = true;
      }
      definirCarregando(botao, true, 'Abrindo…');

      try {
        await entrarComProvedor(provedor);
      } catch (erro) {
        console.error('[ValeRANK] Falha ao iniciar o login social.', erro);
        mostrarErroSocial(container, mensagemErroLoginSocial(erro));
      } finally {
        definirCarregando(botao, false);
        for (const outro of botoes) {
          if (outro !== botao) outro.disabled = false;
        }
      }
    });
  }
}
