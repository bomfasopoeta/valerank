import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const PORTA = Number(process.env.PORT || 8080);
const RAIZ = resolve(process.cwd());
const BASE = (process.env.BASE_PATH || '').replace(/\/+$/, '');

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8'
};

function caminhoSeguro(url) {
  const semConsulta = url.split('?')[0].split('#')[0];
  const decodificado = decodeURIComponent(semConsulta);
  const limpo = normalize(decodificado).replace(/^(\.\.[/\\])+/, '');
  const caminho = join(RAIZ, limpo);
  return caminho.startsWith(RAIZ) ? caminho : RAIZ;
}

async function responderArquivo(res, caminho) {
  try {
    const info = await stat(caminho);
    if (info.isDirectory()) {
      return responderArquivo(res, join(caminho, 'index.html'));
    }
    const conteudo = await readFile(caminho);
    res.writeHead(200, {
      'Content-Type': TIPOS[extname(caminho).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(conteudo);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>404</title><body style="background:#0A0A0A;color:#F5F5F5;font-family:system-ui;padding:2rem"><h1>404</h1><p>Arquivo não encontrado.</p><p><a style="color:#39FF14" href="/">Voltar ao início</a></p></body></html>');
  }
}

const servidor = createServer(async (req, res) => {
  const url = req.url || '/';
  let relativo = url;
  if (BASE) {
    if (url === BASE) relativo = '/';
    else if (url.startsWith(`${BASE}/`)) relativo = url.slice(BASE.length);
    else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Fora do caminho base.');
      return;
    }
  }
  const caminho = caminhoSeguro(relativo);
  if (relativo === '/' || relativo.startsWith('/?')) {
    return responderArquivo(res, join(RAIZ, 'index.html'));
  }
  return responderArquivo(res, caminho);
});

servidor.listen(PORTA, '0.0.0.0', () => {
  console.log(`ValeRANK local em http://localhost:${PORTA}${BASE || '/'}`);
  console.log('Para testar no celular na mesma rede, use o IP do computador na porta ' + PORTA + '.');
});
