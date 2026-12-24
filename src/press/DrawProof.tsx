import {shuffleDeck} from './draw-deck.mjs';
import {PlateArrow} from './ObservatoryMarks';
import {DrawReveal} from './DrawReveal';
import {dialTravel,dialStep,trailOffset,glidePosition,orbitPitch,orbitPose,spreadPose,releaseTarget} from './draw-orbit.mjs';
import {memo,useEffect, useRef, useState, type CSSProperties, type PointerEvent} from 'react';
import cards from '../../assets/cards.json';
import {drawStyles} from './drawStyles';

const scenes = [
  {id:'a', name:'The Observatory', title:'천문관의 궤도', note:'천구의 황동 눈금을 따라 카드를 돌려 봐.'},
  {id:'b', name:'The Reading Table', title:'서재의 책상', note:'깃펜 옆에 펼쳐진 카드 사이에서 한 장을 꺼내 봐.'},
  {id:'c', name:'The Celestial Archive', title:'별의 회랑', note:'일식 앞을 지나는 카드 한 장을 멈춰 봐.'},
] as const;

type Scene = typeof scenes[number]['id'];
type Asset = (name:string)=>string;

const number = (i:number)=>String(i+1).padStart(2,'0');
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const shuffled=()=>shuffleDeck(cards.length);

// Only the graduations move. Keep the sight fixed on the centre card.
const graduation=Array.from({length:720},(_,i)=>{
  const angle=i*Math.PI/360;
  const r=i%10===0?962:i%5===0?968:974;
  return 'M'+981*Math.sin(angle)+' '+(-981*Math.cos(angle))+'L'+r*Math.sin(angle)+' '+(-r*Math.cos(angle));
}).join('');

const BrassDial=memo(function BrassDial(){
  return <svg className="dp-dial" viewBox="-1000 -1020 2000 640" fill="none" stroke="currentColor" aria-hidden>
    <circle r="998" opacity=".5" strokeWidth=".65"/>
    <circle r="985" strokeWidth="1"/>
    <path className="dp-graduations" d={graduation} strokeWidth=".8"/>
    <circle r="959" strokeDasharray="1 4" strokeWidth="1.15" opacity=".7"/>
    <g className="dp-north">
      <path d="M0 -1012L3 -1001L13 -998L3 -995L0 -984L-3 -995L-13 -998L-3 -1001Z" fill="#e7c58f" strokeWidth=".6"/>
      <circle cy="-998" r="2.4" stroke="none" fill="#57391a"/>
    </g>
  </svg>;
});

export function ShuffleMark(){
  return <svg viewBox="0 0 48 40" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden>
    <g strokeLinejoin="round">
      <path d="M16 11L4 17 16 38 23 35M26 8L12 10 18 35 27 33"/>
      <path d="M25 4L43 10 35 35 17 29Z M27 7L40 11.5 33.5 32 20 27.5Z"/>
      <path d="M32 13L31 19 34 21 30 21 28 26 29 20 26 18 30 18Z" fill="currentColor" strokeWidth=".6"/>
    </g>
  </svg>;
}

function ArchiveSky({asset}:{asset:Asset}){
  return <div className="dp-vault" aria-hidden>
    <div className="dp-eclipse"><img src={asset('lunar.webp')} alt=""/></div>
    <svg viewBox="-800 -450 1600 900" fill="none" stroke="currentColor">
      {[-22,-12,12,22].map(a=><ellipse key={a} rx="930" ry="209" transform={'rotate('+a+')'}/>)}
      {[312,327,362,510,534,784].map(r=><circle key={r} r={r} strokeDasharray={r===327?'1 6':undefined}/>)}
      {[-1,1].map(i=><g key={i} transform={'scale('+i+' 1)'}>
        <path d="M335 -180H735M395 -189V-171M334 -187L341 -180L334 -173L327 -180Z"/>
        {Array.from({length:46},(_,k)=><path key={k} d={'M'+(406+7*k)+' -180v'+(k%5?5:11)}/>)}
      </g>)}
    </svg>
  </div>;
}

