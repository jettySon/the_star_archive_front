import {lookup} from 'node:dns/promises';
import {readFileSync} from 'node:fs';
import {readAdminKey} from '../press-admin.mjs';
import {createPressServer} from '../press-http.mjs';
import {configuredReflection} from '../openai-reading.mjs';
import {reviewedContent} from './reviewed-content.mjs';

process.umask(0o077);
const publicOrigin=process.env.STAR_PUBLIC_ORIGIN;
const origin=new URL(publicOrigin);
if(origin.protocol!=='https:' || publicOrigin!==origin.origin || !process.env.STAR_PROXY_HOST)
  throw Error('공개 HTTPS 주소와 프록시 이름을 확인하세요.');
const reflect=configuredReflection('/run/secrets/reading');
if(!reflect)throw Error('외부 운세 해석 서비스 키를 확인하세요.');
const html=readFileSync(new URL('./index.html',import.meta.url));
const server=createPressServer(null,{
  compressedPage:readFileSync(new URL('./index.html.br',import.meta.url)),
  publicOrigin,reflect,maxConcurrent:4,
  reviewedContent:reviewedContent('/run/secrets/cards.json'),
  adminKey:readAdminKey('/data/admin.key'),
  usageFile:'/data/press-usage.sqlite',
  // Resolve again after Caddy restarts. Do not trust the whole Docker subnet.
  async trustProxy(peer){
    const {address}=await lookup(process.env.STAR_PROXY_HOST,{family:4});
    return address===peer;
  }
},html);
server.requestTimeout=30_000;
server.headersTimeout=15_000;
server.listen(4173,'0.0.0.0');
process.once('SIGTERM',()=>server.close());
