import test from 'node:test';
import assert from 'node:assert/strict';
import {createAppServer} from '../server.mjs';
import {createDailyPreview,validate} from '../scripts/local-daily-preview.mjs';

const card='TAROT:SW01:UPRIGHT';
function report(){return {fortuneType:'DAILY',topic:'GENERAL',versions:{knowledgeSha256:'713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e'},
  cards:[{role:'TODAY',card:{cardId:'SW01',orientation:'UPRIGHT'},interpretationPolicy:'GENERAL',evidenceIds:[card],celestialConnections:[]}],
  period:{timeZone:'Asia/Seoul',startDate:'2024-04-12',endDate:'2024-04-12'},evidence:[{id:card,kind:'TAROT',text:'모호한 쟁점을 선명한 말로 정리하되 결단이 주변에 미칠 영향도 함께 살핀다.'}]};}
test('only eligible readings yield a stable private ticket',()=>{
  const p=createDailyPreview(),r=report(),ticket=p.register(r);
  assert.ok(ticket);assert.equal(p.register({...r,evidence:[{...r.evidence[0],text:'다른 의미'}]}),undefined);assert.equal(p.register({...r,readingId:'different'}),ticket);
  for(const fortuneType of ['NEW_YEAR_2027','LIFE_OVERVIEW'])assert.equal(p.register({...r,fortuneType}),undefined);
  r.cards[0].interpretationPolicy='UNSUPPORTED';assert.equal(p.register(r),undefined);
});
test('invalid, altered, repetitive or ungrounded prose fails closed',()=>{
  const slot={openings:['날짜 하나를 먼저 골라 놓으면'],endings:['누가 그 시간을 내야 하는지는 대화에서 빠지기 쉬워요.']};
  const ok={opening:slot.openings[0],ending:slot.endings[0]};
  assert.ok(validate(ok,slot));
  for(const bad of [null,{...ok,ending:'상대의 숨은 의도가 드러나요.'},{...ok,paragraphs:['새 결론']},{...ok,opening:'초승달이 뜨면'}])
    assert.equal(validate(bad,slot),false);
});
test('isolated route limits input, reuses verified prose and handles model errors and timeout',async()=>{
  let calls=0,mode='ok';
  const p=createDailyPreview(async(plan,signal)=>{
    calls++;assert.deepEqual(Object.keys(plan).sort(),['endings','openings','scene']);
    if(mode==='down')throw Error();
    if(mode==='slow')return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error()),{once:true}));
    return {opening:plan.openings[0],ending:mode==='drift'?'악의를 숨기고 있어요.':plan.endings[0]};
  },30);
  const server=createAppServer(undefined,p);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const post=(body,from=origin)=>fetch(origin+'/local/daily-prose',{method:'POST',headers:{Origin:from,'Content-Type':'application/json'},body:JSON.stringify(body)});
  try{
    const ticket=p.register(report());
    assert.equal((await post({ticket},'http://other.invalid')).status,403);
    assert.equal((await post({ticket,extra:1})).status,400);
    assert.equal((await post({ticket:'x'.repeat(256)})).status,413);
    assert.equal((await post({ticket:'missing'})).status,404);
    for(mode of ['down','slow','drift']){
      assert.equal((await post({ticket})).status,mode==='drift'?422:503);
    }
    mode='ok';const response=await post({ticket});
    const paragraphs=(await response.json()).paragraphs;
    assert.equal(paragraphs[0],'오늘은 무엇을 결정해야 하는지가 또렷해질수록, 그 결정이 누구에게 닿는지도 눈에 들어올 수 있어요.');
    assert.ok(paragraphs[1].endsWith('결론을 서두르지 않아도 다음 말이 한결 쉬워질 수 있어요.'));
    assert.equal((await post({ticket})).status,200);assert.equal(calls,4);
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});