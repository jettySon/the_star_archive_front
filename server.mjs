import {createGuestDaily} from './guest-daily.mjs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildPress} from './scripts/build-press.mjs';
import {readAdminKey} from './press-admin.mjs';
import {mkdirSync} from 'node:fs';
import {createPressServer} from './press-http.mjs';

const mime={'.json':'application/json'};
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
  const page=()=>buildPress({offline:false,gpt:!!guestOptions.reflect});
  return createPressServer(apiOrigin,guestOptions,page,async (request,response)=>{
    if (preview) {
      const host = '127.0.0.1:' + request.socket.localPort;
      if (request.socket.remoteAddress !== '127.0.0.1' || request.headers.host !== host ||
          (request.headers.origin && request.headers.origin !== 'http://' + host)) {
        response.writeHead(403).end(); return true;
      }
      if (request.url === '/local/daily-prose') {
        await preview.handle(request,response); return true;
      }
    }
    if(request.url?.startsWith('/guest/daily/')){await guestDaily(request,response);return true;}
    if (apiRoutes.some(([method, pattern]) => request.method === method && pattern.test(request.url ?? ''))) {
      if (request.headers['content-type']?.split(';', 1)[0]?.trim().toLowerCase() !== 'application/json') {
        response.writeHead(415).end();
        return true;
      }
      await forwardFortuneRequest(request, response, apiOrigin, preview);
      return true;
    }
    return false;
  });
}

export function localLedgerOptions(){
  const storage=new URL('./.local/',import.meta.url);
  mkdirSync(storage,{recursive:true,mode:0o700});
  return {usageFile:new URL('press-usage.sqlite',storage),
    adminKey:process.env.STAR_ADMIN_KEY??readAdminKey(new URL('admin.key',storage))};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createAppServer(undefined,null,localLedgerOptions()).listen(Number(process.env.PORT ?? 4173), '127.0.0.1', function () {
    console.log(`The Star Archive  http://127.0.0.1:${this.address().port}`);
  });
}
