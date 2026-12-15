// Standalone opt-in. Use a fresh random base64url secret of at least 32 bytes
// in STAR_ADMIN_KEY and a dedicated synthetic API's loopback origin.
import {adminPreview,aggregateMetrics} from '../admin-metrics.mjs';
import {dailyLedger} from '../guest-daily-ledger.mjs';
import {createAppServer} from '../server.mjs';

if(process.env.STAR_ADMIN_PREVIEW!=='1')throw Error('관리자 미리보기가 꺼져 있습니다.');
const origin=process.env.STAR_TEST_API_ORIGIN;
if(!/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(origin??'')||Number(new URL(origin).port)>65535)throw Error('격리 검증 API의 루프백 주소가 필요합니다.');
const metrics=aggregateMetrics();
const admin=adminPreview(process.env.STAR_ADMIN_KEY,metrics.render);
const ledger=dailyLedger(':memory:');
const app=createAppServer(origin,null,{metrics,ledger});
for(const [name,server] of [['합성 입력용 제품',app],['관리자 집계',admin]]){
  server.listen(0,'127.0.0.1',()=>console.log(name+' 미리보기 http://127.0.0.1:'+server.address().port));
}
