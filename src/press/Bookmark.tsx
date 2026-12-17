import {useLayoutEffect,useRef} from 'react';

// Optional design proofs use the same layout and input behavior.
const style=new URLSearchParams(location.search).get('binding');
const binding=style==='loan'||style==='woven'||style==='tag'?style:'ink';
const threadCount=11;

// Measure only on layout changes. The source plate's binding ends at (683, 783).
function measureTie(button:HTMLButtonElement,plate:HTMLElement){
  const {offsetWidth:w,offsetHeight:h,offsetLeft:left,offsetTop:top}=button;
  const right=getComputedStyle(button).getPropertyValue('--tie').trim()==='right';
  const coverWidth=button.parentElement!.clientWidth;
  return {
    x:plate.offsetLeft-left-plate.offsetWidth*85/1536,
    y:plate.offsetTop-top+plate.offsetHeight*271/1024,
    eye:w*(right ? .948 : .052),mid:h*.51,
    rim:coverWidth*.952-left,right,h,
    half:plate.offsetWidth*26/1536,
    limit:Math.min(42,Math.max(0,coverWidth-left-w-5))
  };
}

// Interpolate the edges of a silk strip. Its face tapers at the eyelet
// and turns almost edge-on where the ribbon twists.
function weave(tie:ReturnType<typeof measureTie>,pull:number){
  const {x,y,eye,mid,rim,right,h,half}=tie;
  const end=eye+pull;
  const bend=h*.14;
  const threads=(n:number)=>{
    const offset=bend*n;
    const root=`M${x+half*n} ${y+n*half*.12-1}`;
    if(right){
      const turn=y+h*1.17,side=rim-offset*.68;
      return `${root} C${x-h*.5+offset} ${y+h*.86} ${side-h*.22} ${y+h*.03-offset*1.55} ${side} ${turn}
        C${side+h*.24} ${turn+(mid-turn)*.49} ${side-h*.1} ${mid-offset*.5} ${end} ${mid-offset*.32}`;
    }
    return `${root} C${x-h*.78+offset} ${y*.25} ${end-h*1.1-pull*.45} ${mid+h*.5-offset*1.8} ${end} ${mid-offset*.32}`;
  };
  return Array.from({length:threadCount},(_,i)=>threads(2*i/(threadCount-1)-1));
}

export function BookmarkButton({caption,open,opening}:{caption:string;open:()=>void;opening:boolean}){
  const button=useRef<HTMLButtonElement>(null);
  const silk=useRef<SVGSVGElement>(null);
  const drag=useRef<{x:number;id:number}|null>(null);
  const cancelled=useRef(false);
  const draw=useRef((_pull:number)=>{});
  const pulled=useRef(0);

  useLayoutEffect(()=>{
    const el=button.current!;
    if(binding==='ink'){
      draw.current=distance=>el.style.setProperty('--pull',Math.min(30,distance)+'px');
      return;
    }
    const plate=el.parentElement!.querySelector<HTMLElement>('.atlas-art')!;
    const paths=silk.current!.querySelectorAll('path');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const layout=()=>{
      if(!el.offsetWidth)return;
      const tie=measureTie(el,plate);
      draw.current=pull=>{
        const distance=reduced.matches?0:Math.min(tie.limit,pull);
        pulled.current=distance;
        el.style.setProperty('--pull',distance+'px');
        weave(tie,distance).forEach((d,i)=>paths[i].setAttribute('d',d));
      };
      draw.current(0);
    };
    const observer=new ResizeObserver(layout);
    observer.observe(el.parentElement!);
    observer.observe(plate);
    observer.observe(el);
    layout();
    return ()=>observer.disconnect();
  },[]);

  // Tension the ribbon before the tag slips free, including on tap or Enter.
  useLayoutEffect(()=>{
    if(!opening){draw.current(0);return}
    const start=performance.now(),from=pulled.current;
    let frame:number;
    const tighten=(now:number)=>{
      const progress=Math.min(1,Math.max(0,(now-start)/200));
      draw.current(from+(42-from)*progress*progress);
      if(progress<1)frame=requestAnimationFrame(tighten);
    };
    frame=requestAnimationFrame(tighten);
    return ()=>cancelAnimationFrame(frame);
  },[opening]);

  function release(){
    drag.current=null;
    draw.current(0);
  }
  return <button ref={button} id="admit" data-binding={binding} className="silk-tab" type="button" disabled={opening}
    onPointerDown={e=>{
      if(!e.isPrimary||e.button!==0)return;
      drag.current={x:e.clientX,id:e.pointerId};cancelled.current=false;
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onPointerMove={e=>{
      if(drag.current?.id!==e.pointerId)return;
      const dx=e.clientX-drag.current.x;
      if(Math.abs(dx)>7)cancelled.current=true;
      draw.current(Math.max(0,Math.min(42,dx*.7)));
    }}
    onPointerUp={e=>{
      if(drag.current?.id!==e.pointerId)return;
      const dx=e.clientX-drag.current.x;
      if(Math.abs(dx)>7)cancelled.current=true;
      if(dx>=28){drag.current=null;open()}
      else release();
    }}
    onPointerCancel={e=>{if(drag.current?.id===e.pointerId){cancelled.current=true;release()}}}
    onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)release()}}
    onClick={e=>{if(!e.detail||!cancelled.current)open()}}>
    {binding==='ink'?<span className="reading-link">{caption}
      <svg aria-hidden="true" viewBox="0 0 96 28" width="96" height="28" fill="currentColor">
        <path d="M0 14L73 12.6 62 3C73 9 83 12 96 14C82 16 71 20 62 25L73 15.4Z"/>
        <path d="M7 7L20 14L7 21M15 7L28 14L15 21M68 8L82 14L68 20" stroke="currentColor" fill="none"/>
        <path d="M48 2Q49 13 60 14Q49 15 48 26Q47 15 36 14Q47 13 48 2Z"/>
      </svg>
    </span>:<>
    <svg ref={silk} className="book-tie" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="silk" x2="0" y2="1">
          <stop stopColor="#6b160d"/><stop offset=".25" stopColor="#c94429"/>
          <stop offset=".58" stopColor="#922111"/><stop offset="1" stopColor="#641208"/>
        </linearGradient>
      </defs>
      {Array.from({length:threadCount},(_,i)=>
        <path key={i} stroke={i===0||i===threadCount-1?'#7f2415':'url(#silk)'}
          strokeOpacity={i%3===0?.8:1} strokeWidth={i===0||i===threadCount-1?'.11em':'.27em'}/>)}
    </svg>
    <span className="silk-face">
      <span className="tag-stock" aria-hidden="true"/>
      <span className="tag-legend">{caption}
        <svg aria-hidden="true" viewBox="0 0 76 24" fill="currentColor">
          <path d="M0 12L58 10.8 46 2Q60 9 76 12Q60 15 46 22L58 13.2Z"/>
          <path d="M4 6L16 12 4 18M12 6L24 12 12 18" fill="none" stroke="currentColor" strokeWidth="1.5"/>
        </svg>
      </span>
    </span>
  </>}
  </button>;
}
