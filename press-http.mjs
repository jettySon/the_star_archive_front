import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname } from 'node:path';
import {adminPanel} from './press-admin.mjs';
import {clientIP,pressLedger} from './press-ledger.mjs';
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

// Production has no legacy API or preview handlers. The caller supplies the HTML source.
export function createPressServer(apiOrigin, guestOptions, page, legacy) {
  // Only the prebuilt public page is shared. Preview pages and personal responses stay uncached.
  const fixed=Buffer.isBuffer(page);
  const etag=fixed?'W/"'+createHash('sha256').update(page).digest('hex')+'"':null;
  const immutable=new Set(fixed?page.toString().match(/\/(?:press-assets|assets\/art)\/[\w./-]+\?v=[a-f0-9]{16}/g):[]);
  const ledger=guestOptions.reflect||guestOptions.adminKey||guestOptions.usageFile?pressLedger(guestOptions):null;
  const pressReflection=createPressReflection(apiOrigin,guestOptions.reflect,guestOptions.reviewedContent,{...guestOptions,ledger});
  const admin=adminPanel(guestOptions,ledger,pressReflection.regenerate);
  const server=createServer(async (request,response)=>{
    const reading=request.url==='/guest/press/reflection'||request.url==='/guest/press/usage'||request.url==='/guest/press/update';
    const panel=request.url==='/admin'||request.url.startsWith('/admin/');
    const deny=blocked=>response.writeHead(403,{'Cache-Control':'no-store','Content-Type':reading?'application/json':'text/plain; charset=utf-8'})
      .end(reading?JSON.stringify({reflection:null,code:blocked?'BLOCKED':'FORBIDDEN'}):'이 네트워크에서는 별도서관에 접근할 수 없습니다.');
    try{
      // The container health probe has no proxy headers and cannot read site content.
      if(fixed&&request.method==='HEAD'&&request.url==='/healthz'&&request.socket?.remoteAddress==='127.0.0.1'){
        return response.writeHead(200).end();
      }
      if(panel&&!admin)return response.writeHead(404).end();
      let address;
      if(ledger&&(reading||panel||ledger.hasBlocks())){
        const ip=await clientIP(request,guestOptions,reading||(panel&&request.method!=='GET'));
        if(!ip)return deny();
        address=ledger.identify(ip);
        if(ledger.blocked(address))return deny(true);
      }
      if(panel)return await admin(request,response,address);
      if(reading)return await pressReflection(request,response,address);
    }catch{
      if(!response.headersSent)response.writeHead(503,{'Cache-Control':'no-store'});
      return response.end();
    }
    if (legacy && await legacy(request,response)) return;
    const path = request.url?.split('?')[0];
    const file = path === '/' ? 'index.html' : path?.slice(1) ?? '';
    const pressAsset = /^press-assets\/((?:(?:press|titles|deck)\/)?[\w-]+\.(?:svg|jpg|webp|woff2))$/.exec(file);
    if (['index.html','press.html','the-star-archive.html'].includes(file) && ['GET','HEAD'].includes(request.method)) {
      try {
        const headers=fixed?{'Cache-Control':'no-cache',ETag:etag,Vary:'Accept-Encoding'}:{'Cache-Control':'no-store'};
        if(fixed&&request.headers?.['if-none-match']===etag){
          response.writeHead(304,headers).end();
          return;
        }
        const useBr=fixed&&guestOptions.compressedPage&&
          request.headers?.['accept-encoding']?.split(',').some(token=>token.trim().toLowerCase()==='br');
        if(useBr)headers['Content-Encoding']='br';
        const html = fixed?(useBr?guestOptions.compressedPage:page):await page();
        response.writeHead(200, {'Content-Type':mime['.html'],...headers,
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
      'Cache-Control': immutable.has(request.url)?'public, max-age=31536000, immutable':'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(url).on('error', () => response.destroy()).pipe(response);
  });
  if(ledger)server.once('close',ledger.close);
  return server;
}
