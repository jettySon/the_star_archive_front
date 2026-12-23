import {memo,useId} from 'react';
import {orbitPath} from './almanac.mjs';
import {directionLabel} from './draw-deck.mjs';
import {PlateArrow} from './ObservatoryMarks';

type Month={score:number;caption:string;summary:string};
type Props={selected:number|null;select:(index:number)=>void;months:Month[];cards:{name:string;reversed:boolean}[];go:(id:string)=>void};
const each=(n:number)=>Array.from({length:n},(_,i)=>i);
const point=(i:number,r:number)=>[Math.sin(i*Math.PI/6)*r,-Math.cos(i*Math.PI/6)*r];
const star='M0-11 1-2 6-6 2-1 11 0 2 1 6 6 1 2 0 11-1 2-6 6-2 1-11 0-2-1-6-6-1-2Z';

const Instrument=memo(function Instrument(){
  return <g fill="none" stroke="currentColor" strokeWidth=".55">
    <circle r="218.5" strokeWidth=".95"/><circle r="216" stroke="#9c703d"/><circle r="208"/>
    {each(360).map(i=><path key={i} transform={'rotate('+i+')'} d={'M0-216v'+(i%15===0?8:i%5===0?5:2.6)}
      strokeWidth={i%5===0 ? .72 : .4} stroke={i%5===0?'currentColor':'#906735'}/>)}
    {each(12).map(i=><g key={i} transform={'rotate('+i*30+')'}>
      <path d="M0-33V-165" stroke="#836239" opacity=".52"/>
      <g transform="rotate(15)" stroke="#9c703d"><path d="M0-169V-208"/>
        <path d={star} transform="translate(0 -188.5) scale(.44)" fill="#9c703d"/></g>
    </g>)}
    <circle r="41.25" stroke="#baa481"/>
    <circle r="82.5" strokeDasharray="2 2" stroke="#916436" strokeWidth=".9"/>
    <circle r="123.75" stroke="#baa481"/><circle r="165"/><circle r="168" stroke="#9c703d"/>
    {each(120).map(i=><path key={i} transform={'rotate('+i*3+')'} d={'M0-165v'+(i%10?2.7:6)} stroke="#9c703d"/>)}
    {each(96).map(i=><path key={i} transform={'rotate('+i*3.75+')'} d={'M0-17V-'+(i%8===0?33:i%4===0?28:i%2===0?24:22)}
      stroke={i%4?'#9c703d':'var(--red)'} strokeWidth={i%4 ? .45 : .84}/>)}
    <circle r="18.5" stroke="#9c703d" fill="var(--sheet)"/><circle r="16" fill="var(--red)"/>
    <circle r="14" stroke="var(--sheet)"/><path d={star} fill="var(--sheet)" stroke="none"/>
    <circle r="1.6" fill="#ac7947" stroke="var(--sheet)"/>
  </g>
});

function Planet({index,peak,pattern}:{index:number;peak:boolean;pattern:string}){
  return peak?<g fill="var(--red)" stroke="var(--red)">
    {each(24).map(i=><path key={i} transform={'rotate('+i*15+')'} d={i%2?'M0-8v-2':'M0-8v-4'} strokeWidth=".7"/>)}
    <circle r="7.2"/><path d={star} transform="scale(.6)" fill="var(--sheet)" stroke="none"/>
  </g>:<g transform={'rotate('+(index%4*15-28)+')'} fill="none" stroke="currentColor">
    <circle r="7" fill="var(--sheet)"/>
    <path d="M0-7A7 7 0 0 0 0 7Q7 0 0-7" fill={'url(#'+pattern+')'} strokeWidth=".5"/>
    <path d="M-2-6.5Q-9 0-2 6.5" strokeWidth="1.3"/>
    {[1,7,11].includes(index)&&<g transform="rotate(-24)" strokeWidth=".75">
      <path d="M-6-2.4A13 3 0 1 0 6-2.4M-6-1.6A11 2 0 1 0 6-1.6"/>
    </g>}
  </g>
}

