// Funções puras da área de MC: situação dos pedidos de vínculo e o resumo
// por batalha. Sem DOM e sem rede, para poder testar no Node.
import { calcularRankingPublico } from './publico.js';

const ROTULOS_STATUS = {
  pendente: 'Aguardando o organizador',
  aprovada: 'Vinculado',
  recusada: 'Recusado',
  cancelada: 'Cancelado'
};

export function rotuloStatusReivindicacao(status) {
  return ROTULOS_STATUS[status] ?? 'Desconhecido';
}

export function podeCancelarReivindicacao(status) {
  return status === 'pendente';
}

export function normalizarCidade(valor) {
  return String(valor ?? '').trim().replace(/\s+/g, ' ');
}

/**
 * A cidade é opcional: vazio é válido e limpa o campo no banco. Quando
 * preenchida, precisa ter de 2 a 80 caracteres.
 */
export function validarCidade(valor) {
  const cidade = normalizarCidade(valor);
  if (!cidade) return null;
  if (cidade.length < 2 || cidade.length > 80) {
    return 'A cidade precisa ter de 2 a 80 caracteres.';
  }
  return null;
}

/**
 * Texto de busca sem acentos, em minúsculas e com espaços simples. Serve para
 * filtrar a lista de MCs da batalha por nome, apelido, conta ou cidade.
 */
export function normalizarTextoMc(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function filtrarMcsDaBatalha(mcs = [], termo = '') {
  const lista = Array.isArray(mcs) ? mcs : [];
  const busca = normalizarTextoMc(termo);
  if (!busca) return lista;

  return lista.filter((mc) => {
    const texto = [
      mc?.nome,
      ...(Array.isArray(mc?.apelidos) ? mc.apelidos : []),
      mc?.conta_nome,
      mc?.conta_cidade
    ].filter(Boolean).join(' ');

    return normalizarTextoMc(texto).includes(busca);
  });
}

/**
 * Mensagens da união de nomes. A primeira confirma o que foi movido; quando o
 * nome que fica passa a estar em mais de um lado da mesma edição, entra um
 * aviso porque o ranking conta só a melhor campanha.
 */
export function mensagensDaUniaoMc(resultado = {}) {
  const principal = resultado?.principal_nome || 'o nome que ficou';
  const duplicado = resultado?.duplicado_nome || 'o nome que sumiu';
  const lados = Number(resultado?.lados) || 0;
  const pedidos = Number(resultado?.pedidos) || 0;
  const ajustes = Number(resultado?.ajustes) || 0;
  const rankings = Number(resultado?.rankings) || 0;
  const titulos = Number(resultado?.titulos) || 0;
  const repetidas = Number(resultado?.edicoes_repetidas) || 0;

  const partes = [];
  if (lados > 0) {
    partes.push(lados === 1 ? '1 participação' : `${lados} participações`);
  }
  if (pedidos > 0) {
    partes.push(pedidos === 1 ? '1 pedido' : `${pedidos} pedidos`);
  }
  if (ajustes > 0) {
    partes.push(ajustes === 1 ? '1 ajuste manual' : `${ajustes} ajustes manuais`);
  }
  if (rankings > 0) {
    partes.push(rankings === 1 ? '1 item de ranking' : `${rankings} itens de ranking`);
  }
  if (titulos > 0) {
    partes.push(titulos === 1 ? '1 título histórico' : `${titulos} títulos históricos`);
  }

  const lista = partes.length === 1
    ? partes[0]
    : `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}`;
  const detalhe = partes.length > 0 ? ` (${lista})` : '';
  const mensagens = [
    {
      texto: `“${duplicado}” foi unido a “${principal}”${detalhe}.`,
      tipo: 'sucesso'
    }
  ];

  if (repetidas > 0) {
    mensagens.push({
      texto: `Atenção: “${principal}” ficou em mais de um lado em ${repetidas === 1
        ? '1 edição'
        : `${repetidas} edições`}. O ranking conta só a melhor campanha; ajuste a edição se precisar.`,
      tipo: 'info'
    });
  }

  return mensagens;
}

function dadosDaBatalha(dadosPorBatalha, batalhaId) {
  if (dadosPorBatalha instanceof Map) return dadosPorBatalha.get(batalhaId) ?? null;
  return dadosPorBatalha?.[batalhaId] ?? null;
}

function nomeVazio(vinculo) {
  return {
    mcId: vinculo.mc_id,
    mcNome: vinculo.mc_nome || 'MC',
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

/**
 * Monta o resumo do MC por batalha. Cada batalha usa só as edições publicadas
 * e os ajustes manuais dela; os pontos de batalhas diferentes nunca são somados.
 *
 * `vinculos` são os pedidos aprovados (com batalha_id, mc_id, batalha_nome,
 * batalha_slug e mc_nome). `dadosPorBatalha` é um Map com o retorno de
 * `carregarDadosPublicos` para cada batalha.
 */
export function montarResumoMc(vinculos = [], dadosPorBatalha = new Map()) {
  const aprovados = (Array.isArray(vinculos) ? vinculos : []).filter(
    (vinculo) => vinculo?.status === 'aprovada' && vinculo?.batalha_id && vinculo?.mc_id
  );

  const grupos = new Map();

  for (const vinculo of aprovados) {
    if (!grupos.has(vinculo.batalha_id)) {
      grupos.set(vinculo.batalha_id, {
        batalhaId: vinculo.batalha_id,
        batalhaNome: vinculo.batalha_nome || 'Batalha',
        batalhaSlug: vinculo.batalha_slug || null,
        erro: null,
        semDados: false,
        nomes: []
      });
    }

    const grupo = grupos.get(vinculo.batalha_id);
    if (!grupo.nomes.some((nome) => nome.mcId === vinculo.mc_id)) {
      grupo.nomes.push(nomeVazio(vinculo));
    }
  }

  for (const grupo of grupos.values()) {
    const dados = dadosDaBatalha(dadosPorBatalha, grupo.batalhaId);

    if (!dados || dados.erro) {
      grupo.erro = 'Não foi possível carregar os dados desta batalha.';
      continue;
    }

    const itens = dados.porEdicao instanceof Map ? [...dados.porEdicao.values()] : [];
    const ajustes = Array.isArray(dados.ajustes) ? dados.ajustes : [];
    grupo.semDados = itens.length === 0 && ajustes.length === 0;
    if (grupo.semDados) continue;

    const ranking = calcularRankingPublico(itens, { ajustes });
    const porMc = new Map(ranking.linhas.map((linha) => [linha.mcId, linha]));

    grupo.nomes = grupo.nomes.map((nome) => {
      const linha = porMc.get(nome.mcId);
      if (!linha) return nome;

      return {
        ...nome,
        encontrado: true,
        posicao: linha.posicao,
        pontos: linha.pontos,
        twolalas: linha.twolalas,
        titulos: linha.titulos,
        vices: linha.vices,
        participacoes: linha.participacoes,
        edicoes: Array.isArray(linha.edicoes) ? linha.edicoes.length : 0
      };
    });
  }

  return [...grupos.values()].sort(
    (a, b) => a.batalhaNome.localeCompare(b.batalhaNome, 'pt-BR')
  );
}
