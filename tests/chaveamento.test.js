import test from 'node:test';
import assert from 'node:assert/strict';
import { gerarChaveamento } from '../js/core/chaveamento.js';

function lados(quantidade) {
  return Array.from({ length: quantidade }, (_, indice) => `L${indice + 1}`);
}

function idsDoChaveamento(chave) {
  const ids = new Set();

  for (const confronto of chave.preFase) {
    for (const id of confronto.vagas) ids.add(id);
  }
  for (const id of chave.classificadosDiretos) ids.add(id);

  if (chave.preFase.length === 0) {
    for (const confronto of chave.principal.filter((item) => item.rodada === 1)) {
      for (const vaga of confronto.vagas) {
        if (vaga.tipo === 'lado') ids.add(vaga.ref);
      }
    }
  }

  return ids;
}

function confrontosDaFase(chave, fase) {
  return chave.principal.filter((confronto) => confronto.fase === fase);
}

test('chave de 8 direta: quartas, semifinal e final', () => {
  const chave = gerarChaveamento(lados(8), {
    tamanhoChave: 8,
    formato: 'direta',
    embaralhar: false
  });

  assert.equal(chave.tamanhoChave, 8);
  assert.equal(chave.formato, 'direta');
  assert.equal(chave.quantidadePreFase, 0);
  assert.equal(chave.preFase.length, 0);
  assert.equal(chave.classificadosDiretos.length, 0);
  assert.equal(confrontosDaFase(chave, 'primeira').length, 4);
  assert.equal(confrontosDaFase(chave, 'semifinal').length, 2);
  assert.equal(confrontosDaFase(chave, 'final').length, 1);
  assert.equal(chave.principal.length, 7);
  assert.deepEqual(idsDoChaveamento(chave), new Set(lados(8)));
});

test('chave de 16 direta: primeira, segunda, semifinal e final', () => {
  const chave = gerarChaveamento(lados(16), {
    tamanhoChave: 16,
    formato: 'direta',
    embaralhar: false
  });

  assert.equal(chave.tamanhoChave, 16);
  assert.equal(chave.quantidadePreFase, 0);
  assert.equal(confrontosDaFase(chave, 'primeira').length, 8);
  assert.equal(confrontosDaFase(chave, 'segunda').length, 4);
  assert.equal(confrontosDaFase(chave, 'semifinal').length, 2);
  assert.equal(confrontosDaFase(chave, 'final').length, 1);
  assert.equal(chave.principal.length, 15);
  assert.deepEqual(idsDoChaveamento(chave), new Set(lados(16)));
});

test('13 lados em chave de 8: 5 pré-fases e 3 classificados diretos', () => {
  const chave = gerarChaveamento(lados(13), {
    tamanhoChave: 8,
    formato: 'pre-fase',
    embaralhar: false
  });

  assert.equal(chave.tamanhoChave, 8);
  assert.equal(chave.formato, 'pre-fase');
  assert.equal(chave.quantidadePreFase, 5);
  assert.equal(chave.quantidadeDiretos, 3);
  assert.deepEqual(chave.preFase[0].vagas, ['L1', 'L2']);
  assert.deepEqual(chave.preFase[4].vagas, ['L9', 'L10']);
  assert.deepEqual(chave.classificadosDiretos, ['L11', 'L12', 'L13']);
  assert.equal(chave.principal.length, 7);
  assert.deepEqual(idsDoChaveamento(chave), new Set(lados(13)));

  const primeiras = confrontosDaFase(chave, 'primeira');
  assert.equal(primeiras.length, 4);
  assert.equal(primeiras.filter((confronto) =>
    confronto.vagas.every((vaga) => vaga.tipo === 'vencedor')
  ).length, 1);
  assert.equal(primeiras.filter((confronto) =>
    confronto.vagas.some((vaga) => vaga.tipo === 'lado')
  ).length, 3);

  const idsPrimeira = new Set(primeiras.map((confronto) => confronto.id));
  for (const confronto of chave.preFase) {
    assert.ok(idsPrimeira.has(confronto.proximoId));
  }
});

test('12 lados em chave de 8: 4 pré-fases e 4 classificados diretos', () => {
  const chave = gerarChaveamento(lados(12), {
    tamanhoChave: 8,
    formato: 'pre-fase',
    embaralhar: false
  });

  assert.equal(chave.quantidadePreFase, 4);
  assert.equal(chave.quantidadeDiretos, 4);
  assert.deepEqual(chave.classificadosDiretos, ['L9', 'L10', 'L11', 'L12']);
  assert.equal(chave.principal.length, 7);

  const primeiras = confrontosDaFase(chave, 'primeira');
  assert.equal(primeiras.length, 4);
  for (const confronto of primeiras) {
    assert.equal(confronto.vagas.filter((vaga) => vaga.tipo === 'vencedor').length, 1);
    assert.equal(confronto.vagas.filter((vaga) => vaga.tipo === 'lado').length, 1);
  }
});

test('15 lados em chave de 8: 7 pré-fases e 1 classificado direto', () => {
  const chave = gerarChaveamento(lados(15), {
    tamanhoChave: 8,
    formato: 'pre-fase',
    embaralhar: false
  });

  assert.equal(chave.quantidadePreFase, 7);
  assert.equal(chave.quantidadeDiretos, 1);
  assert.deepEqual(chave.classificadosDiretos, ['L15']);

  const primeiras = confrontosDaFase(chave, 'primeira');
  assert.equal(primeiras.length, 4);
  assert.equal(primeiras.filter((confronto) =>
    confronto.vagas.some((vaga) => vaga.tipo === 'lado')
  ).length, 1);
  assert.equal(primeiras.filter((confronto) =>
    confronto.vagas.every((vaga) => vaga.tipo === 'vencedor')
  ).length, 3);
});

