import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analisarLinhas,
  analisarTexto,
  chaveDeBusca,
  classificarCabecalho,
  converterData,
  dividirBlocos,
  interpretarBloco,
  limparFormatacao,
  limparLinha,
  metadadosDaLinha,
  parsearRanking,
  parsearRankingAnual,
  parsearRankingTemporada,
  parsearTitulos,
  separarNomes
} from '../js/core/importador.js';

const HISTORICO = `HISTÓRICO DE TÍTULOS

*_2019_*
6-MC Alfa
7-MC Beta e MC Gama
8-MC Delta, MC Épsilon / MC Zeta
9-MC Alfa (DESAFIO)
10- *CANCELADA*
👑11-MC Beta, MC Gama e MC Delta
liga da cidade : MC Épsilon
12-Zeta Mano Beta
13-`;

test('limpa a formatação do WhatsApp sem perder o texto original', () => {
  assert.equal(limparFormatacao('*_2019_*'), '2019');
  assert.equal(limparLinha('👑11-*MC Alfa*'), '11-MC Alfa');
  assert.equal(limparLinha('➖➖➖'), '');
  assert.equal(limparLinha('  MC   Alfa  '), 'MC Alfa');
  assert.equal(chaveDeBusca('HISTÓRICO DE TÍTULOS'), 'historico de titulos');
});

test('analisarLinhas preserva a linha bruta e numera a partir de 1', () => {
  const linhas = analisarLinhas('*_2019_*\n\n6-MC Alfa');
  assert.equal(linhas.length, 3);
  assert.equal(linhas[0].numero, 1);
  assert.equal(linhas[0].bruta, '*_2019_*');
  assert.equal(linhas[0].limpa, '2019');
  assert.equal(linhas[1].vazia, true);
  assert.equal(linhas[2].limpa, '6-MC Alfa');
});

test('reconhece os cabeçalhos principais e de métrica', () => {
  assert.equal(classificarCabecalho('HISTÓRICO DE TÍTULOS')?.tipo, 'titulos');
  assert.deepEqual(
    classificarCabecalho('🏆 RANKING ANUAL 2025'),
    { tipo: 'anual', ano: '2025', titulo: '🏆 RANKING ANUAL 2025' }
  );
  assert.equal(classificarCabecalho('*4ª TEMPORADA*')?.tipo, 'temporada');
  assert.equal(classificarCabecalho('*RANKING GERAL DE PONTOS*')?.metrica, 'pontos');
  assert.equal(classificarCabecalho('*33 2x0*')?.metrica, 'twolalas');
  assert.equal(classificarCabecalho('*8 Títulos*')?.metrica, 'titulos');
  assert.equal(classificarCabecalho('🏆 86 TÍTULOS')?.tipo, 'derivada');
  assert.equal(classificarCabecalho('Início na edição :')?.tipo, 'metadado');
  assert.equal(classificarCabecalho('Finalizou na edição : 361 - dia 02/12')?.tipo, 'metadado');
});

test('separa nomes por e, vírgula e barra, sem inventar nomes compostos', () => {
  assert.deepEqual(separarNomes('MC Beta e MC Gama'), ['MC Beta', 'MC Gama']);
  assert.deepEqual(separarNomes('MC Delta, MC Épsilon / MC Zeta'), [
    'MC Delta',
    'MC Épsilon',
    'MC Zeta'
  ]);
  assert.deepEqual(separarNomes('Zeta Mano Beta'), ['Zeta Mano Beta']);
});

test('interpreta o histórico de títulos do exemplo do prompt', () => {
  const resultado = parsearTitulos(HISTORICO);

  assert.equal(resultado.tipo, 'titulos');
  assert.equal(resultado.anos.length, 1);
  assert.equal(resultado.anos[0].ano, '2019');
  assert.equal(resultado.edicoes.length, 8);
  assert.deepEqual(resultado.edicoes.map((edicao) => edicao.numero), [6, 7, 8, 9, 10, 11, 12, 13]);

  const seis = resultado.edicoes[0];
  assert.deepEqual(seis.campeoes, ['MC Alfa']);
  assert.equal(seis.ano, '2019');
  assert.equal(seis.especial, false);

  const oito = resultado.edicoes[2];
  assert.deepEqual(oito.campeoes, ['MC Delta', 'MC Épsilon', 'MC Zeta']);

  const nove = resultado.edicoes[3];
  assert.equal(nove.etiqueta, 'DESAFIO');
  assert.deepEqual(nove.campeoes, ['MC Alfa']);

  const dez = resultado.edicoes[4];
  assert.equal(dez.cancelada, true);
  assert.deepEqual(dez.campeoes, []);

  const onze = resultado.edicoes[5];
  assert.deepEqual(onze.campeoes, ['MC Beta', 'MC Gama', 'MC Delta']);
  assert.equal(onze.especial, false, 'a coroa não pode pré-marcar edição especial');

  const doze = resultado.edicoes[6];
  assert.deepEqual(doze.campeoes, ['Zeta Mano Beta']);

  const treze = resultado.edicoes[7];
  assert.equal(treze.semResultado, true);
  assert.deepEqual(treze.campeoes, []);
});

