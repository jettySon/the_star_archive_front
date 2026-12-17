import test from 'node:test';
import assert from 'node:assert/strict';
import {birthSky,skyAt,names} from '../src/press/observatory-data.mjs';
import {ephemerisAt} from '../src/ephemeris.mjs';
import {Quaternion,Vector3} from 'three';
import {clearView,coast,observationProgress} from '../src/press/observatory-motion.mjs';

test('Observatory compares seven geocentric directions and uses the computed lunar light',()=>{
  const moment=new Date('2026-12-16T03:00:00Z');
  const sky=skyAt(moment);
  assert.deepEqual(sky.map(b=>b.id),Object.keys(names));
  for(const body of sky){
    assert.ok(body.longitude>=0&&body.longitude<360);
    assert.ok(Math.abs(body.latitude)<90);
  }
  const moon=sky.find(b=>b.id==='moon');
  assert.equal(moon.illuminated,ephemerisAt(moment).moon.illuminated);
  assert.equal(moon.waxing,true);
  assert.equal(moon.phase,'상현달');
  assert.deepEqual(birthSky('2026-12-16','12:00'),sky);
});

test('A missing time suppresses the Moon and keeps the Korean date at noon',()=>{
  assert.deepEqual(birthSky('',''),[]);
  const sky=birthSky('1998-02-07','');
  assert.ok(sky.every(b=>b.id!=='moon'&&b.unknown));
  assert.equal(sky[0].sign,'물병자리');
  assert.equal(sky[0].longitude,ephemerisAt(new Date('1998-02-07T03:00:00Z')).sun.longitude);
  assert.ok(birthSky('1998-02-07','00:00').some(b=>b.id==='moon'));
});

test('Unknown time on the equinox does not assign a definite birth sign',()=>{
  assert.equal(birthSky('2026-03-20','')[0].sign,'경계 미확정');
});

test('The instrument preserves a clear view and turns both obscured observations together',()=>{
  const view=new Quaternion();
  const clear={point:new Vector3(160,0,0),size:34};
  assert.equal(clearView(view,[clear]),view);
  const targets=[{point:new Vector3(0,0,172),size:33},{point:new Vector3(0,0,-251),size:33}];
  const next=clearView(view,targets);
  assert.ok(next.angleTo(view)<=Math.PI/5+1e-8);
  const positions=targets.map(t=>t.point.clone().applyQuaternion(next));
  assert.ok(positions.every(p=>Math.hypot(p.x,p.y)>89));
  assert.equal(view.w,1);
  assert.ok(Math.abs(positions[0].length()-172)<1e-6);
  const pair=[clear,{point:new Vector3(160,0,190),size:34}];
  const tilted=clearView(view,pair);
  const [p,q]=pair.map(t=>t.point.clone().applyQuaternion(tilted));
  assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>68);
});

test('A flick coasts briefly, bounded even on touch, and a paused release stops',()=>{
  const view=new Quaternion(),drag={time:200,vx:.02,vy:0};
  assert.equal(coast(view,drag,295),null);
  assert.equal(coast(view,{...drag,vx:0},205),null);
  const flight=coast(view,drag,208);
  assert.ok(flight.duration<=430);
  assert.ok(flight.to.angleTo(view)<=14*Math.PI/180+1e-8);
  assert.ok(flight.to.y>0);
});

test('Birth lights first in a pair and standalone observations have no delay',()=>{
  assert.ok(observationProgress(280,false)>0);
  assert.equal(observationProgress(280,true),0);
  assert.equal(observationProgress(920,true),1);
});
