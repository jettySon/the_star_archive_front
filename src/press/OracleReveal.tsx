import {useLayoutEffect,useRef,useState} from 'react';
import cards from '../../assets/cards.json';
import {directionLabel} from './draw-deck.mjs';

import {PlateArrow} from './ObservatoryMarks';
import type {capturePacket} from './SpreadSequence';

type Props={
  labels:string[];picks:number[];reversed:boolean[];plate:(index:number)=>string;
  source:ReturnType<typeof capturePacket>;read:()=>void;
};

// Deal in reading order, starting from the actual positions of the three picked backs.
export function OracleReveal({labels,picks,reversed,plate,source,read}:Props){
  const row=useRef<HTMLDivElement>(null);
  const action=useRef<HTMLButtonElement>(null);
  const [playing,setPlaying]=useState(!!source.length);
  const [active,select]=useState(0);
  const current=cards[picks[active]];

  useLayoutEffect(()=>{
    if(!playing){
      action.current?.focus({preventScroll:true});
      return;
    }
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const finish=()=>setPlaying(false);
    if(motion.matches){finish();return}
    const animations:Animation[]=[];
    const tiles=Array.from(row.current!.querySelectorAll<HTMLElement>('.sp-tile'));
    const bounds=tiles.map(tile=>tile.getBoundingClientRect());
    tiles.forEach((tile,i)=>{
      const b=bounds[i],from=source[i];
      const dx=from.x-b.x-b.width/2,dy=from.y-b.y-b.height/2;
      const ease='cubic-bezier(.22,.75,.19,1)';
      animations.push(tile.animate([
        {transform:'translate('+dx+'px,'+dy+'px) rotate('+from.angle+'deg) scale('+from.width/b.width+')'},
        {transform:'translate('+dx*.36+'px,'+(dy*.42-b.height*.12)+'px) rotate('+((1-i)*8)+'deg)',offset:.55},
        {transform:'none'}
      ],{duration:730,delay:i*100,fill:'both',easing:ease}));
      animations.push(tile.querySelector('.sp-hinge')!.animate([
        {transform:'rotateY(0deg)'},{transform:'rotateY(88deg) scale(1.09)'},{transform:'rotateY(180deg)'}
      ],{duration:650,delay:830+i*280,fill:'both',easing:'cubic-bezier(.4,.08,.16,1)'}));
    });
    let live=true;
    animations.at(-1)!.finished.then(()=>{if(live)finish()},()=>{});
    motion.addEventListener('change',finish);
    action.current?.focus({preventScroll:true});
    return ()=>{live=false;motion.removeEventListener('change',finish);animations.forEach(a=>a.cancel())};
  },[playing,source]);
  return <section className="or-reveal" data-playing={playing} onKeyDown={e=>{
    if(playing&&e.key==='Escape')setPlaying(false);
  }}>
    <h1 lang="en">THE ORACLE</h1>
    <div className="or-row" ref={row} inert={playing} aria-hidden={playing} onKeyDown={e=>{
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
      e.preventDefault();
      const next=(active+(e.key==='ArrowLeft'?2:1))%3;
      row.current!.querySelectorAll('button')[next].focus({preventScroll:true});
    }}>
      <svg className="or-path" viewBox="-500 -240 1000 480" fill="none" stroke="currentColor" aria-hidden>
        <ellipse rx="482" ry="160" transform="rotate(-8)"/>
        <ellipse rx="482" ry="160" transform="rotate(8)" strokeDasharray="2 5"/>
        <circle r="199"/><circle r="192" strokeWidth="7" strokeDasharray="1 5"/>
        <path d="M-493 0H493" strokeDasharray="1 5"/>
        {[-1,1].map(k=><path key={k} transform={'translate('+k*163+' 0)'} d="M0 -19Q1 -2 12 0Q1 2 0 19Q-1 2 -12 0Q-1 -2 0 -19Z" fill="currentColor"/>)}
      </svg>
      {picks.map((id,i)=><button key={id} aria-label={labels[i]+' · '+cards[id].name_ko+' · '+directionLabel(reversed[i])}
        aria-pressed={active===i} onFocus={()=>select(i)} onClick={()=>select(i)}>
        <span className="or-label"><i>{['I','II','III'][i]}</i>{labels[i]}</span>
        <span className="sp-tile"><span className="sp-hinge"><span className="sp-back"/>
          <img className="sp-face" data-reversed={reversed[i]} src={plate(id)} alt={cards[id].name_ko+' · '+directionLabel(reversed[i])}/>
        </span></span>
      </button>)}
    </div>
    <div className="or-note" aria-live="polite">{!playing&&<>
      <span>{labels[active]}　/　{directionLabel(reversed[active])}</span>
      <strong>{current.name_ko}</strong>
    </>}</div>
    <div className="sp-controls sp-finish">
      <button ref={action} className="constellation-action constellation-action--primary" onClick={playing?()=>setPlaying(false):read}>
        {playing?'건너뛰기':'답장 읽기'}<i/><PlateArrow/>
      </button>
    </div>
  </section>;
}

