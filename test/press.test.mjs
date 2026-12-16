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
  const urls=new Set(Array.from(page.body.matchAll(/\.\/(press-assets\/[\w./-]+)/g),m=>'/'+m[1]));
  assert.ok(urls.size>30);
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