export function AlmanacOrbit({months,cards,go,selected,select}:Props){
  const scores=months.map(m=>m.score),peak=scores.indexOf(Math.max(...scores));
  const active=selected??peak;
  const m=months[active],card=cards[active+1],change=m.score-scores[active-1];
  const hatch=useId();
  const curve=orbitPath(scores);
  function step(n:number){select((active+12+n)%12)}
  return <section className="rp-block al-orbit" id="rp-orbit" tabIndex={-1}
    onKeyDown={e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      const next=(active+(e.key==='ArrowLeft'?11:1))%12;
      select(next);
      if((e.target as HTMLElement).closest('.al-dial'))e.currentTarget.querySelectorAll<HTMLButtonElement>('.al-dial button')[next].focus({preventScroll:true});
    }}>
    <div className="al-title"><div className="rp-cap">V　/　The Orbit</div>
      <h3>열두 달의 궤도<i/></h3>
      <p>월이나 행성을 눌러 그달의 흐름을 살펴보세요.</p>
    </div>
    <figure>
      <div className="al-dial" role="group" aria-label="월별 운세 100점 만점">
        <svg viewBox="-225 -225 450 450" aria-hidden="true">
          <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width="1" height="1"><path d="M0 .3H1" stroke="currentColor" strokeWidth=".68"/></pattern></defs>
          <Instrument/>
          <path d={curve} stroke="var(--sheet)" fill="none" strokeWidth="4.4"/>
          <path d={curve} stroke="var(--red)" fill="none" strokeWidth="1.85"/>
          {months.map((item,i)=>{
            const [x,y]=point(i,item.score*1.65);
            return <g key={i}>
              <path d={'M0-'+(item.score*1.65+9)+'V-161'} stroke="#a57746" strokeDasharray="1.2 2.2" transform={'rotate('+i*30+')'}/>
              <g transform={'translate('+x+' '+y+')'}>
                {i===active&&<circle className="al-halo" r="15" stroke="var(--red)" fill="none" strokeWidth=".85" strokeDasharray="1 2"/>}
                <Planet index={i} peak={item.score===scores[peak]} pattern={hatch}/>
              </g>
            </g>
          })}
        </svg>
        {months.map(({score},i)=>{
          const [x,y]=point(i,188.5),[px,py]=point(i,score*1.65);
          return <button key={i} aria-label={(i+1)+'월 '+score+'점'} aria-pressed={active===i}
            onClick={()=>select(i)} style={{left:50+x/4.5+'%',top:50+y/4.5+'%'}}>
            <span>{i+1}월</span>{score}
            <span aria-hidden="true" className="al-hit" style={{left:50+(px-x)/.54+'%',top:50+(py-y)/.54+'%'}}/>
          </button>
        })}
      </div>
      <figcaption>중심에서 멀수록 높은 점수예요. 점선은 50점을 나타내요.</figcaption>
    </figure>
    <div className="al-inspect">
      <div className="al-nav">
        <button aria-label="이전 달" onClick={()=>step(-1)}><PlateArrow/></button>
        <span>{active+1}월　<em>{m.score}</em> 점</span>
        <button aria-label="다음 달" onClick={()=>step(1)}><PlateArrow/></button>
      </div>
      <div aria-live="polite" aria-atomic="true" className="al-detail">
        <small>{card.name} · {directionLabel(card.reversed)}　/　{active===0?'한 해의 시작':!change?'지난달과 같아요':'지난달보다 '+Math.abs(change)+'점 '+(change>0?'상승':'하락')}</small>
        <h4>{m.caption}</h4><p>{m.summary}</p>
      </div>
      <div className="al-spark">
        <svg viewBox="0 0 420 64" aria-hidden="true">
          <path d="M0 34H420" stroke="var(--rule)" strokeDasharray="3 4"/>
          <polyline points={scores.map((s,i)=>(17.5+i*35)+','+(62-s*.56)).join(' ')} stroke="var(--red)" strokeWidth="1.5" fill="none"/>
          {scores.map((s,i)=><circle key={i} cx={17.5+i*35} cy={62-s*.56} r={i===active?5:3.2} fill={i===active?'var(--red)':'var(--sheet)'} stroke="var(--red)"/>)}
        </svg>
        {months.map((_,i)=><button key={i} aria-label={(i+1)+'월 선택'} aria-pressed={active===i} onClick={()=>select(i)}>{i+1}</button>)}
      </div>
      <button className="al-jump" onClick={()=>go('rp-card-'+(active+1))}>{active+1}월 해석 읽기 <PlateArrow/></button>
    </div>
  </section>;
}
