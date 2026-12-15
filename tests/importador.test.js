import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analisarLinhas,
  analisarTexto,
  chaveDeBusca,
  classificarCabecalho,
  dividirBlocos,
  limparFormatacao,
  limparLinha,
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
