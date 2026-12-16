import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {reviewedPreview} from '../scripts/reviewed-daily-preview.mjs';
import {reviewedDaily,singlePositionFallback} from '../reviewed-daily.mjs';

function fixture(cardId,orientation,text){
  const id='TAROT:'+cardId+':'+orientation;
  return {fortuneType:'DAILY',topic:'GENERAL',period:{startDate:'2030-04-01',endDate:'2030-04-01',timeZone:'Asia/Seoul'},
    versions:{knowledgeSha256:'713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e'},
    cards:[{card:{cardId,orientation},role:'TODAY',interpretationPolicy:'GENERAL',symbolism:text,evidenceIds:[id]}],evidence:[{kind:'TAROT',id,text}]};
}
test('unreviewed evidence cannot select a reviewed scene',()=>{
  assert.equal(reviewedDaily(fixture('MA00','UPRIGHT','합성 근거')),null);
});
test('approved local input selects distinct scenes without lunar evidence',{skip:!process.env.STAR_REVIEWED_INPUT},async()=>{
  const raw=readFileSync(process.env.STAR_REVIEWED_INPUT);
  assert.equal(createHash('sha256').update(raw).digest('hex'),fixture().versions.knowledgeSha256);
  const entries=JSON.parse(raw).content.tarot,scenes=new Set();
  for(const [id,orientation] of [['SW01','REVERSED'],['MA00','UPRIGHT'],['MA00','REVERSED'],['CU03','UPRIGHT'],['CU03','REVERSED']]){
    const report=fixture(id,orientation,entries.find(row=>row.cardId===id&&row.orientation===orientation).summary);
    const paragraphs=reviewedDaily(report);assert.equal(paragraphs.length,2);scenes.add(paragraphs[1]);
    assert.doesNotMatch(paragraphs.join(' '),/초승달|보름달|토성/);
    if(id==='CU03'){
      const adapter=reviewedPreview({STAR_DAILY_MODEL:'1',STAR_OLLAMA_ORIGIN:'http://127.0.0.1:1'});
      assert.equal(await adapter.compose(report),null);
      assert.match(paragraphs[1],orientation==='UPRIGHT'?/단체 사진/:/한 곳만 더/);
    }
    report.cards[0].card.orientation=orientation==='UPRIGHT'?'REVERSED':'UPRIGHT';assert.equal(reviewedDaily(report),null);
  }
  assert.equal(scenes.size,5);
});

const oldEnding='‘오늘의 카드’ 자리의 ‘시작’에서 확인할 점을 하나 골라, 다른 자리의 질문과 함께 돌아보세요.';
test('single-position replacement preserves other spreads, citations and valid endings',()=>{
  const r=fixture('WA01','UPRIGHT','합성 의미');
  r.synthesis={text:oldEnding};
  assert.deepEqual(singlePositionFallback(r),['합성 의미']);
  for(const fortuneType of ['NEW_YEAR_2027','LIFE_OVERVIEW','CONCERN'])
    assert.equal(singlePositionFallback({...r,fortuneType}),null);
  assert.equal(singlePositionFallback({...r,cards:[...r.cards,...r.cards]}),null);
  assert.equal(singlePositionFallback({...r,synthesis:{text:'다른 근거로 작성한 결말'}}),null);
  assert.equal(singlePositionFallback({...r,evidence:[]}),null);
  r.cards[0].card.orientation='REVERSED';assert.equal(singlePositionFallback(r),null);
  assert.equal(r.synthesis.text,oldEnding);
});
test('all released card directions have a grounded single-position ending',{skip:!process.env.STAR_REVIEWED_INPUT},()=>{
  const raw=readFileSync(process.env.STAR_REVIEWED_INPUT);
  assert.equal(createHash('sha256').update(raw).digest('hex'),fixture().versions.knowledgeSha256);
  const keys=new Set();let prior=0,scenes=0,meanings=0;
  for(const row of JSON.parse(raw).content.tarot){
    const r=fixture(row.cardId,row.orientation,row.summary);r.synthesis={text:oldEnding};
    const original=reviewedDaily(r),result=original??singlePositionFallback(r);
    keys.add(r.evidence[0].id);
    assert.ok(result?.length);assert.doesNotMatch(result.join(' '),/다른 자리의 질문/);
    if(original)prior++;
    else if(result.length===2){assert.ok(['WA01','PEQU'].includes(row.cardId));scenes++;}
    else{assert.deepEqual(result,[row.summary]);meanings++;}
  }
  assert.deepEqual([keys.size,prior,scenes,meanings],[156,5,4,147]);
});
