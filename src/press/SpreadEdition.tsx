import {useState,useRef,useLayoutEffect,useEffect,useMemo,type CSSProperties} from 'react';
import cards from '../../assets/cards.json';
import {OracleReveal,oracleStyles} from './OracleReveal';
import {SceneView,ShuffleMark} from './DrawProof';
import {PlateArrow,BodyIcon} from './ObservatoryMarks';
import {drawStyles} from './drawStyles';
import {CalendarPlate,StarPlate,PacketSun,MonthMoon} from './SpreadPlate';
import {capturePacket,unfold} from './SpreadSequence';
import {packetPosition} from './spread-motion.mjs';
import {spreadStyles} from './spreadStyles';

import {directionLabel,shuffleDeck,shuffleRemaining,dealtDirections} from './draw-deck.mjs';
import {roles,planets,spreadPosition,complete,place,observation} from './spread-model.mjs';

import {enterReading} from './revealReading';
import {ReadingReport,goToReading} from './ReadingReport';
import {readingChart} from './reading-chart.mjs';


type Kind=keyof typeof roles;
export type SpreadRecord={picks:number[];reversed?:boolean[];year:number;at:number;example?:boolean;birth?:string;time?:string;reader?:string};
type Props={
  asset:(path:string)=>string;back:()=>void;home:()=>void;
} & ({
  kind:Kind;year:number;currentYear:number;usedYears:number[];birth:string;time:string;
  reader?:string;preview?:boolean;saved?:SpreadRecord;save:(record:SpreadRecord)=>boolean;
} | {
  kind:'oracle'; labels:string[];backLabel:string;readLetter:(picks:number[],directions:boolean[],at:number)=>void;
});
const two=(n:number)=>String(n).padStart(2,'0');
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
// Match the actual picked back, lift it clear of the adjacent cards and land on its print marks.
function fly(tile:HTMLElement,from:DOMRect,delay:number,fast:boolean){
  const b=tile.getBoundingClientRect();
  const x=from.left+from.width/2-b.left-b.width/2,y=from.top+from.height/2-b.top-b.height/2;
  const sx=from.width/b.width,sy=from.height/b.height;
  const side=Math.sign(x)||1;
  const pose=(dx:number,dy:number,w:number,h:number,r:number,pitch:number)=>
    'translate('+dx+'px,'+dy+'px) rotate('+r+'deg) rotateX('+pitch+'deg) scale('+w+','+h+')';
  return tile.animate([
    {transform:pose(x,y,sx,sy,0,0),easing:'ease-out'},
    {transform:pose(x*.98,y-from.height*.23,sx*1.04,sy*1.04,side*4,12),offset:.23,easing:'ease-in-out'},
    {transform:pose(x*.42+side*from.width*.33,y*.32-from.height*.15,sx*.45+.55,sy*.45+.55,-side*6,-5),offset:.58,easing:'ease-out'},
    {transform:pose(0,-3,1.04,1.04,0,-2),offset:.86},
    {transform:'none'}
  ],{duration:fast?485:690,delay,fill:'backwards'});
}

