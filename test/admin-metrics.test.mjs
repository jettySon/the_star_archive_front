import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {adminPreview,aggregateMetrics} from '../admin-metrics.mjs';
import {dailyLedger} from '../guest-daily-ledger.mjs';
import {createAppServer} from '../server.mjs';

test('separate authenticated read-only metrics count observed confirmations only',async()=>{
  const key=randomBytes(32).toString('base64url');
  const m=aggregateMetrics(),ledger=dailyLedger(':memory:');
  assert.throws(()=>adminPreview('',m.render));
  const admin=adminPreview(key,m.render),app=createAppServer('http://127.0.0.1:1',null,{metrics:m,ledger});
  async function listen(server){server.listen(0,'127.0.0.1');await once(server,'listening');return 'http://127.0.0.1:'+server.address().port;}
  const origin=await listen(admin),product=await listen(app);
  const query=(body,headers={})=>fetch(origin+'/metrics',{method:'POST',headers:{origin,'Content-Type':'application/x-www-form-urlencoded',...headers},body});
  const post=(path,body,cookie='')=>fetch(product+'/guest/daily/'+path,{method:'POST',headers:{origin:product,'Content-Type':'application/json',cookie},body:JSON.stringify(body)});
  try{
    assert.equal((await fetch(product+'/metrics')).status,404);
    assert.equal((await fetch(origin+'/metrics',{headers:{cookie:'admin=test'}})).status,404);
    assert.equal((await query('key='+key,{origin:''})).status,403);
    assert.equal((await query('key='+key,{origin:product})).status,403);
    assert.equal((await query('key='+randomBytes(32).toString('base64url'))).status,403);
    assert.equal((await query('key='+key+'&extra=1')).status,403);
    assert.equal((await query('x'.repeat(200))).status,413);
    assert.equal((await query('{}',{'Content-Type':'application/json'})).status,415);
    const session=await post('session',{}),cookie=session.headers.get('set-cookie').split(';')[0];
    const {draw}=await (await post('concern-open',{},cookie)).json();
    assert.equal((await post('concern-confirm',{draw,positions:[2,4,3],category:'work'},cookie)).status,200);
    assert.equal((await post('annual-confirm',{})).status,400);
    const first=await (await query('key='+key)).text();
    assert.match(first,/고민<\/th><td>1<\/td><td>0 \/ 1/);
    assert.match(first,/신년<\/th><td>1<\/td><td>1 \/ 1/);
    assert.match(first,/평균 대기 · 미측정/);
    assert.equal(await (await query('key='+key)).text(),first);
    assert.ok(!first.includes(draw)&&!first.includes(key));
    m.composition(false,300);m.composition(true,100);m.profileLimit();
    assert.match(m.render(),/대체 비율 · 1 \/ 2/);assert.match(m.render(),/200 ms/);assert.match(m.render(),/거절 · 1회/);
  }finally{admin.close();app.close();ledger.close();}
});