export const oracleStyles=String.raw`
.sp-page[data-kind=oracle] .sp-packet{--pitch:min(8.1cqw,12cqh)}
.sp-page[data-kind=oracle][data-expanded=true] .sp-packet{--pitch:min(11cqw,18cqh)}
.sp-page[data-kind=oracle] .sp-heading .dp-title{font-size:min(3.95cqw,7cqh)}
.sp-page[data-kind=oracle][data-expanded=true] .sp-heading .dp-title{font-size:min(3.25cqw,6cqh)}
.sp-page[data-kind=oracle] .sp-slip{pointer-events:auto}
.sp-page[data-kind=oracle] .sp-slip[data-flying=true]{pointer-events:none}
.or-reveal{text-align:center;--width:min(72cqw,118cqh)}
.or-reveal h1{position:absolute;top:12.5%;margin:0;width:100%;font:normal clamp(14px,1.4cqw,24px) var(--en);letter-spacing:.27em;color:var(--gold)}
.or-row{width:var(--width);position:absolute;left:50%;top:47%;translate:-50% -50%;display:flex;justify-content:space-around;align-items:center}
.or-path{position:absolute;width:109%;top:50%;left:50%;translate:-50% -50%;color:#e0b77188;pointer-events:none;mask-image:linear-gradient(transparent 14%,black 20%)}
.or-row button{position:relative;width:22.5%;aspect-ratio:2/3;touch-action:manipulation}
.or-row .sp-tile{perspective:900px}
.or-label{position:absolute;bottom:calc(100% + 1.1em);left:50%;translate:-50%;white-space:nowrap;color:#ffeece;letter-spacing:.015em;text-shadow:0 1px 5px black}
.or-label i{font:italic 1.15em var(--en);color:var(--gold);margin-right:.6em}
.or-reveal[data-playing=false] button[aria-pressed=true] .sp-tile{scale:1.045;filter:drop-shadow(0 0 12px #ffcb754d)}
.or-row button[aria-pressed=false]:hover .sp-tile{filter:brightness(1.13)}
.or-reveal[data-playing=false] button[aria-pressed=true] .sp-hinge{outline:1px solid #fcd38f;outline-offset:5px;border-radius:4%}
.or-note{position:absolute;top:74%;width:100%;color:var(--gold)}
.or-note strong{display:flex;align-items:center;gap:.6em;justify-content:center;color:var(--paper);font-size:1.42em;margin-top:.2em}
.or-note i{width:.23em;height:.23em;rotate:45deg;background:#d54a29}
.sp-page[data-kind=oracle] .or-reveal .sp-finish button{font-size:1.16em}
.sp-page[data-kind=oracle] .or-reveal .sp-finish button svg{width:3em;rotate:none}
@media(max-aspect-ratio:6/5),(max-width:760px){
  .sp-page[data-kind=oracle] .sp-packet{--pitch:min(18cqw,13cqh)}
  .sp-page[data-kind=oracle][data-expanded=true] .sp-packet{--pitch:min(24cqw,18cqh)}
  .sp-page[data-kind=oracle] .sp-heading .dp-title,.sp-page[data-kind=oracle][data-expanded=true] .sp-heading .dp-title{font-size:min(7.2vw,4.25cqh)}
  .or-reveal h1{top:14%}
  .or-row{top:46%}
  .or-reveal{--width:min(91cqw,87cqh)}
  .or-row button{width:28%}
  .or-path{width:106%}
  .or-reveal[data-playing=false] button[aria-pressed=true] .sp-hinge{outline-offset:3px}
  .or-label{font-size:clamp(11px,3.28vw,17px);letter-spacing:-.05em}
  .or-label i{display:block;margin:0 0 .34em}
  .or-note{top:71%;font-size:.95em}
  .or-note strong{font-size:clamp(15px,4.6vw,23px)}
  .sp-page[data-kind=oracle] .sp-tag{top:-29%}
  .sp-page[data-kind=oracle] .sp-progress{top:59%}
  .sp-page[data-kind=oracle][data-expanded=true] .sp-progress{top:71%}
  .sp-page[data-kind=oracle] .or-reveal .sp-finish{display:grid;bottom:6%}
  .sp-page[data-kind=oracle] .or-reveal .sp-finish button{position:static;translate:none}
}
@media(max-height:660px) and (max-aspect-ratio:6/5){
  .sp-page[data-kind=oracle] .sp-progress{gap:0 .45em;top:58.6%}
  .sp-page[data-kind=oracle][data-expanded=true] .sp-progress{top:70%}
  .sp-page[data-kind=oracle] .sp-hand .dp-a .dp-surface{--card:11}
  .sp-page[data-kind=oracle][data-open=true] .sp-leaf{min-height:560px}
  .or-reveal{--width:min(90cqw,72cqh)}
}
@media(prefers-reduced-motion:reduce){.sp-page[data-kind=oracle] *{animation:none!important;transition:none!important}}
`;
