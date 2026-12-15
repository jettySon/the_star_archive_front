import assert from 'node:assert/strict';
import test from 'node:test';
import {dailyLedger} from '../guest-daily-ledger.mjs';
import {concernReading} from '../concern-reading.mjs';
import {questionPolicy} from '../src/question-policy.mjs';

test('sensitive questions stay out of the draw',()=>{
 for(const text of ['죽고 싶어','약을 끊어도 될까','주식에 전재산 투자','소송을 취하할까','연락처 010-0000-0000'])assert.notEqual(questionPolicy(text),'ok');
 assert.equal(questionPolicy('함께 준비할 순서를 고민해요'),'ok');
});
test('selection and revisit use one browser-day receipt independent of daily fortune',()=>{
 const db=dailyLedger(':memory:'),ctx={db,guest:'a',day:'2030-01-01'};
 try{
 const a=concernReading('open',{},ctx),b=concernReading('open',{},ctx);
 const input={draw:a.draw,positions:[3,0,6],category:'work'};
 assert.throws(()=>concernReading('confirm',{...input,question:'extra'},ctx));
 assert.throws(()=>concernReading('confirm',input,{...ctx,guest:'b'}));
 const first=concernReading('confirm',input,ctx);
 assert.equal(new Set(first.report.cards.map(c=>c.id)).size,3);
 assert.deepEqual(concernReading('confirm',{...input,draw:b.draw,category:'choice'},ctx),first);
 assert.deepEqual(concernReading('open',{},ctx),first);
 assert.equal(db.find('a',ctx.day),undefined);
 assert.ok(concernReading('open',{}, {...ctx,day:'2030-01-02'}).draw);
 }finally{db.close();}
});
