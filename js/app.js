import { CONFIG } from './config.js';
import { decidirAcesso } from './guards.js';
import { assinarEstado, carregarEstado, iniciarEstado, obterEstado } from './estado.js';
import { iniciarRouter, registrarRota } from './router.js';
import { supabase } from './supabase.js';
import { atualizarTopo } from './ui/layout.js';
import { telaInicio } from './telas/inicio.js';
import { telaBusca } from './telas/busca.js';
import { telaNaoEncontrada } from './telas/nao-encontrada.js';
import { criarTelaEmBreve } from './telas/em-breve.js';
import { telaEntrar } from './telas/entrar.js';
import { telaCadastro } from './telas/cadastro.js';
import { telaSenha } from './telas/senha.js';
import { telaAguardando } from './telas/aguardando.js';
import { telaSemAcesso } from './telas/sem-acesso.js';
import { telaPerfilIndisponivel } from './telas/perfil-indisponivel.js';
import { telaTrocarSenha } from './telas/trocar-senha.js';
import { telaConta } from './telas/conta.js';
import { telaPainel } from './telas/painel.js';
import { telaBatalhaNova } from './telas/batalha-nova.js';
import { telaBatalha } from './telas/batalha.js';
import { telaBatalhaEditar } from './telas/batalha-editar.js';
import { telaBatalhaRegras } from './telas/batalha-regras.js';
import { telaBatalhaTemporadas } from './telas/batalha-temporadas.js';
import { telaBatalhaEdicoes } from './telas/batalha-edicoes.js';
import { telaBatalhaEdicao } from './telas/batalha-edicao.js';
import { telaBatalhaEquipe } from './telas/batalha-equipe.js';
import { telaAdmin } from './telas/admin.js';

registrarRota('/', telaInicio);
registrarRota('/buscar', telaBusca);

registrarRota('/entrar', telaEntrar, { acesso: 'convidado' });
registrarRota('/cadastro', telaCadastro, { acesso: 'convidado' });
registrarRota('/senha', telaSenha);
registrarRota('/aguardando', telaAguardando, { acesso: 'pendente' });
registrarRota('/sem-acesso', telaSemAcesso, { acesso: 'publico-logado' });
registrarRota('/perfil-indisponivel', telaPerfilIndisponivel, { acesso: 'sessao' });
registrarRota('/trocar-senha', telaTrocarSenha, { acesso: 'sessao' });
registrarRota('/conta', telaConta, { acesso: 'sessao' });
registrarRota('/painel', telaPainel, { acesso: 'organizador' });
registrarRota('/batalhas/nova', telaBatalhaNova, { acesso: 'organizador' });
registrarRota('/batalhas/:id/editar', telaBatalhaEditar, { acesso: 'organizador' });
registrarRota('/batalhas/:id/regras', telaBatalhaRegras, { acesso: 'organizador' });
registrarRota('/batalhas/:id/temporadas', telaBatalhaTemporadas, { acesso: 'organizador' });
registrarRota('/batalhas/:id/edicoes/nova', telaBatalhaEdicao, { acesso: 'organizador' });
registrarRota('/batalhas/:id/edicoes/:edicaoId', telaBatalhaEdicao, { acesso: 'organizador' });
registrarRota('/batalhas/:id/edicoes', telaBatalhaEdicoes, { acesso: 'organizador' });
registrarRota('/batalhas/:id/equipe', telaBatalhaEquipe, { acesso: 'organizador' });
registrarRota('/batalhas/:id', telaBatalha, { acesso: 'organizador' });
registrarRota('/admin', telaAdmin, { acesso: 'admin' });

registrarRota('/batalha/:slug', criarTelaEmBreve({
  titulo: 'Página da batalha',
  selo: 'Etapa 7',
  texto: 'A página pública da batalha, com ranking, edições, campeões e histórico anual, será ativada na etapa 7.',
  acoes: [
    { rotulo: 'Voltar ao início', caminho: '/', principal: true }
  ]
}));

const container = document.querySelector('#conteudo');

atualizarTopo(obterEstado());
assinarEstado((estado) => atualizarTopo(estado));
iniciarEstado();

iniciarRouter({
  container,
  aoNaoEncontrar: telaNaoEncontrada,
  verificarAcesso: async (acesso, { caminho }) => {
    const estado = await carregarEstado();
    return decidirAcesso({
      acesso,
      sessao: estado.sessao,
      perfil: estado.perfil,
      temErroPerfil: Boolean(estado.erroPerfil),
      caminho
    });
  }
});

// Ajuda de diagnóstico usada nos testes. Não expõe chave secreta.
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

window.valerankEstado = () => {
  const estado = obterEstado();
  return {
    carregado: estado.carregado,
    temSessao: Boolean(estado.sessao),
    email: estado.sessao?.user?.email ?? null,
    papel: estado.perfil?.papel ?? null,
    erroPerfil: estado.erroPerfil?.message ?? null
  };
};
