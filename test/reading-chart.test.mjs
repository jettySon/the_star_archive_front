import test from 'node:test';
import assert from 'node:assert/strict';
import {readingChart,chartLines,validChart,chartPhase,position} from '../src/press/reading-chart.mjs';
import {birthSky,skyAt} from '../src/press/observatory-data.mjs';
import {addChart,links,chartEvidence} from '../chart-reading.mjs';
import {roles,planets} from '../src/press/spread-model.mjs';
import {names} from '../src/press/observatory-data.mjs';

const instant=Date.UTC(2027,1,28,16);
const sample=(time,year)=>readingChart('1997-04-12',time,instant,year);

test('birth time changes natal positions without sending the profile or changing the draw',()=>{
  const a=sample('02:15'),b=sample('20:15'),unknown=sample('');
  for(const chart of [a,b,unknown]){
    assert.equal(validChart(chart,false),true);
    assert.deepEqual(Object.keys(chart),['natal','now']);
    assert.ok(chart.now.every(Number.isInteger));
    assert.deepEqual(chart.now,a.now);
    assert.equal(chartPhase(chart.now),skyAt(new Date(instant))[1].phase);
  }
  assert.notDeepEqual(a.natal,b.natal);
  assert.notEqual(a.natal[1],b.natal[1]);
  assert.equal(unknown.natal[1],null);
  assert.match(chartLines(unknown).at(-1),/출생 달은 제외/);
  for(const [i,body] of birthSky('1997-04-12','02:15').entries()){
    assert.equal(position(a.natal,i),names[body.id]+' · '+body.sign);
  }
});

test('angles wrap at zero, respect the five degree allowance and omit uncertain positions',()=>{
  assert.deepEqual(links([3590],[10]).map(t=>[t.distance,t.angle]),[[2,0]]);
  assert.deepEqual(links([0],[550,650,651,900,1200,1800]).map(t=>t.angle),[90,120,180,60,60]);
  assert.equal(links([null,null,200],[0]).length,0);
  const chart={natal:[null,null,300,600,900,1200,1500],now:[0,50,100,200,400,500,600]};
  assert.ok(validChart(chart,false));
  const input=addChart({spread:'FORTUNA',cards:roles.life.map(role=>({role}))},chart);
  for(const [i,c] of input.cards.entries()){
    assert.ok(c.focus.sky.endsWith('에 있는 '+names[planets[i]]));
    assert.doesNotMatch(c.focus.birth,/에 있던 (태양|달)$/);
  }
  assert.equal(chartEvidence(input).rows.length,7);
});

test('selected-year monthly samples are distinct from the sky when the cards were drawn',()=>{
  const input=year=>addChart({spread:'ALMANAC',cards:roles.annual.map(role=>({role}))},sample('11:20',year));
  const a=input(2027),b=input(2028);
  assert.deepEqual(a.chart.draw,b.chart.draw);
  assert.deepEqual(a.chart.birth,b.chart.birth);
  assert.notDeepEqual(a.cards[1].month,b.cards[1].month);
  for(let i=1;i<=12;i++){
    const moon=skyAt(new Date(Date.UTC(2027,i-1,15,3)))[1];
    assert.equal(a.cards[i].month.moon,'달 · '+moon.sign);
    assert.equal(a.cards[i].month.phase,moon.phase);
    assert.ok(chartEvidence(a).rows[i].includes(i+'월 15일'));
  }
});

test('daily advice uses the matching life planets while the opening keeps the closest pair',()=>{
  for(const time of ['','11:20']){
    const chart=sample(time);
    const daily=addChart({spread:'DAILY',cards:[{role:'TODAY'}]},chart);
    const life=addChart({spread:'FORTUNA',cards:roles.life.map(role=>({role}))},chart);
    assert.deepEqual(daily.chart.main,life.chart.main);
    for(const [field,index,planet] of [['work',3,'토성'],['relationships',1,'금성'],['money',2,'목성']]){
      const pair=daily.chart.daily[field];
      assert.deepEqual(pair,life.cards[index].focus);
      assert.equal(pair.bodies[1],planet);
      if(!time)assert.notEqual(pair.bodies[0],'달');
    }
  }
});
