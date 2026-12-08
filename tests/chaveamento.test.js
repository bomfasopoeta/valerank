import test from 'node:test';
import assert from 'node:assert/strict';
import {
  gerarChaveamento,
  maiorPotenciaMenorOuIgual,
  rotulosDasFases
} from '../js/core/chaveamento.js';

function lados(quantidade) {
  return Array.from({ length: quantidade }, (_, indice) => `L${indice + 1}`);
}

function idsDoChaveamento(chave) {
  const ids = new Set();
  for (const confronto of chave.preFase) {
    for (const id of confronto.vagas) ids.add(id);
  }
  for (const id of chave.classificadosDiretos) ids.add(id);
  return ids;
}

function confrontosDaFase(chave, fase) {
  return chave.principal.filter((confronto) => confronto.fase === fase);
}

test('maior potência e rótulos das fases', () => {
  assert.equal(maiorPotenciaMenorOuIgual(2), 2);
  assert.equal(maiorPotenciaMenorOuIgual(3), 2);
  assert.equal(maiorPotenciaMenorOuIgual(8), 8);
  assert.equal(maiorPotenciaMenorOuIgual(11), 8);
  assert.equal(maiorPotenciaMenorOuIgual(17), 16);
  assert.equal(maiorPotenciaMenorOuIgual(20), 16);

  assert.deepEqual(rotulosDasFases(1), ['final']);
  assert.deepEqual(rotulosDasFases(2), ['semifinal', 'final']);
  assert.deepEqual(rotulosDasFases(3), ['primeira', 'semifinal', 'final']);
  assert.deepEqual(rotulosDasFases(4), ['primeira', 'segunda', 'semifinal', 'final']);
});

test('2 lados: final direta', () => {
  const chave = gerarChaveamento(lados(2), { embaralhar: false });

  assert.equal(chave.potencia, 2);
  assert.equal(chave.preFase.length, 0);
  assert.deepEqual(chave.classificadosDiretos, ['L1', 'L2']);
  assert.equal(chave.principal.length, 1);
  assert.equal(chave.principal[0].fase, 'final');
  assert.deepEqual(idsDoChaveamento(chave), new Set(['L1', 'L2']));
});

test('3 lados: 1 confronto de pré-fase e 1 classificado direto', () => {
  const chave = gerarChaveamento(lados(3), { embaralhar: false });

  assert.equal(chave.potencia, 2);
  assert.equal(chave.preFase.length, 1);
  assert.deepEqual(chave.preFase[0].vagas, ['L1', 'L2']);
  assert.deepEqual(chave.classificadosDiretos, ['L3']);
  assert.equal(chave.principal.length, 1);
  assert.equal(chave.principal[0].fase, 'final');
  assert.deepEqual(chave.principal[0].vagas, [
    { tipo: 'vencedor', ref: 'pre-1' },
    { tipo: 'lado', ref: 'L3' }
  ]);
  assert.equal(chave.preFase[0].proximoId, chave.principal[0].id);
  assert.deepEqual(idsDoChaveamento(chave), new Set(['L1', 'L2', 'L3']));
});

test('8 lados: quartas, semifinal e final sem pré-fase', () => {
  const chave = gerarChaveamento(lados(8), { embaralhar: false });

  assert.equal(chave.potencia, 8);
  assert.equal(chave.preFase.length, 0);
  assert.equal(chave.classificadosDiretos.length, 8);
  assert.equal(confrontosDaFase(chave, 'primeira').length, 4);
  assert.equal(confrontosDaFase(chave, 'semifinal').length, 2);
  assert.equal(confrontosDaFase(chave, 'final').length, 1);
  assert.equal(chave.principal.length, 7);
  assert.deepEqual(idsDoChaveamento(chave), new Set(lados(8)));
});

test('11 lados: 3 confrontos de pré-fase e 5 classificados diretos', () => {
  const chave = gerarChaveamento(lados(11), { embaralhar: false });

  assert.equal(chave.potencia, 8);
  assert.equal(chave.preFase.length, 3);
  assert.equal(chave.classificadosDiretos.length, 5);
  assert.equal(chave.principal.length, 7);
  assert.deepEqual(idsDoChaveamento(chave), new Set(lados(11)));

  const primeiras = confrontosDaFase(chave, 'primeira');
  assert.equal(primeiras.length, 4);
  const comPreFase = primeiras.filter((confronto) =>
    confronto.vagas.some((vaga) => vaga.tipo === 'vencedor')
  );
  assert.equal(comPreFase.length, 3);

  for (const confronto of comPreFase) {
    assert.equal(confronto.vagas.filter((vaga) => vaga.tipo === 'vencedor').length, 1);
    assert.equal(confronto.vagas.filter((vaga) => vaga.tipo === 'lado').length, 1);
  }

  const idsPrimeira = new Set(primeiras.map((confronto) => confronto.id));
  for (const confronto of chave.preFase) {
    assert.ok(idsPrimeira.has(confronto.proximoId));
  }
});

test('17 lados: 1 confronto de pré-fase e 15 classificados diretos', () => {
  const chave = gerarChaveamento(lados(17), { embaralhar: false });

  assert.equal(chave.potencia, 16);
  assert.equal(chave.preFase.length, 1);
  assert.equal(chave.classificadosDiretos.length, 15);
  assert.equal(confrontosDaFase(chave, 'primeira').length, 8);
  assert.equal(confrontosDaFase(chave, 'segunda').length, 4);
  assert.equal(confrontosDaFase(chave, 'semifinal').length, 2);
  assert.equal(confrontosDaFase(chave, 'final').length, 1);
  assert.equal(chave.principal.length, 15);
  assert.deepEqual(idsDoChaveamento(chave), new Set(lados(17)));

  const primeiras = confrontosDaFase(chave, 'primeira');
  const comPreFase = primeiras.filter((confronto) =>
    confronto.vagas.some((vaga) => vaga.tipo === 'vencedor')
  );
  assert.equal(comPreFase.length, 1);
});

test('20 lados: 4 confrontos de pré-fase e 12 classificados diretos', () => {
  const chave = gerarChaveamento(lados(20), { embaralhar: false });

  assert.equal(chave.potencia, 16);
  assert.equal(chave.preFase.length, 4);
  assert.equal(chave.classificadosDiretos.length, 12);
  assert.equal(chave.principal.length, 15);
  assert.deepEqual(idsDoChaveamento(chave), new Set(lados(20)));

  const primeiras = confrontosDaFase(chave, 'primeira');
  const comPreFase = primeiras.filter((confronto) =>
    confronto.vagas.some((vaga) => vaga.tipo === 'vencedor')
  );
  assert.equal(comPreFase.length, 4);
});

test('recusa quantidade inválida e lados repetidos', () => {
  assert.throws(() => gerarChaveamento([]), /pelo menos 2 lados/);
  assert.throws(() => gerarChaveamento(['A']), /pelo menos 2 lados/);
  assert.throws(() => gerarChaveamento(['A', 'A']), /repetidos/);
  assert.throws(() => gerarChaveamento([{ id: '' }, 'B']), /precisa de um id/);
});

test('a ordem é preservada quando o sorteio é desligado', () => {
  const chave = gerarChaveamento(lados(11), { embaralhar: false });

  assert.deepEqual(chave.preFase[0].vagas, ['L1', 'L2']);
  assert.deepEqual(chave.preFase[1].vagas, ['L3', 'L4']);
  assert.deepEqual(chave.preFase[2].vagas, ['L5', 'L6']);
  assert.deepEqual(chave.classificadosDiretos, ['L7', 'L8', 'L9', 'L10', 'L11']);
});
