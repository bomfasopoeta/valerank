import { sair } from '../auth.js';
import { limparEstado } from '../estado.js';
import { navegar } from '../router.js';
import { toast } from './componentes.js';

export async function sairDaConta() {
  try {
    await sair();
    limparEstado();
    toast('Você saiu da conta.', 'sucesso');
    navegar('/');
  } catch (erro) {
    console.error('[ValeRANK] Falha ao sair.', erro);
    toast('Não foi possível sair agora. Tente de novo.', 'erro');
  }
}

export function ligarSair(container) {
  container.querySelectorAll('[data-acao="sair"]').forEach((botao) => {
    botao.addEventListener('click', sairDaConta);
  });
}
