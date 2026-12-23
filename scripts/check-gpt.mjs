import {configuredReflection} from '../openai-reading.mjs';

const reflect = configuredReflection();
if (!reflect) {
  console.error('키를 읽을 수 없습니다. ./setup-openai.command 로 등록하세요.');
  process.exitCode = 1;
} else {
  const id = 'TAROT:MA00:UPRIGHT';
  const symbolism = '호기심을 따라 작은 시도를 해 보는 순간';
  const result = await reflect({
    topic:'GENERAL', fortuneType:'DAILY',
    cards:[{role:'TODAY', card:{cardId:'MA00', orientation:'UPRIGHT'},
      interpretationPolicy:'GENERAL', evidenceIds:[id], symbolism}],
    evidence:[{id, kind:'TAROT', text:symbolism}],
  });
  if (result) console.log('OpenAI 연결 성공 · 한국어 해석과 성찰 질문을 받았습니다.');
  else {
    console.error('OpenAI 연결을 확인하지 못했습니다. 키 권한, 모델, 크레딧 및 네트워크를 확인하세요.');
    process.exitCode = 1;
  }
}
