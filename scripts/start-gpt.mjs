import {configuredReflection} from '../openai-reading.mjs';
import {createAppServer} from '../server.mjs';
import {mkdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

// A local, checksum-pinned release can supply the same orientation check without a Java server.
function reviewedContent(){
  if(!process.env.STAR_REVIEWED_INPUT)return;
  const raw=readFileSync(process.env.STAR_REVIEWED_INPUT);
  if(createHash('sha256').update(raw).digest('hex')!=='713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e')
    throw Error('승인된 v7-r4 카드 자료가 아닙니다.');
  return JSON.parse(raw).content;
}

const reflect = report => configuredReflection()?.(report) ?? null;
const storage=new URL('../.local/',import.meta.url);
mkdirSync(storage,{recursive:true,mode:0o700});
const publicOrigin=process.env.STAR_PUBLIC_ORIGIN;
const trustProxy=process.env.STAR_TRUST_PROXY==='1';
if(trustProxy&&!publicOrigin)throw Error('프록시 사용 시 STAR_PUBLIC_ORIGIN을 설정하세요.');
createAppServer(undefined, null, {
  reflect,reviewedContent:reviewedContent(),usageFile:new URL('press-usage.sqlite',storage),publicOrigin,trustProxy
}).listen(Number(process.env.PORT ?? 4173), '127.0.0.1', function () {
  console.log('The Star Archive · http://127.0.0.1:' + this.address().port);
  if (!configuredReflection()) console.warn('키 등록 전에는 GPT 해석을 받을 수 없습니다. ./setup-openai.command 로 등록하세요.');
});
