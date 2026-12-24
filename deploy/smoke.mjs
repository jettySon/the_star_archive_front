// Executed inside the disposable app container, never with production credentials.
import {request} from 'node:http';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
const proxy=process.env.STAR_PROXY_HOST;
function send(path,host=proxy,origin=process.env.STAR_PUBLIC_ORIGIN){
  return new Promise((resolve,reject)=>{
    const post=path.startsWith('/guest/');
    const req=request({host,port:host===proxy?80:4173,path,method:post?'POST':'GET',
      headers:{Host:'archive.invalid',Origin:origin,'Content-Type':'application/json',
        'X-Real-IP':'invalid-forwarded-address'}},res=>{
      let body='';
      res.on('data',c=>body+=c);
      res.on('end',()=>resolve({status:res.statusCode,body}));
    });
    req.setTimeout(5000,()=>req.destroy(new Error('timeout')));
    req.on('error',reject);
    req.end(post?'{}':undefined);
  });
}
const usage='/guest/press/usage';
assert.match((await send('/')).body,/data-gpt="enabled"/);
for(const path of ['/press-assets/press/favicon.svg','/assets/art/MA00.webp'])
  assert.equal((await send(path)).status,200,path);
for(const path of ['/admin','/admin/admin.js','/data/admin.key','/data/press-usage.sqlite.replay-key','/app.mjs','/private/cards.json','/run/secrets/reading','/data/press-usage.sqlite',
  '/api/v1/fortune-readings','/guest/daily/test'])
  assert.equal((await send(path)).status,404,path);
assert.equal((await send(usage,'127.0.0.1')).status,403);
assert.equal((await send(usage,proxy,'https://other.invalid')).status,403);
const result=await send(usage);
assert.equal(result.status,200);
assert.equal(JSON.parse(result.body).usage.remaining,3);
assert.equal((await send('/guest/press/reflection')).status,400);
const db=new DatabaseSync('/data/press-usage.sqlite',{readOnly:true});
assert.equal(db.prepare('PRAGMA quick_check').get().quick_check,'ok');
db.close();
console.log('PASS · HTML, cards, private files, proxy IP, origin, usage API, SQLite');