export function SpreadEdition(props:Props){
  const {asset,kind,home,back}=props;
  const {year:recommended=0,currentYear=0,usedYears=[],birth='',time='',saved,reader,preview}=kind==='oracle'?{}:props;
  const annual=kind==='annual',oracle=kind==='oracle',labels=oracle?props.labels:roles[kind],count=labels.length;
  const [year,setYear]=useState(saved?.year??recommended);
  const [deck,setDeck]=useState(()=>shuffleDeck(cards.length));
  const [slots,setSlots]=useState<(number|null)[]>(()=>saved?.picks??Array(count).fill(null));
  const [active,setActive]=useState(0);
  const [at,setAt]=useState(saved?.at??0);
  const [serial,setSerial]=useState(0);
  const [ready,setReady]=useState(!!saved);
  const [playing,setPlaying]=useState(false);
  const packet=useRef<HTMLDivElement>(null);
  const sourceCards=useRef<ReturnType<typeof capturePacket>>([]);
  const skip=useRef<HTMLButtonElement>(null);
  const page=useRef<HTMLElement>(null);
  const startInReport=useRef(!!saved||preview);
  const hand=useRef<HTMLDivElement>(null);
  const ring=useRef<HTMLDivElement>(null);
  const flights=useRef<{slot:number;from:DOMRect}[]>([]);
  const lastPick=useRef(-Infinity);
  const action=useRef<HTMLButtonElement>(null);
  const first=useRef<HTMLButtonElement>(null);
  const arranged=at!==0,open=arranged&&!playing, next=slots.indexOf(null), full=next<0;
  const reversed=dealtDirections(slots,deck,saved?.at===at?saved:undefined);
  const available=deck.order.filter(id=>!slots.includes(id));
  const filled=count-slots.filter(id=>id===null).length;
  const picked=slots.flatMap((id,i)=>id===null?[]:[i]);
  const title=oracle?'고민 상담':annual?'신년 운세':'종합 운세';
  const plate=(n:number)=>asset('art/'+cards[n].id+'.webp')||'./assets/art/'+cards[n].id+'.webp';
  const profileDate=saved?.at===at?saved.birth??'':birth;
  const profileTime=saved?.at===at?saved.time??'':time;
  const chart=useMemo(()=>oracle?undefined:readingChart(profileDate,profileTime,at,annual?year:undefined),
    [profileDate,profileTime,at,annual,year,oracle]);
  const readings=useMemo(()=>arranged&&!oracle?labels.map((_,i)=>observation(kind,i,year,at,profileDate,profileTime)):[],
    [arranged,kind,labels,year,at,profileDate,profileTime,oracle]);
  const central=cards[slots[0]??0];
  useEffect(()=>{
    const previous=document.title;
    document.title=title+' · My Star Archive';
    return ()=>{document.title=previous};
  },[title]);
  useLayoutEffect(()=>{
    const queue=flights.current;
    flights.current=[];
    if(!queue.length)return;
    if(reduced()){if(full)setReady(true);return}
    const now=performance.now(),fast=now-lastPick.current<540||queue.length>1;
    lastPick.current=now;
    const elements=packet.current!.querySelectorAll<HTMLElement>('.sp-slip');
    queue.forEach(({slot,from},i)=>{
      const el=packet.current!.querySelector<HTMLElement>('[data-slot="'+slot+'"]')!,tile=el.querySelector<HTMLElement>('.sp-tile')!;
      el.dataset.flying='true';
      const flight=fly(tile,from,i*68,fast);
      flight.onfinish=()=>{
        if(!tile.isConnected)return;
        delete el.dataset.flying;
        el.querySelector('.sp-flare')?.animate([{opacity:0,scale:.75},{opacity:.94,scale:1},{opacity:0,scale:1.3}],{duration:450});
      };
    });
    if(full){
      let obsolete=false;
      const pending=Array.from(elements).flatMap(el=>el.querySelector('.sp-tile')?.getAnimations()??[]);
      Promise.allSettled(pending.map(a=>a.finished)).then(()=>{if(!obsolete)setReady(true)});
      return ()=>{obsolete=true};
    }
  },[slots,full]);
  useLayoutEffect(()=>{
    if(!playing)return;
    skip.current?.focus({preventScroll:true});
    const finish=()=>setPlaying(false);
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener('change',finish);
    const cancel=unfold(ring.current!,sourceCards.current,()=>{
      if(preview||!chart||document.body.dataset.gpt!=='enabled'){finish();return}
      enterReading(()=>{if(ring.current)finish()});
    });
    return ()=>{motion.removeEventListener('change',finish);cancel()};
  },[playing]);
  useLayoutEffect(()=>{
    if(open&&startInReport.current){
      startInReport.current=false;
      goToReading('rp-start',true);
    }else if(open)first.current?.focus({preventScroll:true});
    else if(ready&&!playing)action.current?.focus({preventScroll:true});
  },[ready,open,playing]);
  function take(id:number,from:DOMRect){
    if(full||open)return;
    flights.current=[{slot:next,from}];
    setSlots(place(slots,next,id));
  }
  function fill(){
    if(full||open)return;
    const source=hand.current!.querySelector<HTMLElement>('.dp-card[tabindex="0"] .dp-print')!;
    const from=source.getBoundingClientRect();
    flights.current=slots.flatMap((id,slot)=>id===null?[{slot,from}]:[]);
    setSlots(complete(slots,deck.order));
  }
  function choose(i:number){
    if(open){setActive(i);goToReading('rp-card-'+i);return}
    if(arranged||slots[i]===null)return;
    setReady(false);
    // Return a released card to the bottom so that a replacement is different.
    setDeck(previous=>({...previous,order:[...previous.order.filter(id=>id!==slots[i]),slots[i]!]}));
    setSlots(place(slots,i,null));
    requestAnimationFrame(()=>hand.current?.querySelector<HTMLButtonElement>('.dp-card[tabindex="0"]')?.focus({preventScroll:true}));
  }
  function turn(){
    if(!full||!ready||arranged)return;
    const instant=Date.now();
    if(!oracle&&!props.save({picks:slots as number[],reversed,year,at:instant}))return;
    if(!reduced()){
      sourceCards.current=capturePacket(packet.current!);
      if(!oracle)setPlaying(true);
    }
    setActive(0);setAt(instant);
    if(!oracle)startInReport.current=true;
  }
  function reset(){
    if(page.current)page.current.scrollTop=0;
    setSlots(Array(count).fill(null));setActive(0);setAt(0);setReady(false);
    setDeck(shuffleDeck(cards.length));setSerial(s=>s+1);
  }
  const intro=oracle?['send','letter']:annual?['cycle','orbit']:['compose','constellation'];
  return <main ref={page} className="dp-proof dp-edition sp-page" data-kind={kind} data-committed={arranged&&!oracle} data-open={open} data-full={full} data-expanded={ready} data-playing={playing}
    aria-label={title+' 카드 배열'} style={{
      '--dp-atlas':'url("'+asset('press/draw-atlas.webp')+'")','--dp-grain':'url("'+asset('grain.svg')+'")',
      '--dp-back':'url("'+asset('back.jpg')+'")'
    } as CSSProperties} onKeyDown={e=>{
      if(playing&&e.key==='Escape'){setPlaying(false);return}
      if(!open||!ring.current?.contains(e.target as Node)||e.altKey||e.metaKey||e.ctrlKey||e.target instanceof HTMLSelectElement)return;
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();
        const d=e.key==='ArrowRight'?1:-1;
        const target=(active+d+count)%count;
        setActive(target);
        ring.current?.querySelectorAll('button')[target].focus({preventScroll:true});
      }
    }}>
    <style>{drawStyles+spreadStyles+(oracle?oracleStyles:'')}</style>
    <div className="sp-leaf">
      <div className="sp-mast">
        <button aria-label="별도서관 홈" onClick={home}><img src={asset('press/observatory-wide-light.svg')} alt="My Star Archive"/></button>
        <div>{title}{annual&&(arranged?<span>{year}년</span>:<select value={year} aria-label="운세 연도" onChange={e=>setYear(Number(e.target.value))}>
          {[currentYear,currentYear+1].map(y=><option key={y} value={y} disabled={usedYears.includes(y)}>{y}년{usedYears.includes(y)?' · 열람함':''}</option>)}</select>)}</div>
        <button data-previous onClick={arranged&&!oracle?window.press.backFromReading:back}><PlateArrow/>{oracle?props.backLabel:arranged?'뒤로':'천문관'}</button>
      </div>
      {oracle&&arranged?<OracleReveal labels={labels} picks={slots as number[]} reversed={reversed} plate={plate}
        source={sourceCards.current} read={()=>enterReading(()=>{
          if(page.current)props.readLetter(slots as number[],reversed,at);
        })}/>:<>
      {!arranged?<div className="sp-packet" ref={packet} role="group" aria-label="고른 카드" data-empty={!filled}>
        <PacketSun/>
        {picked.map((i,n)=>{
          const {lane,drop,angle}=packetPosition(n,filled);
          return <button className="sp-slip" key={i} data-slot={i} aria-label={labels[i]+(oracle?' 카드 취소':' 선택 취소')}
            style={{'--lane':lane,'--drop':drop,'--angle':angle+'deg'} as CSSProperties} onClick={()=>choose(i)}>
            <span className="sp-tile"><span className="sp-back"/></span><span className="sp-flare"/>
            <span className="sp-tag">{labels[i]}</span>
          </button>;
        })}
        <div className="sp-tally" aria-hidden>
          {slots.map((id,i)=><i key={i} data-drawn={id!==null} data-next={next===i}/>)}
        </div>
      </div>:<div className="sp-wheel" ref={ring} role="group" inert={playing} aria-hidden={playing} aria-label={annual?'올해와 열두 달':'총운과 여섯 분야'}>
        {annual?<CalendarPlate active={open?active:0}/>:<StarPlate slots={slots}/>}
        {labels.map((label,i)=>{
          const {x,y,lx,ly}=spreadPosition(annual,i);
          const moon=readings[i]?.moon;
          const id=slots[i]!,focus=open&&active===i;
          return <button key={i} className="sp-slot" ref={i===0?first:undefined} data-center={i===0} data-current={focus}
            onFocus={()=>{if(open)setActive(i)}} aria-label={label+' · '+cards[id].name_ko+' · '+directionLabel(reversed[i])} aria-pressed={focus} onClick={()=>choose(i)}
            style={{'--x':x+'%','--y':y+'%','--lx':lx,'--ly':ly,'--n':i} as CSSProperties}>
            {playing&&<span className="sp-seat" aria-hidden>{annual&&moon?<MonthMoon light={moon.light!} waxing={!!moon.waxing}/>:<BodyIcon id={planets[i]}/>}</span>}
            <span className="sp-tile"><span className="sp-hinge">
              <span className="sp-back"/><img data-reversed={reversed[i]} className="sp-face" src={i===0?plate(id):asset('deck/thumb-'+cards[id].id+'.webp')||plate(id)} alt=""/>
            </span></span>
            <span className="sp-flare" aria-hidden/><span className="sp-label">{i===3&&!annual?'직업·학업':i===4&&!annual?'인간관계':label}</span>
          </button>;
        })}
      </div>}
      <div className="sp-heading">
        <div className="dp-kicker" lang="en">{oracle?'THE ORACLE':annual?'THE ALMANAC':'FORTUNA'}</div>
        <h1 className="dp-title" aria-label={oracle?'별에게 띄운 편지':annual?'열두 달의 궤도':'나를 이루는 별들'}>
          <img src={asset('titles/'+intro[0]+'.svg')} alt=""/><span><img src={asset('titles/'+intro[1]+'.svg')} alt=""/><i/></span>
        </h1>
        {arranged&&<div className="sp-core" aria-hidden={playing}><small>{labels[0]} · {directionLabel(reversed[0])}</small><strong>{central.name_ko}</strong></div>}
      </div>
      {!arranged?<div className="sp-progress" role="status">
        <span><b>{two(filled)}</b> / {two(count)}</span>
        <strong>{full?'선택 완료':annual&&next>0?labels[next]+' 카드':labels[next]}</strong>
        <p>{full?'바꾸고 싶은 카드는 펼치기 전에 눌러 주세요.':!filled?(oracle?'질문을 떠올리며 세 장을 골라 주세요.':annual?'한 해를 대표할 첫 카드를 골라 주세요.':'전체 흐름을 보여 줄 첫 카드를 골라 주세요.'):'위에 모은 카드를 누르면 선택이 풀려요.'}</p>
      </div>:open&&<div className="sp-synthesis">
        <small>{annual?'한 해의 흐름':'일곱 장의 흐름'}</small>
        <strong>{central.name_ko} · {directionLabel(reversed[0])}</strong>
      </div>}
      <div className="sp-hand" ref={hand} inert={full} aria-hidden={full}>
        {!arranged&&<SceneView key={serial} asset={asset} scene="a" tray={{order:available,take}}/>}
      </div>
      {!ready&&<div className="sp-controls" inert={full}>
        <button onClick={()=>{setDeck(shuffleRemaining(deck,slots));setSerial(s=>s+1)}}><ShuffleMark/>다시 섞기</button>
        <span>좌우로 밀어 한 장씩 고르세요</span>
        <button onClick={fill}>{filled?'남은 카드':'한 번에'} 뽑기<PlateArrow/></button>
      </div>}
      {playing&&<div className="sp-controls sp-cinema">
        <span role="status">{annual?'열두 달의 궤도를 펼치는 중':'일곱 별을 잇는 중'}</span>
        <button ref={skip} onClick={()=>setPlaying(false)}>건너뛰기<PlateArrow/></button>
      </div>}
      {ready&&!playing&&<div className="sp-controls sp-finish">
        {open&&!preview?<button onClick={home}>홈으로</button>:
          <button onClick={reset}><ShuffleMark/>{open?'다시 고르기':'처음부터'}</button>}
        <button ref={action} className="constellation-action constellation-action--primary" onClick={open?()=>goToReading('rp-start'):turn}>
          {oracle?'세 장 펼치기':open?'리포트 읽기':'별자리 펼치기'}<i/><PlateArrow/>
        </button>
        {open&&<button onClick={()=>window.print()}>인쇄 · PDF</button>}
      </div>}
      </>}
    </div>
    {/* Start the one confirmed reading while the spread unfolds. */}
    {arranged&&!oracle&&<ReadingReport key={at} unfolding={playing} home={home} at={at} chart={chart} example={saved?.example&&saved.at===at} preview={preview} kind={kind} reader={saved?.at===at?saved.reader:reader} asset={asset} year={year}
      ordered={slots.map(id=>cards[id!])} reversed={reversed} readings={readings}
      images={slots.map(id=>plate(id!))} onReturn={index=>{
        setActive(index);
        ring.current?.querySelectorAll('button')[index]?.focus({preventScroll:true});
        page.current?.scrollTo({top:0,behavior:reduced()?'instant':'smooth'});
      }}/>}
  </main>;
}
