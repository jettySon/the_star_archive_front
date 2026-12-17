import {useLayoutEffect,useRef,type CSSProperties,type RefObject} from 'react';
import {directionLabel} from './draw-deck.mjs';
import {landCard,smooth} from './cover-motion.mjs';
import {nightStyles} from './nightStyles';

type Props={
  plate:RefObject<HTMLDivElement|null>;
  asset:(name:string)=>string;
  title:string[]; image:string; name:string; reversed:boolean;
  year:number; annual:boolean; read:()=>void;
};

// Draw the long and short burin strokes in alternating groups around the dealt face.
// A calendar dial for the almanac, seven joined points for Fortuna.
export function Orbit({annual}:{annual:boolean}){
  const count=annual?12:7;
  return <g fill="none" stroke="currentColor">
    <circle r="234" strokeWidth=".85" opacity=".66"/>
    <circle r="241" strokeWidth="1.2" strokeDasharray="1 4.26" opacity=".72"/>
    <circle r="248" strokeWidth=".65" opacity=".55"/>
    {Array.from({length:count},(_,i)=><g key={i} transform={'rotate('+360*i/count+')'}>
      {annual?<path d="M0 -222V-254M-6 -232V-246M6 -232V-246"/>:
        <path d="M0 -234L182.95 -145.9M0 -234L228.13 52.07" opacity=".58"/>}
      <circle cy="-234" r={annual?6:10} strokeWidth="1.25"/>
      <path d="M0 -249Q1 -235 11 -234Q1 -233 0 -219Q-1 -233 -11 -234Q-1 -235 0 -249" stroke="none" fill="currentColor"/>
    </g>)}
  </g>
}

function Rays({annual}:{annual:boolean}){
  return <svg className="night-rays" viewBox="-300 -300 600 600" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <g color="#e7bb72"><Orbit annual={annual}/></g>
    {Array.from({length:120},(_,i)=>{
      const outer=(i%5===0?270:i%2?193:224)+18*Math.sin(i*43)+10*Math.cos(i*31);
      return <path key={i} transform={'rotate('+i*3+')'} fill={i%5?'#ad753b':'#f9ce81'}
        opacity={i%5?.7:.88} d={'M-.91 -102L0 -'+outer+'L.91 -102Z'}/>;
    })}
  </svg>;
}

const clamp=(v:number)=>Math.min(1,Math.max(0,v));

