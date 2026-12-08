import test from 'node:test';
import assert from 'node:assert/strict';
import {
  listarPerdedoresDisponiveis,
  montarChaveamento,
  montarEntradaPontuacao,
  preencherRepescagemDaEdicao,
  resumoPublicacao,
  sugerirNumeroEdicao,
  validarEdicao,
  validarParticipantes
} from '../js/core/edicao.js';

function lados(quantidade) {
  return Array.from({ length: quantidade }, (_, indice) => ({
    id: `L${indice + 1}`,
    nome: `Lado ${indice + 1}`,
    integrantes: [`mc${indice + 1}`]
  }));
}

const EDICAO_OK = {
  numero: 1,
  data: '2026-12-08',
  temporada_id: 'temp-1',
  tamanho_lado: 1,
  lados_por_confronto: 2,
  rounds: 3,
  tamanho_chave: 8,
  formato_chave: 'direta',
  conta_pontos: true,
  especial: false,
  wo_ausente_pontua: null,
  wo_como_twolala: false
};

test('sugere o próximo número da edição', () => {
  assert.equal(sugerirNumeroEdicao([]), 1);
  assert.equal(sugerirNumeroEdicao([{ numero: 1 }, { numero: 3 }, { numero: 2 }]), 4);
  assert.equal(sugerirNumeroEdicao([{ numero: 'x' }, { numero: 7 }]), 8);
});

test('valida o cabeçalho da edição', () => {
  assert.deepEqual(validarEdicao(EDICAO_OK), {});

  const erros = validarEdicao({});
  assert.ok(erros.numero);
  assert.ok(erros.data);
  assert.ok(erros.temporada_id);
  assert.ok(erros.tamanho_lado);
  assert.ok(erros.lados_por_confronto);
  assert.ok(erros.rounds);
  assert.ok(erros.tamanho_chave);
  assert.ok(erros.formato_chave);
  assert.ok(erros.conta_pontos);

  assert.ok(validarEdicao({ ...EDICAO_OK, data: '2026-13-01' }).data);
  assert.ok(validarEdicao({ ...EDICAO_OK, numero: 0 }).numero);
  assert.ok(validarEdicao({ ...EDICAO_OK, tamanho_chave: 4 }).tamanho_chave);
});

test('valida edição especial com multiplicador ou bônus', () => {
  const multiplicador = {
    ...EDICAO_OK,
    especial: true,
    especial_nome: 'Aniversário',
    especial_efeito: 'multiplicador',
    especial_multiplicador: 2,
    especial_afeta_twolala: true
  };
  assert.deepEqual(validarEdicao(multiplicador), {});

  const bonus = {
    ...EDICAO_OK,
    especial: true,
    especial_nome: 'Bônus',
    especial_efeito: 'bonus',
    especial_bonus: 2,
    especial_afeta_twolala: false
  };
  assert.deepEqual(validarEdicao(bonus), {});

  assert.ok(validarEdicao({ ...multiplicador, especial_nome: 'X' }).especial_nome);
  assert.ok(validarEdicao({ ...multiplicador, especial_multiplicador: 0 }).especial_multiplicador);
  assert.ok(validarEdicao({ ...bonus, especial_bonus: -1 }).especial_bonus);
  assert.ok(validarEdicao({ ...bonus, especial_efeito: 'tabela' }).especial_efeito);
});

test('valida participantes e impede MC em dois lados', () => {
  const participantes = lados(8);
  assert.deepEqual(validarParticipantes(participantes, { tamanhoLado: 1 }), {});

  const repetido = [
    { id: 'A', integrantes: ['mc1'] },
    { id: 'B', integrantes: ['mc1'] }
  ];
  const erros = validarParticipantes(repetido, { tamanhoLado: 1 });
  assert.ok(erros.lado_1_integrantes);

  assert.ok(validarParticipantes([{ id: 'A', integrantes: [] }], { tamanhoLado: 1 }).lado_0_integrantes);
  assert.ok(validarParticipantes([], { tamanhoLado: 1 }).geral);
});

test('monta a chave de 8 direta, de 8 com pré-fase e de 8 com repescagem', () => {
  const direta = montarChaveamento(
    { tamanho_chave: 8, formato_chave: 'direta', lados_por_confronto: 2 },
    lados(8),
    { embaralhar: false }
  );
  assert.equal(direta.principal.length, 7);

  const preFase = montarChaveamento(
    { tamanho_chave: 8, formato_chave: 'pre-fase', lados_por_confronto: 2 },
    lados(13),
    { embaralhar: false }
  );
  assert.equal(preFase.quantidadePreFase, 5);

  const repescagem = montarChaveamento(
    { tamanho_chave: 8, formato_chave: 'repescagem', lados_por_confronto: 2 },
    lados(6),
    { embaralhar: false }
  );
  assert.equal(repescagem.quantidadeRepescagem, 2);

  assert.throws(
    () => montarChaveamento(
      { tamanho_chave: 8, formato_chave: 'direta', lados_por_confronto: 3 },
      lados(8)
    ),
    /3 lados por confronto/
  );
});

