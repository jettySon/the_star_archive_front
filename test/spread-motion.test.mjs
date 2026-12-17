import assert from 'node:assert/strict';
import test from 'node:test';
import {arcPoint,cue,packetPosition} from '../src/press/spread-motion.mjs';
import {roles,spreadPosition} from '../src/press/spread-model.mjs';

for(const [kind,labels] of Object.entries(roles)){
  const count=labels.length;
  test(kind+' packet stays balanced from the first selection to confirmation',()=>{
    for(let size=1;size<=count;size++){
      const packet=Array.from({length:size},(_,i)=>packetPosition(i,size));
      assert.equal(packet.reduce((sum,p)=>sum+p.lane,0),0);
      packet.forEach((p,i)=>{
        assert.equal(p.drop,packet[size-1-i].drop);
        assert.ok(Math.abs(p.angle)<15);
        if(i)assert.equal(p.lane-packet[i-1].lane,1);
      });
    }
  });
  test(kind+' one centre, overlapping flights, then a distinct reveal starting with the centre',()=>{
    const times=labels.map((_,i)=>cue(i,count));
    for(let i=1;i<count;i++){
      const a=times[i-1],b=times[i];
      assert.ok(a.launch<b.launch&&b.launch<a.land);
      assert.ok(a.land<b.land&&a.flip<b.flip&&b.flip<a.finish);
      assert.ok(b.flip>b.land);
    }
    assert.ok(times.at(-1).land<times[0].flip);
    assert.ok(times.at(-1).finish<4800);
  });
  test(kind+' paths leave the Sun along a tangent and reach their labelled positions',()=>{
    const annual=kind==='annual',sun=spreadPosition(annual,0),sign=annual?1:-1;
    for(let i=1;i<count;i++){
      const end=spreadPosition(annual,i),dx=end.x-sun.x,dy=end.y-sun.y;
      const start=arcPoint(dx,dy,0,sign),mid=arcPoint(dx,dy,.5,sign),last=arcPoint(dx,dy,1,sign);
      assert.ok(Math.hypot(start.x,start.y)<1e-6);
      assert.ok(sign*(mid.x*dy-mid.y*dx)>0);
      assert.ok(Math.hypot(last.x-dx,last.y-dy)<1e-6);
    }
  });
}