// The scrolling page drives the whole transition. Both ends remain usable with
// no animation, and a reversed card never changes orientation during the handoff.
function useCardJourney(plate:Props['plate']){
  useLayoutEffect(()=>{
    const cover=plate.current!,page=cover.closest<HTMLElement>('.sp-page')!;
    const start=page.querySelector<HTMLElement>('.sp-slot[data-center=true] .sp-tile')!;
    const target=cover.querySelector<HTMLElement>('.night-seat')!;
    const flight=cover.querySelector<HTMLElement>('.night-flight')!;
    const bar=page.querySelector<HTMLElement>('.rp-bar')!;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const pointer=matchMedia('(pointer: fine)');
    const dock=page.querySelector<HTMLElement>('.rp-dock')!;
    const chapter=page.querySelector<HTMLElement>('.rp-core')!;
    let last=NaN,previousDistance=0;
    function land(scroll:number,span:number){
      const a=target.getBoundingClientRect(),b=dock.getBoundingClientRect();
      const pose=landCard(
        {x:a.left+a.width/2,y:a.top+a.height/2+scroll,width:a.width},
        {x:b.left+b.width/2,y:b.top+b.height/2+scroll-span,width:b.width},span,scroll);
      flight.style.transform='translate3d('+pose.x+'px,'+pose.y+'px,0) scale('+pose.scale+')';
      cover.style.setProperty('--lift',scroll*.83+'px');
      cover.style.setProperty('--hint',String(1-smooth(scroll/92)));
      cover.style.setProperty('--title',String(pose.title));
      cover.style.setProperty('--stars',String(pose.stars));
      cover.style.setProperty('--rise-sky',scroll*.35+'px');
      cover.style.setProperty('--landing-ink',String(pose.paper));
      chapter.style.setProperty('--landing-ink',String(pose.paper));
    }
    function update(force=false){
      // Use page-relative coordinates: the press itself moves during first paint.
      const box=cover.getBoundingClientRect(),height=box.height;
      const top=box.top-page.getBoundingClientRect().top;
      const distance=top+page.scrollTop;
      if(!distance||!height)return;
      if(last===1&&Math.abs(distance-previousDistance)>1&&Math.abs(page.scrollTop-previousDistance)<2){
        // Chrome may dispatch scroll before ResizeObserver on a viewport change.
        previousDistance=distance;
        page.scrollTop=distance;
        return;
      }
      previousDistance=distance;
      const barHeight=bar.offsetHeight;
      const span=height-barHeight;
      const t=top<=1?1:clamp(page.scrollTop/distance);
      const travel=!motion.matches&&t>0&&t<1;
      const progress=clamp(-top/span);
      const landing=!motion.matches&&progress>0&&progress<1;
      const night=String(top+height>barHeight+1);
      if(bar.dataset.night!==night)bar.dataset.night=night;
      if(!force&&last===t+progress)return;
      last=t+progress;
      bar.style.setProperty('--shade',String(smooth(progress/.3)));
      cover.style.setProperty('--wake',String(motion.matches?0:smooth(progress/.32)));
      cover.style.setProperty('--water',String(1-smooth((progress-.70)/.30)));
      bar.style.setProperty('--visibility',String(smooth((t-.68)/.32)));
      if(landing){
        land(-top,span);
      }else{
        for(const key of ['--lift','--hint','--title','--stars','--rise-sky','--landing-ink'])cover.style.removeProperty(key);
        chapter.style.removeProperty('--landing-ink');
      }
      chapter.toggleAttribute('data-landing',landing);
      cover.toggleAttribute('data-landing',landing);
      cover.toggleAttribute('data-landed',!motion.matches&&progress===1);
      if(travel){
        const a=start.getBoundingClientRect(),b=target.getBoundingClientRect();
        const ease=smooth(t);
        const x=a.left+a.width*.5-b.left-b.width*.5;
        // Interpolate resting positions, independent of how fast the page moves.
        const fromY=a.top+a.height*.5+page.scrollTop;
        const toY=b.top+b.height*.5-top;
        const y=(fromY-toY)*(1-ease)-top;
        const s=ease+(1-ease)*a.width/b.width;
        flight.style.transform='translate3d('+x*(1-ease)+'px,'+y+'px,0) scale('+s+')';
        cover.style.setProperty('--rise',-top+'px');
        cover.style.setProperty('--sky',String(clamp((t-.08)/.75)));
        page.style.setProperty('--surround',String(1-clamp((t-.02)/.49)));
      }else{
        if(!landing)flight.style.removeProperty('transform');
        cover.style.removeProperty('--rise');
        cover.style.removeProperty('--sky');
        page.style.removeProperty('--surround');
      }
      page.toggleAttribute('data-travel',travel);
      cover.style.setProperty('--appear',String(motion.matches?1:clamp((t-.35)/.65)));
    }
    function scroll(){update()}
    function reset(){center();update(true)}
    function center(){
      cover.style.removeProperty('--nx');cover.style.removeProperty('--ny');
      cover.removeAttribute('data-pointer');
    }
    function track(e:PointerEvent){
      if(!pointer.matches||motion.matches||e.pointerType!=='mouse'||last!==1)return;
      const box=cover.getBoundingClientRect();
      cover.toggleAttribute('data-pointer',true);
      cover.style.setProperty('--nx',String((e.clientX-box.left)/box.width-.5));
      cover.style.setProperty('--ny',String((e.clientY-box.top)/box.height-.5));
    }
    const resize=new ResizeObserver(reset);
    resize.observe(page);resize.observe(cover);resize.observe(dock);resize.observe(chapter);
    page.addEventListener('scroll',scroll,{passive:true});
    cover.addEventListener('pointermove',track,{passive:true});
    cover.addEventListener('pointerleave',center);
    motion.addEventListener?.('change',reset);
    update();
    return ()=>{
      page.removeEventListener('scroll',scroll);
      cover.removeEventListener('pointermove',track);
      cover.removeEventListener('pointerleave',center);
      motion.removeEventListener?.('change',reset);
      resize.disconnect();
      page.removeAttribute('data-travel');page.style.removeProperty('--surround');
    };
  },[plate]);
}

export function NightCover({plate,asset,title,image,name,reversed,year,annual,read}:Props){
  useCardJourney(plate);
  const measure=(s:string)=>s.replaceAll(' ','').length+s.split(' ').length*.28;
  const style={
    '--line':Math.max(10.4,measure(title.join(' '))),
    '--word':Math.max(6,...title.map(measure))
  } as CSSProperties;
  return <div className="night-cover" id="rp-start" tabIndex={-1} ref={plate} style={style}>
    <style>{nightStyles}</style>
    <div className="night-landscape" aria-hidden="true">
      <div className="night-atlas">
        {['west','east'].map(side=><div key={side} className={'night-'+side}><img src={asset('press/night-vault.webp')} alt=""/></div>)}
      </div>
      <img className="night-shore" src={asset('press/night-shore.webp')} alt=""/>
      <div className="night-reflection"/>
    </div>
    <div className="night-seat">
      <div className="night-flight">
        <Rays annual={annual}/>
        <div className="night-gilt">
          <img className="night-face" data-reversed={reversed} src={image} alt={name+' 카드, '+directionLabel(reversed)}/>
        </div>
      </div>
    </div>
    <div className="night-title">
      <div className="night-imprint">{annual?'The Almanac':'Fortuna'}<span>/</span>{annual?year:'VII'}<span className="night-kind">{annual?'신년운세':'종합운세'}</span></div>
      <h2><span>{title[0]}</span>{' '}<span>{title[1]}<i/></span></h2>
      <div className="night-key">{annual?'올해의 카드':'중심 카드'}<b/>{name}<b/>{directionLabel(reversed)}</div>
    </div>
    <button className="night-down" aria-label="해석 읽기" onClick={read}>
      <svg viewBox="0 0 24 64" fill="currentColor" aria-hidden="true">
        <path d="M12 0l.92 55L21 48l-9 16-9-16 8.08 7Z"/>
        <path d="M12 43l1.8 3-1.8 3-1.8-3z"/>
      </svg>
    </button>
  </div>;
}