test('lista os perdedores que ainda podem ser repescados', () => {
  const confrontos = [
    { id: 'p1-1', fase: 'primeira', lados: ['A', 'B'], vencedor: 'A', repescagem: false },
    { id: 'p1-2', fase: 'primeira', lados: ['C', 'D'], vencedor: 'C', repescagem: false },
    { id: 'p1-3', fase: 'primeira', lados: ['E', 'F'], vencedor: 'E', repescagem: false }
  ];

  assert.deepEqual(
    listarPerdedoresDisponiveis(confrontos).map((item) => item.ladoId),
    ['B', 'D', 'F']
  );

  const comRepescagem = [
    ...confrontos,
    { id: 'p1-4', fase: 'primeira', lados: ['B', 'D'], vencedor: 'B', repescagem: true },
    { id: 's1', fase: 'semifinal', lados: ['A', 'C'], vencedor: 'A', repescagem: false }
  ];

  assert.deepEqual(
    listarPerdedoresDisponiveis(comRepescagem).map((item) => item.ladoId),
    ['F']
  );

  const comWo = [
    {
      id: 'p1-1',
      fase: 'primeira',
      lados: ['A', 'B'],
      vencedor: 'A',
      wo: true,
      ausente: 'B',
      repescagem: false
    }
  ];
  assert.deepEqual(listarPerdedoresDisponiveis(comWo), [
    { ladoId: 'B', confrontoId: 'p1-1', ausente: true }
  ]);
});

test('preenche a repescagem somente com quem está na lista', () => {
  const chave = montarChaveamento(
    { tamanho_chave: 8, formato_chave: 'repescagem', lados_por_confronto: 2 },
    lados(6),
    { embaralhar: false }
  );

  const cheia = preencherRepescagemDaEdicao(chave, ['B', 'D', 'F'], ['B', 'D']);
  assert.equal(cheia.quantidadeRepescagem, 0);
  assert.deepEqual(cheia.repescados, ['B', 'D']);

  assert.throws(
    () => preencherRepescagemDaEdicao(chave, ['B', 'D'], ['B', 'X']),
    /não está na lista de repescagem/
  );
});

test('monta a pontuação da edição, com especial e somente registro', () => {
  const ladosPontuacao = [
    { id: 'A', integrantes: ['mc1'] },
    { id: 'B', integrantes: ['mc2'] }
  ];
  const confrontos = [
    { id: 'f1', fase: 'final', lados: ['A', 'B'], vencedor: 'A', placar: { A: 2, B: 0 }, rounds: 3 }
  ];
  const regras_snapshot = {
    pontosPorFase: { vice: 3, campeao: 5 },
    pontosTwolala: 1,
    twolalaPreFase: false,
    desempate: ['pontos']
  };

  const normal = montarEntradaPontuacao({
    edicao: { ...EDICAO_OK, regras_snapshot },
    lados: ladosPontuacao,
    confrontos
  });
  const normalPorLado = Object.fromEntries(normal.lados.map((lado) => [lado.id, lado]));
  assert.equal(normalPorLado.A.pontos, 6);
  assert.equal(normalPorLado.B.pontos, 3);

  const multiplicada = montarEntradaPontuacao({
    edicao: {
      ...EDICAO_OK,
      regras_snapshot,
      especial: true,
      especial_efeito: 'multiplicador',
      especial_multiplicador: 2,
      especial_afeta_twolala: false
    },
    lados: ladosPontuacao,
    confrontos
  });
  const multiplicadaPorLado = Object.fromEntries(
    multiplicada.lados.map((lado) => [lado.id, lado])
  );
  assert.equal(multiplicadaPorLado.A.pontos, 11);
  assert.equal(multiplicadaPorLado.B.pontos, 6);

  const registro = montarEntradaPontuacao({
    edicao: { ...EDICAO_OK, regras_snapshot, conta_pontos: false },
    lados: ladosPontuacao,
    confrontos
  });
  const registroPorLado = Object.fromEntries(registro.lados.map((lado) => [lado.id, lado]));
  assert.equal(registroPorLado.A.pontos, 0);
  assert.equal(registroPorLado.A.twolalas, 1);
  assert.equal(registroPorLado.A.campeao, true);
});

test('resume a publicação e lista as pendências', () => {
  const edicao = {
    tamanho_chave: 8,
    wo_ausente_pontua: null,
    regras_snapshot: {
      pontosPorFase: { primeira: 1, semifinal: 2, vice: 3, campeao: 5 },
      pontosTwolala: 1,
      desempate: ['pontos']
    }
  };
  const confrontos = [
    { id: 'p1-1', fase: 'primeira', lados: ['A', 'B'], vencedor: 'A' },
    { id: 'p1-2', fase: 'primeira', lados: ['C', 'D'], vencedor: 'C' },
    { id: 's1', fase: 'semifinal', lados: ['A', 'C'], vencedor: 'A' },
    { id: 'f1', fase: 'final', lados: ['A', 'C'], vencedor: 'A' }
  ];

  const completo = resumoPublicacao({
    edicao,
    chave: { quantidadeRepescagem: 0 },
    confrontos,
    temporadaAberta: true
  });
  assert.equal(completo.podePublicar, true);
  assert.deepEqual(completo.pendencias, []);

  const incompleto = resumoPublicacao({
    edicao: { ...edicao, tamanho_chave: 16 },
    chave: { quantidadeRepescagem: 2 },
    confrontos: [{ id: 'p1-1', fase: 'primeira', lados: ['A'], vencedor: null }],
    temporadaAberta: false
  });
  assert.equal(incompleto.podePublicar, false);
  assert.ok(incompleto.pendencias.some((item) => item.includes('temporada')));
  assert.ok(incompleto.pendencias.some((item) => item.includes('repescagem')));
  assert.ok(incompleto.pendencias.some((item) => item.includes('segunda')));
  assert.ok(incompleto.pendencias.some((item) => item.includes('final')));
});
