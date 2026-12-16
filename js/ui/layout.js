import { obterEstado } from '../estado.js';
import { perfilIncompleto } from '../guards.js';
import { ligarSair } from './acoes-conta.js';

export function atualizarTopo(estado = obterEstado()) {
  const acoes = document.querySelector('#topo-acoes');
  if (!acoes) return;

  const { sessao, perfil, erroPerfil } = estado;

  if (!sessao) {
    acoes.innerHTML = '<a class="botao botao--fantasma botao--pequeno" href="#/entrar">Entrar</a>';
    return;
  }

  let link = '<a class="botao botao--fantasma botao--pequeno" href="#/conta">Conta</a>';

  if (erroPerfil || !perfil) {
    link = '<a class="botao botao--fantasma botao--pequeno" href="#/perfil-indisponivel">Perfil</a>';
  } else if (perfilIncompleto(perfil)) {
    link = '<a class="botao botao--fantasma botao--pequeno" href="#/completar-cadastro">Completar</a>';
  } else if (perfil.papel === 'pendente') {
    link = '<a class="botao botao--fantasma botao--pequeno" href="#/aguardando">Aguardando</a>';
  } else if (perfil.papel === 'mc_pendente') {
    link = '<a class="botao botao--fantasma botao--pequeno" href="#/aguardando">Aguardando</a>';
  } else if (perfil.papel === 'organizador') {
    link = '<a class="botao botao--fantasma botao--pequeno" href="#/painel">Painel</a>';
  } else if (perfil.papel === 'admin') {
    link = '<a class="botao botao--fantasma botao--pequeno" href="#/admin">Admin</a>';
  } else if (perfil.papel === 'mc') {
    link = '<a class="botao botao--fantasma botao--pequeno" href="#/mc">Meu perfil</a>';
  }

  acoes.innerHTML = `
    ${link}
    <button class="botao botao--texto botao--pequeno" type="button" data-acao="sair">Sair</button>
  `;

  ligarSair(acoes);
}
