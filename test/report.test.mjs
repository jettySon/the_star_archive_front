import test from 'node:test';
import assert from 'node:assert/strict';
import deck from '../assets/cards.json' with {type:'json'};
import {chapters,highlights,reportTheme,sampleSpread,moonReading,seasonNotes} from '../src/press/report.mjs';
import {roles,observation} from '../src/press/spread-model.mjs';
import {cardNote} from '../src/press/reversed-notes.mjs';

for(const kind of ['annual','life']){
  const annual=kind==='annual';
  test(kind+' report preserves every card, position and orientation',()=>{
    const sample=sampleSpread(deck,annual,2027);
    const rows=chapters(kind,sample.picks.map(i=>deck[i]),sample.reversed);
    assert.equal(new Set(sample.picks).size,roles[kind].length);
    assert.deepEqual(rows.map(r=>r.label),roles[kind]);
    for(const r of rows){
      assert.equal(r.meaning,cardNote(deck[sample.picks[r.i]].id,sample.reversed[r.i]).meaning);
      assert.ok(r.reading);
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
    assert.ok(theme.title.every(Boolean)&&theme.lead&&theme.color&&theme.object,id);
    assert.ok(Number.isFinite(theme.number));
  }
});
test('every monthly sky maps to a sign and phase reading',()=>{
  for(let month=1;month<=12;month++)for(const year of [2026,2027,2028]){
    const {sky}=observation('annual',month,year,0);
    assert.ok(moonReading(sky),sky);
  }
});
