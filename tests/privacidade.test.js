import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function ler(nome) {
  return readFileSync(new URL(`../${nome}`, import.meta.url), 'utf8');
}

test('home estática linka a Política de Privacidade no rodapé', () => {
  const html = ler('index.html');

  assert.match(
    html,
    /<footer class="rodape"[\s\S]*<a href="\.\/privacidade\.html">Política de Privacidade<\/a>[\s\S]*<\/footer>/
  );
});

test('Política de Privacidade é uma página estática em pt-BR com o conteúdo exigido', () => {
  const html = ler('privacidade.html');

  assert.match(html, /<html lang="pt-BR">/);
  assert.match(html, /<h1[^>]*>Política de Privacidade<\/h1>/);
  assert.match(html, /Última atualização:/);
  assert.match(html, /LGPD/);
  assert.match(html, /Política de Dados do Usuário dos Serviços de API do Google/);
  assert.match(html, /Uso Limitado/);
  assert.match(html, /myaccount\.google\.com\/permissions/);
  assert.match(html, /href="mailto:arthurnbomfim07@gmail\.com"/);
  assert.match(html, /arthurnbomfim07@gmail\.com/);
  assert.match(html, /https:\/\/www\.instagram\.com\/bomfasopoeta\//);
  assert.match(html, /<a href="\.\/privacidade\.html" aria-current="page">Política de Privacidade<\/a>/);
  assert.doesNotMatch(html, /<script\b/i);
});

test('Política de Privacidade usa os mesmos assets versionados da home', () => {
  const home = ler('index.html');
  const privacidade = ler('privacidade.html');
  const assets = [
    './css/tokens.css',
    './css/base.css',
    './css/componentes.css',
    './css/telas.css'
  ];

  for (const asset of assets) {
    const naHome = home.match(new RegExp(`${asset.replaceAll('.', '\\.')}\\?v=([a-z0-9]+)`));
    const naPrivacidade = privacidade.match(new RegExp(`${asset.replaceAll('.', '\\.')}\\?v=([a-z0-9]+)`));
    assert.ok(naHome, `${asset} sem versão na home`);
    assert.ok(naPrivacidade, `${asset} sem versão na Política de Privacidade`);
    assert.equal(naPrivacidade[1], naHome[1]);
  }
});
