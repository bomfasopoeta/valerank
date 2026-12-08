import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../js/config.js';

test('config usa a URL do projeto Supabase', () => {
  assert.equal(CONFIG.supabaseUrl, 'https://yqsqllbhtyuasjnbealq.supabase.co');
});

test('config usa uma chave publicável, nunca uma chave secreta', () => {
  assert.match(CONFIG.supabaseKey, /^sb_publishable_/);
  assert.ok(!CONFIG.supabaseKey.includes('sb_secret_'));
  assert.ok(!CONFIG.supabaseKey.includes('service_role'));
});

test('config tem os links públicos do projeto', () => {
  assert.equal(CONFIG.siteUrl, 'https://bomfasopoeta.github.io/valerank/');
  assert.equal(CONFIG.contatoUrl, 'https://www.instagram.com/bomfasopoeta/');
});
