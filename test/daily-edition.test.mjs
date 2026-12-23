import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyFields} from '../src/press/daily.mjs';
import {validReflection} from '../src/press/history.mjs';

test('daily gauges use only the scores attached to a completed interpretation',()=>{
  assert.deepEqual(dailyFields.map(v=>v.key),['work','relationships','money']);
  assert.ok(dailyFields.every(f=>Object.keys(f).sort().join()==='key,label,planet'));
  const sample={title:'가상 제목',passage:'요약',question:'질문',connection:'연결',pair:'천체',sky:['하늘'],
    action:'행동',reason:'근거',work:'일',relationships:'관계',money:'돈',scores:{work:0,relationships:45,money:100}};
  assert.ok(validReflection(undefined,sample));
  for(const value of [null,undefined,101,-1,1.5,'50']){
    assert.ok(!validReflection(undefined,{...sample,scores:{...sample.scores,money:value}}));
  }
  assert.ok(!validReflection(undefined,{...sample,work:''}));
});
