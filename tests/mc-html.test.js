import test from 'node:test';
import assert from 'node:assert/strict';
import {
  renderizarAreaMc,
  renderizarBuscaNomes,
  renderizarFilaMc,
  renderizarMinhasReivindicacoes,
  renderizarResumoMc
} from '../js/telas/mc-html.js';

const PERFIL = {
  nome: 'MC <Alfa>',
  email: 'alfa@exemplo.com',
  batalha_pretendida: null,
  cidade: 'Jacareí, SP',
  papel: 'mc',
  tipo_conta: 'mc',
  criado_em: '2026-12-09T12:00:00Z'
};

const RESULTADO = {
  mc_id: 'mc-1',
  batalha_id: 'b-1',
  batalha_nome: 'Batalha <A>',
  batalha_slug: 'batalha-a',
  mc_nome: 'MC <Alfa>',
  apelidos: [],
  edicoes_publicadas: 2,
  vinculado: false,
  vinculado_a_mim: false,
  minha_reivindicacao: null
};

const PEDIDOS = [
  {
    id: 'r1',
    mc_id: 'mc-1',
    batalha_id: 'b-1',
    batalha_nome: 'Batalha <A>',
    batalha_slug: 'batalha-a',
    mc_nome: 'MC <Um>',
    status: 'pendente',
    motivo: null,
    criado_em: '2026-12-09T12:00:00Z',
    decidido_em: null
  },
  {
    id: 'r2',
    mc_id: 'mc-2',
    batalha_id: 'b-1',
    batalha_nome: 'Batalha <A>',
    batalha_slug: 'batalha-a',
    mc_nome: 'MC Dois',
    status: 'aprovada',
    motivo: null,
    criado_em: '2026-12-08T12:00:00Z',
    decidido_em: '2026-12-08T13:00:00Z'
  },
  {
    id: 'r3',
    mc_id: 'mc-3',
    batalha_id: 'b-1',
    batalha_nome: 'Batalha <A>',
    batalha_slug: 'batalha-a',
    mc_nome: 'MC Três',
    status: 'recusada',
    motivo: 'Nome <não> confere',
    criado_em: '2026-12-07T12:00:00Z',
    decidido_em: '2026-12-07T13:00:00Z'
  }
];

const RESUMOS = [
  {
    batalhaId: 'b-1',
    batalhaNome: 'Batalha <A>',
    batalhaSlug: 'batalha-a',
    erro: null,
    semDados: false,
    nomes: [
      {
        mcId: 'mc-1',
        mcNome: 'MC <Alfa>',
        encontrado: true,
        posicao: 1,
        pontos: 7,
        twolalas: 2,
        titulos: 1,
        vices: 0,
        participacoes: 1,
        edicoes: 1
      }
    ]
  }
];

test('busca de nomes mostra resultado e botão de pedido', () => {
  const html = renderizarBuscaNomes({
    termo: 'alfa',
    buscou: true,
    resultados: [RESULTADO]
  });

  assert.match(html, /MC &lt;Alfa&gt;/);
  assert.match(html, /Batalha &lt;A&gt;/);
  assert.match(html, /2 edições publicadas/);
  assert.match(html, /data-solicitar="mc-1"/);
  assert.match(html, /data-nome="MC &lt;Alfa&gt;"/);
  assert.match(html, /Este sou eu/);
});

test('busca de nomes trata conta pendente, vínculo e pedido existente', () => {
  const pendente = renderizarBuscaNomes({
    termo: 'alfa',
    buscou: true,
    pendente: true,
    resultados: [RESULTADO]
  });
  assert.doesNotMatch(pendente, /data-solicitar/);
  assert.match(pendente, /Aguarde a aprovação da conta/);

  const outraConta = renderizarBuscaNomes({
    termo: 'alfa',
    buscou: true,
    resultados: [{ ...RESULTADO, vinculado: true }]
  });
  assert.match(outraConta, /Já vinculado a outra conta/);
  assert.doesNotMatch(outraConta, /data-solicitar/);

  const minhaConta = renderizarBuscaNomes({
    termo: 'alfa',
    buscou: true,
    resultados: [{ ...RESULTADO, vinculado: true, vinculado_a_mim: true }]
  });
  assert.match(minhaConta, /Vinculado à sua conta/);

  const pedidoPendente = renderizarBuscaNomes({
    termo: 'alfa',
    buscou: true,
    resultados: [{ ...RESULTADO, minha_reivindicacao: 'pendente' }]
  });
  assert.match(pedidoPendente, /Pedido pendente/);
  assert.doesNotMatch(pedidoPendente, /data-solicitar/);
});

