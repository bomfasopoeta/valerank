import { CONFIG } from './config.js';
import { decidirAcesso } from './guards.js';
import { assinarEstado, carregarEstado, iniciarEstado, obterEstado } from './estado.js';
import { processarRetornoOAuth } from './oauth.js';
import { iniciarRouter, registrarRota } from './router.js';
import { supabase } from './supabase.js';
import { atualizarTopo } from './ui/layout.js';
import { telaInicio } from './telas/inicio.js';
import { telaBusca } from './telas/busca.js';
import { telaNaoEncontrada } from './telas/nao-encontrada.js';
import { telaEntrar } from './telas/entrar.js';
import { telaCadastro } from './telas/cadastro.js';
import { telaSenha } from './telas/senha.js';
import { telaAguardando } from './telas/aguardando.js';
import { telaSemAcesso } from './telas/sem-acesso.js';
import { telaPerfilIndisponivel } from './telas/perfil-indisponivel.js';
import { telaTrocarSenha } from './telas/trocar-senha.js';
import { telaCompletarCadastro } from './telas/completar-cadastro.js';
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
import { telaBatalhaMcs } from './telas/batalha-mcs.js';
import { telaBatalhaImportar } from './telas/batalha-importar.js';
import { telaBatalhaExportar } from './telas/batalha-exportar.js';
import { telaBatalhaPublica, telaMcPublico } from './telas/batalha-publica.js';
import { telaMc } from './telas/mc.js';
import { telaMcGeral } from './telas/mc-publico.js';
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
registrarRota('/completar-cadastro', telaCompletarCadastro, { acesso: 'completar' });
registrarRota('/conta', telaConta, { acesso: 'sessao' });
registrarRota('/mc', telaMc, { acesso: 'mc' });
registrarRota('/painel', telaPainel, { acesso: 'organizador' });
registrarRota('/batalhas/nova', telaBatalhaNova, { acesso: 'organizador' });
registrarRota('/batalhas/:id/editar', telaBatalhaEditar, { acesso: 'organizador' });
registrarRota('/batalhas/:id/regras', telaBatalhaRegras, { acesso: 'organizador' });
registrarRota('/batalhas/:id/temporadas', telaBatalhaTemporadas, { acesso: 'organizador' });
// `/edicoes/nova` cai na rota com parâmetro: o controlador reconhece `edicaoId = 'nova'`.
registrarRota('/batalhas/:id/edicoes/:edicaoId', telaBatalhaEdicao, { acesso: 'organizador' });
registrarRota('/batalhas/:id/edicoes', telaBatalhaEdicoes, { acesso: 'organizador' });
registrarRota('/batalhas/:id/equipe', telaBatalhaEquipe, { acesso: 'organizador' });
registrarRota('/batalhas/:id/mcs', telaBatalhaMcs, { acesso: 'organizador' });
registrarRota('/batalhas/:id/importar', telaBatalhaImportar, { acesso: 'organizador' });
registrarRota('/batalhas/:id/exportar', telaBatalhaExportar, { acesso: 'organizador' });
registrarRota('/batalhas/:id', telaBatalha, { acesso: 'organizador' });
registrarRota('/admin', telaAdmin, { acesso: 'admin' });

// Páginas públicas: abertas sem login e escondidas pelo banco quando a
// batalha está desativada ou excluída.
registrarRota('/batalha/:slug', telaBatalhaPublica);
registrarRota('/batalha/:slug/mc/:mcId', telaMcPublico);
registrarRota('/mc/:mcId', telaMcGeral);

const container = document.querySelector('#conteudo');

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

async function iniciarApp() {
  // Troca o código PKCE (ou guarda o erro) antes de iniciar estado e roteador.
  try {
    await processarRetornoOAuth();
  } catch (erro) {
    console.error('[ValeRANK] Falha ao processar o retorno do login social.', erro);
  }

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
}

iniciarApp();
