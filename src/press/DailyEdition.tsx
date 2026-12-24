import {useEffect,useRef,useState,type CSSProperties} from 'react';
import deck from '../../assets/cards.json';
import {drawNotes} from './draw-notes.mjs';
import {revealReading} from './revealReading';
import {ReadingLoader} from './ReadingLoader';
import {ReadingStatus} from './Reflection';
import {directionLabel} from './draw-deck.mjs';
import {bodies,chartLines,chartPhase,position,type readingChart} from './reading-chart.mjs';
import {dailyFields} from './daily.mjs';
import {CardDial,DailyMark,Horizon,Instrument,Issue,MoonMarker,ObservatoryMoon} from './DailyInstruments';
import {PlateArrow} from './ObservatoryMarks';
import {dailyPrint,type PrintFormat} from './saveDaily';
import {dailyStyles} from './dailyStyles';

type Chart=NonNullable<ReturnType<typeof readingChart>>;
type Copy={
  scores:Record<'work'|'relationships'|'money',number>;
  title:string;passage:string;work:string;relationships:string;money:string;
  connection:string;pair?:string;sky?:string[];action:string;reason:string;question:string;
};
type RecordData={
  card:number;reversed:boolean;at:number;day:string;name:string;example?:boolean;gpt?:Copy;limited?:boolean;paused?:boolean;
};
export type DailyProps={
  record:RecordData;previewLoading?:boolean;chart:Chart;shadow:string;art:string;load?:()=>Promise<void>;
};

// The preview never enters history, the user profile, or the reflection endpoint.
export const dailySample={
  name:'서윤',date:'1997-04-12',time:'15:40',card:deck.findIndex(c=>c.id==='MA17'),reversed:false,
};
function CardPlate({art,record,longitude,shadow}:{art:string;record:RecordData;longitude:number;shadow:string}){
  const {id,name_ko}=deck[record.card];
  const note=drawNotes[id as keyof typeof drawNotes];
  return <figure className="day-plate">
    <div className="day-stage">
      <CardDial index={record.card} reverse={record.reversed}/>
      <img className="day-cloud" alt="" src={window.press.asset('press/cloud.webp')}/>
      <img className="day-face" alt={name_ko+' 카드 · '+directionLabel(record.reversed)} src={art} data-reversed={record.reversed}/>
      <MoonMarker longitude={longitude} shadow={shadow}/>
    </div>
    <figcaption><i lang="en">{note.title}</i><span>{name_ko} · {directionLabel(record.reversed)}</span></figcaption>
  </figure>;
}

function SkyPositions({chart,copy}:{chart:Chart;copy?:Copy}){
  const [birth,draw,...notes]=chartLines(chart);
  const extras=copy?.sky?.filter(line=>line!==birth&&line!==draw&&!notes.includes(line))??[];
  return <details>
    <summary>해석에 쓴 천체 위치</summary>
    <p>카드 주위의 작은 달은 카드를 뽑은 순간의 달이에요. 오른쪽 춘분점을 기준으로 반시계 방향으로 황경 {(chart.now[1]!/10).toFixed(1)}°에 놓여 있어요.</p>
    {copy?.pair&&<p>{copy.pair}</p>}
    <table aria-label="태어난 날과 카드를 뽑은 순간의 별자리">
      <thead><tr><th scope="col">천체</th><th scope="col">태어난 날</th><th scope="col">뽑은 순간</th></tr></thead>
      <tbody>{bodies.map((body,i)=>{
        const [name,now]=position(chart.now,i).split(' · ');
        const natal=position(chart.natal,i).split(' · ')[1];
        return <tr key={body}><th scope="row">{name}</th><td>{natal??'—'}</td><td>{now}</td></tr>;
      })}</tbody>
    </table>
    {[...notes,...extras].map(line=><p key={line}>{line}</p>)}
  </details>;
}

function DailyFields({copy}:{copy:Copy}){
  return <section className="day-fields" aria-label="분야별 운세">
    <div className="day-columns">{dailyFields.map(({key,label,planet})=>
      <section key={key}>
        <Instrument planet={planet} score={copy.scores[key]} label={label}/>
        <h3>{label}</h3><p>{copy[key]}</p>
      </section>)}</div>
    <details><summary>점수는 어떻게 읽나요?</summary>
      <p>분야별 운세를 100점 만점으로 표시해요. 점수가 높을수록 그 분야의 일이 순조롭게 풀릴 운이에요. 성공 확률을 뜻하지는 않아요.</p>
    </details>
  </section>;
}

