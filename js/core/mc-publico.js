// Funções puras do perfil público geral do MC. A página reúne as batalhas da
// mesma conta (resolvida no banco), separa o que está em disputa do histórico
// e casa o histórico importado pelo id ou pelo nome/apelido. Sem DOM e sem
// rede, para poder testar no Node.
import { calcularRankingPublico } from './publico.js';

function chaveNome(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function temporadaDoGrupo(linha) {
  if (!linha?.temporada_id) return null;
  return {
    id: linha.temporada_id,
    nome: String(linha.temporada_nome ?? '').trim() || 'Temporada aberta'
  };
}

/**
 * Agrupa as linhas de `listar_batalhas_do_mc_publico` por batalha. Cada batalha
 * guarda os nomes da conta naquela batalha e a temporada aberta, se existir.
 */
export function agruparBatalhasDoMc(linhas = []) {
  const grupos = new Map();

  for (const linha of Array.isArray(linhas) ? linhas : []) {
    if (!linha?.batalha_id || !linha?.mc_id) continue;

    if (!grupos.has(linha.batalha_id)) {
      grupos.set(linha.batalha_id, {
        batalhaId: linha.batalha_id,
        batalhaNome: String(linha.batalha_nome ?? '').trim() || 'Batalha',
        batalhaSlug: linha.batalha_slug || null,
        batalhaCidade: linha.batalha_cidade || null,
        demo: Boolean(linha.batalha_demo),
        temporada: temporadaDoGrupo(linha),
        nomes: []
      });
    }

    const grupo = grupos.get(linha.batalha_id);
    if (grupo.nomes.some((nome) => nome.mcId === linha.mc_id)) continue;

    grupo.nomes.push({
      mcId: linha.mc_id,
      nome: String(linha.mc_nome ?? '').trim() || 'MC',
      apelidos: (Array.isArray(linha.mc_apelidos) ? linha.mc_apelidos : [])
        .map((apelido) => String(apelido ?? '').trim())
        .filter(Boolean)
    });
  }

  return [...grupos.values()].sort((a, b) => (
    a.batalhaNome.localeCompare(b.batalhaNome, 'pt-BR')
  ));
}

/**
 * Separa as batalhas em disputa (temporada aberta) das encerradas. Batalhas
 * sem temporada aberta vão para o histórico mesmo que tenham edições antigas.
 */
export function separarBatalhasDoMc(grupos = []) {
  const lista = Array.isArray(grupos) ? grupos : [];
  return {
    emDisputa: lista.filter((grupo) => Boolean(grupo?.temporada?.id)),
    encerradas: lista.filter((grupo) => !grupo?.temporada?.id)
  };
}

function dadosDoGrupo(dadosPorBatalha, batalhaId) {
  if (dadosPorBatalha instanceof Map) return dadosPorBatalha.get(batalhaId) ?? null;
  return dadosPorBatalha?.[batalhaId] ?? null;
}

function itensDaTemporada(dados, temporadaId) {
  const edicoes = (Array.isArray(dados?.edicoes) ? dados.edicoes : [])
    .filter((edicao) => edicao?.temporada_id === temporadaId);
  const porEdicao = dados?.porEdicao instanceof Map ? dados.porEdicao : new Map();

  return edicoes.map((edicao) => porEdicao.get(edicao.id)).filter(Boolean);
}

function ajustesDaTemporada(dados, temporadaId) {
  return (Array.isArray(dados?.ajustes) ? dados.ajustes : [])
    .filter((ajuste) => ajuste?.temporada_id === temporadaId);
}

function nomeDoMcNoGrupo(grupo, mcId) {
  return grupo?.nomes?.find((nome) => nome.mcId === mcId)?.nome ?? 'MC';
}

function melhorLinhaDosNomes(linhas = [], nomes = []) {
  const ids = new Set(nomes.map((nome) => nome.mcId));
  const minhas = linhas.filter((linha) => ids.has(linha.mcId));
  if (minhas.length === 0) return null;

  return [...minhas].sort((a, b) => (
    (a.posicao ?? Infinity) - (b.posicao ?? Infinity)
    || Number(b.pontos ?? 0) - Number(a.pontos ?? 0)
  ))[0];
}

function linhaResumida(linha, grupo) {
  return {
    mcId: linha.mcId,
    mcNome: nomeDoMcNoGrupo(grupo, linha.mcId),
    posicao: linha.posicao ?? null,
    pontos: Number(linha.pontos ?? 0),
    twolalas: Number(linha.twolalas ?? 0),
    titulos: Number(linha.titulos ?? 0),
    vices: Number(linha.vices ?? 0),
    participacoes: Number(linha.participacoes ?? 0),
    edicoes: Array.isArray(linha.edicoes) ? linha.edicoes.length : 0
  };
}

/**
 * Números da temporada aberta de uma batalha, um por nome da conta naquela
 * batalha. Nunca soma nomes diferentes: cada um mantém a própria campanha.
 */
export function resumoDaTemporadaAberta(grupo, dados) {
  if (!grupo?.temporada?.id) return { erro: null, nomes: [] };
  if (!dados || dados.erro) {
    return { erro: 'Não foi possível carregar os dados desta batalha.', nomes: [] };
  }

  const itens = itensDaTemporada(dados, grupo.temporada.id);
  const ajustes = ajustesDaTemporada(dados, grupo.temporada.id);

  if (itens.length === 0 && ajustes.length === 0) {
    return {
      erro: null,
      semDados: true,
      nomes: grupo.nomes.map((nome) => ({
        ...nome,
        encontrado: false,
        posicao: null,
        pontos: 0,
        twolalas: 0,
        titulos: 0,
        vices: 0,
        participacoes: 0,
        edicoes: 0
      }))
    };
  }

  const ranking = calcularRankingPublico(itens, { ajustes });
  const porMc = new Map(ranking.linhas.map((linha) => [linha.mcId, linha]));

  return {
    erro: null,
    semDados: false,
    nomes: grupo.nomes.map((nome) => {
      const linha = porMc.get(nome.mcId);
      if (!linha) {
        return {
          ...nome,
          encontrado: false,
          posicao: null,
          pontos: 0,
          twolalas: 0,
          titulos: 0,
          vices: 0,
          participacoes: 0,
          edicoes: 0
        };
      }

      return { ...nome, ...linhaResumida(linha, grupo), encontrado: true };
    })
  };
}

/**
 * Histórico das temporadas já encerradas de uma batalha. Mostra a melhor
 * campanha entre os nomes da conta naquela batalha (sem somar nomes).
 */
export function historicoDasTemporadas(grupo, dados) {
  if (!dados || dados.erro) {
    return { erro: 'Não foi possível carregar os dados desta batalha.', temporadas: [] };
  }

  const fechadas = (Array.isArray(dados.temporadas) ? dados.temporadas : [])
    .filter((temporada) => temporada?.encerrada_em)
    .sort((a, b) => String(b.encerrada_em).localeCompare(String(a.encerrada_em)));

  const temporadas = [];

  for (const temporada of fechadas) {
    const itens = itensDaTemporada(dados, temporada.id);
    const ajustes = ajustesDaTemporada(dados, temporada.id);

    if (itens.length === 0 && ajustes.length === 0) {
      temporadas.push({
        temporadaId: temporada.id,
        nome: temporada.nome || 'Temporada',
        encerradaEm: temporada.encerrada_em,
        semDados: true,
        semParticipacao: false
      });
      continue;
    }

    const ranking = calcularRankingPublico(itens, { ajustes });
    const melhor = melhorLinhaDosNomes(ranking.linhas, grupo?.nomes ?? []);

    if (!melhor) {
      temporadas.push({
        temporadaId: temporada.id,
        nome: temporada.nome || 'Temporada',
        encerradaEm: temporada.encerrada_em,
        semDados: false,
        semParticipacao: true
      });
      continue;
    }

    temporadas.push({
      temporadaId: temporada.id,
      nome: temporada.nome || 'Temporada',
      encerradaEm: temporada.encerrada_em,
      semDados: false,
      semParticipacao: false,
      ...linhaResumida(melhor, grupo)
    });
  }

  return { erro: null, temporadas };
}

/**
 * Nomes e apelidos da conta, sem repetir o nome principal nem variações de
 * acento/caixa. Serve para o cabeçalho do perfil geral ("também conhecido
 * como").
 */
export function apelidosDaConta(grupos = [], nomePrincipal = '') {
  const vistos = new Set([chaveNome(nomePrincipal)]);
  const lista = [];

  for (const grupo of Array.isArray(grupos) ? grupos : []) {
    for (const nome of grupo?.nomes ?? []) {
      for (const candidato of [nome.nome, ...(nome.apelidos ?? [])]) {
        const chave = chaveNome(candidato);
        if (!chave || vistos.has(chave)) continue;
        vistos.add(chave);
        lista.push(String(candidato).trim());
      }
    }
  }

  return lista;
}

/**
 * Filtra o histórico importado de uma batalha para os nomes da conta. Casa
 * primeiro pelo `mc_id`; sem id, compara nome e apelidos sem acentos.
 */
export function historicoImportadoDoMc(grupo, historico = {}) {
  const ids = new Set((grupo?.nomes ?? []).map((nome) => nome.mcId));
  const nomes = new Set();
  for (const nome of grupo?.nomes ?? []) {
    nomes.add(chaveNome(nome.nome));
    for (const apelido of nome.apelidos ?? []) nomes.add(chaveNome(apelido));
  }

  const pertence = (item) => {
    if (item?.mc_id && ids.has(item.mc_id)) return true;
    const chave = chaveNome(item?.nome);
    return Boolean(chave) && nomes.has(chave);
  };

  const rankings = [];
  for (const ranking of Array.isArray(historico?.rankings) ? historico.rankings : []) {
    const itens = [];
    for (const lista of Array.isArray(ranking.listas) ? ranking.listas : []) {
      const item = (Array.isArray(lista.itens) ? lista.itens : []).find(pertence);
      if (!item) continue;
      itens.push({
        metrica: lista.metrica,
        posicao: item.posicao ?? null,
        valor: item.valor ?? null
      });
    }
    if (itens.length === 0) continue;

    rankings.push({
      ano: ranking.ano ?? null,
      escopo: ranking.escopo ?? null,
      rotulo: ranking.rotulo ?? null,
      encerrada: Boolean(ranking.encerrada),
      itens
    });
  }

  const titulos = (Array.isArray(historico?.titulos) ? historico.titulos : [])
    .filter((titulo) => (Array.isArray(titulo?.mcs) ? titulo.mcs : []).some(pertence))
    .map((titulo) => ({
      ano: titulo.ano ?? null,
      numero: titulo.numero ?? null,
      nomeEvento: titulo.nome_evento || 'Título',
      etiqueta: titulo.etiqueta || null,
      especial: Boolean(titulo.especial)
    }));

  const anos = new Map();
  const grupoDoAno = (ano) => {
    const chave = ano === null || ano === undefined || ano === '' ? 'Sem ano' : String(ano);
    if (!anos.has(chave)) anos.set(chave, { ano: chave, rankings: [], titulos: [] });
    return anos.get(chave);
  };

  for (const ranking of rankings) grupoDoAno(ranking.ano).rankings.push(ranking);
  for (const titulo of titulos) grupoDoAno(titulo.ano).titulos.push(titulo);

  const listaAnos = [...anos.values()].sort((a, b) => {
    const numeroA = Number(a.ano);
    const numeroB = Number(b.ano);
    if (Number.isFinite(numeroA) && Number.isFinite(numeroB)) return numeroB - numeroA;
    if (Number.isFinite(numeroA)) return -1;
    if (Number.isFinite(numeroB)) return 1;
    return String(a.ano).localeCompare(String(b.ano), 'pt-BR');
  });

  return { rankings, titulos, anos: listaAnos };
}

/**
 * Junta, por batalha, as temporadas encerradas e o histórico importado.
 * Títulos e edições avulsas não entram aqui: o MC escolhe o que exibir em
 * “Títulos em destaque” no próprio perfil. Batalhas sem nada no histórico
 * ficam de fora; batalhas com erro continuam na lista para a tela avisar.
 */
export function montarHistoricoDoMc(grupos = [], dadosPorBatalha = new Map()) {
  const resultado = [];

  for (const grupo of Array.isArray(grupos) ? grupos : []) {
    const dados = dadosDoGrupo(dadosPorBatalha, grupo.batalhaId);
    const temporadas = dados
      ? historicoDasTemporadas(grupo, dados)
      : { erro: null, temporadas: [] };
    const importado = historicoImportadoDoMc(grupo, dados?.historico ?? {});
    const erro = Boolean(dados?.erro) || Boolean(temporadas.erro);

    if (
      !erro
      && temporadas.temporadas.length === 0
      && importado.anos.length === 0
    ) {
      continue;
    }

    resultado.push({
      batalhaId: grupo.batalhaId,
      batalhaNome: grupo.batalhaNome,
      batalhaSlug: grupo.batalhaSlug,
      batalhaCidade: grupo.batalhaCidade,
      nomes: grupo.nomes,
      erro,
      temporadas: temporadas.temporadas,
      importado
    });
  }

  return resultado;
}
