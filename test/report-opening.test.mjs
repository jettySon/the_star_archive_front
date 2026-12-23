import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import deck from '../assets/cards.json' with {type:'json'};
import {sampleSpread} from '../src/press/report.mjs';
import {observation} from '../src/press/spread-model.mjs';
import {landCard} from '../src/press/cover-motion.mjs';

for(const [span,width,end] of [[730,226,200],[788,150,68],[498,115,56]]){
  test('cover and print positions meet on both scroll directions at '+span+'px',()=>{
    const a={x:600,y:280,width},b={x:110,y:205,width:end};
    const pose=s=>landCard(a,b,span,s);
    const start=pose(0),finish=pose(span);
    assert.deepEqual([a.x+start.x,a.y+start.y,start.scale,start.stars,start.title,start.paper],[a.x,a.y,1,1,1,0]);
    assert.deepEqual([a.x+finish.x,a.y+finish.y-span,finish.title,finish.paper],[b.x,b.y,0,1]);
    assert.ok(Math.abs(width*finish.scale-end)<.001);
    const frames=Array.from({length:span+1},(_,s)=>pose(s));
    for(let s=span;s>0;s--){
      const current=pose(s),prev=frames[s-1];
      assert.deepEqual(current,frames[s]);
      assert.ok(current.x<=prev.x && current.scale<=prev.scale);
      assert.ok(Math.abs(current.y-prev.y)<3);
    }
  });
}

const bundle=buildSync({
  entryPoints:[fileURLToPath(new URL('../src/press/ReadingReport.tsx',import.meta.url))],
  jsx:'automatic',format:'cjs',external:['react'],bundle:true,write:false
});
const mod={exports:{}};
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url));
for(const kind of ['annual','life']){
  test(kind+' previews and offline spreads show actual cards without sample prose',()=>{
    const {picks,reversed,year,at}=sampleSpread(deck,kind==='annual',2027);
    const ordered=picks.map(i=>deck[i]);
    for(const example of [true,false]){
      const html=renderToStaticMarkup(createElement(mod.exports.ReadingReport,{
        kind,at,example,year,asset:key=>key,ordered,reversed,images:ordered.map(c=>c.id+'.webp'),
        readings:picks.map((_,i)=>observation(kind,i,year,at)),onReturn:()=>{}
      }));
      for(const [i,c] of ordered.entries()){
        assert.ok(html.includes('alt="'+c.name_ko+' 카드, '+(reversed[i]?'역방향':'정방향')+'"'));
      }
      assert.match(html,/운세 해석 시스템/);
      assert.doesNotMatch(html,/GPT/);
      assert.doesNotMatch(html,/두 번째로 마음이 간 날|1995년 4월|토성이 출생 수성|기본 해석|undefined점|NaN/);
    }
  });
}
