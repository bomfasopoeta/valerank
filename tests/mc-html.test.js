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
  assert.match(html, /#\/batalha\/batalha-a\/mc\/mc-2/);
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
  assert.match(html, /#\/batalha\/batalha-a\/mc\/mc-1/);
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