test('busca de nomes permite pedir de novo depois de recusa', () => {
  const html = renderizarBuscaNomes({
    termo: 'alfa',
    buscou: true,
    resultados: [{ ...RESULTADO, minha_reivindicacao: 'recusada' }]
  });

  assert.match(html, /pedido anterior foi recusado/);
  assert.match(html, /data-solicitar="mc-1"/);
});

test('busca de nomes tem estados de vazio, curto e erro', () => {
  assert.match(renderizarBuscaNomes({}), /Digite pelo menos 2 letras/);
  assert.match(
    renderizarBuscaNomes({ termo: 'zz', buscou: true, resultados: [] }),
    /Nenhum nome publicado encontrado/
  );
  assert.match(
    renderizarBuscaNomes({ buscou: true, erro: new Error('falhou') }),
    /Não foi possível buscar agora/
  );
});

test('pedidos mostram situação, motivo e só cancelam o pendente', () => {
  const html = renderizarMinhasReivindicacoes(PEDIDOS);

  assert.match(html, /MC &lt;Um&gt;/);
  assert.match(html, /Aguardando o organizador/);
  assert.match(html, /data-cancelar="r1"/);

  assert.match(html, /Vinculado/);
  assert.match(html, /#\/mc\/mc-2/);
  assert.match(html, /Ver perfil geral/);
  assert.doesNotMatch(html, /data-cancelar="r2"/);

  assert.match(html, /Motivo: Nome &lt;não&gt; confere/);
  assert.doesNotMatch(html, /data-cancelar="r3"/);
});

test('pedidos vazios mostram chamada para a busca', () => {
  assert.match(renderizarMinhasReivindicacoes([]), /ainda não enviou pedidos/);
});

test('resumo mostra posição, pontos e link público sem somar batalhas', () => {
  const html = renderizarResumoMc(RESUMOS);

  assert.match(html, /Batalha &lt;A&gt;/);
  assert.match(html, /MC &lt;Alfa&gt;/);
  assert.match(html, /1º/);
  assert.match(html, />7</);
  assert.match(html, />2</);
  assert.match(html, /Títulos/);
  assert.match(html, /Vices/);
  assert.match(html, /Participações/);
  assert.match(html, /#\/mc\/mc-1/);
  assert.match(html, /Ver perfil geral/);
  assert.match(html, /não são somados com outras batalhas/);
});

test('resumo trata erro, batalha sem edição e lista vazia', () => {
  assert.match(
    renderizarResumoMc([{ ...RESUMOS[0], erro: 'Falhou <aqui>' }]),
    /Falhou &lt;aqui&gt;/
  );
  assert.match(
    renderizarResumoMc([{ ...RESUMOS[0], semDados: true }]),
    /Ainda não há edição publicada/
  );
  assert.match(
    renderizarResumoMc([{ ...RESUMOS[0], nomes: [{ ...RESUMOS[0].nomes[0], encontrado: false }] }]),
    /ainda não tem campanha/
  );
  assert.match(renderizarResumoMc([]), /Nenhum nome vinculado ainda/);
});

test('área do MC junta conta, busca, pedidos e resumo', () => {
  const html = renderizarAreaMc({
    perfil: PERFIL,
    reivindicacoes: PEDIDOS,
    resumos: RESUMOS
  });

  assert.match(html, /Meu perfil de MC/);
  assert.match(html, /Dados da conta/);
  assert.match(html, /Minha cidade/);
  assert.match(html, /data-form="cidade-mc"/);
  assert.match(html, /Jacareí, SP/);
  assert.match(html, /data-form="busca-mc"/);
  assert.match(html, /Meus pedidos de vínculo/);
  assert.match(html, /Resumo por batalha/);
  assert.match(html, /MC &lt;Alfa&gt;/);
  assert.match(html, /data-acao="sair"/);
  assert.doesNotMatch(html, /aguarda a aprovação do administrador/);
});

test('cidade do MC é um select só com as cidades do DDD 12', () => {
  const html = renderizarAreaMc({ perfil: PERFIL, resumos: [] });

  assert.match(html, /<select[^>]*id="mc-cidade"/);
  assert.match(html, /<option value="Jacareí, SP" selected>Jacareí, SP<\/option>/);
  assert.match(html, /São José dos Campos, SP/);
  assert.match(html, /Ubatuba, SP/);
  assert.match(html, /<option value="">Sem cidade<\/option>/);
  assert.doesNotMatch(html, /Manter a cidade atual/);
  assert.doesNotMatch(html, /<input[^>]*name="cidade"/);
});

test('cidade fora do DDD 12 aparece como opção de manter', () => {
  const html = renderizarAreaMc({
    perfil: { ...PERFIL, cidade: 'São Paulo' },
    resumos: []
  });

  assert.match(html, /Manter a cidade atual \(São Paulo\)/);
  assert.match(html, /<option value="São Paulo" selected>/);
});

test('área do MC pendente avisa que só pode consultar', () => {
  const html = renderizarAreaMc({
    perfil: { ...PERFIL, papel: 'mc_pendente' },
    pendente: true
  });

  assert.match(html, /aguarda a aprovação do administrador/);
  assert.match(html, /só envia pedidos de vínculo depois da aprovação/);
});

const BATALHA = {
  id: 'b-1',
  nome: 'Batalha <A>',
  cidade: 'São Paulo',
  dia_semana: 'sexta',
  responsavel_id: 'u-1'
};

const FILA = [
  {
    id: 'r1',
    mc_id: 'mc-1',
    mc_nome: 'MC <Um>',
    conta_id: 'u-2',
    conta_nome: 'Conta <Um>',
    conta_aprovada: true,
    status: 'pendente',
    motivo: null,
    criado_em: '2026-12-09T12:00:00Z',
    decidido_em: null,
    mc_vinculado: false,
    vinculado_conta_nome: null,
    pode_decidir: true
  },
  {
    id: 'r2',
    mc_id: 'mc-2',
    mc_nome: 'MC Dois',
    conta_id: 'u-3',
    conta_nome: 'Conta Dois',
    conta_aprovada: true,
    status: 'aprovada',
    motivo: null,
    criado_em: '2026-12-08T12:00:00Z',
    decidido_em: '2026-12-08T13:00:00Z',
    mc_vinculado: true,
    vinculado_conta_nome: 'Conta Dois',
    pode_decidir: true
  }
];

test('fila do organizador mostra pendentes, ações e histórico', () => {
  const html = renderizarFilaMc({
    batalha: BATALHA,
    reivindicacoes: FILA,
    podeDecidir: true
  });

  assert.match(html, /#\/batalhas\/b-1\/mcs/);
  assert.match(html, /aria-current="page"[^>]*>MCs/);
  assert.match(html, /Aguardando decisão \(1\)/);
  assert.match(html, /MC &lt;Um&gt;/);
  assert.match(html, /Conta: Conta &lt;Um&gt;/);
  assert.match(html, /data-fila-aprovar="r1"/);
  assert.match(html, /data-fila-recusar="r1"/);
  assert.match(html, /Aprovar vínculo/);
  assert.match(html, /Histórico/);
  assert.match(html, /Vinculado/);
  assert.match(html, /gerencia os MCs e decide os pedidos/);
});

test('fila sem permissão de decisão mostra aviso e esconde botões', () => {
  const html = renderizarFilaMc({
    batalha: BATALHA,
    reivindicacoes: FILA,
    podeDecidir: false
  });

  assert.match(html, /só o responsável ou um co-organizador/);
  assert.doesNotMatch(html, /data-fila-aprovar/);
  assert.doesNotMatch(html, /data-fila-recusar/);
});

test('fila não aprova conta de MC ainda não aprovada', () => {
  const html = renderizarFilaMc({
    batalha: BATALHA,
    reivindicacoes: [{ ...FILA[0], conta_aprovada: false }],
    podeDecidir: true
  });

  assert.match(html, /ainda não foi aprovada pelo administrador/);
  assert.doesNotMatch(html, /data-fila-aprovar/);
  assert.match(html, /data-fila-recusar="r1"/);
});

test('fila vazia e batalha ausente têm estados claros', () => {
  assert.match(
    renderizarFilaMc({ batalha: BATALHA, reivindicacoes: [], podeDecidir: true }),
    /Nenhum pedido pendente/
  );
  assert.match(renderizarFilaMc({}), /Não foi possível abrir os pedidos de MC/);
});

const MCS_BATALHA = [
  {
    mc_id: 'mc-1',
    nome: 'Bomfim',
    apelidos: ['Bom'],
    usuario_id: 'u-1',
    conta_nome: 'Bomfim Silva',
    conta_cidade: 'Jacareí, SP',
    conta_aprovada: true,
    edicoes_total: 3,
    edicoes_publicadas: 2,
    lados_total: 4,
    pedidos_pendentes: 0,
    pode_gerenciar: true
  },
  {
    mc_id: 'mc-2',
    nome: 'MC <Sem Conta>',
    apelidos: [],
    usuario_id: null,
    conta_nome: null,
    conta_cidade: null,
    conta_aprovada: false,
    edicoes_total: 0,
    edicoes_publicadas: 0,
    lados_total: 0,
    pedidos_pendentes: 1,
    pode_gerenciar: true
  }
];

test('aba de MCs lista nome, conta, cidade e edições', () => {
  const html = renderizarFilaMc({
    batalha: BATALHA,
    reivindicacoes: [],
    mcs: MCS_BATALHA,
    podeDecidir: true,
    podeGerenciar: true
  });

  assert.match(html, /MCs da batalha \(2\)/);
  assert.match(html, /Bomfim/);
  assert.match(html, /Também: Bom/);
  assert.match(html, /Bomfim Silva/);
  assert.match(html, /Jacareí, SP/);
  assert.match(html, /3 \(2 publicadas\)/);
  assert.match(html, /Conta vinculada/);
  assert.match(html, /Sem conta/);
  assert.match(html, /MC &lt;Sem Conta&gt;/);
  assert.match(html, /1 aguardando/);
  assert.match(html, /data-busca-mcs-lista/);
  assert.match(html, /data-mc-item/);
  assert.match(html, /data-lista-mcs-vazia/);
  assert.match(html, /data-desvincular="mc-1"/);
  assert.doesNotMatch(html, /data-desvincular="mc-2"/);
});

test('aba de MCs oferece união de duplicados só para quem gerencia', () => {
  const gestor = renderizarFilaMc({
    batalha: BATALHA,
    mcs: MCS_BATALHA,
    podeDecidir: true,
    podeGerenciar: true
  });

  assert.match(gestor, /data-form="unir-mcs"/);
  assert.match(gestor, /Nome que fica/);
  assert.match(gestor, /Nome que some/);
  assert.match(gestor, /<option value="mc-1" data-nome="Bomfim">Bomfim — Jacareí, SP<\/option>/);
  assert.match(gestor, /<option value="mc-2" data-nome="MC &lt;Sem Conta&gt;" selected>MC &lt;Sem Conta&gt;<\/option>/);

  const leitor = renderizarFilaMc({
    batalha: BATALHA,
    mcs: MCS_BATALHA,
    podeDecidir: false,
    podeGerenciar: false
  });

  assert.doesNotMatch(leitor, /data-form="unir-mcs"/);
  assert.doesNotMatch(leitor, /data-desvincular/);
});

test('aba de MCs mostra aviso quando o SQL 12 ainda não foi rodado', () => {
  const html = renderizarFilaMc({
    batalha: BATALHA,
    mcs: [],
    podeDecidir: true,
    erroLista: 'Rode sql/12_aba_mcs.sql no SQL Editor.'
  });

  assert.match(html, /Rode sql\/12_aba_mcs\.sql no SQL Editor\./);
  assert.doesNotMatch(html, /Nenhum MC cadastrado nesta batalha ainda/);
  assert.doesNotMatch(html, /data-form="unir-mcs"/);
});

test('aba de MCs vazia tem estado claro', () => {
  const html = renderizarFilaMc({
    batalha: BATALHA,
    mcs: [],
    podeDecidir: true,
    podeGerenciar: true
  });

  assert.match(html, /MCs da batalha \(0\)/);
  assert.match(html, /Nenhum MC cadastrado nesta batalha ainda/);
  assert.doesNotMatch(html, /data-form="unir-mcs"/);
});

const TEMPORADAS_MISTA = [
  { id: 'temp-1', nome: 'Temporada 1', encerrada_em: null, criado_em: '2026-12-01T00:00:00Z' },
  { id: 'temp-0', nome: 'Temporada <0>', encerrada_em: '2026-11-30T00:00:00Z', criado_em: '2026-11-01T00:00:00Z' }
];

const AJUSTES = [
  {
    id: 'aj-1',
    batalha_id: 'b-1',
    temporada_id: 'temp-1',
    temporada_nome: 'Temporada 1',
    temporada_encerrada_em: null,
    mc_id: 'mc-1',
    mc_nome: 'Bomfim',
    tipo: 'bonus',
    valor: 5,
    motivo: 'Motivo <b>secreto</b> & "aspas"',
    autor_nome: 'Pessoa <Admin>',
    criado_em: '2026-12-15T12:00:00Z',
    atualizado_em: '2026-12-15T12:00:00Z',
    pode_gerenciar: true
  },
  {
    id: 'aj-2',
    batalha_id: 'b-1',
    temporada_id: 'temp-0',
    temporada_nome: 'Temporada <0>',
    temporada_encerrada_em: '2026-11-30T00:00:00Z',
    mc_id: 'mc-2',
    mc_nome: 'MC <Sem Conta>',
    tipo: 'punicao',
    valor: 3,
    motivo: 'Motivo fechado',
    autor_nome: 'Outra Pessoa',
    criado_em: '2026-11-20T12:00:00Z',
    atualizado_em: '2026-11-20T12:00:00Z',
    pode_gerenciar: true
  }
];

test('aba de MCs mostra ajustes manuais com formulário e cartões', () => {
  const html = renderizarFilaMc({
    batalha: BATALHA,
    mcs: MCS_BATALHA,
    ajustes: AJUSTES,
    temporadas: TEMPORADAS_MISTA,
    podeDecidir: true,
    podeGerenciar: true
  });

  assert.match(html, /Ajustes manuais \(2\)/);
  assert.match(html, /data-form="ajuste-mc"/);
  assert.match(html, /Novo ajuste manual/);
  assert.match(html, /<option value="temp-1">Temporada 1<\/option>/);
  assert.doesNotMatch(html, /<option value="temp-0">/);
  assert.match(html, /<option value="bonus">Bônus<\/option>/);
  assert.match(html, /<option value="punicao">Punição<\/option>/);
  assert.match(html, /name="motivo"/);
  assert.match(html, /MC &lt;Sem Conta&gt;<\/option>/);
  assert.match(html, /Bônus \+5/);
  assert.match(html, /Punição -3/);
  assert.match(html, /Motivo &lt;b&gt;secreto&lt;\/b&gt; &amp; &quot;aspas&quot;/);
  assert.doesNotMatch(html, /Motivo <b>secreto/);
  assert.match(html, /Pessoa &lt;Admin&gt;/);
  assert.match(html, /data-editar-ajuste="aj-1"/);
  assert.match(html, /data-excluir-ajuste="aj-1"/);
  assert.match(
    html,
    /data-motivo="Motivo &lt;b&gt;secreto&lt;\/b&gt; &amp; &quot;aspas&quot;"/
  );
  assert.match(html, /data-temporada-id="temp-1"/);
  assert.match(html, /data-mc-id="mc-1"/);
  assert.match(html, /Temporada encerrada\. Reabra a temporada para editar ou excluir este ajuste\./);
  assert.doesNotMatch(html, /data-editar-ajuste="aj-2"/);
  assert.doesNotMatch(html, /data-excluir-ajuste="aj-2"/);
  assert.doesNotMatch(html, /<0>/);
});

test('admin só acompanha os ajustes, sem formulário nem botões', () => {
  const html = renderizarFilaMc({
    batalha: BATALHA,
    mcs: MCS_BATALHA,
    ajustes: AJUSTES,
    temporadas: TEMPORADAS_MISTA,
    podeDecidir: false,
    podeGerenciar: false
  });

  assert.match(html, /Ajustes manuais \(2\)/);
  assert.doesNotMatch(html, /data-form="ajuste-mc"/);
  assert.doesNotMatch(html, /data-editar-ajuste/);
  assert.doesNotMatch(html, /data-excluir-ajuste/);
  assert.match(html, /só o responsável ou um\s+co-organizador desta batalha pode lançar, editar ou excluir/);
  assert.match(html, /Motivo fechado/);
  assert.match(html, /Outra Pessoa/);
});

test('ajustes sem temporada aberta explicam como reabrir e bloqueiam correções', () => {
  const fechado = {
    ...AJUSTES[0],
    temporada_id: 'temp-0',
    temporada_nome: 'Temporada <0>',
    temporada_encerrada_em: '2026-11-30T00:00:00Z'
  };

  const html = renderizarFilaMc({
    batalha: BATALHA,
    mcs: MCS_BATALHA,
    ajustes: [fechado],
    temporadas: [TEMPORADAS_MISTA[1]],
    podeGerenciar: true
  });

  assert.doesNotMatch(html, /data-form="ajuste-mc"/);
  assert.match(html, /Nenhuma temporada aberta/);
  assert.match(html, /#\/batalhas\/b-1\/temporadas/);
  assert.doesNotMatch(html, /data-editar-ajuste/);
  assert.doesNotMatch(html, /data-excluir-ajuste/);
  assert.match(html, /Temporada encerrada\. Reabra a temporada para editar ou excluir este ajuste\./);
});

test('ajustes vazios, sem MC, com SQL 13 ausente e com erro de temporadas', () => {
  const vazio = renderizarFilaMc({
    batalha: BATALHA,
    mcs: MCS_BATALHA,
    temporadas: TEMPORADAS_MISTA,
    podeGerenciar: true
  });
  assert.match(vazio, /Ajustes manuais \(0\)/);
  assert.match(vazio, /Nenhum ajuste manual lançado nesta batalha ainda/);
  assert.match(vazio, /data-form="ajuste-mc"/);

  const semMc = renderizarFilaMc({
    batalha: BATALHA,
    mcs: [],
    temporadas: TEMPORADAS_MISTA,
    podeGerenciar: true
  });
  assert.match(semMc, /Cadastre os MCs da batalha para lançar ajustes manuais/);
  assert.doesNotMatch(semMc, /data-form="ajuste-mc"/);

  const semSql = renderizarFilaMc({
    batalha: BATALHA,
    mcs: MCS_BATALHA,
    temporadas: TEMPORADAS_MISTA,
    podeGerenciar: true,
    erroAjustes: 'Os ajustes manuais ainda não estão ativos no banco. Rode sql/13_ajustes_mc.sql no SQL Editor.'
  });
  assert.match(semSql, /sql\/13_ajustes_mc\.sql/);
  assert.doesNotMatch(semSql, /data-form="ajuste-mc"/);
  assert.doesNotMatch(semSql, /Nenhum ajuste manual lançado/);

  const semTemporadas = renderizarFilaMc({
    batalha: BATALHA,
    mcs: MCS_BATALHA,
    temporadas: [],
    podeGerenciar: true,
    erroTemporadas: 'Não foi possível carregar as temporadas.'
  });
  assert.match(semTemporadas, /Não foi possível carregar as temporadas/);
  assert.doesNotMatch(semTemporadas, /data-form="ajuste-mc"/);
});

test('seção de ajustes aparece mesmo sem pedidos pendentes', () => {
  const html = renderizarFilaMc({
    batalha: BATALHA,
    reivindicacoes: [],
    mcs: MCS_BATALHA,
    temporadas: TEMPORADAS_MISTA,
    podeGerenciar: true
  });

  assert.match(html, /Ajustes manuais \(0\)/);
  assert.match(html, /Nenhum pedido pendente/);
});