test('interpreta evento sem número e mantém o ano do bloco', () => {
  const resultado = parsearTitulos(HISTORICO);
  assert.equal(resultado.eventos.length, 1);
  assert.equal(resultado.eventos[0].nomeEvento, 'liga da cidade');
  assert.deepEqual(resultado.eventos[0].campeoes, ['MC Épsilon']);
  assert.equal(resultado.eventos[0].ano, '2019');
  assert.equal(resultado.eventos[0].especial, false);
});

test('não pré-marca edição especial por coroa em nenhum caso', () => {
  const resultado = parsearTitulos('*2024*\n👑1-MC Alfa\n2-MC Beta');
  assert.equal(resultado.edicoes[0].especial, false);
  assert.equal(resultado.edicoes[1].especial, false);
});

test('reconhece eventos com prefixo conhecido e hífen', () => {
  const resultado = parsearTitulos(`*2020*
1-MC Alfa
Festival tal-MC Beta
Central/CBS-MC Gama e MC Delta`);

  assert.deepEqual(resultado.eventos.map((evento) => evento.nomeEvento), [
    'Festival tal',
    'Central/CBS'
  ]);
  assert.deepEqual(resultado.eventos[0].campeoes, ['MC Beta']);
  assert.deepEqual(resultado.eventos[1].campeoes, ['MC Gama', 'MC Delta']);
});

test('avisa sobre número repetido, edição vazia e ano ausente', () => {
  const repetido = parsearTitulos('*2021*\n13-MC Alfa\n13-MC Beta');
  assert.ok(repetido.avisos.some((aviso) => aviso.tipo === 'numero-repetido'));

  const vazio = parsearTitulos('*2021*\n14-');
  assert.ok(vazio.avisos.some((aviso) => aviso.tipo === 'edicao-vazia'));

  const semAno = parsearTitulos('1-MC Alfa');
  assert.ok(semAno.avisos.some((aviso) => aviso.tipo === 'ano-ausente'));
});

test('mantém linhas derivadas separadas, sem tentar importá-las', () => {
  const resultado = parsearTitulos(`*2022*
1-MC Alfa
🏆 86 TÍTULOS
MC Alfa 12
MC Beta 9`);

  assert.equal(resultado.edicoes.length, 1);
  assert.equal(resultado.derivadas.length, 3);
  assert.equal(resultado.derivadas[0].titulo, '86 TÍTULOS');
});

test('divide o texto em blocos de títulos e de ranking anual', () => {
  const texto = `${HISTORICO}

🏆 RANKING ANUAL 2025
1º MC Alfa - 42 pts - 7 twolalas
2º MC Beta - 38 pontos (5 twolalas)`;

  const blocos = dividirBlocos(texto);
  assert.equal(blocos.length, 2);
  assert.equal(blocos[0].tipo, 'titulos');
  assert.equal(blocos[1].tipo, 'anual');
});

test('infere ranking anual quando o texto começa pelo ano e tem medalhas', () => {
  const blocos = dividirBlocos('*2019*\n🥇-MC Alfa 52\n🥈-MC Beta / MC Gama 30');
  assert.equal(blocos.length, 1);
  assert.equal(blocos[0].tipo, 'anual');
});

test('analisarTexto já entrega o bloco de títulos interpretado', () => {
  const resultado = analisarTexto(HISTORICO);
  assert.equal(resultado.blocos.length, 1);
  assert.equal(resultado.blocos[0].tipo, 'titulos');
  assert.equal(resultado.blocos[0].dados.edicoes.length, 8);
  assert.ok(resultado.avisos.some((aviso) => aviso.tipo === 'edicao-cancelada'));
});

test('converte datas escritas em português e usa o ano do título', () => {
  assert.equal(converterData('07 de outubro de 2026'), '2026-10-07');
  assert.equal(converterData('02 de dezembro', '2026'), '2026-12-02');
  assert.equal(converterData('02/12', '2026'), '2026-12-02');
  assert.equal(converterData('02/12/2025'), '2025-12-02');
  assert.equal(converterData('sem data', '2026'), null);
});

