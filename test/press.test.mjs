import test from 'node:test';
import assert from 'node:assert/strict';
import {createAppServer} from '../server.mjs';

test('React press preview and all assets are served through the limited public routes',async()=>{
  const server=createAppServer();
  const handle=server.listeners('request')[0];
  async function route(url,method='HEAD'){
    const response={
      writeHead(status,headers){Object.assign(this,{status,headers});return this},
      end(body){this.body=body}
    };
    await handle({url,method},response);
    return response;
  }
  const page=await route('/press.html','GET');
  assert.equal(page.status,200);
  assert.match(page.body,/id="press-root"/);
  assert.ok(page.body.length<1000000);
  assert.doesNotMatch(page.body,/GPT|OpenAI/);
  assert.match(page.body,/별도서관 운세 해석 시스템/);
  const urls=new Set(Array.from(page.body.matchAll(/\.\/(press-assets\/[\w./-]+)/g),m=>'/'+m[1]));
  assert.ok(urls.size>30);
  for(const title of ['my','heavens','sky','card','again','cycle','orbit','stars','portrait','compose','constellation','fortuna','send','letter','brand','bookmark','one-card','library']){
    const url='/press-assets/titles/'+title+'.svg';
    assert.ok(urls.has(url),url);
  }
  for(const weight of ['Regular','Bold']){
    const url='/press-assets/ArchiveSerif-'+weight+'.woff2';
    assert.ok(urls.has(url),url);
    assert.ok(page.body.includes('url(.'+url+')'));
  }
  for(const key of ['natal-arrow','natal-button','natal-calendar','natal-watch','bookmark','one-card','library','my-star-archive','my-star-archive-light','favicon'])assert.ok(urls.has('/press-assets/press/'+key+'.svg'));
  for(const mark of ['a','b','c','d','e','f','g']){
    for(const suffix of ['','-light','-icon']){
      assert.ok(urls.has('/press-assets/press/msa-'+mark+suffix+'.svg'));
    }
  }
  for(const suffix of ['1','2','3','1-light','2-light','3-light','-icon','-symbol']){
    assert.ok(urls.has('/press-assets/press/msa-f2'+suffix+'.svg'));
  }
  for(const key of ['wide','wide-light','stack','stack-light','16','32']){
    assert.ok(urls.has('/press-assets/press/observatory-'+key+'.svg'));
  }
  for(let digit=0;digit<10;digit++)assert.ok(urls.has('/press-assets/titles/year-'+digit+'.svg'));
  for(const name of ['natal-zodiac','luna-natal','nocturne','atlas-pass','fortuna-atlas','fortuna-tag','fortuna-loan','fortuna-woven','fortuna-book','palm','crescent','pass','quill','cameo','sun-dial','sol-pass','cloud','armillary','moon','jupiter','earth','saturn','mars','stationery','envelope','moon-seal']){
    assert.ok(urls.has('/press-assets/press/'+name+'.webp'),name);
  }
  assert.match(page.body,/나를 이루는/);
  assert.match(page.body,/data-plate=atlas/);
  assert.match(page.body,/url\(\.\/press-assets\/press\/atlas-pass\.webp\)/);
  assert.doesNotMatch(page.body,/다섯 장 모두 펼치기|나라는 책의/);
  assert.doesNotMatch(page.body,/press\/(arcana|almanac|wax|fortuna-leaves)\.webp/);
  for(const url of urls){
    const file=await route(url);
    assert.equal(file.status,200,url);
    assert.match(file.headers['Content-Type'],/^(image|font)\//);
  }
  for(const url of ['/press-assets/../server.mjs','/press-assets/bridge.js','/press-assets/missing.jpg']){
    assert.equal((await route(url)).status,404);
  }
  assert.equal((await route('/press.html','POST')).status,404);
});
