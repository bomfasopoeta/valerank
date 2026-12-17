import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ATRASOS_PERFIL_MS,
  adiarSessao,
  carregarPerfilComTentativas,
  deveReutilizarEstado,
  erroDePerfilTransitorio
} from '../js/core/sessao.js';

test('erroDePerfilTransitorio reconhece códigos e mensagens de sessão', () => {
  assert.equal(
    erroDePerfilTransitorio({ code: '42501', message: 'permission denied for table perfis' }),
    true
  );
  assert.equal(erroDePerfilTransitorio({ code: 'PGRST301', message: 'JWT expired' }), true);
  assert.equal(erroDePerfilTransitorio({ status: 401, message: 'Unauthorized' }), true);
  assert.equal(erroDePerfilTransitorio({ message: 'permission denied for table perfis' }), true);
  assert.equal(erroDePerfilTransitorio({ code: '42703', message: 'column does not exist' }), false);
  assert.equal(erroDePerfilTransitorio({ message: 'Failed to fetch' }), false);
  assert.equal(erroDePerfilTransitorio(null), false);
});

test('deveReutilizarEstado só reaproveita o mesmo usuário sem erro de perfil', () => {
  const carregado = { carregado: true, erroPerfil: null, sessao: { user: { id: 'u1' } } };

  assert.equal(deveReutilizarEstado(carregado, 'u1'), true);
  assert.equal(deveReutilizarEstado(carregado, 'u1', true), false);
  assert.equal(deveReutilizarEstado(carregado, 'u2'), false);
  assert.equal(deveReutilizarEstado({ ...carregado, erroPerfil: { code: '42501' } }, 'u1'), false);
  assert.equal(deveReutilizarEstado({ ...carregado, carregado: false }, 'u1'), false);
  assert.equal(deveReutilizarEstado({ carregado: true, erroPerfil: null, sessao: null }, null), true);
});

test('adiarSessao agenda o callback com a sessão em atraso zero', () => {
  const chamadas = [];
  let agendado = null;

  adiarSessao(
    (sessao) => chamadas.push(sessao),
    { user: { id: 'u1' } },
    (fn, ms) => {
      agendado = { fn, ms };
    }
  );

  assert.deepEqual(chamadas, []);
  assert.ok(agendado);
  assert.equal(agendado.ms, 0);
  agendado.fn();
  assert.deepEqual(chamadas, [{ user: { id: 'u1' } }]);
});

test('carregarPerfilComTentativas repete só erros transitórios de sessão', async () => {
  const esperas = [];
  let chamadas = 0;
  const perfil = await carregarPerfilComTentativas(
    async () => {
      chamadas += 1;
      if (chamadas <= 2) {
        throw { code: '42501', message: 'permission denied for table perfis' };
      }
      return { id: 'u1', papel: 'organizador' };
    },
    { esperar: async (ms) => { esperas.push(ms); } }
  );

  assert.deepEqual(perfil, { id: 'u1', papel: 'organizador' });
  assert.equal(chamadas, 3);
  assert.deepEqual(esperas, [ATRASOS_PERFIL_MS[1], ATRASOS_PERFIL_MS[2]]);

  const definitivo = { code: '42703', message: 'column does not exist' };
  let tentativas = 0;
  await assert.rejects(
    carregarPerfilComTentativas(
      async () => {
        tentativas += 1;
        throw definitivo;
      },
      { esperar: async () => { throw new Error('não deveria esperar'); } }
    ),
    (erro) => erro === definitivo
  );
  assert.equal(tentativas, 1);

  let restantes = 0;
  await assert.rejects(
    carregarPerfilComTentativas(
      async () => {
        restantes += 1;
        throw { code: '42501', message: 'permission denied for table perfis' };
      },
      { atrasos: [0, 0, 0], esperar: async () => {} }
    ),
    (erro) => erro.code === '42501'
  );
  assert.equal(restantes, 3);
});

test('observação de sessão adia o callback e o estado usa a retentativa', () => {
  const auth = readFileSync(new URL('../js/auth.js', import.meta.url), 'utf8');
  const estado = readFileSync(new URL('../js/estado.js', import.meta.url), 'utf8');

  assert.match(auth, /adiarSessao\(callback, sessao\)/);
  assert.match(estado, /carregarPerfilComTentativas\(\(\) => buscarPerfil\(sessao\.user\.id\)\)/);
  assert.match(estado, /deveReutilizarEstado\(estado, id, forcar\)/);
});
