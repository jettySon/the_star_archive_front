import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {createRoot} from 'react-dom/client';
import {createPortal} from 'react-dom';
import {questionPolicy} from '../question-policy.mjs';

type Cover={index:number;name:string;birth:string;year:string;date:string;shadow:string;moon:string;
  letters:string[];title:string;deck:string;caption:string;postmark:string};
declare global {
  interface Window {
    press:{snapshot:()=>Cover;editions:{name:string;en:string;art?:string;plate:string;title:string[];letters:string[]}[];
      asset:(path:string)=>string;bookmarkIcon:(index:number)=>string;
      selectEdition:(index:number)=>void;enter:(question:string)=>void;
      profile:()=>void;historyList:()=>void;sync:()=>void;sky:()=>void};
  }
}
const api=window.press;
const {asset,editions}=api;
function Brand(){
  return <><img className="publisher" src={asset('press/orbit.webp')} alt=""/>
    <div><img src={asset('wordmark.svg')} alt="천체활판"/><img src={asset('press/name.svg')} alt="Celestial Press"/></div></>;
}

function Eclipse(){
  return <div className="landscape" aria-hidden="true"><div className="eclipse">
    <div className="crater"/><div className="corona"/>
    <svg id="measure" viewBox="0 0 800 500" fill="none">
      <path d="M346 392.5A269 269 0 0 1 648.62 -1.84" className="orbit"/>
      <path d="M342.57 394.5A273 273 0 0 1 649.66 -5.7" className="orbit outer"/>
      {Array.from({length:91},(_,i)=>{
        const angle=i*1.5-30,a=angle*Math.PI/180;
        return <g key={i}>
          <path transform={'rotate('+angle+' 579 258)'} d={'M295 258h'+(i%10===0?15:i%5===0?9:4)} style={{animationDelay:i*9+260+'ms'}}/>
          {i%10===0&&angle>=0&&angle<=45&&<text x={579-301*Math.cos(a)} y={261-301*Math.sin(a)}>{angle}°</text>}
        </g>
      })}
    </svg><div className="ridge"/>
  </div></div>;
}
function Engraving({index,year}:Cover){
  return <div id="folioArt" aria-hidden="true">
    {index===1&&<div className="yearType"><b>{year.slice(0,2)}</b><b>{year.slice(2)}</b></div>}
    <div className="celestial">
      <img id="engraving" src={asset(editions[index].art+'.webp')} alt="" draggable={false}/>
      {index===2&&<svg viewBox="0 0 500 500" fill="none" className="dial">
        <g className="graduations" stroke="currentColor">
          <circle cx="250" cy="250" r="242" strokeWidth=".6"/>
          <circle cx="250" cy="250" r="238" strokeWidth="4" strokeDasharray=".75 3.4"/>
          <circle cx="250" cy="250" r="230" strokeWidth=".45"/>
          {Array.from({length:60},(_,i)=><path key={i} transform={'rotate('+i*6+' 250 250)'} d={'M250 8v'+(i%5?8:20)}/>)}
        </g>
        <g className="satellites" stroke="currentColor" strokeWidth=".8">
          <ellipse cx="250" cy="250" rx="248" ry="172" strokeDasharray="2 4"/>
          <circle cx="2" cy="250" r="4" fill="currentColor"/>
          <path d="M498 241l2 7 6 2-6 2-2 7-2-7-7-2 7-2Z" fill="currentColor"/>
        </g>
      </svg>}
    </div>
  </div>;
}
const errors={
  safety:'위급한 상황이라면 가까운 사람이나 긴급 지원에 먼저 도움을 요청해 주세요.',
  professional:'전문적인 판단이 필요한 문제는 해당 분야의 전문가에게 문의해 주세요.',
  private:'개인 정보와 링크는 빼고 적어 주세요.',ok:''
};
function InkTitle({title,letters}:Pick<Cover,'title'|'letters'>){
  const brush=letters[1].split('/').pop();
  return <h1 className="ink-title" data-brush={brush} aria-label={title}>
    <img src={asset(letters[0]+'.svg')} alt=""/>
    <span><img src={asset('titles/'+brush+'.webp')} alt=""/><i aria-hidden="true"/></span>
  </h1>;
}

function LetteringProof(){
  return <main className="ink-proof">
    <div className="identity"><Brand/></div>
    <section>{editions.map((e,i)=>
      <a key={e.plate} href={location.pathname+'#'+['daily','annual','life','oracle'][i]}>
        <small>0{i+1}　{e.name}</small>
        <InkTitle title={e.title.join(' ')+'.'} letters={e.letters}/>
      </a>)}</section>
  </main>;
}

