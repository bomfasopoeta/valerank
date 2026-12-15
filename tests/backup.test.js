import test from 'node:test';
import assert from 'node:assert/strict';
import {
  confirmacaoValida,
  formatarBytes,
  mensagemErroBackup,
  nomeArquivoBackup,
  resumoBackup,
  slugArquivo,
  validarBackup
} from '../js/core/backup.js';
import {
  renderizarPainelBackup,
  renderizarPreviaBackup,
  renderizarResultadoRestauracao
} from '../js/telas/admin-backup-html.js';
import { renderizarPaginaExportarBatalha } from '../js/telas/batalha-exportar-html.js';

function batalhaBackup(extra = {}) {
  return {
    slug: 'batalha-teste',
    nome: 'Batalha <Teste>',
    cidade: 'Jacareí & Cia',
    endereco: 'Rua A, 10',
    frequencia: 'semanal',
    foto_path: 'foto.jpg',
    temporadas: [{ nome: 'Temporada 2026' }],
    mcs: [{ nome: 'MC Alfa' }],
    edicoes: [{ numero: 1 }],
    ajustes: [{ tipo: 'bonus' }],
    importacoes: [
      {
        rankings: [
          {
            listas: [
              { itens: [{}, {}] },
              { itens: [{}] }
            ]
          }
        ],
        titulos: [{}, {}]
      },
      { rankings: [], titulos: [] }
    ],
    ...extra
  };
}

function backupBatalha(extra = {}) {
  return {
    formato: 'valerank-backup',
    versao: 1,
    tipo: 'batalha',
    gerado_em: '2026-12-15T12:00:00Z',
    batalha: batalhaBackup(extra)
  };
}

function backupGeral(extra = {}) {
  return {
    formato: 'valerank-backup',
    versao: 1,
    tipo: 'geral',
    gerado_em: '2026-12-15T12:00:00Z',
    perfis: [
      { nome: 'Ana', email: 'ana@exemplo.com' },
      { nome: 'Bruno', email: 'bruno@exemplo.com' }
    ],
    batalhas: [batalhaBackup(), batalhaBackup({ slug: 'outra-batalha', nome: 'Outra' })],
    ...extra
  };
}

test('valida backup de batalha e backup geral', () => {
  assert.deepEqual(validarBackup(backupBatalha()), { ok: true, tipo: 'batalha' });
  assert.deepEqual(validarBackup(backupGeral()), { ok: true, tipo: 'geral' });
});

test('recusa arquivo que não é backup do ValeRANK', () => {
  assert.equal(validarBackup(null).ok, false);
  assert.equal(validarBackup({}).ok, false);
  assert.match(validarBackup({ formato: 'outro' }).erro, /não é um backup/);
  assert.match(validarBackup({ formato: 'valerank-backup', versao: 2 }).erro, /versão/);
  assert.match(validarBackup({ formato: 'valerank-backup', versao: 1, tipo: 'x' }).erro, /tipo/);
});

test('recusa batalha sem lista obrigatória e backup geral vazio', () => {
  const semMcs = backupBatalha();
  delete semMcs.batalha.mcs;

  assert.match(validarBackup(semMcs).erro, /a lista de MCs está faltando/);
  assert.match(validarBackup(backupGeral({ batalhas: [] })).erro, /nenhuma batalha/);
});

test('resume contagens da batalha e dos perfis', () => {
  const resumo = resumoBackup(backupGeral());

  assert.equal(resumo.ok, true);
  assert.equal(resumo.tipo, 'geral');
  assert.equal(resumo.totalBatalhas, 2);
  assert.equal(resumo.totalPerfis, 2);

  const primeira = resumo.batalhas[0];
  assert.equal(primeira.temporadas, 1);
  assert.equal(primeira.mcs, 1);
  assert.equal(primeira.edicoes, 1);
  assert.equal(primeira.ajustes, 1);
  assert.equal(primeira.importacoes, 2);
  assert.equal(primeira.rankings, 1);
  assert.equal(primeira.listas, 2);
  assert.equal(primeira.itens, 3);
  assert.equal(primeira.titulos, 2);
  assert.equal(primeira.tinhaFoto, true);
});

