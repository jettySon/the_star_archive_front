import test from 'node:test';
import assert from 'node:assert/strict';
import deck from '../assets/cards.json' with {type:'json'};
import {chapters,sampleSpread} from '../src/press/report.mjs';
import {annualPairs,orbitPath} from '../src/press/almanac.mjs';

test('the orbit passes through every score clockwise and leaves the year open',()=>{
  const scores=[60,85,80,70,75,45,70,85,95,55,85,90];
  const points=orbitPath(scores).slice(1).split('L').map(s=>s.split(' ').map(Number));
  assert.equal(points.length,265);
  points.forEach(([x,y],k)=>{
    const r=Math.hypot(x,y)/1.65;
    const a=scores[Math.floor(k/24)],b=scores[Math.ceil(k/24)];
    assert.ok(r>=Math.min(a,b)-.01&&r<=Math.max(a,b)+.01);
    assert.ok(Math.abs(x-1.65*r*Math.sin(k*Math.PI/144))<.015);
    assert.ok(Math.abs(y+1.65*r*Math.cos(k*Math.PI/144))<.015);
  });
});

test('month pairs are drawn from the actual cards without fixed field scores',()=>{
  const {picks,reversed}=sampleSpread(deck,true,2027);
  const rows=chapters('annual',picks.map(i=>deck[i]),reversed);
  const pairs=annualPairs(rows);
  assert.equal(pairs.length,5);
  assert.ok(pairs.every(([a,b])=>1<=a&&a<b&&b<=12));
  assert.notDeepEqual(annualPairs([rows[0],...rows.slice(1).reverse()]),pairs);
});
