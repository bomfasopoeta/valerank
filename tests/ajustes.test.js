import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIMITES_AJUSTE,
  TIPOS_AJUSTE,
  ajustePodeSerCorrigido,
  efeitoDoAjuste,
  normalizarMotivoAjuste,
  rotuloTipoAjuste,
  textoValorAjuste,
  validarAjuste
} from '../js/core/ajustes.js';

test('tipos de ajuste são bônus e punição', () => {
  assert.deepEqual(TIPOS_AJUSTE, [
    { valor: 'bonus', rotulo: 'Bônus' },
    { valor: 'punicao', rotulo: 'Punição' }
  ]);
  assert.equal(rotuloTipoAjuste('bonus'), 'Bônus');
  assert.equal(rotuloTipoAjuste('punicao'), 'Punição');
  assert.equal(rotuloTipoAjuste('outro'), 'Ajuste');
  assert.equal(rotuloTipoAjuste(null), 'Ajuste');
});

test('limites do ajuste são valor de 1 a 999 e motivo de 2 a 300', () => {
  assert.deepEqual(LIMITES_AJUSTE, {
    valorMin: 1,
    valorMax: 999,
    motivoMin: 2,
    motivoMax: 300
  });
});

test('motivo do ajuste é texto puro normalizado', () => {
  assert.equal(normalizarMotivoAjuste('  Ajuste   aprovado\npela  equipe  '), 'Ajuste aprovado pela equipe');
  assert.equal(normalizarMotivoAjuste(null), '');
  assert.equal(normalizarMotivoAjuste(undefined), '');
});

test('efeito soma bônus, subtrai punição e ignora valores inválidos', () => {
  assert.equal(efeitoDoAjuste({ tipo: 'bonus', valor: 5 }), 5);
  assert.equal(efeitoDoAjuste({ tipo: 'bonus', valor: '7' }), 7);
  assert.equal(efeitoDoAjuste({ tipo: 'bonus', valor: 1 }), 1);
  assert.equal(efeitoDoAjuste({ tipo: 'bonus', valor: 999 }), 999);
  assert.equal(efeitoDoAjuste({ tipo: 'punicao', valor: 3 }), -3);
  assert.equal(efeitoDoAjuste({ tipo: 'punicao', valor: 999 }), -999);

  assert.equal(efeitoDoAjuste({ tipo: 'bonus', valor: 0 }), 0);
  assert.equal(efeitoDoAjuste({ tipo: 'bonus', valor: -5 }), 0);
  assert.equal(efeitoDoAjuste({ tipo: 'bonus', valor: 1000 }), 0);
  assert.equal(efeitoDoAjuste({ tipo: 'bonus', valor: 1.5 }), 0);
  assert.equal(efeitoDoAjuste({ tipo: 'bonus', valor: 'abc' }), 0);
  assert.equal(efeitoDoAjuste({ tipo: 'bonus' }), 0);
  assert.equal(efeitoDoAjuste({ tipo: 'outro', valor: 5 }), 0);
  assert.equal(efeitoDoAjuste({ valor: 5 }), 0);
  assert.equal(efeitoDoAjuste(), 0);
});

test('texto do valor mostra sinal e ignora ajuste inválido', () => {
  assert.equal(textoValorAjuste({ tipo: 'bonus', valor: 5 }), '+5');
  assert.equal(textoValorAjuste({ tipo: 'punicao', valor: 5 }), '-5');
  assert.equal(textoValorAjuste({ tipo: 'punicao', valor: 1 }), '-1');
  assert.equal(textoValorAjuste({ tipo: 'outro', valor: 5 }), '0');
});

test('valida ajuste e devolve dados normalizados', () => {
  const valido = validarAjuste({
    tipo: ' bonus ',
    valor: ' 10 ',
    motivo: '  Ajuste   aprovado   pela equipe '
  });

  assert.deepEqual(valido, {
    valido: true,
    erros: {},
    dados: {
      tipo: 'bonus',
      valor: 10,
      motivo: 'Ajuste aprovado pela equipe'
    }
  });

  const punicao = validarAjuste({ tipo: 'punicao', valor: 1, motivo: 'WO' });
  assert.equal(punicao.valido, true);
  assert.deepEqual(punicao.dados, { tipo: 'punicao', valor: 1, motivo: 'WO' });

  const limite = validarAjuste({
    tipo: 'bonus',
    valor: 999,
    motivo: 'ab'.repeat(150)
  });
  assert.equal(limite.valido, true);
  assert.equal(limite.dados.valor, 999);
  assert.equal(limite.dados.motivo.length, 300);
});

test('validação aponta cada campo inválido do ajuste', () => {
  const vazio = validarAjuste({});
  assert.equal(vazio.valido, false);
  assert.match(vazio.erros.tipo, /bônus ou punição/);
  assert.match(vazio.erros.valor, /1 e 999/);
  assert.match(vazio.erros.motivo, /2 a 300/);
  assert.deepEqual(vazio.dados, { tipo: '', valor: null, motivo: '' });

  for (const valor of [0, 1000, -1, 1.5, '1.5', 'abc', '', null, '1e2', '10,5']) {
    const resultado = validarAjuste({ tipo: 'bonus', valor, motivo: 'Motivo' });
    assert.equal(resultado.valido, false, `valor inválido aceito: ${valor}`);
    assert.ok(resultado.erros.valor);
    assert.equal(resultado.dados.valor, null);
  }

  for (const tipo of ['', 'outro', null, undefined]) {
    const resultado = validarAjuste({ tipo, valor: 5, motivo: 'Motivo' });
    assert.equal(resultado.valido, false, `tipo inválido aceito: ${tipo}`);
    assert.ok(resultado.erros.tipo);
  }

  for (const motivo of ['', ' ', 'a', '  a  ', 'a'.repeat(301), null]) {
    const resultado = validarAjuste({ tipo: 'bonus', valor: 5, motivo });
    assert.equal(resultado.valido, false, `motivo inválido aceito: ${motivo}`);
    assert.ok(resultado.erros.motivo);
  }
});

test('ajuste só pode ser corrigido por quem gerencia e com a temporada aberta', () => {
  assert.equal(ajustePodeSerCorrigido({ temporada_encerrada_em: null }, true), true);
  assert.equal(ajustePodeSerCorrigido({ temporada_encerrada_em: undefined }, true), true);
  assert.equal(
    ajustePodeSerCorrigido({ temporada_encerrada_em: '2026-12-15T10:00:00Z' }, true),
    false
  );
  assert.equal(ajustePodeSerCorrigido({ temporada_encerrada_em: null }, false), false);
  assert.equal(ajustePodeSerCorrigido({}, false), false);
  assert.equal(ajustePodeSerCorrigido(null, true), true);
  assert.equal(ajustePodeSerCorrigido(null, false), false);
});
