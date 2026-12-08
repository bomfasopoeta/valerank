import test from 'node:test';
import assert from 'node:assert/strict';
import { gerarChaveamento, preencherRepescagem } from '../js/core/chaveamento.js';

function lados(quantidade) {
  return Array.from({ length: quantidade }, (_, indice) => `L${indice + 1}`);
}

function confrontosDaFase(chave, fase) {
  return chave.principal.filter((confronto) => confronto.fase === fase);
}

function idsConhecidos(chave) {
  const ids = new Set();

  for (const confronto of chave.preFase) {
    for (const id of confronto.vagas) ids.add(id);
  }
  for (const id of chave.classificadosDiretos) ids.add(id);

  for (const confronto of chave.principal) {
    for (const vaga of confronto.vagas) {
      if (vaga.tipo === 'lado') ids.add(vaga.ref);
    }
  }

  return ids;
}

function vagasAbertas(chave) {
  const abertas = [];
  for (const confronto of chave.principal) {
    for (const vaga of confronto.vagas) {
      if (vaga.tipo === 'repescagem') abertas.push(vaga);
    }
  }
  return abertas;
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
  assert.equal(confrontosDaFase(chave, 'primeira').length, 4);
  assert.equal(confrontosDaFase(chave, 'semifinal').length, 2);
  assert.equal(confrontosDaFase(chave, 'final').length, 1);
  assert.equal(chave.principal.length, 7);
  assert.deepEqual(idsConhecidos(chave), new Set(lados(8)));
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
  assert.deepEqual(idsConhecidos(chave), new Set(lados(16)));
});

