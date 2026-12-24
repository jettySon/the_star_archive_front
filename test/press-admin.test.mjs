import test from 'node:test';
import assert from 'node:assert/strict';
import {request} from 'node:http';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createPressServer} from '../press-http.mjs';
import {pressLedger} from '../press-ledger.mjs';

const origin='https://archive.example',actor='192.0.2.80',visitor='2001:db8::a';
const cards=Array.from({length:13},(_,i)=>({id:'MA'+String(i).padStart(2,'0'),reversed:false}));
const reviewedContent={tarot:cards.map(c=>({cardId:c.id,orientation:'UPRIGHT',summary:'가상'}))};
const section={title:'가상',reading:'예시',action:'예시',score:70};
const reflect=async({cards})=>({
  ...section,passage:'가상해석',connection:'예시',question:'예시',pair:'예시',sky:['예시'],reason:'예시',
  work:'예시',relationships:'예시',money:'예시',scores:{work:1,relationships:2,money:3},
  details:cards.map(()=>section),letter:'예시',intersection:'예시',
  fields:{work:section,love:section,people:section,money:section,rest:section}
});
async function start(t,options={}){
  const key=randomBytes(32).toString('base64url');
  const server=createPressServer(null,{reflect,reviewedContent,publicOrigin:origin,trustProxy:true,
    adminKey:key,...options},Buffer.from('public'));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const stop=()=>new Promise(resolve=>server.close(resolve));
  t.after(()=>server.listening&&stop());
  let cookie='';
  function send(path,body,ip=actor,headers={}){
    return new Promise((resolve,reject)=>{
      const req=request({host:'127.0.0.1',port:server.address().port,path,method:body===undefined?'GET':'POST',
        headers:{host:'archive.example',origin,'content-type':'application/json','x-real-ip':ip,cookie,...headers}},res=>{
        let text='';
        res.on('data',chunk=>text+=chunk);
        res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,text,
          data:res.headers['content-type']?.startsWith('application/json')?JSON.parse(text):null}));
      });
      req.on('error',reject);
      req.end(JSON.stringify(body));
    });
  }
  const admin=(op,body={})=>send('/admin/'+op,body);
  async function login(){
    const result=await admin('login',{key});
    assert.equal(result.status,200);
    const header=result.headers['set-cookie'][0];
    assert.match(header,/HttpOnly; SameSite=Strict; Max-Age=1800; Secure/);
    cookie=header.split(';')[0];
    return cookie;
  }
  const usage=(ip=visitor)=>send('/guest/press/usage',{},ip);
  const read=(spread='DAILY',ip=visitor,year=2027)=>send('/guest/press/reflection',{
    spread,cards:cards.slice(0,{DAILY:1,ALMANAC:13,FORTUNA:7,ORACLE:3}[spread]),
    chart:{natal:[1,2,3,4,5,6,7],now:[8,9,10,11,12,13,14],...(spread==='ALMANAC'?{year}:{})},
    ...(spread==='ORACLE'?{question:'가상질문입니다'}:{})
  },ip);
  return {admin,read,usage,send,login,stop,key};
}

test('admin requires opt-in, same origin, a bounded login and an unexpired IP-bound session',async t=>{
  const off=await start(t,{adminKey:undefined});
  assert.equal((await off.send('/admin')).status,404);
  assert.equal((await off.admin('list')).status,404);
  let now=new Date();
  const {key,send,admin,login}=await start(t,{clock:()=>now});
  const page=await send('/admin');
  assert.equal(page.status,200);
  for(const variant of ['stack','wide','32']){
    const asset='/press-assets/press/observatory-'+variant+'.svg';
    assert.ok(page.text.includes(asset));
    assert.equal((await send(asset)).status,200);
  }
  assert.ok(!page.text.includes(key));
  assert.equal(page.headers['cache-control'],'no-store');
  for(const op of ['list','events','detail','reset','block','unblock'])assert.equal((await admin(op)).status,401);
  assert.equal((await send('/admin/login',{key},actor,{origin:'https://wrong.example'})).status,403);
  assert.equal((await send('/admin/login',{key:'a'.repeat(600)})).status,413);
  for(let i=0;i<5;i++)assert.equal((await admin('login',{key:'invalid'})).status,401);
  assert.equal((await admin('login',{key})).status,429);
  now=new Date(+now+61_000);
  await login();
  assert.equal((await send('/admin/block',{target:visitor},actor,{origin:'null'})).status,403);
  assert.equal((await send('/admin/list',{},visitor)).status,401);
  assert.equal((await admin('block',{target:'::ffff:'+actor})).data.error,'SELF');
  assert.equal((await admin('detail',{target:'not.an.ip'})).status,400);
  assert.equal((await admin('logout')).status,200);
  assert.equal((await admin('list')).status,401);
  await login();
  now=new Date(+now+1800_000);
  assert.equal((await admin('list')).status,401);
});

