import { sair } from '../auth.js';
import { navegar } from '../router.js';
import { toast } from './componentes.js';

export function atualizarTopo(sessao) {
  const acoes = document.querySelector('#topo-acoes');
  if (!acoes) return;

  if (!sessao) {
    acoes.innerHTML = '<a class="botao botao--fantasma botao--pequeno" href="#/entrar">Entrar</a>';
    return;
  }

  acoes.innerHTML = `
    <a class="botao botao--fantasma botao--pequeno" href="#/painel">Painel</a>
    <button class="botao botao--texto botao--pequeno" type="button" data-acao="sair">Sair</button>
  `;

  acoes.querySelector('[data-acao="sair"]')?.addEventListener('click', async () => {
    try {
      await sair();
      toast('Você saiu da conta.', 'sucesso');
      navegar('/');
    } catch (erro) {
      console.error('[ValeRANK] Falha ao sair.', erro);
      toast('Não foi possível sair agora. Tente de novo.', 'erro');
    }
  });
}