test('13 lados em chave de 8: 5 pré-fases e 3 classificados diretos', () => {
  const chave = gerarChaveamento(lados(13), {
    tamanhoChave: 8,
    formato: 'pre-fase',
    embaralhar: false
  });

  assert.equal(chave.quantidadePreFase, 5);
  assert.equal(chave.quantidadeDiretos, 3);
  assert.deepEqual(chave.preFase[0].vagas, ['L1', 'L2']);
  assert.deepEqual(chave.preFase[4].vagas, ['L9', 'L10']);
  assert.deepEqual(chave.classificadosDiretos, ['L11', 'L12', 'L13']);
  assert.equal(chave.principal.length, 7);
  assert.deepEqual(idsConhecidos(chave), new Set(lados(13)));

  const primeiras = confrontosDaFase(chave, 'primeira');
  assert.equal(primeiras.length, 4);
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

  for (const confronto of confrontosDaFase(chave, 'primeira')) {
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
});

test('16 lados em chave de 8: 8 pré-fases e nenhum direto', () => {
  const chave = gerarChaveamento(lados(16), {
    tamanhoChave: 8,
    formato: 'pre-fase',
    embaralhar: false
  });

  assert.equal(chave.quantidadePreFase, 8);
  assert.equal(chave.quantidadeDiretos, 0);
  assert.equal(chave.classificadosDiretos.length, 0);
  assert.equal(chave.principal.length, 7);
  assert.deepEqual(idsConhecidos(chave), new Set(lados(16)));
});

test('17 lados em chave de 16: 1 pré-fase e 15 classificados diretos', () => {
  const chave = gerarChaveamento(lados(17), {
    tamanhoChave: 16,
    formato: 'pre-fase',
    embaralhar: false
  });

  assert.equal(chave.quantidadePreFase, 1);
  assert.equal(chave.quantidadeDiretos, 15);
  assert.equal(confrontosDaFase(chave, 'primeira').length, 8);
  assert.equal(confrontosDaFase(chave, 'segunda').length, 4);
  assert.equal(confrontosDaFase(chave, 'semifinal').length, 2);
  assert.equal(confrontosDaFase(chave, 'final').length, 1);
  assert.equal(chave.principal.length, 15);
  assert.deepEqual(idsConhecidos(chave), new Set(lados(17)));
});

test('26 lados em chave de 16: 10 pré-fases e 6 classificados diretos', () => {
  const chave = gerarChaveamento(lados(26), {
    tamanhoChave: 16,
    formato: 'pre-fase',
    embaralhar: false
  });

  assert.equal(chave.quantidadePreFase, 10);
  assert.equal(chave.quantidadeDiretos, 6);
  assert.equal(chave.principal.length, 15);
  assert.deepEqual(idsConhecidos(chave), new Set(lados(26)));
});

test('repescagem com 6 lados na chave de 8: 3 jogos e 2 vagas', () => {
  const chave = gerarChaveamento(lados(6), {
    tamanhoChave: 8,
    formato: 'repescagem',
    embaralhar: false
  });

  assert.equal(chave.tamanhoChave, 8);
  assert.equal(chave.formato, 'repescagem');
  assert.equal(chave.quantidadeConfrontosOriginais, 3);
  assert.equal(chave.quantidadeRepescagem, 2);
  assert.equal(chave.preFase.length, 0);
  assert.equal(chave.principal.length, 7);
  assert.equal(confrontosDaFase(chave, 'primeira').length, 4);
  assert.equal(vagasAbertas(chave).length, 2);

  const primeira = confrontosDaFase(chave, 'primeira');
  assert.deepEqual(primeira[0].vagas, [
    { tipo: 'lado', ref: 'L1' },
    { tipo: 'lado', ref: 'L2' }
  ]);
  assert.deepEqual(primeira[3].vagas.map((vaga) => vaga.tipo), ['repescagem', 'repescagem']);
  assert.equal(primeira[3].repescagem, true);
  assert.equal(primeira[0].repescagem, false);
});

test('repescagem com 7 lados na chave de 8: 3 jogos, 1 espera e 1 vaga', () => {
  const chave = gerarChaveamento(lados(7), {
    tamanhoChave: 8,
    formato: 'repescagem',
    embaralhar: false
  });

  assert.equal(chave.quantidadeConfrontosOriginais, 3);
  assert.equal(chave.quantidadeRepescagem, 1);
  assert.equal(confrontosDaFase(chave, 'primeira').length, 4);
  assert.equal(vagasAbertas(chave).length, 1);

  const ultima = confrontosDaFase(chave, 'primeira')[3];
  assert.deepEqual(ultima.vagas.map((vaga) => vaga.tipo), ['lado', 'repescagem']);
  assert.equal(ultima.vagas[0].ref, 'L7');
  assert.equal(ultima.repescagem, true);
});

test('repescagem com 13 lados na chave de 16: 3 vagas', () => {
  const chave = gerarChaveamento(lados(13), {
    tamanhoChave: 16,
    formato: 'repescagem',
    embaralhar: false
  });

  assert.equal(chave.quantidadeConfrontosOriginais, 6);
  assert.equal(chave.quantidadeRepescagem, 3);
  assert.equal(confrontosDaFase(chave, 'primeira').length, 8);
  assert.equal(vagasAbertas(chave).length, 3);
  assert.equal(chave.principal.length, 15);
});

test('repescagem com 11 lados na chave de 16: 5 vagas', () => {
  const chave = gerarChaveamento(lados(11), {
    tamanhoChave: 16,
    formato: 'repescagem',
    embaralhar: false
  });

  assert.equal(chave.quantidadeConfrontosOriginais, 5);
  assert.equal(chave.quantidadeRepescagem, 5);
  assert.equal(confrontosDaFase(chave, 'primeira').length, 8);
  assert.equal(vagasAbertas(chave).length, 5);
});

test('preencher repescagem fecha a chave e marca os repescados', () => {
  const chave = gerarChaveamento(lados(6), {
    tamanhoChave: 8,
    formato: 'repescagem',
    embaralhar: false
  });

  const cheia = preencherRepescagem(chave, ['L2', 'L4']);

  assert.equal(cheia.quantidadeRepescagem, 0);
  assert.equal(cheia.vagasRepescagem.length, 0);
  assert.deepEqual(cheia.repescados, ['L2', 'L4']);
  assert.equal(vagasAbertas(cheia).length, 0);

  const ultima = confrontosDaFase(cheia, 'primeira')[3];
  assert.deepEqual(ultima.vagas, [
    { tipo: 'lado', ref: 'L2', repescado: true },
    { tipo: 'lado', ref: 'L4', repescado: true }
  ]);

  assert.equal(vagasAbertas(chave).length, 2);
});

test('preencher repescagem respeita a lista de permitidos', () => {
  const chave = gerarChaveamento(lados(6), {
    tamanhoChave: 8,
    formato: 'repescagem',
    embaralhar: false
  });

  assert.throws(
    () => preencherRepescagem(chave, ['L2', 'L4'], { permitidos: ['L2'] }),
    /não está na lista de repescagem/
  );
  assert.throws(
    () => preencherRepescagem(chave, ['L2']),
    /precisa de 2 lados/
  );
  assert.throws(
    () => preencherRepescagem(chave, ['L2', 'L2']),
    /repetidos/
  );
});

test('recusa configurações sem lados suficientes ou acima do limite', () => {
  assert.throws(
    () => gerarChaveamento(lados(5), { tamanhoChave: 8, formato: 'repescagem' }),
    /faltam 3 vagas e só 2 perdedores/
  );
  assert.throws(
    () => gerarChaveamento(lados(10), { tamanhoChave: 16, formato: 'repescagem' }),
    /faltam 6 vagas e só 5 perdedores/
  );
  assert.throws(
    () => gerarChaveamento(lados(17), { tamanhoChave: 8, formato: 'pre-fase' }),
    /no máximo 16/
  );
  assert.throws(
    () => gerarChaveamento(lados(27), { tamanhoChave: 16, formato: 'pre-fase' }),
    /no máximo 26/
  );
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
    () => gerarChaveamento(lados(8), { tamanhoChave: 8, formato: 'repescagem' }),
    /menos de 8/
  );
  assert.throws(
    () => gerarChaveamento(lados(8), { tamanhoChave: 8, formato: 'pre-fase' }),
    /mais de 8/
  );
});

test('recusa lados repetidos e ordem incompleta', () => {
  assert.throws(
    () => gerarChaveamento(['A', 'A'], { tamanhoChave: 8, formato: 'direta' }),
    /repetidos/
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

test('a ordem informada controla a pré-fase e a repescagem', () => {
  const preFase = gerarChaveamento(lados(13), {
    tamanhoChave: 8,
    formato: 'pre-fase',
    ordem: [...lados(13)].reverse()
  });
  assert.deepEqual(preFase.preFase[0].vagas, ['L13', 'L12']);
  assert.deepEqual(preFase.classificadosDiretos, ['L3', 'L2', 'L1']);

  const repescagem = gerarChaveamento(lados(6), {
    tamanhoChave: 8,
    formato: 'repescagem',
    ordem: [...lados(6)].reverse()
  });
  assert.deepEqual(confrontosDaFase(repescagem, 'primeira')[0].vagas, [
    { tipo: 'lado', ref: 'L6' },
    { tipo: 'lado', ref: 'L5' }
  ]);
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
