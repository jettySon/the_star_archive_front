import test from 'node:test';
import assert from 'node:assert/strict';
import {spreadPosition,starLinks,spreadSummary,roles,place,complete,orbitPoint,observation} from '../src/press/spread-model.mjs';

for(const [kind,n] of [['annual',13],['life',7]]){
  test(kind+' preserves positions across removal, manual selection and batch completion',()=>{
    assert.equal(roles[kind].length,n);
    let slots=Array(n).fill(null);
    slots=place(slots,0,0);
    slots=place(slots,1,2);
    assert.equal(place(slots,2,0),slots);
    assert.equal(place(slots,1,5),slots);
    assert.equal(place(slots,n,4),slots);
    slots=place(slots,0,null);
    assert.equal(slots[1],2);
    const filled=complete(slots,[2,2,78,-1,7,...Array.from({length:78},(_,i)=>i)]);
    assert.deepEqual(filled.slice(0,2),[7,2]);
    assert.equal(new Set(filled).size,n);
    assert.ok(filled.every(c=>c!==null));
    assert.equal(place(filled,0,6),filled);
  });
  test(kind+' orbits start at noon, turn clockwise and use distinct positions',()=>{
    const points=roles[kind].map((_,i)=>orbitPoint(i,n,35));
    assert.deepEqual(points[0],{x:50,y:50});
    assert.deepEqual(points[1],{x:50,y:15});
    assert.ok(points[2].x>50 && points.at(-1).x<50);
    assert.equal(new Set(points.map(p=>JSON.stringify(p))).size,n);
    for(const p of points.slice(1))assert.ok(Math.abs(Math.hypot(p.x-50,p.y-50)-35)<1e-8);
  });
}
test('month samples use the chosen year, omit unknown natal moon and distinguish the central sun',()=>{
  for(let i=0;i<13;i++){
    const info=observation('annual',i,2027,0,'1997-04-12','');
    assert.equal(info.when,'2027.'+String(i||1).padStart(2,'0')+'.'+(i?'15':'01')+' 12:00 KST');
    assert.ok(info.sky.startsWith(i?'달':'태양'));
    if(i)assert.equal(info.natal,'');
  }
  const bodies=roles.life.map((_,i)=>observation('life',i,2027,Date.UTC(2026,11,18),'1997-04-12','15:40'));
  assert.equal(new Set(bodies.map(item=>item.sky.split(' · ')[0])).size,7);
  assert.ok(bodies.every(item=>item.natal&&!('prompt' in item)));
});

test('the almanac only compares natal longitude with an explicit time',()=>{
  const known=observation('annual',3,2027,0,'1997-04-12','15:40');
  assert.match(known.alignment,/(수성|금성|화성|목성|토성) \(\d+\.\d°\)/);
  assert.equal(observation('annual',3,2027,0,'1997-04-12','').alignment,'');
  assert.equal(observation('annual',3,2027,0).alignment,'');
});

test('printed cards do not overlap at either scale, and the seven stars connect as they land',()=>{
  for(const annual of [true,false]){
    const boxes=roles[annual?'annual':'life'].map((_,i)=>{
      const w=annual?(i?10.4:17.2):(i?10.8:14.8);
      return {...spreadPosition(annual,i),w,h:w*1.5*(annual?1:1.5)};
    });
    boxes.forEach(({x,y,w,h},i)=>{
      assert.ok(x>w/2 && x<100-w/2 && y>h/2 && y<100-h/2);
      for(const b of boxes.slice(0,i))assert.ok(Math.abs(x-b.x)>(w+b.w)/2||Math.abs(y-b.y)>(h+b.h)/2);
      if(!annual&&i)assert.ok(starLinks.some(link=>link.includes(i)&&Math.min(...link)<i));
    });
  }
});
test('synthesis counts the actual suits and avoids arbitrary rankings for ties',()=>{
  const ids=['MA05','SW01','PE04','SW03','CU01','SW05','MA00'];
  assert.match(spreadSummary(ids,false).headline,/소드 3장/);
  assert.match(spreadSummary(ids,false).text,/연애운 · 건강운/);
  assert.match(spreadSummary(ids.slice(0,6).concat('MA00'),true).text,/1월 · 5월/);
  const tie=spreadSummary(ids.slice(0,5).concat('MA00','PE03'),false);
  assert.match(tie.headline,/여러 주제/);
  assert.match(tie.text,/연애운 · 건강운/);
});

test('year plate uses the same mid-month lunar samples as the readings',()=>{
  assert.equal(observation('annual',0,2027,0).moon,null);
  const months=roles.annual.slice(1).map((_,i)=>observation('annual',i+1,2027,0));
  for(const {moon,sky} of months){
    assert.ok(moon.light>=0&&moon.light<=1);
    assert.ok(sky.endsWith(moon.phase));
  }
  assert.ok(months.some(m=>m.moon.waxing)&&months.some(m=>!m.moon.waxing));
  assert.notEqual(months[0].moon.light,observation('annual',1,2026,0).moon.light);
});
