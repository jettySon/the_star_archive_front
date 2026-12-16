import assert from 'node:assert/strict';
import test from 'node:test';
import {dailyReading,dailyNarrative} from '../src/daily-reading.mjs';

function snapshot() {
  const id='TAROT:MA09:REVERSED',phase='LOCAL:LUNAR_PHASE:FULL_MOON',angle='ASTROLOGY:example';
  return {
    fortuneType:'DAILY',topic:'GENERAL',period:{startDate:'2024-04-09',endDate:'2024-04-09',timeZone:'Asia/Seoul'},
    cards:[{role:'TODAY',card:{cardId:'MA09',orientation:'REVERSED'},interpretationPolicy:'GENERAL',evidenceIds:[id],
      celestialConnections:[{evidenceIds:[id,phase]},{evidenceIds:[id,angle]}]}],
    evidence:[{id,kind:'TAROT',text:'약속의 조건을 확인한다.'},
      {id:phase,kind:'ASTROLOGY',text:'합성 위상 단서',factIds:['FACT:DAILY:MOON']},
      {id:angle,kind:'ASTROLOGY',text:'합성 각 단서',factIds:['FACT:DAILY:NATAL_MOON_ASPECT']}],
    celestial:{natal:[{id:'FACT:NATAL:MOON',body:'MOON'}], dailyMoon:{id:'FACT:DAILY:MOON',phase:'FULL_MOON'},
      dailyNatalMoonAspect:{id:'FACT:DAILY:NATAL_MOON_ASPECT',transitBody:'MOON',natalBody:'MOON',aspect:'TRINE'}},
  };
}
test('only card-linked lunar evidence with a matching fact is used',()=>{
  const r=snapshot();
  assert.equal(dailyReading(r,true).sky.length,2);
  assert.equal(dailyReading(r,false).sky.length,1);
  r.cards[0].celestialConnections=[{evidenceIds:[r.evidence[1].id]}];
  assert.deepEqual(dailyReading(r,true).sky,[]);
  r.cards[0].celestialConnections=[{evidenceIds:[r.evidence[0].id,r.evidence[1].id]}];
  r.celestial.dailyMoon.phase='NEW_MOON';
  assert.deepEqual(dailyReading(r,true).sky,[]);
});
test('identity and policy govern the lead, including topic fallback',()=>{
  const r=snapshot();
  assert.match(dailyReading(r,true).lead,/약속의 조건/);
  r.topic='MONEY';r.cards[0].interpretationPolicy='GENERAL_FALLBACK';
  assert.equal(dailyReading(r,true).fallback,true);
  r.cards[0].interpretationPolicy='SPECIFIC';assert.equal(dailyReading(r,true).lead,r.evidence[0].text);
  r.cards[0].card.orientation='UPRIGHT';assert.deepEqual(dailyReading(r,true).evidence,[]);
  r.cards[0].card.orientation='REVERSED';r.cards[0].interpretationPolicy='UNSUPPORTED';
  assert.deepEqual(dailyReading(r,true).sky,[]);
  r.cards[0].interpretationPolicy='CARD_NOT_IN_RELEASE';assert.match(dailyReading(r,true).lead,/발행/);
});
test('replayed snapshots retain their KST day and no missing numeric field becomes a fact',()=>{
  const r=snapshot(),v=dailyReading(r,true);
  assert.equal(v.day,'2024-04-09');
  assert.deepEqual(dailyReading(structuredClone(r),true),v);
  assert.ok(v.sky.flatMap(s=>s.values).every(([,val])=>!Number.isFinite(val)));
  r.period.timeZone='America/New_York';assert.equal(dailyReading(r,true).day,null);
  assert.deepEqual(dailyReading(r,true).sky,[]);
});

test('removing only the crescent citation removes only the small first step',()=>{
  const r=snapshot(), id='TAROT:PEQU:REVERSED', phase='LOCAL:LUNAR_PHASE:WAXING_CRESCENT';
  r.versions={knowledgeSha256:'713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e'};
  r.cards[0].card.cardId='PEQU';
  r.cards[0].evidenceIds=[id];
  r.cards[0].celestialConnections=[{evidenceIds:[id,phase]}];
  r.evidence[0]={id,kind:'TAROT',text:'쓸 수 있는 자원이 불확실하다고 느낄 때, 현실의 부족과 걱정이 키운 판단을 구분한다.'};
  Object.assign(r.evidence[1],{id:phase,text:'오늘의 성찰 초점은 ‘지금 할 수 있는 작은 첫 시도를 고르는 것’이에요.'});
  r.celestial.dailyMoon.phase='WAXING_CRESCENT';
  const linked=dailyNarrative(r,false);
  assert.equal(linked.paragraphs.length,3);
  assert.match(linked.paragraphs[2],/첫 장/);
  r.cards[0].celestialConnections[0].evidenceIds.pop();
  const unlinked=dailyNarrative(r,false);
  assert.deepEqual(unlinked.paragraphs,linked.paragraphs.slice(0,2));
  assert.deepEqual(unlinked.sky,[]);
});
