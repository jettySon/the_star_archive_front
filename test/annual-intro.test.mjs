import test from 'node:test';
import assert from 'node:assert/strict';
import {annualIntroduction} from '../src/annual-intro.mjs';

function snapshot(topic='GENERAL',policy='GENERAL') {
  const cards=['YEAR_THEME','OPPORTUNITY','ACTION_DIRECTION'].map((role,i)=>{
    const card={cardId:['MA09','CU03','SW01'][i],orientation:i===1?'REVERSED':'UPRIGHT'};
    return {role,card,interpretationPolicy:policy,evidenceIds:['TAROT:'+card.cardId+':'+card.orientation]};
  });
  const evidence=cards.map((c,i)=>({id:c.evidenceIds[0],kind:'TAROT',text:['약속의 조건을 확인한다.','함께할 몫을 나눈다.','시간을 남긴다.'][i]}));
  return {cards,evidence,topic,fortuneType:'NEW_YEAR_2027',versions:{knowledge:'tarot-78-v7-r4',knowledgeSha256:'713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e'}};
}
test('general introduction retains year-theme and opportunity meanings with their confirmed directions',()=>{
  const r=snapshot();
  assert.equal(annualIntroduction(r),'올해는 약속의 조건을 확인하는 일이 중요해질 수 있어요. 기회는 함께할 몫을 나누는 데서 생길 수 있습니다.');
  r.cards[1].card.orientation='UPRIGHT';
  assert.doesNotMatch(annualIntroduction(r),/함께할 몫/);
  assert.match(annualIntroduction(r),/시간을 남기는/);
});
test('unsupported, missing, mismatched or ambiguous evidence never supplies a claim',()=>{
  for(const policy of ['UNSUPPORTED','CARD_NOT_IN_RELEASE','UNREVIEWED']){
    const r=snapshot('MONEY',policy);assert.doesNotMatch(annualIntroduction(r),/약속|함께할|시간/);
  }
  const r=snapshot();r.evidence.push({...r.evidence[0]});r.cards[1].evidenceIds=[];r.cards[2].evidenceIds=['other'];
  assert.equal(annualIntroduction(r),'이 배치에서 확인할 수 있는 범위는 아래 카드별 해석에 담았습니다.');
});
test('situational evidence stays verbatim; general fallback discloses its scope',()=>{
  const specific=snapshot('MONEY','SPECIFIC');specific.evidence[0].text='예산에 여유가 있는지 확인한다.';
  assert.ok(annualIntroduction(specific).includes(specific.evidence[0].text));
  assert.match(annualIntroduction(snapshot('MONEY','GENERAL_FALLBACK')),/기본 뜻/);
  assert.doesNotMatch(annualIntroduction(snapshot('MONEY','GENERAL')),/약속/);
  const unknown=snapshot();unknown.versions.knowledge='unverified';assert.doesNotMatch(annualIntroduction(unknown),/약속/);
});
