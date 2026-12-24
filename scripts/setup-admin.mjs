import {randomBytes} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';

const folder=new URL('../.local/',import.meta.url);
mkdirSync(folder,{recursive:true,mode:0o700});
try{
  writeFileSync(new URL('admin.key',folder),randomBytes(32).toString('base64url')+'\n',{flag:'wx',mode:0o600});
  console.log('관리자 키를 .local/admin.key에 저장했습니다. 서버를 다시 시작하고 /admin을 여세요.');
}catch(error){
  if(error.code!=='EEXIST')throw error;
  console.log('기존 .local/admin.key를 유지합니다.');
}