export function DailyEdition({record,chart,art,shadow,load,home,previewLoading}:DailyProps&{home:()=>void}){
  const [status,setStatus]=useState(previewLoading||(load&&!record.gpt)?'loading':'ready');
  const [saving,setSaving]=useState(false);
  const [preview,setPreview]=useState('');
  const [format,setFormat]=useState<PrintFormat>('4:5');
  const [failed,setFailed]=useState(false);
  const modal=useRef<HTMLDialogElement>(null);
  const main=useRef<HTMLElement>(null);
  useEffect(()=>{main.current?.focus({preventScroll:true})},[record]);
  useEffect(()=>{
    if(status!=='loading'||!load)return;
    let active=true;
    load().then(()=>{
      if(!active)return;
      if(!record.gpt){setStatus('error');return}
      revealReading(()=>{if(active)setStatus('revealed')});
    });
    return ()=>{active=false};
  },[load,record,status]);
  const card=deck[record.card],note=drawNotes[card.id as keyof typeof drawNotes];
  const copy=record.gpt;
  const sign=position(chart.natal,0).split(' · ')[1],phase=chartPhase(chart.now);
  const asset=window.press.asset;
  const pending=status==='loading';
  const title=copy?.title??'';
  const lastWordAt=title.lastIndexOf(' ')+1;
  const filename='My-Star-Archive-Daily-'+record.day+'-'+format.replace(':','x')+'.png';
  async function prepare(next:PrintFormat){
    if(!copy)return;
    setSaving(true);
    setFailed(false);
    try{
      const png=await dailyPrint(main.current!,{date:record.day,title,card:card.name_ko+' · '+directionLabel(record.reversed),phase,advice:copy.action,question:copy.question,color:phase,ink:"#9d321d",at:record.at,longitude:chart.now[1]!/10},next);
      if(!modal.current)return;
      setFormat(next);
      setPreview(png);
      if(!modal.current.open)modal.current.showModal();
    }catch{setFailed(true)}
    finally{setSaving(false)}
  }
  if(pending)return <main ref={main} tabIndex={-1} className="day-pending">
    <ReadingLoader asset={asset} art={art} name={card.name_ko} reversed={record.reversed}
      home={home} historyList={record.example?undefined:window.press.historyList} preview={previewLoading?()=>revealReading(()=>setStatus('revealed')):undefined}/>
  </main>;
  const date=new Date(record.day+'T00:00:00Z');
  const weekday='일월화수목금토'[date.getUTCDay()]+'요일';
  const style={'--grain':'url('+asset('grain.svg')+')','--night':'url('+asset('press/draw-atlas.webp')+')',
    '--shadow':shadow,'--luna':'url('+asset('lunar.webp')+')'} as CSSProperties;
  return <main ref={main} tabIndex={-1} className="day-paper" data-revealed={status==='revealed'} style={style}>
    <style>{dailyStyles}</style>
    <div className="day-head">
      <button onClick={home} aria-label="별도서관 홈"><img src={asset('press/observatory-wide.svg')} alt="My Star Archive"/></button>
      <h1 lang="en" aria-label="The Daily"><DailyMark/></h1>
      <div>{previewLoading&&<button onClick={()=>setStatus('loading')}>다시 보기</button>}{!record.example&&!window.press.fromArchive()&&<button aria-label="읽은 기록" onClick={window.press.historyList}><span>읽은 기록</span>
        <svg viewBox="0 0 24 28" aria-hidden="true" fill="none" stroke="currentColor"><path d="M4 2H20V25L12 20L4 25Z"/><path d="M12 6L13 10L17 11L13 12L12 16L11 12L7 11L11 10Z" fill="currentColor"/></svg></button>}{!previewLoading&&<button data-action="back" onClick={window.press.backFromReading}>{window.press.fromArchive()?'읽은 기록':'처음으로'}</button>}</div>
    </div>
    <div className="day-date"><time dateTime={record.day}>{record.day.replaceAll('-',' . ')}<span>　{weekday}</span></time>
      <span>오늘의 운세</span>
      <span><Issue day={record.day}/><i className="day-moon"/>{phase}</span>
    </div>
    <div className={copy||previewLoading?'daily-prose':'day-unavailable'}>
      <section className="day-hero">
        <CardPlate art={art} record={record} longitude={chart.now[1]!/10} shadow={shadow}/>
        <div className="day-lead">
          {!copy&&!previewLoading?<ReadingStatus paused={record.paused} limited={record.limited} retry={load?()=>setStatus('loading'):undefined}/>:<>
          <div className="day-label"><b>{record.example&&<em>예시</em>}{record.name} 님의 오늘</b>
            <i/><span>{card.name_ko+' · '+directionLabel(record.reversed)}</span></div>
          {copy?<><h2 data-long={title.length>19}>{title.slice(0,lastWordAt)}<span>{title.slice(lastWordAt)}{!/[.?!。！？]$/.test(title)&&<i aria-hidden="true"/>}</span></h2>
          <p>{copy.passage}</p></>:<h2>{card.name_ko} <span lang="en">{note.title}</span></h2>}
          <div className="day-charms">
            <div><small>탄생 별자리</small>{sign??'경계 미확정'}</div>
            <div><small>카드 방향</small>{directionLabel(record.reversed)}</div>
            <div><small>달의 위상</small>{phase}</div>
          </div>
          </>}
          {!copy&&<SkyPositions chart={chart}/>}
        </div>
      </section>
      {copy&&<>
      <DailyFields copy={copy}/>
      <section className="day-sky">
        <Horizon/>
        <ObservatoryMoon at={record.at}/>
        <div className="day-night-copy">
          <small>THE CELESTIAL READING</small>
          <h3>나의 하늘과 카드</h3>
          <p>{copy.connection}</p>
          <SkyPositions chart={chart} copy={copy}/>
        </div>
      </section>
      <section className="day-advice">
        <img src={asset('press/quill.webp')} alt=""/>
        <h3>오늘의 조언</h3>
        <p>{copy.action}</p>
        <details><summary>천체와 카드의 상징</summary>
          <p>{card.name_ko} · {directionLabel(record.reversed)}　/　{note.motif}　/　{phase}</p>
          <p>{copy.reason}</p><p>{copy.question}</p>
        </details>
      </section>
      </>}
    </div>
    {copy&&<div className="day-end">
      <span>별도서관 운세 해석 시스템　·　천체 위치는 근삿값이에요.</span>
      <div className="report-actions" role="group" aria-label="오늘의 운세 결과 메뉴">
        <button data-action="cover" onClick={home}>처음으로</button>
        <button data-action="records" onClick={window.press.historyList} aria-haspopup="dialog">읽은 기록</button>
        <button data-action="print" disabled={pending} onClick={()=>window.print()}>인쇄 · PDF</button>
        <button data-action="save" disabled={pending||saving} onClick={()=>prepare(format)} aria-haspopup="dialog">{saving?'준비 중':'이미지 저장'}</button>
      </div>
    </div>}
    {failed&&<p className="day-error" role="alert">이미지를 만들지 못했어요. 인쇄 메뉴에서 PDF로 저장할 수 있어요.</p>}
    <dialog className="day-export" ref={modal} aria-label="오늘의 운세 이미지 저장" onCancel={e=>{if(saving)e.preventDefault()}} onClose={()=>setPreview('')}>
      <button className="press-close" aria-label="이미지 저장 닫기" disabled={saving} onClick={()=>modal.current?.close()}><i aria-hidden="true"/></button>
      <div className="day-formats" role="group" aria-label="이미지 비율">
        {(['4:5','9:16'] as const).map(ratio=>
          <button key={ratio} onClick={()=>prepare(ratio)} disabled={saving} aria-pressed={format===ratio}>
            {ratio==='4:5'?'소장용':'스토리'}　{ratio}
          </button>)}
      </div>
      {preview&&<img src={preview} alt="오늘의 운세 소장용 포스터"/>}
      {failed&&<p role="alert">이미지를 준비하지 못했어요.</p>}
      <div className="day-download"><a href={saving?undefined:preview} download={filename}>{saving?'준비 중':'PNG 저장'} <PlateArrow/></a></div>
    </dialog>
  </main>;
}