function Arrow(){
  return <svg viewBox="0 0 72 20" fill="none" stroke="currentColor" aria-hidden>
    <path d="M1 10H68M5 7H45M65 10L51 4L55 10L51 16Z" strokeWidth="1.2"/>
    <path d="M72 10L61 7L63 10L61 13Z" fill="currentColor"/>
  </svg>;
}

// All coordinates are in the scene's own units so the contact sheet and live proof share a layout.
function pose(scene:Scene, offset:number){
  if(scene==='a')return orbitPose(offset);
  const d=Math.abs(offset), sign=Math.sign(offset);
  if(scene==='c'){
    const scale=1-.51*(1-Math.exp(-d*.34));
    return {x:sign*(d<1?d*16.1:16.1+6.4*(d-1)), y:0, tilt:0, turn:-sign*(d<1?45*d:Math.min(68,40+d*5)),
      scale, opacity:1, light:Math.max(.35,1.13-d*.15), layer:35-d};
  }
  const radius=37;
  const angle=offset*.121;
  return {x:radius*Math.sin(angle),y:radius*(1-Math.cos(angle)),tilt:angle*180/Math.PI,turn:0,
    scale:1,opacity:1,light:1.07-.036*d,layer:25+offset};
}

type Publish=(index:number,reversed:boolean)=>void;
type Tray={order:number[];take:(card:number,rect:DOMRect)=>void};
export function SceneView({scene,asset,mini=false,back,home,tray,publish}:{publish?:Publish;scene:Scene;asset:Asset;mini?:boolean;back?:()=>void;home?:()=>void;tray?:Tray}){
  const [singleDeck,setDeck]=useState(shuffled);
  const deck=tray?.order??singleDeck.order;
  const loop=(i:number)=>(i%deck.length+deck.length)%deck.length;
  const [cursor,setCursor]=useState(0);
  const center=loop(cursor);
  const setCenter=(slot:number)=>setCursor(previous=>previous+dialTravel(loop(previous),loop(slot),deck.length));
  const [speed,setSpeed]=useState(0);
  const [explored,setExplored]=useState(false);
  const openingRect=useRef<DOMRect|null>(null);
  const [selected,setSelected]=useState<number|null>(null);
  const orbit=scene==='a';
  const [mixing,setMixing]=useState(false);
  const [opened,setOpened]=useState(false);
  const [fraction,setFraction]=useState(0);
  const [moving,setMoving]=useState(false);
  const [dealing,setDealing]=useState(orbit&&!mini&&!reduced());
  const wheel=useRef<HTMLDivElement>(null);
  const frame=useRef(0);
  const pointer=useRef<{id:number;x:number;base:number;step:number;moved:boolean;lastX:number;time:number;velocity:number}|null>(null);
  const range=tray?9:scene==='b'?4:orbit?6:10;
  const focusCard=()=>wheel.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus({preventScroll:true});
  function stop(){
    cancelAnimationFrame(frame.current);
    setMoving(false);
    setSpeed(0);
    setFraction(0);
    setDealing(false);
  }
  function move(to:number){
    stop();
    setExplored(true);
    setCenter(to);
    setSelected(null);
  }
  function pick(i:number,node:HTMLButtonElement){
    if(mixing||opened)return;
    stop();
    setExplored(true);
    if(tray){
      tray.take(deck[i],node.querySelector('.dp-print')!.getBoundingClientRect());
      requestAnimationFrame(focusCard);
      return;
    }
    setSelected(selected===i?null:i);
    setCenter(i);
    requestAnimationFrame(focusCard);
  }
  function shuffle(){
    if(mixing||opened)return;
    move(0);
    setExplored(false);
    setDeck(shuffled());
    setMixing(true);
  }
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
  useEffect(()=>{
    if(!mixing&&!dealing)return;
    const timer=setTimeout(()=>{
      setMixing(false);
      setDealing(false);
    },reduced()?0:dealing?816+range*29:orbit?1390:650);
    return ()=>clearTimeout(timer);
  },[mixing,dealing,orbit,range]);

  function start(e:PointerEvent<HTMLDivElement>){
    if(e.button!==0||!e.isPrimary||mixing||opened)return;
    cancelAnimationFrame(frame.current);
    setDealing(false);
    const width=e.currentTarget.querySelector('button')!.offsetWidth;
    const step=orbit?width*orbitPitch/Number(getComputedStyle(e.currentTarget).getPropertyValue('--card')):
      width*(scene==='b'?.4:.8);
    pointer.current={id:e.pointerId,x:e.clientX,base:center+fraction,step,moved:false,
      lastX:e.clientX,time:e.timeStamp,velocity:0};
  }
  function track(position:number,velocity:number){
    const nearest=Math.round(position);
    setCenter(nearest);
    setSpeed(velocity);
    setFraction(position-nearest);
  }
  function slide(e:PointerEvent<HTMLDivElement>){
    const p=pointer.current;
    if(!p||p.id!==e.pointerId)return;
    const dx=p.x-e.clientX;
    if(!p.moved&&Math.abs(dx)<6)return;
    if(!p.moved){
      p.moved=true;
      setExplored(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      setSelected(null);
      setMoving(true);
    }
    const dt=Math.max(1,e.timeStamp-p.time);
    const blend=1-Math.exp(-dt/38);
    p.velocity+=((p.lastX-e.clientX)/p.step/dt-p.velocity)*blend;
    p.time=e.timeStamp;
    p.lastX=e.clientX;
    track(p.base+dx/p.step,reduced()?0:p.velocity);
  }
  function finish(e:PointerEvent<HTMLDivElement>){
    const p=pointer.current;
    if(!p||p.id!==e.pointerId)return;
    pointer.current=null;
    const skipGlide=!orbit||reduced();
    if(!p.moved||e.type==='pointercancel'){
      stop();
      if(p.moved)requestAnimationFrame(focusCard);
      return;
    }
    const from=p.base+(p.x-p.lastX)/p.step;
    const speed=p.velocity*Math.exp(-(e.timeStamp-p.time)/65);
    const to=releaseTarget(from,speed,skipGlide);
    if(skipGlide){move(to);requestAnimationFrame(focusCard);return}
    const duration=Math.min(730,240+Math.abs(to-from)*138);
    const started=performance.now();
    function settle(now:number){
      const t=Math.max(0,Math.min(1,(now-started)/duration));
      track(glidePosition(from,to,t),3*(to-from)*(1-t)**2/duration);
      if(t<1)frame.current=requestAnimationFrame(settle);
      else{
        setMoving(false);
        frame.current=requestAnimationFrame(focusCard);
      }
    }
    frame.current=requestAnimationFrame(settle);
  }
  const Direction=orbit?PlateArrow:Arrow;
  const logo=<img src={asset('press/observatory-wide-light.svg')} alt="My Star Archive"/>;
  const read=selected===null?null:cards[deck[selected]];
  const reversed=selected!==null&&singleDeck.reversed[deck[selected]];
  const image=read?'art/'+read.id+'.webp':'';
  const source=image?(asset(image)||'./assets/'+image):'';
  useEffect(()=>{
    if(!orbit||!source)return;
    const preload=new Image();
    preload.src=source;
  },[source,orbit]);
  function reset(){
    setDeck(shuffled());
    setSelected(null);
    setOpened(false);
    setDealing(orbit&&!reduced());
    requestAnimationFrame(focusCard);
  }
  function tiltCard(e:PointerEvent<HTMLButtonElement>){
    if(!orbit||moving||mixing||opened||selected!==null||e.pointerType!=='mouse'||e.buttons||reduced())return;
    const node=e.currentTarget, box=node.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width-.5,y=(e.clientY-box.top)/box.height-.5;
    node.style.setProperty('--pitch',-11*y+'deg');
    node.style.setProperty('--yaw',13*x+'deg');
    node.style.setProperty('--shine',50+x*85+'%');
  }
  const status=!orbit&&opened&&read?read.name_ko+' · 카드 미리보기':mixing?'카드를 섞고 있어요':
    selected!==null?'다른 카드를 선택할 수 있어요.':explored&&orbit?'':'좌우로 밀어 카드를 살펴보세요.';
  const revealing=opened&&orbit;
  return <div className={'dp-stage dp-'+scene} aria-hidden={mini||undefined}>
    <div className="dp-surface" data-picked={!!read} data-open={opened} data-mix={mixing} data-deal={dealing} data-drag={moving}
      style={{'--degrees':-(cursor+fraction)*dialStep+'deg'} as CSSProperties}>
      {!tray&&<>
      {orbit&&<>
        <div className="dp-map" aria-hidden/>
        <BrassDial/>
        <span key={center} className="dp-glint" aria-hidden/>
        <div className="dp-frame" aria-hidden/>
      </>}
      {scene==='c'&&<ArchiveSky asset={asset}/>}
      <div className="dp-mast">
        {home?<button onClick={home} aria-label="별도서관 홈">{logo}</button>:logo}
        {back?<button data-previous onClick={back}><Direction/>천문관</button>:<a href="?view=observatory"><Direction/>천문관</a>}
      </div>
      <div className="dp-copy" aria-hidden={revealing}>
        <div className="dp-kicker">THE DRAW</div>
        <div className="dp-title" role="heading" aria-level={1} aria-label="오늘의 한 장.">
          <img src={asset('titles/today-of.svg')} alt="오늘의"/>
          <span><img src={asset('titles/card.svg')} alt="한 장"/><i/></span>
        </div>
      </div>
      </>}
      <div className="dp-strip" inert={revealing} aria-hidden={revealing} ref={wheel} role="group" aria-label={deck.length+'장 타로 덱'} data-drag={moving}
        onPointerDown={start} onPointerMove={slide} onPointerUp={finish} onPointerCancel={finish}
        onKeyDown={e=>{
          if(opened||mixing)return;
          if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
            e.preventDefault();
            move(center+(e.key==='ArrowLeft'?-1:1));
            requestAnimationFrame(focusCard);
          }
        }}>
        {Array.from({length:range*2+1},(_,j)=>{
          const i=loop(center+j-range), offset=j-range-fraction;
          const delta=orbit?offset+trailOffset(offset,speed):offset;
          const {x,y,tilt,turn,scale,light,layer,opacity}=tray?spreadPose(delta):pose(scene,delta);
          const picked=selected===i;
          const style={
            '--side':Math.sign(offset),'--x':x,'--y':y,'--tilt':tilt+'deg','--turn':turn+'deg','--scale':scale,
            '--fade':opacity,pointerEvents:opacity===0?'none':undefined,
            '--pile':(j%2?1:-1),'--slot':j-range,'--beat':j,
            '--brightness':light,'--order':Math.abs(j-range),'--layer':layer,
          } as CSSProperties;
          return <button key={deck[i]} className="dp-card" style={style} aria-label={number(i)+'번 카드'}
            onPointerMove={tiltCard} disabled={opened||opacity===0} tabIndex={center===i&&!opened?0:-1} aria-pressed={picked} onClick={e=>pick(i,e.currentTarget)}>
            <span className="dp-print">
              {!orbit&&opened&&picked&&read&&<span className="dp-face"><small>MY STAR ARCHIVE</small>
                <span>{read.name_ko}</span><img src={asset('press/observatory-seal.svg')} alt=""/></span>}
            </span>
          </button>;
        })}
      </div>
      {revealing&&read&&<DrawReveal reversed={reversed} card={read} image={source} start={openingRect.current} reset={reset} publish={publish?()=>publish(deck[selected!],reversed):undefined}/>}
      {orbit&&<div className="dp-navigation" inert={revealing} aria-hidden={revealing}>
        <button disabled={opened||mixing} aria-label="이전 카드" onClick={()=>move(center-1)}><Direction/></button>
        <button disabled={opened||mixing} aria-label="다음 카드" onClick={()=>move(center+1)}><Direction/></button>
      </div>}
      {!tray&&<div className="dp-tools" inert={revealing} aria-hidden={revealing}>
        {orbit&&<button className="dp-shuffle" disabled={mixing||opened} onClick={shuffle}>
          <ShuffleMark/>다시 섞기
        </button>}
        <div className="dp-count">
          {!orbit&&<button disabled={opened||mixing} aria-label="이전 카드" onClick={()=>move(center-1)}><Direction/></button>}
          <span aria-live={moving?'off':'polite'}>{number(center)} <em>/</em> 78</span>
          {!orbit&&<button disabled={opened||mixing} aria-label="다음 카드" onClick={()=>move(center+1)}><Direction/></button>}
        </div>
        <div className="dp-help" role="status">{status}</div>
        <div className="dp-action">
          {!read&&!orbit&&<button disabled={mixing} onClick={shuffle}>
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden>
              <path d="M4 9H8C15 9 17 23 24 23H29M4 23H8Q11 23 14 18M18 14Q21 9 24 9H29M24 5L29 9L24 13M24 19L29 23L24 27"/>
            </svg>다시 섞기</button>}
          {read&&<button className="constellation-action constellation-action--primary" onClick={()=>{
            if(opened){reset();return}
            openingRect.current=wheel.current?.querySelector('[aria-pressed=true] .dp-print')?.getBoundingClientRect()??null;
            setOpened(true);
          }}>{!orbit&&opened?'다시 고르기':'이 카드로 읽기'}<i/><Direction/></button>}
        </div>
      </div>}
    </div>
  </div>;
}

