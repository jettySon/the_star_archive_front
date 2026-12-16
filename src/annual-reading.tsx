import { useEffect, useState } from 'react';
import { annualIntroduction } from './annual-intro.mjs';
import { reviewedSpread, stories } from './annual-story.mjs';
import { skyVersion, supportedEvent } from './annual-sky.mjs';
import type { Chart, FortuneReport } from './view-model';

type Window = NonNullable<ReturnType<typeof supportedEvent>>;
const kst = new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function season(seconds: number) {
  const date=new Date((seconds+9*3600)*1000);
  const day=date.getUTCDate();
  return (date.getUTCMonth()+1)+'월 '+(day<=10?'초':day<=20?'중순':'말');
}

export function AnnualReading({chart, report, cardNames}: {chart:Chart;report:FortuneReport;cardNames:Map<string,string>}) {
  const [match,setMatch]=useState<{chart:Chart;report:FortuneReport;event:Window}|null>(null);
  useEffect(()=>{
    if (!reviewedSpread(report) || chart.unknown || !chart.birthLocalTime) return;
    const suns=report.celestial?.natal?.filter(n=>n.body==='SUN' && n.provenance==='CLIENT_DERIVED');
    if (suns?.length!==1) return;
    const controller=new AbortController();
    void fetch('./assets/annual-sky-2027.json',{signal:controller.signal}).then(async response=>{
      if(!response.ok)return;
      const event=supportedEvent(chart,await response.json(),suns[0].sign);
      if(event && !controller.signal.aborted)setMatch({chart,report,event});
    }).catch(()=>{ /* Approved card text remains available offline. */ });
    return ()=>controller.abort();
  },[chart,report]);
  const event=match?.chart===chart && match.report===report?match.event:null;
  const story=event?stories[event.body as keyof typeof stories]:null;
  const roleLabels=new Map(report.cards.map(c=>[c.role,c.roleLabel]));
  return <div className="reading-notes">
    <section className="reading-synthesis" aria-labelledby="reading-summary-heading">
      <h2 id="reading-summary-heading">올해의 흐름</h2>
      <div id="reading-lead"><p>{story ? story.lead : annualIntroduction(report)}</p></div>
    </section>
    {story && event && <section className="reading-card-notes">
      <h2>올해의 하늘에서 {story.name}을 본 이유</h2>
      <p>{season(event.peaks[0])} 무렵, 하늘을 움직이는 {story.name}과 출생 당시 태양이 있던 자리 사이에 {event.angle===90?'직각에 가까운 각':'원을 세 등분하는 각'}이 생깁니다. {story.symbol}</p>
    </section>}
    <section className="reading-card-notes" aria-labelledby="reading-cards-heading">
      <h2 id="reading-cards-heading">카드별 해석</h2><ol className="reading-entries">
        {report.cards.map((d,i)=><li className="reading-entry" key={d.role}><div>
          <p className="reading-entry-role">{d.roleLabel}</p><h3>{cardNames.get(d.card.cardId)??d.card.cardId}</h3></div>
          <div className="reading-entry-copy">{story?<p>{story.cards[i]}</p>:<>
            <p>{d.symbolism || d.roleMeaning}</p>{d.lifeExample && <p>{d.lifeExample}</p>}
            {d.celestialConnections.map((c,j)=><p key={j}>{c.text}</p>)}
          </>}</div></li>)}
      </ol>{story && <p>{story.ending}</p>}
    </section>
    <details className="reading-evidence" id="reading-evidence"><summary>리딩의 근거</summary>
      {story && event && <div><p>예상 진입 {kst.format(event.enter!*1000)} · 정점 {kst.format(event.peaks[0]*1000)} · 이탈 {kst.format(event.exit!*1000)} (모두 2027 KST)</p>
        <p>출생 태양 황경 약 {event.natal.toFixed(2)}° · {story.name} {event.angle}° · 허용 오브 ±3°. 지구 중심 날짜 기준 황경, UTC 표본을 한국 시간으로 표시했습니다.</p>
        <p>{skyVersion} · 출생 태양 4일, 운행 행성 6시간 간격 보간. 이전 두 차트의 Horizons 대조에서 사건 시각 차이가 최대 약 29분이었고, 다른 입력의 오차 상한은 확인되지 않았습니다. 이 시각은 개인 사건의 예정일이 아닙니다.</p>
      </div>}
      <dl id="reading-reasons">{report.evidence.map(e=><div key={e.id}><dt>{e.kind==='ASTROLOGY'?'천체 근거':'카드 근거'}</dt><dd>{e.text}</dd></div>)}</dl>
      {report.versions && <p>해석 자료 {report.versions.knowledge} · 템플릿 {report.versions.templates}</p>}
    </details>
    {report.reflections.length>0 && <details className="reading-reflection"><summary>성찰 질문</summary><dl>
      {report.reflections.map(r=><div key={r.role}><dt>{roleLabels.get(r.role)??r.role}</dt><dd>{r.question}</dd>{r.action&&<dd>{r.action}</dd>}</div>)}
    </dl></details>}
  </div>;
}
