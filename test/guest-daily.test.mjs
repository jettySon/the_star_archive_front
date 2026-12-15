import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {dailyLedger,koreanDay} from '../guest-daily-ledger.mjs';
test('server day, atomic first draw, exclusive profile and durable result',()=>{
 const dir=mkdtempSync(join(tmpdir(),'daily-test-')),file=join(dir,'quota.sqlite');
 const a=dailyLedger(file),b=dailyLedger(file);
 try{
 const day=koreanDay(new Date('2030-01-01T14:59:59Z'));
 assert.equal(koreanDay(new Date('2030-01-01T15:00:00Z')),'2030-01-02');
 assert.equal(a.find('guest',day),undefined);
 const first=a.claim('guest',day,'one','first',4);
 const other=b.claim('guest',day,'two','second',1);
 assert.equal(other.request,first.request);assert.equal(other.profile,'one');
 a.saveBasic(first.request,{cards:[]});assert.equal(b.beginProse(first.request),true);assert.equal(a.beginProse(first.request),false);
 assert.equal(b.finish(first.request,['확정']),true);assert.equal(a.finish(first.request,['늦은 답']),false);
 assert.deepEqual(JSON.parse(a.find('guest',day).prose),['확정']);
 assert.equal(b.find('other',day),undefined);
 }finally{a.close();b.close();rmSync(dir,{recursive:true,force:true});}
});

import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {createGuestDaily} from '../guest-daily.mjs';

test('guest confirmation is isolated, durable and final after a late model result',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'guest-test-')),file=join(dir,'db');
  let db=dailyLedger(file),dispatches=0,at=new Date('2030-01-01T14:59:00Z');
  const draws=new Map(),upstream=createServer(async(req,res)=>{
    let raw='';for await(const part of req)raw+=part;
    const body=JSON.parse(raw);let out;
    if(req.url.endsWith('fortune-draw-sessions'))out={sessionId:randomUUID(),fortuneType:'DAILY'};
    else if(req.url.endsWith('/selection')){
      const card={cardId:'SW01',orientation:'UPRIGHT',position:body.positions[0]};
      draws.set(req.url.split('/').at(-2),card);out={selections:[{card}]};
    }else out={readingId:body.requestId,fortuneType:'DAILY',cards:[{card:draws.get(body.drawSessionId)}]};
    res.setHeader('Content-Type','application/json');res.end(JSON.stringify(out));
  });
  async function listen(server){server.listen(0,'127.0.0.1');await once(server,'listening');return 'http://127.0.0.1:'+server.address().port;}
  const backend=await listen(upstream);
  const handler=()=>createGuestDaily(backend,{ledger:db,clock:()=>at,deadlineMs:20,compose:async()=>{
    dispatches++;await new Promise(r=>setTimeout(r,65));return ['late'];
  }});
  let current=handler();const server=createServer((req,res)=>current(req,res));const url=await listen(server);
  const post=(path,data,cookie='',origin=url)=>fetch(url+'/guest/daily/'+path,{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(data)});
  const session=async()=>{const response=await post('session',{});const header=response.headers.get('set-cookie');assert.match(header,/HttpOnly/);assert.match(header,/SameSite=Strict/);return header.split(';')[0];};
  try{
    const a=await session(),b=await session(),p=randomUUID(),q=randomUUID();assert.notEqual(a,b);
    assert.equal((await post('session',{},a,'https://invalid.example')).status,403);
    const open=async(profile,cookie)=>(await (await post('open',{profile},cookie)).json()).draw.sessionId;
    const one=await open(p,a),two=await open(q,a),three=await open(p,a);
    const confirm=(profile,draw,cookie)=>post('confirm',{profile,draw,position:1,natal:{sunSign:'ARIES'}},cookie);
    assert.equal(dispatches,0);assert.equal((await confirm(p,one,b)).status,409);
    const outcomes=await Promise.all([confirm(p,one,a),confirm(q,two,a),confirm(p,three,a)]);
    const bodies=await Promise.all(outcomes.map(r=>r.json()));
    assert.equal(dispatches,1);const winner=outcomes[0].ok?p:q,loser=winner===p?q:p;
    const report=bodies.find(x=>x.report).report;
    for(const body of bodies.filter(x=>x.report))assert.deepEqual(body.report,report);
    assert.equal((await post('open',{profile:loser},a)).status,409);
    await new Promise(r=>setTimeout(r,80));
    db.close();db=dailyLedger(file);current=handler();
    assert.deepEqual((await (await post('open',{profile:winner},a)).json()).report,report);
    assert.equal(dispatches,1);assert.ok(await open(p,b));
    at=new Date('2030-01-01T15:00:00Z');assert.ok(await open(q,a));
    assert.equal((await confirm(p,one,a)).status,409);
  }finally{server.closeAllConnections();upstream.closeAllConnections();server.close();upstream.close();db.close();rmSync(dir,{recursive:true,force:true});}
});
