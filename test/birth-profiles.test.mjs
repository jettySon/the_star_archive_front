import test from 'node:test';
import assert from 'node:assert/strict';
import {profileStore} from '../src/birth-profiles.mjs';

test('saving is explicit, unknown time remains absent, switch, edit and erase',()=>{
  const values=new Map();
  const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  const store=profileStore(()=>storage);
  const draft={alias:'가상 A',date:'2000-01-01',time:'',unknown:true,zone:'Asia/Seoul',offset:''};
  assert.deepEqual(store.read().profiles,[]);assert.equal(values.size,0);
  const a=store.save(draft);const b=store.save({...draft,alias:'가상 B'});
  assert.notEqual(a,b);store.select(a);assert.equal(store.read().selected,a);
  store.save({...draft,alias:'수정'},a);assert.equal(store.read().profiles.length,2);
  assert.equal(store.read().profiles[0].time,'');store.remove(b);store.clear();assert.equal(values.size,0);
});
test('invalid data and storage failure leave manual entry available',()=>{
  assert.deepEqual(profileStore(()=>({getItem:()=>'{broken'})).read().profiles,[]);
  const s=profileStore(()=>{throw Error()});assert.deepEqual(s.read().profiles,[]);assert.throws(()=>s.clear());
});
