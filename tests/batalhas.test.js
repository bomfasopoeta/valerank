import test from 'node:test';
import assert from 'node:assert/strict';
import {
  caminhoFoto,
  chaveDeLinhas,
  extensaoFoto,
  montarBatalhaPayload,
  montarRegrasPayload,
  resumoChecklist,
  rotuloDia,
  rotuloFrequencia,
  rotuloPapelBatalha,
  temporadaAberta,
  urlFoto,
  validarBatalha,
  validarFoto,
  validarNomeTemporada,
  validarRegras
} from '../js/core/batalhas.js';

const BATALHA_OK = {
  nome: 'Batalha do Vale',
  cidade: 'São Paulo',
  endereco: 'Rua das Rimas, 10',
  dia_semana: 'sexta',
  frequencia: 'semanal',
  frequencia_detalhe: '',
  descricao: ''
};

test('valida batalha completa e aponta os campos obrigatórios', () => {
  assert.deepEqual(validarBatalha(BATALHA_OK), {});

  const erros = validarBatalha({});
  assert.ok(erros.nome);
  assert.ok(erros.cidade);
  assert.ok(erros.endereco);
  assert.ok(erros.frequencia);
  assert.equal(erros.dia_semana, undefined);
});

test('dia vazio vale como sem dia fixo e dia inválido é recusado', () => {
  assert.equal(validarBatalha({ ...BATALHA_OK, dia_semana: '' }).dia_semana, undefined);
  assert.match(
    validarBatalha({ ...BATALHA_OK, dia_semana: 'feriado' }).dia_semana,
    /dia da semana válido/
  );
});

test('frequência outra exige explicação', () => {
  const semDetalhe = validarBatalha({ ...BATALHA_OK, frequencia: 'outra', frequencia_detalhe: '' });
  assert.ok(semDetalhe.frequencia_detalhe);

  const comDetalhe = validarBatalha({
    ...BATALHA_OK,
    frequencia: 'outra',
    frequencia_detalhe: 'Todo primeiro sábado'
  });
  assert.deepEqual(comDetalhe, {});
});

test('limites de tamanho são respeitados', () => {
  assert.ok(validarBatalha({ ...BATALHA_OK, nome: 'A' }).nome);
  assert.ok(validarBatalha({ ...BATALHA_OK, cidade: 'A'.repeat(81) }).cidade);
  assert.ok(validarBatalha({ ...BATALHA_OK, endereco: 'A'.repeat(161) }).endereco);
  assert.ok(validarBatalha({ ...BATALHA_OK, descricao: 'A'.repeat(501) }).descricao);
});

test('payload normaliza textos e limpa detalhe fora de "outra"', () => {
  assert.deepEqual(
    montarBatalhaPayload({
      nome: '  Batalha   do Vale ',
      cidade: ' São Paulo ',
      endereco: ' Rua   das Rimas, 10 ',
      dia_semana: '',
      frequencia: 'semanal',
      frequencia_detalhe: 'texto que sobrou',
      descricao: '  '
    }),
    {
      p_nome: 'Batalha do Vale',
      p_cidade: 'São Paulo',
      p_endereco: 'Rua das Rimas, 10',
      p_dia_semana: null,
      p_frequencia: 'semanal',
      p_frequencia_detalhe: null,
      p_descricao: null
    }
  );
});

test('rótulos de dia, frequência e papel', () => {
  assert.equal(rotuloDia('sabado'), 'Sábado');
  assert.equal(rotuloDia(null), 'Sem dia fixo');
  assert.equal(rotuloFrequencia('quinzenal'), 'Quinzenal');
  assert.equal(rotuloFrequencia('outra', 'Todo dia 5'), 'Outra: Todo dia 5');
  assert.equal(rotuloPapelBatalha('responsavel'), 'Responsável');
  assert.equal(rotuloPapelBatalha('coorganizador'), 'Co-organizador');
});

test('nome de temporada exige de 2 a 80 caracteres', () => {
  assert.equal(validarNomeTemporada('Temporada 2026'), null);
  assert.match(validarNomeTemporada(' '), /pelo menos 2/);
  assert.match(validarNomeTemporada('A'.repeat(81)), /80 caracteres/);
});

