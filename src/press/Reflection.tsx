import {useEffect,useState} from 'react';
import {revealReading} from './revealReading';
import type {readingChart} from './reading-chart.mjs';

type Props={chart:NonNullable<ReturnType<typeof readingChart>>;spread:'ALMANAC'|'FORTUNA'; cards:{id:string;reversed:boolean}[];pairs?:number[][]};
type Section={basis?:string;title:string;reading:string;action:string;score?:number};

export function ReadingAdvice({section}:{section:Section}){
  return <p className="rp-advice">{section.action}</p>;
}
type Note={passage:string;question:string};
export type DetailedReading=Note & {
  connection:string;pair:string;sky:string[];details:Section[];fields?:Record<string,Section>;intersectionPair?:string;intersection?:string;letter:string;
};

export function ReadingStatus({retry,limited,paused}:{retry?:()=>void;limited?:boolean;paused?:boolean}){
  if(paused)return <div className="pause-slot" ref={window.press.mountReadingPause}/>;
  return <div className="press-wait" role="status" aria-live="polite">
    {limited?<><strong>이미 확인한 운세예요.</strong>
      <button type="button" onClick={window.press.historyList}>읽은 기록 보기</button></>:retry?<><strong>해석을 불러오지 못했어요</strong><span>뽑은 카드는 그대로예요.</span>
        <button type="button" onClick={retry}>다시 시도</button></>:
      <><strong>카드와 천체 위치만 표시해요</strong><span>지금은 운세 해석 시스템에 연결되어 있지 않아요.</span></>}
  </div>;
}

export function useReportReading(request:Props|null,at:number){
  const record=typeof window!=='undefined'?window.press.spreadRecord(at):undefined;
  const enabled=!!request&&!!record&&document.body.dataset.gpt==='enabled';
  const payload=enabled?JSON.stringify(request):null;
  const [attempt,setAttempt]=useState(0);
  const [finished,setFinished]=useState(-1);
  useEffect(()=>{
    if(!payload||!record||record.gpt)return;
    let active=true;
    window.press.requestReading(record,JSON.parse(payload)).then(()=>{
      if(!active)return;
      const finish=()=>{if(active)setFinished(attempt)};
      if(record.gpt)revealReading(finish);
      else finish();
    });
    return ()=>{active=false};
  },[payload,attempt,record]);
  const reading=record?.gpt;
  const loading=enabled&&!reading&&finished!==attempt;
  const status=reading||loading?null:<ReadingStatus paused={record?.paused} limited={record?.limited} retry={enabled?()=>setAttempt(n=>n+1):undefined}/>;
  return {reading,status,loading};
}

export function ReflectionNote({value}:{value:Note}){
  return <aside className="press-reflection" aria-label="별도서관의 한마디">
    <strong>별도서관의 한마디</strong>
    <p>{value.passage}</p><p>{value.question}</p>
  </aside>;
}