test('lê os metadados do cabeçalho da temporada', () => {
  assert.deepEqual(
    metadadosDaLinha('Início: 07 de outubro de 2026', '2026'),
    { textoOriginal: 'Início: 07 de outubro de 2026', inicioTexto: '07 de outubro de 2026', inicioData: '2026-10-07' }
  );
  assert.deepEqual(
    metadadosDaLinha('Finalizou na edição : 361 - dia 02/12', '2026'),
    {
      textoOriginal: 'Finalizou na edição : 361 - dia 02/12',
      edicaoFinal: 361,
      finalizacaoTexto: '361 - dia 02/12',
      finalizacaoData: '2026-12-02'
    }
  );
});

test('agrupa listas completas por métrica e mantém empates na posição', () => {
  const resultado = parsearRankingAnual(`*RANKING ANUAL 2026 XYZ*
Início na edição :
Finalizou na edição : 361 - dia 02/12

*RANKING DE PONTOS*
*213 pontos*
MC Alfa
MC Beta

*59 pontos*
MC Gama
MC Delta

*RANKING DE TWO LALA*
*33 2x0*
MC Alfa`);

  assert.equal(resultado.tipo, 'anual');
  assert.equal(resultado.anos.length, 1);
  assert.equal(resultado.anos[0].ano, '2026');

  const grupo = resultado.anos[0].grupos[0];
  assert.equal(grupo.listas.length, 2);

  const pontos = grupo.listas.find((lista) => lista.metrica === 'pontos');
  assert.deepEqual(pontos.itens.map((item) => item.nome), [
    'MC Alfa',
    'MC Beta',
    'MC Gama',
    'MC Delta'
  ]);
  assert.deepEqual(pontos.itens.map((item) => item.valor), [213, 213, 59, 59]);
  assert.deepEqual(pontos.itens.map((item) => item.posicao), [1, 1, 3, 3]);
  assert.equal(pontos.completa, true);
  assert.equal(pontos.formato, 'agrupada');

  const twolalas = grupo.listas.find((lista) => lista.metrica === 'twolalas');
  assert.deepEqual(twolalas.itens.map((item) => item.nome), ['MC Alfa']);
  assert.equal(twolalas.itens[0].valor, 33);
  assert.equal(twolalas.itens[0].posicao, 1);
});

test('pódio mantém a medalha como posição e texto livre vira observação', () => {
  const resultado = parsearRankingAnual(`*2019*
🥇-MC Alfa 52
🥈-MC Beta / MC Gama 30
🥉-MC Delta 24
Única temporada

*Títulos*
🥇-MC Alfa 7
🥈-2 títulos muitos mcs`);

  const ano = resultado.anos[0];
  assert.equal(ano.ano, '2019');
  assert.equal(ano.temporadaUnica, true);

  const grupo = ano.grupos[0];
  const podium = grupo.listas.find((lista) => lista.formato === 'podio' && lista.metrica === null);
  assert.ok(podium.pendenteMetrica, 'a lista sem métrica precisa de confirmação');
  assert.deepEqual(podium.itens.map((item) => item.nome), ['MC Alfa', 'MC Beta', 'MC Gama', 'MC Delta']);
  assert.deepEqual(podium.itens.map((item) => item.posicao), [1, 2, 2, 3]);
  assert.deepEqual(podium.itens.map((item) => item.valor), [52, 30, 30, 24]);

  const titulos = grupo.listas.find((lista) => lista.metrica === 'titulos');
  assert.deepEqual(titulos.itens.map((item) => item.nome), ['MC Alfa']);
  assert.equal(titulos.itens[0].valor, 7);
  assert.ok(titulos.observacoes.some((observacao) => /muitos mcs/.test(observacao.texto)));
});

