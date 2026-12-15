import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyLedger} from '../guest-daily-ledger.mjs';
test('receipts are scoped by guest, profile and target year, and survive midnight',()=>{
 const db=dailyLedger(':memory:');
 try{
 const scope='annual:2027';const first={readingId:'first'};
 assert.deepEqual(db.saveReceipt('a','one',scope,first),first);
 assert.deepEqual(db.saveReceipt('a','one',scope,{readingId:'later'}),first);
 db.expire('2030-01-01');
 assert.deepEqual(db.receipt('a','one',scope),first);
 for(const [g,p,s] of [['b','one',scope],['a','two',scope],['a','one','annual:2028'],['a','one','life']])assert.equal(db.receipt(g,p,s),null);
 }finally{db.close();}
});

import {scopedReading,scopedRoute} from '../scoped-readings.mjs';
import {randomUUID} from 'node:crypto';
test('concurrent confirmations choose one receipt, bind draws, and leave faults retryable',async()=>{
 const db=dailyLedger(':memory:');
 const placements=new Map();let fail=false,reports=0;
 const upstream=async(path,method,body)=>{
   if(fail)throw Error('offline');
   await new Promise(resolve=>setTimeout(resolve,2));
   if(path==='fortune-draw-sessions')return {sessionId:randomUUID(),fortuneType:'NEW_YEAR_2027',roles:['a','b','c']};
   if(method==='PUT'){
     const selections=body.positions.map((position,i)=>({role:String(i),card:{position,cardId:'SW0'+position,orientation:'UPRIGHT'}}));
     placements.set(path.split('/')[1],selections);return {selections};
   }
   reports++;return {fortuneType:'NEW_YEAR_2027',readingId:body.requestId,cards:placements.get(body.drawSessionId)};
 };
 const ctx={db,day:'2030-12-01',guest:'guest',upstream,uuid:/^[a-f0-9-]{36}$/,signs:new Set(['ARIES'])};
 const profile=randomUUID(),other=randomUUID();
 const open=async(p)=>(await scopedReading(scopedRoute('annual-open'),{profile:p},ctx)).draw.sessionId;
 const confirm=(draw,p)=>scopedReading(scopedRoute('annual-confirm'),{profile:p,draw,positions:[1,2,3],natal:{sunSign:'ARIES'}},ctx);
 try{
   const [a,b,c]=await Promise.all([open(profile),open(profile),open(other)]);
   await assert.rejects(confirm(a,other));
   fail=true;await assert.rejects(confirm(a,profile));assert.equal(db.receipt('guest',profile,'annual:2027'),null);fail=false;
   const results=await Promise.all([confirm(a,profile),confirm(b,profile),confirm(c,other)]);
   assert.equal(reports,2);assert.deepEqual(results[0],results[1]);assert.notEqual(results[0].report.readingId,results[2].report.readingId);
   fail=true;assert.deepEqual(await scopedReading(scopedRoute('annual-open'),{profile},ctx),results[0]);
 }finally{db.close();}
});
