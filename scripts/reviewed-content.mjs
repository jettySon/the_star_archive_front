import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

// A local, checksum-pinned release can supply the same orientation check without a Java server.
export function reviewedContent(file){
  if(!file)return;
  const raw=readFileSync(file);
  if(createHash('sha256').update(raw).digest('hex')!=='713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e')
    throw Error('승인된 v7-r4 카드 자료가 아닙니다.');
  return JSON.parse(raw).content;
}
