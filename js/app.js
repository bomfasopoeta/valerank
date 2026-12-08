import { CONFIG } from './config.js';
import { obterSessao, observarSessao } from './auth.js';
import { iniciarRouter, registrarRota } from './router.js';
import { supabase } from './supabase.js';
import { atualizarTopo } from './ui/layout.js';
import { telaInicio } from './telas/inicio.js';
import { telaBusca } from './telas/busca.js';
import { telaNaoEncontrada } from './telas/nao-encontrada.js';
import { criarTelaEmBreve } from './telas/em-breve.js';

registrarRota('/', telaInicio);
registrarRota('/buscar', telaBusca);

registrarRota('/entrar', criarTelaEmBreve({
  titulo: 'Entrar',
  selo: 'Etapa 3',
  texto: 'O login com e-mail e senha será ativado na etapa 3. Enquanto isso, você pode voltar ao início e conhecer o projeto.',
  acoes: [
    { rotulo: 'Voltar ao início', caminho: '/', principal: true },
    { rotulo: 'Criar conta', caminho: '/cadastro' }
  ]
}));

registrarRota('/cadastro', criarTelaEmBreve({
  titulo: 'Criar conta',
  selo: 'Etapa 3',
  texto: 'O cadastro de organizador será ativado na etapa 3, junto com a liberação manual pelo administrador.',
  acoes: [
    { rotulo: 'Voltar ao início', caminho: '/', principal: true }
  ]
}));

registrarRota('/senha', criarTelaEmBreve({
  titulo: 'Senha esquecida',
  selo: 'Etapa 3',
  texto: 'A orientação para recuperar a senha será ativada na etapa 3. O ValeRANK não envia e-mail; a senha provisória é definida pelo administrador.',
  acoes: [
    { rotulo: 'Voltar ao início', caminho: '/', principal: true }
  ]
}));

registrarRota('/aguardando', criarTelaEmBreve({
  titulo: 'Aguardando liberação',
  selo: 'Etapa 3',
  texto: 'A tela de conta pendente será ativada na etapa 3, com o botão para falar com o administrador.',
  acoes: [
    { rotulo: 'Voltar ao início', caminho: '/', principal: true }
  ]
}));

registrarRota('/trocar-senha', criarTelaEmBreve({
  titulo: 'Trocar senha',
  selo: 'Etapa 3',
  texto: 'A troca de senha do usuário logado será ativada na etapa 3.',
  acoes: [
    { rotulo: 'Voltar ao início', caminho: '/', principal: true }
  ]
}));

registrarRota('/painel', criarTelaEmBreve({
  titulo: 'Painel do organizador',
  selo: 'Etapa 4',
  texto: 'O painel do organizador será ativado na etapa 4, depois do login e das permissões da etapa 3.',
  acoes: [
    { rotulo: 'Voltar ao início', caminho: '/', principal: true }
  ]
}));

registrarRota('/admin', criarTelaEmBreve({
  titulo: 'Painel do administrador',
  selo: 'Etapa 3',
  texto: 'O painel do administrador será ativado na etapa 3, com pendentes, usuários e batalhas.',
  acoes: [
    { rotulo: 'Voltar ao início', caminho: '/', principal: true }
  ]
}));

registrarRota('/batalha/:slug', criarTelaEmBreve({
  titulo: 'Página da batalha',
  selo: 'Etapa 7',
  texto: 'A página pública da batalha, com ranking, edições, campeões e histórico anual, será ativada na etapa 7.',
  acoes: [
    { rotulo: 'Voltar ao início', caminho: '/', principal: true }
  ]
}));

const container = document.querySelector('#conteudo');
iniciarRouter({ container, aoNaoEncontrar: telaNaoEncontrada });

atualizarTopo(null);
obterSessao()
  .then((sessao) => atualizarTopo(sessao))
  .catch((erro) => {
    console.error('[ValeRANK] Não foi possível ler a sessão.', erro);
  });

observarSessao((sessao) => atualizarTopo(sessao));

// Ajuda de diagnóstico usada nos testes da etapa 2. Não expõe chave secreta.
window.valerankTestarConexao = async () => {
  const inicio = performance.now();
  const { data, error } = await supabase.auth.getSession();
  return {
    ok: !error,
    url: CONFIG.supabaseUrl,
    temSessao: Boolean(data.session),
    ms: Math.round(performance.now() - inicio),
    erro: error?.message ?? null
  };
};
