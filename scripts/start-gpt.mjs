import {configuredReflection} from '../openai-reading.mjs';
import {createAppServer,localLedgerOptions} from '../server.mjs';
import {reviewedContent} from './reviewed-content.mjs';

const reflect = (report,observe) => configuredReflection()?.(report,observe) ?? null;
reflect.replay = (snapshot,observe) => configuredReflection()?.replay(snapshot,observe) ?? null;
const publicOrigin=process.env.STAR_PUBLIC_ORIGIN;
const trustProxy=process.env.STAR_TRUST_PROXY==='1';
if(trustProxy&&!publicOrigin)throw Error('프록시 사용 시 STAR_PUBLIC_ORIGIN을 설정하세요.');
createAppServer(undefined, null, {
  reflect,reviewedContent:reviewedContent(process.env.STAR_REVIEWED_INPUT),...localLedgerOptions(),publicOrigin,trustProxy
}).listen(Number(process.env.PORT ?? 4173), '127.0.0.1', function () {
  console.log('The Star Archive · http://127.0.0.1:' + this.address().port);
  if (!configuredReflection()) console.warn('키 등록 전에는 GPT 해석을 받을 수 없습니다. ./setup-openai.command 로 등록하세요.');
});
