import test from 'node:test';
import assert from 'node:assert/strict';
import deck from '../assets/cards.json' with {type:'json'};
import {chapters,highlights,reportTheme,sampleSpread,seasonNotes} from '../src/press/report.mjs';
import {roles,observation} from '../src/press/spread-model.mjs';


for(const kind of ['annual','life']){
  const annual=kind==='annual';
  test(kind+' report preserves every card, position and orientation',()=>{
    const sample=sampleSpread(deck,annual,2027);
    const rows=chapters(kind,sample.picks.map(i=>deck[i]),sample.reversed);
    assert.equal(new Set(sample.picks).size,roles[kind].length);
    assert.deepEqual(rows.map(r=>r.label),roles[kind]);
    for(const r of rows){
      assert.equal(r.name,deck[sample.picks[r.i]].name_ko);
      assert.equal(r.reversed,sample.reversed[r.i]);
      assert.ok(!('reading' in r)&&!('meaning' in r));
    }
    if(annual){
      assert.deepEqual(highlights(rows).map(r=>r.i),[3,6,9]);
      assert.deepEqual(seasonNotes(rows).flatMap(s=>s.group),rows.slice(1));
    }
  });
}
test('all 78 cards produce complete covers in either orientation',()=>{
  for(const {id} of deck)for(const reversed of [false,true]){
    const theme=reportTheme(id,reversed,true);
    assert.ok(theme.title.every(Boolean)&&!theme.lead,id);
  }
});
test('every monthly sky includes the observed moon phase',()=>{
  for(let month=1;month<=12;month++)for(const year of [2026,2027,2028]){
    const {sky,moon}=observation('annual',month,year,0);
    assert.ok(sky.endsWith(moon.phase),sky);
  }
});
