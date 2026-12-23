import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {drawNotes} from '../src/press/draw-notes.mjs';
import {orbitPose, spreadPose, releaseTarget, glidePosition, dialStep, dialTravel, trailOffset} from '../src/press/draw-orbit.mjs';

test('cards recede symmetrically with progressively tighter spacing and dimmer edges',()=>{
  const front=orbitPose(0);
  assert.equal(front.x,0);
  assert.ok(front.scale>=1.1 && front.scale<=1.15);
  let gap=Infinity;
  for(let i=1;i<=5;i++){
    const a=orbitPose(i), b=orbitPose(-i), prev=orbitPose(i-1);
    assert.equal(a.x,-b.x);
    assert.equal(a.y,b.y);
    assert.equal(a.tilt,-b.tilt);
    assert.ok(a.x>prev.x && a.x-prev.x<gap);
    assert.ok(a.scale<prev.scale && a.light<prev.light);
    gap=a.x-prev.x;
  }
  assert.equal(orbitPose(6).opacity,0);
});

test('release snaps to a whole slot, carries quick flicks and respects reduced motion',()=>{
  assert.equal(releaseTarget(77.8,0),78);
  assert.equal(releaseTarget(1.3,-100,true),1);
  assert.equal(releaseTarget(-.2,-.009),-2);
  assert.ok(releaseTarget(0,100)<=4);
  assert.ok(releaseTarget(0,-100)>=-4);
  const samples=[0,.25,.5,.75,1].map(t=>glidePosition(77.3,80,t));
  assert.equal(samples[0],77.3);
  assert.equal(samples[4],80);
  for(let i=2;i<samples.length;i++){
    assert.ok(samples[i]>samples[i-1]);
    assert.ok(samples[i]-samples[i-1]<samples[i-1]-samples[i-2]);
  }
});

test('the dial takes the short path across the wrap and stays aligned with complete graduations',()=>{
  assert.equal(dialTravel(77,0),1);
  assert.equal(dialTravel(0,77),-1);
  assert.equal(dialTravel(2,77),-3);
  assert.equal(dialStep%.5,0);
  for(let remaining=65;remaining<=78;remaining++){
    assert.equal(dialTravel(0,remaining-1,remaining),-1);
    assert.equal(dialTravel(remaining-1,0,remaining),1);
  }
});

test('outer cards follow drags with bounded lag, release and reduced motion reset the deck',()=>{
  assert.equal(trailOffset(0,1),0);
  assert.equal(trailOffset(-2,0),0);
  assert.equal(trailOffset(4,1,true),0);
  assert.ok(trailOffset(2,.01)<trailOffset(4,.01));
  assert.ok(trailOffset(5,500)<.4);
  assert.equal(trailOffset(-4,-.02),-trailOffset(4,.02));
});

test('each card has a matching plate, original title and motif',async()=>{
  const deck=JSON.parse(await readFile(new URL('../assets/cards.json',import.meta.url),'utf8'));
  assert.deepEqual(Object.keys(drawNotes).sort(),deck.map(c=>c.id).sort());
  assert.equal(new Set(Object.values(drawNotes).map(note=>note.title)).size,78);
  for(const {id} of deck){
    const data=await readFile(new URL('../assets/art/'+id+'.webp',import.meta.url));
    assert.equal(data.toString('ascii',8,12),'WEBP',id);
    const note=drawNotes[id];
    assert.ok(note.title && note.motif && !note.text && !note.meaning,id);
  }
});

test('multi-card fan preserves centre pitch and recedes symmetrically to both spare slots',()=>{
  assert.ok(Math.abs(spreadPose(1).x-orbitPose(1).x)<1e-8);
  for(let i=1;i<=9;i++){
    const prev=spreadPose(i-1),a=spreadPose(i),b=spreadPose(-i);
    assert.equal(a.x,-b.x);
    assert.equal(a.y,b.y);
    assert.ok(a.x>prev.x&&a.y>prev.y&&a.scale<prev.scale&&a.light<prev.light);
    assert.equal(a.opacity,i===9?0:1);
  }
});