test('scoped and full refunds keep private history, prior usage and other IPs separate',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'star-admin-')),usageFile=join(dir,'usage.sqlite');
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  let now=new Date('2026-12-20T14:00:00Z');
  const {admin,login,read,usage}=await start(t,{usageFile,clock:()=>now});
  await login();
  for(const spread of ['DAILY','ALMANAC','FORTUNA','ORACLE','ORACLE','ORACLE']){
    assert.ok((await read(spread)).data.reflection,spread);
  }
  await read('ALMANAC',visitor,2026);
  await read('DAILY',actor);
  assert.equal((await read('ORACLE')).status,429);
  const first=(await admin('detail',{target:'2001:0db8::a'})).data;
  assert.equal(first.rows.length,7);
  assert.equal(first.usage.length,5);
  const target=first.address;
  assert.match(target,/^[a-f0-9]{64}$/);
  assert.equal((await admin('list')).data.rows.length,2);
  assert.equal((await admin('reset',{target,scope:'annual:2027'})).status,200);
  assert.deepEqual((await usage()).data.usage.annual,[2026]);
  assert.equal((await admin('reset',{target,scope:'oracle'})).status,200);
  assert.equal((await usage()).data.usage.remaining,3);
  assert.equal((await admin('reset',{target,scope:'all'})).status,200);
  assert.deepEqual((await usage()).data.usage,{day:'2026-12-20',life:false,daily:false,annual:[],remaining:3});
  assert.equal((await usage(actor)).data.usage.daily,true);
  assert.ok((await read()).data.reflection);
  const history=(await admin('detail',{target})).data;
  assert.equal(history.rows.length,11);
  assert.equal(history.rows[1].amount,3);
  assert.doesNotMatch(JSON.stringify(history),/stamp|chart|가상|2001:db8/);
  assert.doesNotMatch(readFileSync(usageFile,'utf8'),/가상질문|가상해석|2001:db8/);
  now=new Date(+now+91*86400000);
  await login();
  assert.deepEqual((await admin('events')).data.rows,[]);
  assert.deepEqual((await admin('list')).data.rows,[]);
});

test('blocked addresses lose access across server restarts and disabling admin does not lift a ban',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'star-bans-')),usageFile=join(dir,'usage.sqlite');
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const first=await start(t,{usageFile});
  await first.login();
  await first.read();
  assert.equal((await first.admin('block',{target:visitor})).status,200);
  assert.equal((await first.admin('list',{blocked:true})).data.rows.length,1);
  await first.stop();
  const off=await start(t,{usageFile,adminKey:undefined});
  assert.equal((await off.usage()).status,403);
  await off.stop();
  const next=await start(t,{usageFile});
  await next.login();
  for(const path of ['/','/press.html?view=cards','/press-assets/press/favicon.svg','/admin']){
    assert.equal((await next.send(path,undefined,'2001:0db8::a')).status,403);
  }
  assert.equal((await next.read()).data.code,'BLOCKED');
  assert.equal((await next.usage()).status,403);
  assert.equal((await next.send('/')).status,200);
  assert.equal((await next.admin('unblock',{target:visitor})).status,200);
  assert.equal((await next.usage()).data.usage.daily,true);
  assert.deepEqual((await next.admin('events')).data.rows.map(r=>r.action),['unblock','block','read']);
  const db=new DatabaseSync(usageFile);
  db.exec('DELETE FROM ip_events');
  db.close();
  assert.equal((await next.admin('list')).data.rows[0].last,null);
});

