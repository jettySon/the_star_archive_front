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
for(const [kind,reverse,labels] of [['life',false,['재물운','직업·학업운']],['life',true,['직업·학업운','건강운']],['annual',true,['3월','6월','9월']]]){
  test(kind+' opening pairs the actual card and its links, reversed='+reverse,()=>{
    const {picks,reversed,year,at}=sampleSpread(deck,kind==='annual',2027);
    reversed[0]=reverse;
    if(kind==='life')reversed[3]=reverse;
    const ordered=picks.map(i=>deck[i]);
    const html=renderToStaticMarkup(createElement(mod.exports.ReadingReport,{
      kind,year,asset:key=>key,ordered,reversed,images:ordered.map(c=>c.id+'.webp'),
      readings:picks.map((_,i)=>observation(kind,i,year,at)),onReturn:()=>{}
    }));
    const opening=html.split('id="rp-map"')[0];
    const target='alt="'+ordered[0].name_ko+' 카드, '+(reverse?'역방향':'정방향')+'"';
    assert.equal(opening.split(target).length-1,2);
    assert.deepEqual([...opening.matchAll(/<b>([^<]+)<\/b>/g)].map(m=>m[1]),labels);
    const prose=opening.split('class="rp-essay"')[1].split('role="navigation"')[0];
    assert.ok(labels.every(label=>prose.includes(label)));
  });
}