test('interpreta a temporada com metadados, pódio e lista completa', () => {
  const resultado = parsearRankingTemporada(`*🏆 RANKING XYZ 2026*
🔥 4ª TEMPORADA
📅 Início: 07 de outubro de 2026
🎤 Edição de abertura: 352
🏁 Finalização: 02 de dezembro
🏆 Edição final: 361

*🎤 RANKING GERAL DE PONTOS*
*46 PONTOS*
MC Alfa
*26 PONTOS*
MC Gama
MC Delta
*19 PONTOS*`);

  assert.equal(resultado.tipo, 'temporada');
  assert.equal(resultado.ano, '2026');
  assert.equal(resultado.ordem, 4);
  assert.equal(resultado.rotulo, '4ª TEMPORADA');
  assert.equal(resultado.metadados.inicioData, '2026-10-07');
  assert.equal(resultado.metadados.inicioEdicao, 352);
  assert.equal(resultado.metadados.finalizacaoData, '2026-12-02');
  assert.equal(resultado.metadados.edicaoFinal, 361);
  assert.equal(resultado.temporadaSugerida.encerrada, true);

  assert.equal(resultado.listas.length, 1);
  const pontos = resultado.listas[0];
  assert.equal(pontos.metrica, 'pontos');
  assert.deepEqual(pontos.itens.map((item) => item.nome), ['MC Alfa', 'MC Gama', 'MC Delta']);
  assert.deepEqual(pontos.itens.map((item) => item.valor), [46, 26, 26]);
  assert.deepEqual(pontos.itens.map((item) => item.posicao), [1, 2, 2]);
  assert.ok(resultado.avisos.some((aviso) => aviso.tipo === 'faixa-vazia'));
});

test('interpreta a linha única com pontos e twolalas', () => {
  const resultado = parsearRankingAnual(`🏆 RANKING ANUAL 2025
1º MC Alfa - 42 pts - 7 twolalas
2º MC Beta - 38 pontos (5 twolalas)`);

  const grupo = resultado.anos[0].grupos[0];
  const pontos = grupo.listas.find((lista) => lista.metrica === 'pontos');
  assert.deepEqual(pontos.itens.map((item) => item.nome), ['MC Alfa', 'MC Beta']);
  assert.deepEqual(pontos.itens.map((item) => item.valor), [42, 38]);
  assert.deepEqual(pontos.itens.map((item) => item.posicao), [1, 2]);
  assert.equal(pontos.formato, 'linha_unica');

  const twolalas = grupo.listas.find((lista) => lista.metrica === 'twolalas');
  assert.deepEqual(twolalas.itens.map((item) => item.valor), [7, 5]);
});

test('analisarTexto separa ranking anual e temporada em blocos próprios', () => {
  const texto = `HISTÓRICO DE TÍTULOS
*2024*
1-MC Alfa

🏆 RANKING ANUAL 2025
1º MC Alfa - 42 pts - 7 twolalas

*🏆 RANKING XYZ 2026*
🔥 4ª TEMPORADA
📅 Início: 07 de outubro de 2026
🏁 Finalização: 02 de dezembro
🏆 Edição final: 361
*RANKING DE PONTOS*
*46 PONTOS*
MC Alfa`;

  const resultado = analisarTexto(texto);
  assert.deepEqual(resultado.blocos.map((bloco) => bloco.tipo), ['titulos', 'anual', 'temporada']);
  assert.equal(resultado.blocos[0].dados.edicoes.length, 1);
  assert.equal(resultado.blocos[1].dados.anos[0].ano, '2025');
  assert.equal(resultado.blocos[2].dados.ano, '2026');
  assert.equal(resultado.blocos[2].dados.ordem, 4);
});

test('separa o histórico de títulos por ano em blocos próprios', () => {
  const texto = `HISTÓRICO DE TÍTULOS
*2019*
1-MC Alfa
2-MC Beta

*2020*
3-MC Gama`;
  const blocos = dividirBlocos(texto);

  assert.deepEqual(blocos.map((bloco) => bloco.tipo), ['titulos', 'titulos']);
  assert.deepEqual(blocos.map((bloco) => bloco.ano), ['2019', '2020']);
  assert.equal(blocos[0].textoOriginal.includes('1-MC Alfa'), true);
  assert.equal(blocos[1].textoOriginal.includes('3-MC Gama'), true);
  assert.equal(blocos[0].textoOriginal.includes('3-MC Gama'), false);
});

test('interpreta um bloco com o tipo forçado na revisão', () => {
  const anual = interpretarBloco('1º MC Alfa - 10 pts', 'anual', { ano: '2026' });
  assert.equal(anual.tipo, 'anual');
  assert.equal(anual.anos[0].ano, '2026');
  assert.equal(anual.anos[0].grupos[0].listas[0].itens[0].nome, 'MC Alfa');

  const titulos = interpretarBloco('1-MC Alfa', 'titulos', { ano: '2020' });
  assert.equal(titulos.tipo, 'titulos');
  assert.equal(titulos.edicoes[0].ano, '2020');

  assert.equal(interpretarBloco('qualquer coisa', 'derivada'), null);
  assert.equal(interpretarBloco('qualquer coisa', 'nao_reconhecido'), null);
});