function Press(){
  const [cover,setCover]=useState(api.snapshot);
  const [preview,setPreview]=useState(cover.index);
  const [question,write]=useState(''),[warning,warn]=useState('');
  const [opening,setOpening]=useState(false);
  const directory=useRef<HTMLDialogElement>(null),timer=useRef<number|undefined>(undefined);
  const origin=useRef<{x:number;y:number;id:number}|null>(null);
  const {index,date,year}=cover,e=editions[index];
  const direction=useRef(1);
  function go(n:number){
    if(timer.current!==undefined)return;
    direction.current=n>index?1:-1;
    api.selectEdition(n);
  }
  useEffect(()=>{
    const refresh=()=>{
      clearTimeout(timer.current);timer.current=undefined;
      setOpening(false);warn('');setCover(api.snapshot());
    };
    const sync=()=>{document.querySelectorAll('dialog[open]').forEach(el=>(el as HTMLDialogElement).close());api.sync()};
    const clock=setInterval(()=>{if(document.body.classList.contains('home'))setCover(api.snapshot())},60000);
    window.addEventListener('press:home',refresh);
    window.addEventListener('hashchange',sync);
    api.sync();
    return ()=>{clearInterval(clock);clearTimeout(timer.current);window.removeEventListener('press:home',refresh);window.removeEventListener('hashchange',sync)};
  },[]);
  useEffect(()=>{write('');warn('')},[cover.name,cover.birth]);
  useEffect(()=>{
    function key(ev:KeyboardEvent){
      if(ev.isComposing||ev.altKey||ev.ctrlKey||ev.metaKey||ev.target instanceof HTMLTextAreaElement||
        !document.body.classList.contains('home')||document.querySelector('dialog[open]'))return;
      if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();go(index+(ev.key==='ArrowLeft'?-1:1))}
    }
    document.addEventListener('keydown',key);
    return ()=>document.removeEventListener('keydown',key);
  },[index]);
  function enter(){
    if(timer.current!==undefined)return;
    const text=question.trim();
    if(index===3){
      const message=errors[questionPolicy(text)]||(text.length<2?'질문을 두 글자 이상 적어 주세요.':'');
      if(message){warn(message);document.getElementById('question')?.focus();return}
    }
    const finish=()=>{
      timer.current=undefined;setOpening(false);
      if(document.querySelector('dialog[open]')||!document.body.classList.contains('home'))return;
      if(index===3)write('');
      api.enter(text);
    };
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();
    else{setOpening(true);timer.current=window.setTimeout(finish,780)}
  }
  const ticket=<button id="admit" type={index===3?'submit':'button'} className="impression" disabled={opening}
    data-plate={e.plate} aria-label={cover.caption} onClick={index===3?undefined:enter}>
    <span className="pass">{cover.caption}</span>
    {index===3?<img className="letter-wax" src={asset('press/wax.webp')} alt=""/>:<span className="detail" aria-hidden="true"/>}
    {cover.postmark&&<span id="postmark" aria-hidden="true">{cover.postmark}</span>}
  </button>;
  return <>
    {createPortal(<Brand/>,document.getElementById('brand')!)}
    <div id="cover" data-edition={index} className={'turning'+(opening?' opening':'')+(cover.postmark?' already-read':'')}
      style={{'--turn':direction.current,'--shift':direction.current*32+'px','--shadow':cover.shadow} as CSSProperties}
      onPointerDown={ev=>{
        if(!ev.isPrimary||ev.button!==0||(ev.target as Element).closest('button,form'))return;
        origin.current={x:ev.clientX,y:ev.clientY,id:ev.pointerId};
        ev.currentTarget.setPointerCapture?.(ev.pointerId);
      }}
      onPointerUp={ev=>{
        const start=origin.current;origin.current=null;
        if(start?.id!==ev.pointerId)return;
        const dx=ev.clientX-start.x;
        if(Math.abs(dx)>Math.max(40,Math.abs(ev.clientY-start.y)*1.5))go(index+(dx<0?1:-1));
      }}
      onPointerCancel={()=>origin.current=null}
      onPointerMove={ev=>{
        if(ev.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        ev.currentTarget.style.setProperty('--drift',(ev.clientX/innerWidth-.5)*12+'px');
        ev.currentTarget.style.setProperty('--rise',(ev.clientY/innerHeight-.5)*8+'px');
      }}
      onPointerLeave={ev=>{ev.currentTarget.style.removeProperty('--rise');ev.currentTarget.style.removeProperty('--drift')}}>
      {index===0&&<Eclipse/>}
      <div className="masthead">
        <div className="identity"><Brand/></div>
        <div className="calendar"><time id="issue" dateTime={date}>{date.replaceAll('-','  /  ')}</time>
          <span className="lunar"><i/></span><span id="phaseName">{cover.moon}</span></div>
        <div className="utilities">
          <button id="past" disabled={opening} onClick={api.historyList} aria-label="읽은 기록"><svg viewBox="0 0 28 32" width="21" height="25" fill="none" stroke="currentColor" aria-hidden="true"><path d="M6 2H24V29L15 23 6 29ZM3 4V27M9 5H21"/><path fill="currentColor" d="M15 8Q15 14 20 14Q15 14 15 20Q15 14 10 14Q15 14 15 8Z"/></svg><span>읽은 기록</span></button>
          <button id="personal" disabled={opening} aria-label="내 프로필" aria-haspopup="dialog" onClick={api.profile}>
            <img src={asset('muse.webp')} alt=""/><span>내 프로필</span></button>
          <button id="contents" disabled={opening} aria-haspopup="dialog" aria-controls="directory"
            onClick={()=>{setPreview(index);directory.current?.showModal()}}>목차 <i/></button>
        </div>
      </div>
      <main className="front-page" key={index}>
        <div className="eyeline"><span>{e.name}</span><i/>{e.en.toUpperCase()}</div>
        <InkTitle title={cover.title} letters={cover.letters}/>
        <p id="deck">{cover.deck}</p>
        {index!==0&&<Engraving {...cover}/>}
        {index!==3?ticket:<form id="questionForm" noValidate className={question.trim().length>=2?'written':''}
          onSubmit={ev=>{ev.preventDefault();enter()}}>
          <label htmlFor="question">별에게, <small id="letterDate">{date.replaceAll('-','  /  ')}</small></label>
          <textarea id="question" maxLength={160} autoComplete="off" required aria-describedby="letterNote warning"
            aria-invalid={!!warning} placeholder="지금 이직을 준비해도 괜찮을까요?" value={question} readOnly={opening}
            onChange={ev=>{write(ev.target.value);warn('')}}/>
          <div id="letterNote">질문 원문은 기록에 남지 않아요.<span>{question.length} / 160</span></div>
          <p role="alert" id="warning">{warning}</p>{ticket}
        </form>}
      </main>
      <div className="pager" role="group" aria-label="판본 넘기기">
        <button id="previous" aria-label="이전 판본" onClick={()=>go(index-1)}><img src={asset('arrow.svg')} alt=""/></button>
        <div id="bookmarks">{editions.map((v,i)=><button key={v.plate} aria-current={index===i?'page':undefined}
          onClick={()=>{if(i!==index)go(i)}}><span aria-hidden="true" className="ribbon"><i dangerouslySetInnerHTML={{__html:api.bookmarkIcon(i)}}/></span><strong>{v.name}</strong></button>)}</div>
        <span id="position" aria-live="polite">{index+1} / 4 · {e.name}</span>
        <button id="next" aria-label="다음 판본" onClick={()=>go(index+1)}><img src={asset('arrow.svg')} alt=""/></button>

      </div>
    </div>
    <div className={opening&&index===0?'departing':''}><div className="shadow-disc" aria-hidden="true"/></div>
    <dialog id="directory" aria-label="목차" ref={directory}>
      <div className="directory-top"><span>CELESTIAL PRESS　 /　 목차</span><button id="shut" onClick={()=>directory.current?.close()}>닫기 <i/></button></div>
      <div className="directory-body"><div className="sections">
        {[...editions,{name:'읽은 기록',en:'The Archive'}].map((v,i)=><button key={v.name}
          className={preview===i?'highlight':''} onPointerEnter={()=>setPreview(i)} onFocus={()=>setPreview(i)}
          onClick={()=>{directory.current?.close();if(i===4)api.historyList();else{go(i);requestAnimationFrame(()=>document.getElementById(i===3?'question':'admit')?.focus({preventScroll:true}))}}}>
          <small>0{i+1}</small>{v.name}<em lang="en">{v.en}</em></button>)}
      </div><div id="prints" aria-hidden="true">{[0,1,2,3,4].map(i=><div key={i} className={preview===i?'visible':''}/>)}</div></div>
      <div className="directory-end"><button id="observatory" onClick={()=>{directory.current?.close();api.sky()}}>천문관 ↗</button>
        <img src={asset('press/orbit.webp')} width="52" alt=""/><span>SEOUL · KST</span></div>
    </dialog>
  </>;
}
document.getElementById('brand')!.classList.add('identity');
const proof=new URLSearchParams(location.search).get('view')==='ink';
if(proof)document.title='천체활판 · 먹글씨 비교';
createRoot(document.getElementById('press-root')!).render(proof?<LetteringProof/>:<Press/>);
