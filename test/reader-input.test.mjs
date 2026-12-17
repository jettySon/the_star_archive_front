import test from 'node:test';
import assert from 'node:assert/strict';
import {birthDate,clockTime,alignSign,registerParts,readRegisterPaste,invalidPart} from '../src/press/reader-input.mjs';

test('Reading cards accept compact and formatted dates, including leap days',()=>{
  const today='2026-12-16';
  for(const d of ['20000229','2000.02.29','2000 02 29','2000-02-29'])assert.equal(birthDate(d,today),'2000-02-29');
  assert.equal(birthDate(today,today),today);
  for(const d of ['','18991231','19000229','20010431','20261301','20261217','20'])assert.equal(birthDate(d,today),'');
});

test('Reading cards normalize clock input without accepting rollover',()=>{
  for(const t of ['0730','7:30','07:30'])assert.equal(clockTime(t),'07:30');
  assert.equal(clockTime('0000'),'00:00');
  assert.equal(clockTime('2359'),'23:59');
  for(const t of ['','24:00','23:60','3:','12'])assert.equal(clockTime(t),'');
});

test('Engravings land at noon by the shortest arc even across the calendar boundary',()=>{
  let angle=0;
  for(const id of [2,3,11,0,1,2,3,4,5,6,7,8,9,10,11,0]){
    const next=alignSign(angle,id);
    assert.ok(Math.abs(next-angle)<=180);
    assert.equal(Math.abs((next+(id-3)*30)%360),0);
    assert.equal(alignSign(next,null),next);
    angle=next;
  }
});

test('Register keeps empty slots and supports pasting dates and times',()=>{
  assert.deepEqual(registerParts('birth','2000--29'),['2000','','29']);
  assert.deepEqual(registerParts('clock','00:'),['00','']);
  assert.deepEqual(registerParts('birth',''),['','','']);
  for(const d of ['20000229','2000/02/29','2000-02-29','2000.02.29'])assert.equal(readRegisterPaste('birth',d),'2000-02-29');
  assert.equal(readRegisterPaste('clock','0935'),'09:35');
  assert.equal(readRegisterPaste('clock','7:05'),'07:05');
  assert.equal(readRegisterPaste('clock','24:59'),'');
  assert.equal(readRegisterPaste('birth','200012'),'');
});

test('Invalid month, day and time target the specific field for correction',()=>{
  const date='2026-04-03';
  for(const [value,target] of [['190--',0],['1999-13-01',1],['2026-05-01',1],['2026-04-04',2],['2001-02-29',2]])
    assert.equal(invalidPart('birth',value,date),target);
  assert.equal(invalidPart('clock','24:30',date),0);
  assert.equal(invalidPart('clock','00:60',date),1);
});
