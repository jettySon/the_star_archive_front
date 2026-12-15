// Local QA only. Start with STAR_TEST_API_ORIGIN pointing to a synthetic loopback API.
// STAR_DAILY_MODEL=1 and STAR_OLLAMA_ORIGIN opt in to the already installed model.
import {pathToFileURL} from 'node:url';
import {reviewedDaily} from '../reviewed-daily.mjs';
import {createAppServer} from '../server.mjs';
import {dailyLedger} from '../guest-daily-ledger.mjs';

function loopback(value){
  if(!/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(value??''))throw Error('전용 루프백 포트가 필요합니다.');
  return new URL(value).origin;
}
const bridges={
  'SW01:REVERSED':['회의실에서 고개를 끄덕이는 순간과 그 일을 끝낼 수 있는 시간 사이에는 간격이 있을 수 있어요.','짧은 대답 하나에 각자 생각하는 마감 시각까지 다 담기지는 않으니까요.'],
  'MA00:UPRIGHT':['가벼운 가방으로도 첫 시간은 시작할 수 있으니까요.','새로운 일을 반기는 마음은 작은 준비에도 그대로 담길 수 있어요.'],
  'MA00:REVERSED':['버스 번호는 익숙해도 오늘의 안내까지 늘 같으리라는 법은 없으니까요.','문 옆의 짧은 안내가 오늘 길에서는 제법 쓸모 있을지도 몰라요.']
};
export function reviewedPreview(env){
  if(env.STAR_DAILY_MODEL!=='1')return null;
  const origin=loopback(env.STAR_OLLAMA_ORIGIN);
  return {async compose(report,signal){
    const paragraphs=reviewedDaily(report);
    if(!paragraphs)return null;
    const {cardId,orientation}=report.cards[0].card;
    const choices=bridges[cardId+':'+orientation];
    if(!choices)return null;
    const response=await fetch(origin+'/api/generate',{method:'POST',signal,redirect:'error',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model:'qwen3.5:9b-q4_K_M',stream:false,think:false,
        prompt:'다음 장면에서 마지막 문장 직전에 어울리는 연결문 번호를 고르세요. '+JSON.stringify({scene:paragraphs[1],choices}),
        format:{type:'object',additionalProperties:false,properties:{choice:{type:'integer',enum:[0,1]}},required:['choice']},options:{seed:17,num_predict:32}})});
    if(!response.ok)return null;
    const result=await response.json();
    if(result.done_reason!=='stop')return null;
    const value=JSON.parse(result.response);
    if(!value||Object.keys(value).join()!=='choice'||![0,1].includes(value.choice))return null;
    const cut=paragraphs[1].lastIndexOf('. ')+2;
    if(cut<2)return null;
    return [paragraphs[0],paragraphs[1].slice(0,cut)+choices[value.choice]+' '+paragraphs[1].slice(cut)];
  }};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const api=loopback(process.env.STAR_TEST_API_ORIGIN);
  createAppServer(api,reviewedPreview(process.env),{ledger:dailyLedger(':memory:')})
    .listen(0,'127.0.0.1',function(){console.log('합성 검증용 미리보기 http://127.0.0.1:'+this.address().port);});
}
