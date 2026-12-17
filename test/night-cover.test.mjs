import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {reportTheme} from '../src/press/report.mjs';

const bundle=buildSync({
  entryPoints:[fileURLToPath(new URL('../src/press/NightCover.tsx',import.meta.url))],
  jsx:'automatic',format:'cjs',external:['react'],bundle:true,write:false
});
const mod={exports:{}};
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url));

for(const [annual,id,name,reversed] of [[true,'MA17','별',false],[false,'CU03','컵 3',true]]){
  test('night cover reflects the dealt '+id+' and its orientation',()=>{
    const {title}=reportTheme(id,reversed,annual);
    const html=renderToStaticMarkup(createElement(mod.exports.NightCover,{
      plate:{current:null},asset:key=>key,image:'art/'+id+'.webp',name,title,reversed,year:2027,annual
    }));
    assert.ok(html.includes('src="art/'+id+'.webp"'));
    assert.ok(html.includes('data-reversed="'+reversed+'"'));
    assert.ok(html.includes(name+' 카드, '+(reversed?'역방향':'정방향')));
    assert.ok(title.every(line=>html.includes(line)));
    assert.ok(html.includes(annual?'올해의 카드':'중심 카드'));
    assert.match(html,/night-vault\.webp/);
    assert.match(html,/night-shore\.webp/);
    assert.doesNotMatch(html,/report-cover-b\.webp/);
    assert.match(html,/aria-label="해석 읽기"/);
  });
}
