import {useEffect,useRef,useState} from 'react';
import {guestSession} from './guest-daily';
import {concernTopics,questionPolicy} from './question-policy.mjs';

type Card={id:string;name:string;role:string;symbol:string;text:string};
type Report={day:string;topic:string;cards:Card[]};
const messages={
  safety:'안전이 먼저예요. 지금 위험하다면 가까운 사람에게 상황을 알리고 현지 긴급 서비스나 응급실의 도움을 받으세요.',
  professional:'건강·법률·큰 금전 결정에는 전문적인 확인이 필요해요. 상황에 맞는 의료진이나 자격 있는 상담자와 사실과 선택지를 확인해 주세요.',
  private:'이름이나 연락처, 주소와 링크를 빼고 160자 안에서 적어 주세요.'
};
export function ConcernView(){
  const dialog=useRef<HTMLDialogElement>(null),request=useRef<AbortController|null>(null);
  const [draft,setDraft]=useState(''),[category,setCategory]=useState('everyday');
  const [draw,setDraw]=useState(''),[count,setCount]=useState(0),[positions,setPositions]=useState<number[]>([]);
  const [report,setReport]=useState<Report|null>(null),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>()=>request.current?.abort(),[]);
  function clear(){
    request.current?.abort();request.current=null;setDraft('');setCategory('everyday');setDraw('');setCount(0);
    setPositions([]);setReport(null);setNotice('');setBusy(false);
  }
  async function run(action:'open'|'confirm'){
    if(request.current)return;
    const controller=new AbortController();request.current=controller;setBusy(true);setNotice('');
    try{
      if(action==='open')await guestSession(controller.signal);
      const response=await fetch('./guest/daily/concern-'+action,{method:'POST',credentials:'same-origin',
        signal:controller.signal,headers:{'Content-Type':'application/json'},
        body:JSON.stringify(action==='open'?{}:{draw,positions,category})});
      if(!response.ok)throw Error();
      const data=await response.json();if(controller.signal.aborted)return;
      if(data.report){setDraft('');setReport(data.report);}
      else{setDraw(data.draw);setCount(data.count);}
    }catch{if(!controller.signal.aborted)setNotice('기록을 열 수 없어요. 다시 시도해 주세요.');}
    finally{if(request.current===controller){request.current=null;setBusy(false);}}
  }
  const policy=questionPolicy(draft);
  return <>
    <button type="button" className="constellation-action" id="concern-entry" onClick={()=>{clear();dialog.current?.showModal();void run('open');}}>고민 타로</button>
    <dialog ref={dialog} className="birth-dialog" aria-labelledby="concern-title" onClose={()=>{if(!dialog.current?.open)clear();}}>
      <div className="fortune-entry"><h2 id="concern-title">고민 타로</h2>
      <button type="button" onClick={()=>dialog.current?.close()}>닫기</button>
      {report?<section aria-label="고민 타로 결과"><p>{report.day} · {report.topic} · 오늘의 세 장</p>
        <ol>{report.cards.map(card=><li key={card.id}><h3>{card.role} · {card.name}</h3><p>{card.text}</p><small>상징 · {card.symbol}</small></li>)}</ol>
      </section>:<>
        <p>정방향 카드 여덟 장 중 세 장을 골라요. 한국 날짜 기준 하루 한 번이며 오늘 결과는 다시 볼 수 있어요.</p>
        <label>주제 <select value={category} onChange={e=>setCategory(e.target.value)}>{Object.entries(concernTopics).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label>짧은 질문 (선택) <textarea value={draft} maxLength={160} autoComplete="off" onChange={e=>setDraft(e.target.value)}/></label>
        <p>질문은 이 창에서만 쓰고 닫으면 지워요. 풀이에는 선택한 주제와 카드의 상징을 표시해요.</p>
        {policy!=='ok'?<p role="status">{messages[policy as keyof typeof messages]}</p>:<fieldset disabled={!draw||busy}>
          <legend>선택한 순서대로 세 자리에 놓입니다 · {positions.length}/3</legend>
          {Array.from({length:count},(_,i)=><button type="button" key={i} aria-pressed={positions.includes(i)}
            disabled={!positions.includes(i)&&positions.length===3}
            onClick={()=>setPositions(prev=>prev.includes(i)?prev.filter(n=>n!==i):[...prev,i].slice(0,3))}>{i+1}번째 카드</button>)}
          <button type="button" className="constellation-action constellation-action--primary" disabled={positions.length!==3} onClick={()=>void run('confirm')}>세 장 열기</button>
        </fieldset>}
      </>}
      <p role="status">{busy?'기록을 확인하고 있어요…':notice}</p>
      {notice&&<button type="button" onClick={()=>void run(draw?'confirm':'open')} disabled={busy||policy!=='ok'||(!!draw&&positions.length!==3)}>다시 시도</button>}
      </div>
    </dialog>
  </>;
}
