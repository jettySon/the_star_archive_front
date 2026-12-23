import {createGuestDaily} from './guest-daily.mjs';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {buildPress} from './scripts/build-press.mjs';
import {createPressReflection} from './press-reflection.mjs';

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

const apiRoutes = [
  ['POST', /^\/api\/v1\/(?:fortune-draw-sessions|fortune-readings)$/],
  ['PUT', /^\/api\/v1\/fortune-draw-sessions\/[0-9a-f-]{36}\/selection$/i],
];

async function forwardFortuneRequest(request, response, apiOrigin, preview) {
  const signal = AbortSignal.timeout(20_000);
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 16_384) {
        response.writeHead(413).end();
        return;
      }
      chunks.push(chunk);
    }
    const payload=JSON.parse(Buffer.concat(chunks));
    if(['DAILY','NEW_YEAR_2027','LIFE_OVERVIEW'].includes(payload.fortuneType)){
      response.writeHead(409,{'Content-Type':mime['.json']}).end(JSON.stringify({code:'USE_GUEST_DAILY'}));return;
    }
    const drawId=payload.drawSessionId ?? request.url.match(/fortune-draw-sessions\/([a-f0-9-]+)\/selection/i)?.[1];
    if(drawId){
      if(!/^[a-f0-9-]{36}$/i.test(drawId)){response.writeHead(400).end();return;}
      const check=await fetch(new URL('/api/v1/fortune-draw-sessions/'+drawId,apiOrigin),{signal,redirect:'error'});
      if(!check.ok){response.writeHead(check.status,{'Content-Type':mime['.json']}).end(Buffer.from(await check.arrayBuffer()));return;}
      if(['DAILY','NEW_YEAR_2027','LIFE_OVERVIEW'].includes((await check.json()).fortuneType)){response.writeHead(403).end();return;}
    }
    const upstream = await fetch(new URL(request.url, apiOrigin), {
      method: request.method, signal, redirect: 'error',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, application/problem+json' },
      body: Buffer.concat(chunks),
    });
    let body = Buffer.from(await upstream.arrayBuffer());
    if (preview && upstream.ok && request.url === '/api/v1/fortune-readings') {
      try {
        const report = JSON.parse(body);
        const ticket = preview.register(report);
        if (ticket) body = Buffer.from(JSON.stringify({...report, localDailyTicket:ticket}));
      } catch { /* Keep the original reading available. */ }
    }
    response.writeHead(upstream.status, {
      'Content-Type': upstream.headers.get('content-type') ?? mime['.json'],
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    }).end(body);
  } catch {
    response.writeHead(502, { 'Content-Type': mime['.json'], 'Cache-Control': 'no-store' })
      .end(JSON.stringify({ code: 'FORTUNE_API_UNAVAILABLE' }));
  }
}

export function createAppServer(apiOrigin = process.env.FORTUNE_API_URL ?? 'http://127.0.0.1:18080', preview = null, guestOptions = {}) {
  const guestDaily=createGuestDaily(apiOrigin,{...guestOptions,compose:preview?.compose?.bind(preview),basic:preview?.basic});
  const pressReflection = createPressReflection(apiOrigin, guestOptions.reflect, guestOptions.reviewedContent, guestOptions);
  const server=createServer(async (request, response) => {
    if (request.url === '/guest/press/reflection'||request.url === '/guest/press/usage'){
      try{await pressReflection(request,response)}
      catch{if(!response.headersSent)response.writeHead(503);response.end()}
      return;
    }
    if (preview) {
      const host = '127.0.0.1:' + request.socket.localPort;
      if (request.socket.remoteAddress !== '127.0.0.1' || request.headers.host !== host ||
          (request.headers.origin && request.headers.origin !== 'http://' + host)) {
        response.writeHead(403).end(); return;
      }
      if (request.url === '/local/daily-prose') {
        await preview.handle(request,response); return;
      }
    }
    if(request.url?.startsWith('/guest/daily/')){await guestDaily(request,response);return;}
    if (apiRoutes.some(([method, pattern]) => request.method === method && pattern.test(request.url ?? ''))) {
      if (request.headers['content-type']?.split(';', 1)[0]?.trim().toLowerCase() !== 'application/json') {
        response.writeHead(415).end();
        return;
      }
      await forwardFortuneRequest(request, response, apiOrigin, preview);
      return;
    }
    const path = request.url?.split('?')[0];
    const file = path === '/' ? 'index.html' : path?.slice(1) ?? '';
    const pressAsset = /^press-assets\/((?:(?:press|titles|deck)\/)?[\w-]+\.(?:svg|jpg|webp|woff2))$/.exec(file);
    if (['index.html','press.html','the-star-archive.html'].includes(file) && ['GET','HEAD'].includes(request.method)) {
      try {
        const html = await buildPress({offline:false, gpt:!!guestOptions.reflect});
        response.writeHead(200, {'Content-Type':mime['.html'],'Cache-Control':'no-store',
          'Content-Length':Buffer.byteLength(html),'X-Content-Type-Options':'nosniff'});
        response.end(request.method === 'HEAD' ? undefined : html);
      } catch (error) {
        console.error(error);
        response.writeHead(500).end();
      }
      return;
    }
    const isPublic = /^assets\/(art\/[A-Z0-9]+|report-cover-[abc])\.webp$/.test(file);
    if (!['GET','HEAD'].includes(request.method) || (!isPublic && !pressAsset)) {
      response.writeHead(404).end();
      return;
    }
    const url = new URL(pressAsset ? 'src/press/assets/' + pressAsset[1] : file, root);
    const info = await stat(url).catch(() => null);
    if (!info?.isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': mime[extname(file)] ?? ({'.svg':'image/svg+xml','.jpg':'image/jpeg'})[extname(file)],
      'Content-Length': info.size,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(url).on('error', () => response.destroy()).pipe(response);
  });
  server.once('close',pressReflection.close);
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createAppServer().listen(Number(process.env.PORT ?? 4173), '127.0.0.1', function () {
    console.log(`The Star Archive  http://127.0.0.1:${this.address().port}`);
  });
}
