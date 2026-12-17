import {
  agruparBatalhasDoMc,
  apelidosDaConta,
  montarHistoricoDoMc,
  resumoDaTemporadaAberta,
  separarBatalhasDoMc
} from '../core/mc-publico.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { listarBatalhasDoMcPublico, listarDestaquesDoMcPublico } from '../dados/mc.js';
import { carregarDadosPublicos } from '../dados/publico.js';
import { renderizarAvisoPublico } from './batalha-publica-html.js';
import { renderizarMcGeral } from './mc-publico-html.js';

let tituloAtual = null;

function escolherNome(grupos, mcId) {
  for (const grupo of grupos) {
    const nome = grupo.nomes.find((candidato) => candidato.mcId === mcId);
    if (nome) return nome.nome;
  }
  return grupos[0]?.nomes?.[0]?.nome ?? 'MC';
}

function buscarCidade(linhas) {
  return linhas.find((linha) => linha.mc_cidade)?.mc_cidade ?? null;
}

export const telaMcGeral = {
  titulo: () => tituloAtual ?? 'MC — ValeRANK',
  async render({ params, query }) {
    const mcId = params.mcId;

    const [{ data, error }, destaquesResp] = await Promise.all([
      listarBatalhasDoMcPublico(mcId),
      listarDestaquesDoMcPublico(mcId)
    ]);
    if (error) {
      tituloAtual = 'MC — ValeRANK';
      return renderizarAvisoPublico({
        titulo: 'Não foi possível abrir o perfil',
        texto: mensagemErroAuth(error)
      });
    }

    const linhas = Array.isArray(data) ? data : [];
    const grupos = agruparBatalhasDoMc(linhas);

    if (grupos.length === 0) {
      tituloAtual = 'MC — ValeRANK';
      return renderizarAvisoPublico({
        titulo: 'MC não encontrado',
        texto: 'Confira o endereço. O nome pode ter sido removido ou a batalha pode estar desativada.'
      });
    }

    const dadosPorBatalha = new Map();
    await Promise.all(grupos.map(async (grupo) => {
      dadosPorBatalha.set(grupo.batalhaId, await carregarDadosPublicos(grupo.batalhaId));
    }));

    const nome = escolherNome(grupos, mcId);
    const { emDisputa } = separarBatalhasDoMc(grupos);
    const disputas = emDisputa.map((grupo) => ({
      grupo,
      resumo: resumoDaTemporadaAberta(grupo, dadosPorBatalha.get(grupo.batalhaId))
    }));

    tituloAtual = `${nome} — ValeRANK`;

    return renderizarMcGeral({
      mcId,
      nome,
      cidade: buscarCidade(linhas),
      apelidos: apelidosDaConta(grupos, nome),
      aba: query.get('aba') === 'historico' ? 'historico' : 'geral',
      disputas,
      destaques: destaquesResp?.error ? [] : (destaquesResp?.data ?? []),
      historico: montarHistoricoDoMc(grupos, dadosPorBatalha),
      totalBatalhas: grupos.length
    });
  }
};
