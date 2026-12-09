import test from 'node:test';
import assert from 'node:assert/strict';
import { renderizarPainel } from '../js/telas/painel-html.js';
import { renderizarBatalha } from '../js/telas/batalha-html.js';
import { renderizarFormularioBatalha } from '../js/telas/batalha-form.js';

const BATALHA = {
  id: 'id-batalha',
  slug: 'batalha-do-vale',
  nome: 'Batalha <do Vale>',
  cidade: 'São Paulo & Cia',
  endereco: 'Rua das Rimas, 10',
  dia_semana: 'sexta',
  frequencia: 'outra',
  frequencia_detalhe: 'Todo primeiro sábado',
  descricao: 'Descrição <b>perigosa</b>',
  foto_path: 'id-batalha/foto 1.jpg',
  responsavel_id: 'id-dono',
  ativa: true,
  excluida_em: null,
  criado_em: '2026-12-08T12:00:00Z'
};

test('painel lista batalhas com foto, papel e link', () => {
  const html = renderizarPainel({
    batalhas: [{
      ...BATALHA,
      papel_na_batalha: 'responsavel'
    }],
    ehAdmin: false
  });

  assert.match(html, /Minhas batalhas/);
  assert.match(html, /Batalha &lt;do Vale&gt;/);
  assert.match(html, /São Paulo &amp; Cia/);
  assert.match(html, /Responsável/);
  assert.match(html, /#\/batalhas\/id-batalha/);
  assert.match(html, /foto%201\.jpg/);
  assert.match(html, /Ativa/);
  assert.doesNotMatch(html, /Painel do administrador/);
});

test('painel vazio mostra chamada para criar', () => {
  const html = renderizarPainel({ batalhas: [], ehAdmin: false });
  assert.match(html, /Nenhuma batalha ainda/);
  assert.match(html, /Criar batalha/);
});

test('painel de admin mostra atalho para a aba de batalhas', () => {
  const html = renderizarPainel({ batalhas: [], ehAdmin: true });
  assert.match(html, /#\/admin\?aba=batalhas/);
});

test('resumo mostra checklist, abas e ações', () => {
  const html = renderizarBatalha({
    batalha: BATALHA,
    status: { tem_foto: true, pontos_ok: true, chaves_completas: [8, 16] },
    perfilId: 'id-dono',
    ehAdmin: false
  });

  assert.match(html, /Batalha &lt;do Vale&gt;/);
  assert.match(html, /Sexta-feira/);
  assert.match(html, /Outra: Todo primeiro sábado/);
  assert.match(html, /checklist__item--ok[^>]*>[\s\S]*?Foto/);
  assert.match(html, /Chaves 8 e 16/);
  assert.match(html, /#\/batalhas\/id-batalha\/regras/);
  assert.match(html, /#\/batalhas\/id-batalha\/temporadas/);
  assert.match(html, /#\/batalhas\/id-batalha\/equipe/);
  assert.match(html, /#\/batalhas\/id-batalha\/mcs/);
  assert.match(html, /data-acao="excluir"/);
  assert.doesNotMatch(html, /data-acao="restaurar"/);
  assert.doesNotMatch(html, /<b>perigosa<\/b>/);
  assert.match(html, /&lt;b&gt;perigosa&lt;\/b&gt;/);
});

test('aba de MCs mostra a contagem de pendentes', () => {
  const html = renderizarBatalha({
    batalha: BATALHA,
    status: { tem_foto: true, pontos_ok: true, chaves_completas: [] },
    perfilId: 'id-dono',
    ehAdmin: false,
    mcsPendentes: 2
  });

  assert.match(html, />MCs \(2\)</);
});

test('resumo sem pontos mostra o que falta', () => {  const html = renderizarBatalha({
    batalha: { ...BATALHA, foto_path: null },
    status: { tem_foto: false, pontos_ok: false, chaves_completas: [] },
    perfilId: 'id-co',
    ehAdmin: false
  });

  assert.match(html, /Ainda não enviada/);
  assert.match(html, /Faltam os pontos de pelo menos uma chave/);
  assert.match(html, /Definir pontos/);
  assert.doesNotMatch(html, /data-acao="excluir"/);
  assert.match(html, /Só a pessoa responsável ou o administrador pode excluir/);
});

test('admin vê restauração em batalha excluída', () => {
  const html = renderizarBatalha({
    batalha: { ...BATALHA, excluida_em: '2026-12-08T13:00:00Z', ativa: false },
    status: { tem_foto: false, pontos_ok: false, chaves_completas: [] },
    perfilId: 'id-admin',
    ehAdmin: true
  });

  assert.match(html, /Excluída/);
  assert.match(html, /data-acao="restaurar"/);
  assert.doesNotMatch(html, /data-acao="excluir"/);
  assert.doesNotMatch(html, /data-foto-batalha/);
  assert.doesNotMatch(html, /#\/batalhas\/id-batalha\/editar/);
  assert.doesNotMatch(html, /#\/batalhas\/id-batalha\/equipe/);
  assert.doesNotMatch(html, /aria-label="Seções da batalha"/);
});

test('formulário de criação mostra foto e esconde detalhe fora de "outra"', () => {
  const html = renderizarFormularioBatalha({
    modo: 'nova',
    valores: { nome: 'Batalha <Teste>', frequencia: 'semanal' }
  });

  assert.match(html, /Batalha &lt;Teste&gt;/);
  assert.match(html, /data-foto/);
  assert.match(html, /data-campo-detalhe hidden/);
  assert.match(html, /Criar batalha/);
});

test('formulário de edição não mostra foto e exibe detalhe de "outra"', () => {
  const html = renderizarFormularioBatalha({
    modo: 'editar',
    valores: {
      nome: 'Batalha Teste',
      frequencia: 'outra',
      frequencia_detalhe: 'Todo dia 5'
    }
  });

  assert.doesNotMatch(html, /data-foto/);
  assert.doesNotMatch(html, /data-campo-detalhe hidden/);
  assert.match(html, /value="Todo dia 5"/);
  assert.match(html, /Salvar alterações/);
});
