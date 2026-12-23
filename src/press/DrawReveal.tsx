import {useLayoutEffect,useRef,type CSSProperties} from 'react';
import {drawNotes} from './draw-notes.mjs';
import symbols from '../../assets/card-symbols.json';
import {directionLabel} from './draw-deck.mjs';
import {enterReading} from './revealReading';
import {PlateArrow} from './ObservatoryMarks';

type Props={
  card:{id:string;name_ko:string};
  image:string;
  reversed:boolean;
  start:DOMRect|null;
  reset:()=>void;
  publish?:()=>void;
};

const rays=Array.from({length:180},(_,i)=>{
  const a=i*Math.PI/90;
  const r=i%15===0?316:i%3===0?327:335;
  return 'M'+r*Math.sin(a)+' '+(-r*Math.cos(a))+'L'+341*Math.sin(a)+' '+(-341*Math.cos(a));
}).join('');

function Astrolabe(){
  return <svg className="dp-rose" viewBox="-400 -400 800 800" fill="none" stroke="currentColor" aria-hidden>
    <circle r="356" strokeWidth=".6" opacity=".5"/>
    <circle r="345"/><circle r="315" strokeWidth=".75"/>
    <circle r="306" strokeDasharray="1 4"/>
    <path d={rays} strokeWidth=".86"/>
    <g strokeWidth=".7" opacity=".68">
      <ellipse rx="380" ry="153" transform="rotate(-25)"/>
      <ellipse rx="380" ry="153" transform="rotate(25)"/>
      <path d="M-390 0H390M0 -390V390"/>
    </g>
    {Array.from({length:12},(_,i)=><g key={i} transform={'rotate('+i*30+')'}>
      <circle cy="-356" r={i%3?2:5} fill="#07151a"/>
      {i%3===0&&<path d="M0 -381L3 -359L14 -356L3 -353L0 -331L-3 -353L-14 -356L-3 -359Z" fill="currentColor"/>}
    </g>)}
  </svg>;
}

export function DrawReveal({card,image,reversed,start,reset,publish}:Props){
  const entry=useRef<HTMLDivElement>(null);
  const heading=useRef<HTMLDivElement>(null);
  const note=drawNotes[card.id as keyof typeof drawNotes];
  useLayoutEffect(()=>{
    heading.current?.focus({preventScroll:true});
    const node=entry.current!;
    if(!start||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    // Start exactly where the selected back was, even if the user opens it mid-lift.
    const end=node.getBoundingClientRect();
    const dx=start.left+start.width/2-end.left-end.width/2;
    const dy=start.top+start.height/2-end.top-end.height/2;
    const animation=node.animate([
      {transform:'translate('+dx+'px,'+dy+'px) scale('+start.height/end.height+')'},
      {transform:'translateY(-1.2%) scale(1.018)',offset:.79},
      {transform:'none'}
    ],{duration:1040,easing:'cubic-bezier(.25,.66,.26,1)',fill:'backwards'});
    return ()=>animation.cancel();
  },[start]);
  return <div className="dp-reveal" role="region" aria-label="오늘의 카드 해설">
    <div className="dp-orb"><Astrolabe/></div>
    <div ref={entry} className="dp-turn" aria-hidden>
      <div className="dp-hinge">
        <div className="dp-verso"/>
        <div className="dp-recto">
          <img data-reversed={reversed} src={image} alt="" onError={e=>{e.currentTarget.hidden=true}}/>
          <span>{card.name_ko}</span>
        </div>
      </div>
    </div>
    <div className="dp-reveal-name" ref={heading} tabIndex={-1} role="heading" aria-level={1}>
      <small lang="en">{note.title}</small>
      <strong style={{'--letters':card.name_ko.length} as CSSProperties}>{card.name_ko}<i/></strong>
      <span>{directionLabel(reversed)}</span>
    </div>
    <div className="dp-reveal-text">
      <div><span>천체 모티프</span><b>{note.motif}</b></div>
      <p>{symbols[card.id as keyof typeof symbols].join(' · ')}</p>
    </div>
    {publish?<button className="dp-return constellation-action constellation-action--primary" onClick={()=>enterReading(()=>{if(entry.current)publish()})}>오늘의 운세 읽기<PlateArrow/></button>
      :<button className="dp-return" onClick={reset}><PlateArrow/>다시 고르기</button>}
  </div>;
}