export function DrawEdition({asset,back,home,publish}:{publish?:Publish;asset:Asset;back:()=>void;home:()=>void}){
  useEffect(()=>{
    const title=document.title;
    document.title='오늘의 한 장 · My Star Archive';
    return ()=>{document.title=title};
  },[]);
  return <div className="dp-proof dp-edition" style={{
    '--dp-atlas':'url("'+asset('press/draw-atlas.webp')+'")',
    '--dp-grain':'url("'+asset('grain.svg')+'")',
    '--dp-back':'url("'+asset('back.jpg')+'")',
  } as CSSProperties}>
    <style>{drawStyles}</style>
    <SceneView scene="a" asset={asset} back={back} home={home} publish={publish}/>
  </div>;
}

export function DrawProof({asset}:{asset:Asset}){
  const param=new URLSearchParams(location.search).get('scene');
  const [active,setActive]=useState(scenes.find(s=>s.id===param)?.id);
  function show(scene?:Scene){
    const url=new URL(location.href);
    if(scene)url.searchParams.set('scene',scene);
    else url.searchParams.delete('scene');
    history.replaceState(null,'',url);
    setActive(scene);
  }
  useEffect(()=>{
    function shortcut(e:KeyboardEvent){
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      if(e.key==='Escape')show();
      if(['1','2','3'].includes(e.key))show(scenes[Number(e.key)-1].id);
    }
    window.addEventListener('keydown',shortcut);
    return ()=>window.removeEventListener('keydown',shortcut);
  },[]);
  const url=(file:string)=>'url("'+asset(file)+'")';
  return <div className="dp-proof" style={{'--dp-atlas':url('press/draw-atlas.webp'),'--dp-desk':url('press/desk.webp'),
    '--dp-grain':url('grain.svg'),'--dp-back':url('back.jpg')} as CSSProperties}>
    <style>{drawStyles}</style>
    {active?<SceneView key={active} scene={active} asset={asset} home={()=>location.assign(location.pathname)}/>:<div className="dp-sheet">
      <div className="dp-label"><a href={location.pathname} aria-label="별도서관 홈">MY STAR ARCHIVE</a> &nbsp; / &nbsp; THE DRAW</div>
      <div className="dp-caption">오늘의 한 장<i/> <span>카드 선택 화면 세 가지</span></div>
      <div className="dp-grid">
        {scenes.map(s=><div key={s.id} className="dp-sample">
          <div inert><SceneView scene={s.id} asset={asset} mini/></div>
          <button onClick={()=>show(s.id)}><b>{s.id.toUpperCase()}</b>{s.title}<Arrow/></button>
          <div className="dp-note">{s.note}</div>
        </div>)}
      </div>
    </div>}
    <div className="dp-switch" role="group" aria-label="시안 비교">
      <button aria-pressed={!active} onClick={()=>show()}>전체 비교</button>
      {scenes.map(s=><button key={s.id} aria-pressed={active===s.id} onClick={()=>show(s.id)} aria-label={s.id.toUpperCase()+" · "+s.title}>
        {s.id.toUpperCase()}<span>{s.name}</span></button>)}
    </div>
  </div>;
}
