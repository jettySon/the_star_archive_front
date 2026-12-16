import {useEffect,useState} from 'react';
import type { FortuneReport } from './view-model';
import { dailyNarrative } from './daily-reading.mjs';

type DailyReport = FortuneReport & {period?:{referenceAt?:string};versions?:{ephemerisEngine?:string;ephemeris?:string;coordinateFrame?:string;timeConvention?:string}};
export function DailyReading({report, knownTime}: {report:DailyReport;knownTime:boolean}) {
  const view=dailyNarrative(report,knownTime);
  const ticket=(report as DailyReport & {localDailyTicket?:string}).localDailyTicket;
  const enabled=(window as Window & {__localDailyProse?:boolean}).__localDailyProse && !!ticket;
  const [draft,setDraft]=useState<{ticket:string; paragraphs?:string[]}>();
  useEffect(()=>{
    if (!enabled || !ticket) return;
    const controller=new AbortController();
    fetch('/local/daily-prose',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ticket}),signal:controller.signal})
      .then(async response=>{
        if(!response.ok) throw Error();
        const data=await response.json();
        if (!controller.signal.aborted) setDraft({ticket,paragraphs:data.paragraphs});
      }).catch(()=>{if (!controller.signal.aborted) setDraft({ticket});});
    return ()=>controller.abort();
  },[enabled,ticket]);
  const current=enabled && draft?.ticket===ticket ? draft : undefined;
  const finalized=(report as DailyReport & {finalDailyParagraphs?:string[]}).finalDailyParagraphs;
  const reference=report.period?.referenceAt;
  const source=report.versions;
  return <div className="reading-notes">
    <section className="reading-synthesis" aria-labelledby="reading-summary-heading">
      <h2 id="reading-summary-heading">{view.title}</h2>
      {view.day && <time dateTime={view.day}>{view.day} · 한국 시간</time>}
      {enabled && <small role="status">{current?.paragraphs ? '엔진 풀이 · 로컬 모델 문장' : current ? '기본 풀이' : '별도서관에서 오늘의 풀이를 쓰고 있어요…'}</small>}
      <div id="reading-lead">{(finalized ?? current?.paragraphs ?? view.paragraphs).map((p:string)=><p key={p}>{p}</p>)}</div>
      {view.fallback && <p>이 주제에는 카드의 기본 뜻을 사용했어요.</p>}
    </section>
    <details className="reading-evidence" id="reading-evidence"><summary>리딩의 근거</summary>
      <div id="reading-reasons">{view.evidence.length ? <p>카드 풀이 · {view.evidence[0].text}</p>
        : <p>선택한 방향과 주제에 연결된 승인 근거를 확인할 수 없어요.</p>}
        {view.sky.map(s=><p key={s.id}>달의 상징 · {s.summary}</p>)}
      </div>
      {(source?.knowledge || view.sky.length>0) && <details><summary>계산 기준과 자료 버전</summary>
        {view.sky.length>0 && <div>
          {reference && Number.isFinite(Date.parse(reference)) && <p>계산 기준 시각 {new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'long',timeStyle:'medium'}).format(new Date(reference))} KST</p>}
          {view.sky.map(s=><p key={s.id}>{(s.values as [string,number|null,string][]).filter(([,v])=>typeof v==='number' && Number.isFinite(v)).map(([k,v,u])=>k+' '+Number(v)+u).join(' · ')}</p>)}
          <p>{[source?.ephemerisEngine,source?.ephemeris,source?.coordinateFrame,source?.timeConvention].filter(Boolean).join(' · ')}</p>
        </div>}
        {source?.knowledge && <p>해석 자료 {source.knowledge} · {source.templates}</p>}
      </details>}
      {report.reflections.length>0 && <details className="reading-reflection"><summary>원할 때 읽는 성찰 질문</summary>{report.reflections.map(r=><div key={r.role}><p>{r.question}</p>{r.action&&<p>{r.action}</p>}</div>)}</details>}
    </details>
  </div>;
}