test('pending readings cannot race a refund or return results after a block',async t=>{
  const ready=Promise.withResolvers(),release=Promise.withResolvers();
  const {login,admin,read}=await start(t,{reflect:async input=>{
    ready.resolve();
    await release.promise;
    return reflect(input);
  }});
  await login();
  const reading=read();
  await ready.promise;
  try{
    assert.equal((await admin('reset',{target:visitor,scope:'all'})).data.error,'BUSY');
    await admin('block',{target:visitor});
  }finally{release.resolve()}
  assert.equal((await reading).status,403);
  assert.deepEqual((await admin('detail',{target:visitor})).data.usage,[]);
});

test('a replay-only record stays private when refreshed after the admin viewer is enabled',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'star-legacy-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const usageFile=join(dir,'archive.sqlite');
  const ledger=pressLedger({usageFile});
  const snapshot={body:'{"instructions":"이전 요청"}',parser:{}};
  const address=ledger.identify(visitor);
  const meta={model:'test',status:200,outcome:'ok',elapsed:10};
  ledger.archive.observe(address,'life','read',meta);
  ledger.charge(address,'life',null,1,snapshot);
  ledger.close();
  const mock=async()=>null;
  mock.replay=async(original,observe)=>{
    assert.deepEqual(original,snapshot);
    observe(meta,original,'이전 요청의 새 답변');
    return reflect({cards:Array(7).fill({})});
  };
  const {login,admin}=await start(t,{usageFile,reflect:mock});
  await login();
  const {ref}=(await admin('events')).data.rows[0];
  assert.equal((await admin('regenerate',{ref,version:0})).status,200);
  assert.deepEqual((await admin('calls',{days:7})).data.rows.map(r=>r.exchange),[null,null]);
  assert.equal((await admin('exchange',{ref})).data.error,'STALE');
});

test('API bodies need a live admin session and expire with the initial reading even after a refresh',async t=>{
  let now=new Date('2026-12-01T02:00:00Z');
  const request='{"instructions":"가상 요청"}';
  const mock=async(input,observe)=>{
    const failed=input.fortuneType==='FORTUNA';
    observe({model:'test',status:failed?500:200,outcome:failed?'http':'ok',elapsed:10},
      {body:request},failed?undefined:'가상 답변');
    return failed?null:reflect(input);
  };
  mock.replay=async(snapshot,observe)=>{
    observe({model:'test',status:200,outcome:'ok',elapsed:20},snapshot,'갱신 답변');
    return reflect({cards:[{}]});
  };
  const {read,login,admin,send}=await start(t,{reflect:mock,clock:()=>now});
  await read('FORTUNA');
  await read();
  await login();
  const [first,failure]=(await admin('calls')).data.rows;
  const inspect=call=>admin('exchange',{ref:call.exchange});
  assert.equal((await inspect(failure)).data.answer,null);
  assert.equal((await inspect(failure)).data.request,request);
  const original=await inspect(first);
  assert.equal(original.headers['cache-control'],'no-store');
  assert.equal(original.data.answer,'가상 답변');
  assert.equal((await send('/admin/exchange',{ref:first.exchange},visitor)).status,401);
  const {ref}=(await admin('events')).data.rows[0];
  now=new Date(+now+89*86400000);
  assert.equal((await inspect(first)).status,401);
  await login();
  assert.equal((await admin('regenerate',{ref,version:0})).status,200);
  const [refresh]=(await admin('calls')).data.rows;
  assert.equal((await inspect(refresh)).data.answer,'갱신 답변');
  assert.equal((await inspect(first)).data.answer,'가상 답변');
  now=new Date(+now+86400000);
  await login();
  assert.equal((await inspect(refresh)).data.error,'STALE');
  assert.equal((await inspect(first)).data.error,'STALE');
  assert.equal((await admin('calls',{days:7})).data.rows[0].exchange,null);
});
