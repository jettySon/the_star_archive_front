import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {readFileSync} from 'node:fs';

export function readAdminKey(file){
  try{return readFileSync(file,'utf8').trim()}
  catch(error){if(error.code!=='ENOENT')throw error}
}

const digest=value=>createHash('sha256').update(value).digest();
const sessionMs=30*60_000;
const files=new Map([
  ['/admin',['index.html','text/html']],
  ['/admin/',['index.html','text/html']],
  ['/admin/admin.css',['admin.css','text/css']],
  ['/admin/admin.js',['admin.js','text/javascript']]
]);

export function adminPanel({adminKey,publicOrigin,clock=()=>new Date()},ledger,regenerate){
  if(adminKey===undefined)return;
  if(!/^[A-Za-z0-9_-]{43,128}$/.test(adminKey))throw Error('관리자 키 형식을 확인하세요.');
  if(publicOrigin&&new URL(publicOrigin).protocol!=='https:')throw Error('관리자 페이지에는 HTTPS 공개 주소가 필요합니다.');
  const expected=digest(adminKey);
  const sessions=new Map(),attempts=new Map();
  const cookie=publicOrigin?'__Secure-star_admin':'star_admin';
  function remember(map,key,value,max){
    if(map.size>=max)map.delete(map.keys().next().value);
    map.set(key,value);
  }
  return async (req,res,actor)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    res.setHeader('Referrer-Policy','same-origin');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'");
    const asset=files.get(req.url);
    if(asset&&req.method==='GET'){
      const [name,type]=asset;
      const data=readFileSync(new URL('./src/admin/'+name,import.meta.url));
      return res.writeHead(200,{'Content-Type':type+'; charset=utf-8'}).end(data);
    }
    const json=(status,body={})=>res.writeHead(status,{'Content-Type':'application/json'}).end(JSON.stringify(body));
    const op=/^\/admin\/(login|logout|list|events|detail|reset|block|unblock|calls|exchange|regenerate)$/.exec(req.url)?.[1];
    if(!op||req.method!=='POST')return json(404);
    if(req.headers['content-type']!=='application/json')return json(415);
    const token=req.headers.cookie?.split(/;\s*/).find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1);
    const setCookie=value=>res.setHeader('Set-Cookie',cookie+'='+value+'; Path=/admin; HttpOnly; SameSite=Strict; Max-Age='+
      (value?sessionMs/1000:0)+(publicOrigin?'; Secure':''));
    const session=sessions.get(token);
    if(op!=='login'&&(!session||session.actor!==actor||session.until<=clock().getTime()))return json(401);
    let body;
    try{
      let size=0;
      const chunks=[];
      for await(const chunk of req){
        size+=chunk.length;
        if(size>512)return json(413);
        chunks.push(chunk);
      }
      body=JSON.parse(Buffer.concat(chunks).toString());
      if(!body||typeof body!=='object'||Array.isArray(body))return json(400);
    }catch{return json(400)}
    const now=clock().getTime();
    if(op==='login'){
      let tries=attempts.get(actor);
      if(!tries||tries.until<=now){
        tries={count:0,until:now+60_000};
        remember(attempts,actor,tries,1024);
      }
      if(tries.count>=5)return json(429);
      if(typeof body.key!=='string'||!timingSafeEqual(digest(body.key),expected)){
        tries.count++;
        return json(401);
      }
      attempts.delete(actor);
      sessions.delete(token);
      const id=randomBytes(32).toString('base64url');
      remember(sessions,id,{actor,until:now+sessionMs},32);
      setCookie(id);
      return json(200);
    }
    if(session.until<=now||!sessions.has(token))return json(401);
    if(op==='logout'){
      sessions.delete(token);
      setCookie('');
      return json(200);
    }
    const data=op==='regenerate'?await regenerate(body):ledger.admin(op,body,actor);
    return json(data.error?(data.error==='INVALID'?400:409):200,{...data,expiresIn:Math.max(0,session.until-clock().getTime())});
  };
}
