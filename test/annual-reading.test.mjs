import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createNatalChart} from '../src/reading.mjs';
import {supportedEvent, windows} from '../src/annual-sky.mjs';
import {reviewedSpread} from '../src/annual-story.mjs';

const table=JSON.parse(readFileSync(new URL('../assets/annual-sky-2027.json',import.meta.url),'utf8'));
function known(date) {
  return {...createNatalChart({date,time:'12:00',unknown:false,timeZone:'Asia/Seoul'}),birthLocalTime:'12:00'};
}
test('independently sampled Horizons peaks remain within two hours for the two annual fixtures',()=>{
  for(const [date,sign,body,reference] of [
    ['2000-07-09','CANCER','saturn','2027-04-04T03:20:00Z'],
    ['2000-05-02','TAURUS','jupiter','2027-09-20T07:54:00Z']
  ]) {
    const result=supportedEvent(known(date),table,sign);
    assert.equal(result.body,body);
    assert.ok(result.enter<result.peaks[0] && result.peaks[0]<result.exit);
    assert.ok(Math.abs(result.peaks[0]-Date.parse(reference)/1000)<7200);
  }
});
test('unknown birth time, inconsistent sign, bad data and unverified provenance withhold the event',()=>{
  const c=known('2000-07-09');
  for(const [chart,t,sign] of [[{...c,unknown:true},table,'CANCER'],[c,table,'ARIES'],
    [c,{...table,version:'other'},'CANCER'],[{...c,natalSun:{...c.natalSun,source:'unknown'}},table,'CANCER'],
    [{...c,natalSun:{...c.natalSun,longitude:c.natalSun.longitude+1}},table,'CANCER']]){
    assert.equal(supportedEvent(chart,t,sign),null);
  }
});
test('a retrograde passage retains both peaks and a clipped span has no invented endpoints',()=>{
  const [w]=windows([54,58,60,61,60,58,54],0,3600,0,60);
  assert.deepEqual(w.peaks,[7200,14400]);
  const [clipped]=windows([59,60,61],0,3600,0,60);
  assert.equal(clipped.enter,null);assert.equal(clipped.exit,null);
  assert.equal(windows([356,359,1,4],0,3600,0,0)[0].peaks.length,1);
});
test('annual story requires exact roles, direction, approved release and card-specific evidence',()=>{
  const cards=[['YEAR_THEME','SW08','UPRIGHT'],['OPPORTUNITY','MA03','UPRIGHT'],['ACTION_DIRECTION','PE01','REVERSED']].map(([role,cardId,orientation])=>({
    role,card:{cardId,orientation},interpretationPolicy:'GENERAL',evidenceIds:['TAROT:'+cardId+':'+orientation]
  }));
  const r={cards,fortuneType:'NEW_YEAR_2027',topic:'GENERAL',period:{startDate:'2027-01-01',endDate:'2027-12-31',timeZone:'Asia/Seoul'},
    versions:{knowledge:'tarot-78-v7-r4',knowledgeSha256:'713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e'},
    evidence:cards.map(c=>({id:c.evidenceIds[0],kind:'TAROT',text:'합성 표시'}))};
  assert.equal(reviewedSpread(r),true);
  for(const change of [{cards:[...cards].reverse()},{cards:[...cards.slice(0,2),{...cards[2],card:{cardId:'PE01',orientation:'UPRIGHT'}}]},
    {versions:{}},{evidence:[]},{topic:'MONEY'},{fortuneType:'DAILY'}])assert.equal(reviewedSpread({...r,...change}),false);
});
