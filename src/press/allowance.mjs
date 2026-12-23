// One browser-local profile. Birth time may be unknown ('').
function sameProfile(record,profile){
  return record.name===(profile.name||'방문자')&&record.date===profile.date&&
    (record.time||'')===(profile.readerTime??profile.time??'');
}

export const letterLimit=3;
export const letterLimitTitle=`무료 상담 ${letterLimit}회를 모두 이용했어요`;
export const letterLimitNote='지난 답신은 편지를 보낸 브라우저의 ‘읽은 기록’에서 다시 볼 수 있어요.';

export function readingScope(kind,today,year){
  if(!kind)return 'daily:'+today;
  if(kind===1)return 'annual:'+year;
  return kind===2?'life':'oracle';
}

export function savedReading(log,profile,kind,today,year){
  if(!profile.date||kind===3)return;
  const scope=readingScope(kind,today,year);
  // Prefer a finished report when older versions recorded several hands.
  let first;
  for(const record of log){
    if(record.example||!sameProfile(record,profile)||readingScope(record.kind,record.day,record.year)!==scope)continue;
    if(record.gpt)return record;
    first??=record;
  }
  return first;
}