test('17 lados em chave de 16: 1 pré-fase e 15 classificados diretos', () => {
  const chave = gerarChaveamento(lados(17), {
    tamanhoChave: 16,
    formato: 'pre-fase',
    embaralhar: false
  });

  assert.equal(chave.tamanhoChave, 16);
  assert.equal(chave.quantidadePreFase, 1);
  assert.equal(chave.quantidadeDiretos, 15);
  assert.equal(confrontosDaFase(chave, 'primeira').length, 8);
  assert.equal(confrontosDaFase(chave, 'segunda').length, 4);
  assert.equal(confrontosDaFase(chave, 'semifinal').length, 2);
  assert.equal(confrontosDaFase(chave, 'final').length, 1);
  assert.equal(chave.principal.length, 15);
  assert.deepEqual(idsDoChaveamento(chave), new Set(lados(17)));

  const primeiras = confrontosDaFase(chave, 'primeira');
  assert.equal(primeiras.filter((confronto) =>
    confronto.vagas.some((vaga) => vaga.tipo === 'vencedor')
  ).length, 1);
});

test('repescagem em chave de 16: os lados já incluem os repescados', () => {
  const chave = gerarChaveamento(lados(16), {
    tamanhoChave: 16,
    formato: 'repescagem',
    embaralhar: false
  });

  assert.equal(chave.formato, 'repescagem');
  assert.equal(chave.quantidadePreFase, 0);
  assert.equal(chave.preFase.length, 0);
  assert.equal(chave.principal.length, 15);
  assert.deepEqual(idsDoChaveamento(chave), new Set(lados(16)));
});

test('repescagem em chave de 8: quartas, semifinal e final', () => {
  const chave = gerarChaveamento(lados(8), {
    tamanhoChave: 8,
    formato: 'repescagem',
    embaralhar: false
  });

  assert.equal(chave.tamanhoChave, 8);
  assert.equal(chave.formato, 'repescagem');
  assert.equal(chave.quantidadePreFase, 0);
  assert.equal(chave.preFase.length, 0);
  assert.equal(confrontosDaFase(chave, 'primeira').length, 4);
  assert.equal(confrontosDaFase(chave, 'semifinal').length, 2);
  assert.equal(confrontosDaFase(chave, 'final').length, 1);
  assert.deepEqual(idsDoChaveamento(chave), new Set(lados(8)));
});

test('recusa chaves de 2 e 4, formatos inválidos e quantidades incompatíveis', () => {
  assert.throws(
    () => gerarChaveamento(lados(8), { tamanhoChave: 2, formato: 'direta' }),
    /8 ou 16/
  );
  assert.throws(
    () => gerarChaveamento(lados(8), { tamanhoChave: 4, formato: 'direta' }),
    /8 ou 16/
  );
  assert.throws(
    () => gerarChaveamento(lados(8), { tamanhoChave: 32, formato: 'direta' }),
    /8 ou 16/
  );
  assert.throws(
    () => gerarChaveamento(lados(8), { tamanhoChave: 8, formato: 'livre' }),
    /direta, pré-fase ou repescagem/
  );
  assert.throws(
    () => gerarChaveamento(lados(13), { tamanhoChave: 8, formato: 'direta' }),
    /exatamente 8/
  );
  assert.throws(
    () => gerarChaveamento(lados(13), { tamanhoChave: 16, formato: 'repescagem' }),
    /exatamente 16/
  );
  assert.throws(
    () => gerarChaveamento(lados(8), { tamanhoChave: 8, formato: 'pre-fase' }),
    /mais de 8/
  );
  assert.throws(
    () => gerarChaveamento(lados(17), { tamanhoChave: 8, formato: 'pre-fase' }),
    /no máximo 16/
  );
});

test('recusa lados repetidos e ordem incompleta', () => {
  assert.throws(
    () => gerarChaveamento(['A', 'A'], { tamanhoChave: 8, formato: 'direta' }),
    /repetidos/
  );
  assert.throws(
    () => gerarChaveamento(['A', 'B'], { tamanhoChave: 8, formato: 'direta' }),
    /exatamente 8/
  );
  assert.throws(
    () => gerarChaveamento(lados(8), {
      tamanhoChave: 8,
      formato: 'direta',
      ordem: lados(7)
    }),
    /todos os lados/
  );
});

test('a ordem informada controla quem vai para a pré-fase', () => {
  const chave = gerarChaveamento(lados(13), {
    tamanhoChave: 8,
    formato: 'pre-fase',
    ordem: [...lados(13)].reverse()
  });

  assert.deepEqual(chave.preFase[0].vagas, ['L13', 'L12']);
  assert.deepEqual(chave.preFase[4].vagas, ['L5', 'L4']);
  assert.deepEqual(chave.classificadosDiretos, ['L3', 'L2', 'L1']);
});

test('embaralhar desligado preserva a ordem dos lados', () => {
  const chave = gerarChaveamento(lados(13), {
    tamanhoChave: 8,
    formato: 'pre-fase',
    embaralhar: false
  });

  assert.deepEqual(chave.preFase[0].vagas, ['L1', 'L2']);
  assert.deepEqual(chave.preFase[1].vagas, ['L3', 'L4']);
  assert.deepEqual(chave.classificadosDiretos, ['L11', 'L12', 'L13']);
});
