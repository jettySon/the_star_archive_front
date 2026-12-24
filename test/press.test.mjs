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
  assert.match(page.body,/url\(\.\/press-assets\/press\/web-atlas-pass\.webp\)/);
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

test('production uses responsive cover art and revalidates HTML without caching personal data',async t=>{
  const {buildPress}=await import('../scripts/build-press.mjs');
  const {createPressServer}=await import('../press-http.mjs');
  const {brotliCompressSync,brotliDecompressSync}=await import('node:zlib');
  const {readFile}=await import('node:fs/promises');
  const {createHash}=await import('node:crypto');
  const html=Buffer.from(await buildPress({offline:false,gpt:true,versioned:true}));
  const text=html.toString();
  assert.doesNotMatch(text,/url\(undefined\)|href="undefined"/);
  const firstFrame=text.slice(0,text.indexOf('<div id="press-root">'));
  assert.match(firstFrame,/id="first-cover"/);
  assert.match(firstFrame,/class="arc-card"/);
  assert.match(firstFrame,/var firstCover=/);
  assert.equal(firstFrame.match(/src="data:image\/webp;base64,/g)?.length,2);
  assert.ok(brotliCompressSync(firstFrame).length<70000);
  const server=createPressServer(null,{compressedPage:brotliCompressSync(html)},html);
  t.after(()=>server.close());
  const handle=server.listeners('request')[0];
  async function route(url,headers={},method='HEAD'){
    const res={writeHead(status,headers){Object.assign(this,{status,headers});return this},end(body){this.body=body}};
    await handle({url,headers,method},res);
    return res;
  }
  const page=await route('/',{'accept-encoding':'gzip, br, zstd'},'GET');
  assert.equal(page.headers['Content-Encoding'],'br');
  assert.ok(page.body.length<230000);
  assert.deepEqual(brotliDecompressSync(page.body),html);
  assert.equal(page.headers.Vary,'Accept-Encoding');
  assert.equal((await route('/',{'if-none-match':page.headers.ETag})).status,304);
  assert.equal((await route('/',{'if-none-match':'"old"','accept-encoding':'br;q=0'},'GET')).body,html);
  assert.equal((await route('/index.html.br')).status,404);
  const files=new Set(text.match(/\/(?:press-assets|assets\/art)\/[\w./-]+\?v=[a-f0-9]{16}/g));
  assert.ok([...files].filter(url=>url.startsWith('/assets/art/')).length===78);
  const thumbs=new Set([...files].filter(url=>url.includes('/deck/thumb-')).map(url=>url.split('?')[0]));
  assert.equal(thumbs.size,78);
  for(const url of files){
    if(url.startsWith('/assets/art/'))assert.ok(thumbs.has(url.split('?')[0].replace('/assets/art/','/press-assets/deck/thumb-')));
  }
  assert.match(text,/web-ui-Regular\.woff2[^}]+unicode-range:/);
  assert.match(text,/web-ui-Bold\.woff2[^}]+unicode-range:/);
  let coverBytes=0;
  for(const url of files){
    const [path,version]=url.split('?v=');
    const data=await readFile(new URL('..'+path.replace('/press-assets/','/src/press/assets/'),import.meta.url));
    if(thumbs.has(path))assert.ok(data.length<16000,path);
    if(path.includes('/web-'))assert.ok(data.length<(path.endsWith('.woff2')?105000:160000),path);
    assert.equal(version,createHash('sha256').update(data).digest('hex').slice(0,16));
    const asset=await route(url);
    assert.equal(asset.status,200,url);
    assert.match(asset.headers['Cache-Control'],/immutable/);
    if(path.includes('/fast-')&&!path.includes('-wide.')&&!path.includes('night'))coverBytes+=data.length;
  }
  assert.ok(coverBytes>0&&coverBytes<460000);
  for(const url of ['/press-assets/press/fast-palm.webp','/press-assets/press/fast-palm.webp?v=0000000000000000']){
    assert.equal((await route(url)).headers['Cache-Control'],'no-cache');
  }
  const response=await route('/guest/press/usage');
  assert.equal(response.headers['Cache-Control'],'no-store');
});