test('foto valida tipo, tamanho e extensão', () => {
  assert.equal(validarFoto({ type: 'image/jpeg', size: 1000 }), null);
  assert.equal(validarFoto({ type: 'image/webp', size: 2 * 1024 * 1024 }), null);
  assert.match(validarFoto({ type: 'image/gif', size: 1000 }), /JPG, PNG ou WebP/);
  assert.match(validarFoto({ type: 'image/png', size: 2 * 1024 * 1024 + 1 }), /2 MB/);
  assert.match(validarFoto({ type: 'image/png', size: 0 }), /vazio/);

  assert.equal(extensaoFoto({ type: 'image/png' }), 'png');
  assert.equal(extensaoFoto({ type: 'image/webp' }), 'webp');
  assert.equal(extensaoFoto({ type: 'image/jpeg' }), 'jpg');
  assert.equal(extensaoFoto({ type: 'application/octet-stream' }), 'jpg');
});

test('URL e caminho da foto codificam cada parte', () => {
  assert.equal(urlFoto(null), null);
  assert.equal(caminhoFoto('abc', 'foto 1.jpg'), 'abc/foto 1.jpg');
  assert.match(urlFoto('abc/foto 1.jpg'), /\/batalhas\/abc\/foto%201\.jpg$/);
});

test('regras exigem twolala, desempate completo e pelo menos uma chave', () => {
  const base = {
    pontos_twolala: '1',
    twolala_pre_fase: false,
    desempate: ['pontos', 'twolalas', 'titulos', 'vices', 'participacoes'],
    usa8: true,
    usa16: false,
    chave8: { primeira: '1', semifinal: '2', vice: '3', campeao: '5' },
    chave16: {}
  };
  assert.deepEqual(validarRegras(base), {});

  assert.ok(validarRegras({ ...base, pontos_twolala: '' }).pontos_twolala);
  assert.ok(validarRegras({ ...base, pontos_twolala: '-1' }).pontos_twolala);
  assert.ok(validarRegras({ ...base, usa8: false, usa16: false }).chaves);
  assert.ok(validarRegras({ ...base, desempate: ['pontos', 'pontos', 'titulos', 'vices', 'participacoes'] }).desempate);
  assert.ok(validarRegras({ ...base, desempate: ['pontos'] }).desempate);
  assert.ok(validarRegras({ ...base, chave8: { ...base.chave8, campeao: '' } }).chave8_campeao);
});

test('payload de regras envia null para a chave não usada', () => {
  const payload = montarRegrasPayload({
    batalhaId: 'id-1',
    pontos_twolala: '2',
    twolala_pre_fase: true,
    desempate: ['pontos', 'twolalas', 'titulos', 'vices', 'participacoes'],
    usa8: true,
    usa16: false,
    chave8: { primeira: '1', semifinal: '2', vice: '3', campeao: '5' }
  });

  assert.equal(payload.p_batalha_id, 'id-1');
  assert.equal(payload.p_pontos_twolala, 2);
  assert.equal(payload.p_twolala_pre_fase, true);
  assert.equal(payload.p_chave8.length, 4);
  assert.equal(payload.p_chave16, null);
});

test('chaveDeLinhas preenche todas as fases e ignora fase desconhecida', () => {
  const chave = chaveDeLinhas(
    [
      { fase: 'primeira', pontos: 1 },
      { fase: 'campeao', pontos: 5 },
      { fase: 'inexistente', pontos: 9 }
    ],
    8
  );

  assert.deepEqual(chave, {
    primeira: '1',
    semifinal: '',
    vice: '',
    campeao: '5'
  });
});

test('resumo do checklist e temporada aberta', () => {
  assert.deepEqual(resumoChecklist(null), { foto: false, pontos: false, chaves: [] });
  assert.deepEqual(
    resumoChecklist({ tem_foto: true, pontos_ok: true, chaves_completas: [8, 16] }),
    { foto: true, pontos: true, chaves: [8, 16] }
  );

  assert.equal(temporadaAberta({ encerrada_em: null }), true);
  assert.equal(temporadaAberta({ encerrada_em: '2026-12-08T00:00:00Z' }), false);
  assert.equal(temporadaAberta(null), false);
});
