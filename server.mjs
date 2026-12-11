import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAppScript } from './scripts/build.mjs';

const root = new URL('./', import.meta.url);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.bin': 'application/octet-stream',
};

export function createAppServer() {
  return createServer(async (request, response) => {
    const path = request.url?.split('?')[0];
    const file = path === '/' ? 'index.html' : path?.slice(1) ?? '';
    const isPublic = /^(?:index\.html|styles\.css|src\/[a-z-]+\.mjs|assets\/(?:cards\.json|ephemeris\.bin|reading-font-licenses\.txt|[\w-]+\.(?:webp|woff2)|art\/[A-Z0-9]+\.webp))$/.test(file);
    if (!['GET', 'HEAD'].includes(request.method) || !isPublic) {
      response.writeHead(404).end();
      return;
    }
    if (file === 'src/app.mjs') {
      try {
        const script = await buildAppScript();
        response.writeHead(200, {
          'Content-Type': mime['.mjs'],
          'Content-Length': Buffer.byteLength(script),
          'Cache-Control': 'no-cache',
          'X-Content-Type-Options': 'nosniff',
        }).end(request.method === 'HEAD' ? undefined : script);
      } catch (error) {
        console.error(error);
        response.writeHead(500).end();
      }
      return;
    }
    const url = new URL(file, root);
    const info = await stat(url).catch(() => null);
    if (!info?.isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': mime[extname(file)],
      'Content-Length': info.size,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(url).on('error', () => response.destroy()).pipe(response);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createAppServer().listen(Number(process.env.PORT ?? 4173), '127.0.0.1', function () {
    console.log(`The Star Archive  http://127.0.0.1:${this.address().port}`);
  });
}