test('nome do arquivo usa slug e data, sem acento', () => {
  const data = new Date('2026-12-15T12:00:00Z');

  assert.equal(
    nomeArquivoBackup(backupBatalha(), data),
    'valerank-batalha-teste-2026-12-15.json'
  );
  assert.equal(
    nomeArquivoBackup(backupGeral(), data),
    'valerank-backup-geral-2026-12-15.json'
  );
  assert.equal(slugArquivo('Batalha do Vale <Ação>'), 'batalha-do-vale-acao');
  assert.equal(slugArquivo(''), 'batalha');
});

test('tamanho do arquivo usa vírgula decimal', () => {
  assert.equal(formatarBytes(512), '512 B');
  assert.equal(formatarBytes(1536), '1,5 KB');
  assert.equal(formatarBytes(1024 * 1024 * 2), '2,0 MB');
  assert.equal(formatarBytes('x'), '—');
});

test('confirmação exige a palavra RESTAURAR', () => {
  assert.equal(confirmacaoValida('RESTAURAR'), true);
  assert.equal(confirmacaoValida(' restaurar '), true);
  assert.equal(confirmacaoValida('Restaurar'), true);
  assert.equal(confirmacaoValida('RESTAURAR!'), false);
  assert.equal(confirmacaoValida(''), false);
});

test('erros de backup recebem mensagem útil', () => {
  assert.match(mensagemErroBackup({ code: 'PGRST202' }), /scripts de backup/);
  assert.match(mensagemErroBackup({ code: '42501' }), /administrador/);
  assert.equal(
    mensagemErroBackup({ message: 'Backup inválido: sem nome.' }),
    'Backup inválido: sem nome.'
  );
  assert.match(mensagemErroBackup({}), /Não foi possível/);
});

test('página de exportar mostra o botão e escapa os dados', () => {
  const html = renderizarPaginaExportarBatalha({
    batalha: {
      id: 'id-1',
      nome: 'Batalha <Teste>',
      cidade: 'Jacareí & Cia'
    }
  });

  assert.match(html, /data-baixar-backup-batalha="id-1"/);
  assert.match(html, /href="#\/batalhas\/id-1\/exportar"/);
  assert.match(html, /Batalha &lt;Teste&gt;/);
  assert.match(html, /Jacareí &amp; Cia/);
  assert.match(html, /A restauração é feita pelo administrador/);
});

test('painel de backup tem exportação, arquivo e confirmação desabilitada', () => {
  const html = renderizarPainelBackup();

  assert.match(html, /data-baixar-backup-geral/);
  assert.match(html, /data-backup-arquivo/);
  assert.match(html, /data-backup-confirmacao[^>]*disabled/);
  assert.match(html, /data-restaurar-backup[^>]*disabled/);
  assert.match(html, /Digite RESTAURAR/);
});

test('prévia mostra slug novo, contagens e avisos escapados', () => {
  const html = renderizarPreviaBackup({
    total_batalhas: 1,
    total_perfis_ignorados: 2,
    batalhas: [{
      nome: 'Batalha <Teste>',
      cidade: 'Jacareí',
      slug_original: 'batalha-teste',
      slug_novo: 'batalha-teste-restaurado',
      temporadas: 3,
      mcs: 10,
      edicoes: 4,
      ajustes: 2,
      importacoes: 1,
      tinha_foto: true
    }],
    avisos: ['Aviso <script>alert(1)</script>']
  }, { arquivo: 'backup.json', tamanho: '1,5 KB' });

  assert.match(html, /Prévia da restauração/);
  assert.match(html, /batalha-teste-restaurado/);
  assert.match(html, /1 batalha será criada como cópia nova/);
  assert.match(html, /2 perfis do arquivo serão ignorados/);
  assert.match(html, /Aviso &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /1,5 KB/);
});

test('resultado da restauração liga para a cópia criada', () => {
  const html = renderizarResultadoRestauracao({
    total: 1,
    batalhas: [{ id: 'id-novo', slug: 'batalha-restaurado', nome: 'Batalha Restaurada' }]
  });

  assert.match(html, /1 cópia foi criada/);
  assert.match(html, /href="#\/batalhas\/id-novo"/);
  assert.match(html, /batalha-restaurado/);
});
