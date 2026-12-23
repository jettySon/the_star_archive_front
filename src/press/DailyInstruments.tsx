import {useEffect,useRef,type CSSProperties} from 'react';
import {lunarState} from './sky';
import {issueNumber} from './daily.mjs';

export const star='M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10Z';

// Draw the masthead as one piece so its hairlines, descender and star print the same everywhere.
export function DailyMark(){
  return <svg className="day-mark" viewBox="0 0 307 88" fill="#241a12" aria-hidden="true" fillRule="evenodd">
    <g transform="translate(8 0) skewX(-7)">
      <path d="M4 24H51L53 43H51.5Q48 25.5 34 25.5H33V65Q33 68 42 68V69.5H13V68Q22 68 22 65V25.5H21Q7 25.5 5 43H3Z"/>
      <path d="M50 25L65 21V45C69 36 85 35 85 47V65Q85 68 90 68V69.5H71V68Q76 68 76 65V46Q76 39 71 41Q65 44 65 51V66Q65 68 70 68V69.5H50V68Q56 68 56 65V28L50 26Z"/>
      <path d="M99 53C99 69 112 72 118 59L119.5 60C112 79 89 71 89 55C89 34 118.5 31 118.5 53ZM99 51.3H110C110 36 99 35 99 51.3Z"/>
      <path d="M129 8H157C205 8 199 69.5 157 69.5H129V68Q137 68 137 64V13Q137 9.5 129 9.5ZM151 10V64Q151 68 157 68C178 68 180 10 158 10Z"/>
      <path d="M211 62C205 76 188 72 189 61C190 51 202 53 211 47V43C211 34 201 35 198 39C206 41 201 49 196 47C187 42 201 30 215 37Q221 39 221 48V63Q221 71 226 63L227 64Q217 78 211 62ZM211 49C205 52 199 52 199 60Q199 72 208 64Q211 61 211 56Z"/>
      <path d="M225 39L241 35V65Q241 68 246 68V69.5H225V68Q231 68 231 65V42L225 40Z"/>
      <path d="M242 12L259 8V65Q259 68 264 68V69.5H244V68Q249 68 249 65V15L242 13Z"/>
      <path d="M260 36H282V37.5Q276 37.5 278 42L285 59L292 43Q294 37.5 287 37.5V36H303V37.5Q297 37.5 294 43L281 72C270 96 237 85 217 80C194 74 174 72 163 80C170 69 196 71 220 76C247 82 270 88 278 70L265 41Q264 37.5 260 37.5Z"/>
      <path fill="#aa321c" transform="translate(236 22) scale(1.06)" d={star}/>
    </g>
  </svg>;
}

const point=(r:number,degrees:number)=>{
  const a=degrees*Math.PI/180;
  return [Math.sin(a)*r,-Math.cos(a)*r].map(n=>n.toFixed(2)).join(' ');
};
function graduations(radius:number,count:number,arc=360){
  return Array.from({length:count},(_,i)=>{
    const a=i*arc/count-arc/2;
    return 'M'+point(radius,a)+'L'+point(radius-(i%10===0?12:i%5===0?8:4),a);
  }).join('');
}
const dialTicks=graduations(208,360);
const gaugeTicks=graduations(110,100,180);
const corona=Array.from({length:180},(_,i)=>{
  const end=i%5===0?181:i%2===0?166:157;
  return 'M'+point(134,i*2-.32)+'L'+point(end,i*2)+'L'+point(134,i*2+.32)+'Z';
}).join('');
const motifs=[
  [[-252,23],[-225,-9],[-206,6],[-146,-105],[151,-148],[207,-88],[236,-121],[267,-103]],
  [[-274,-93],[-224,-114],[-190,-70],[-151,-90],[140,58],[192,34],[243,64],[260,29]],
  [[-261,-36],[-235,-112],[-201,-76],[-163,-120],[146,-98],[180,-148],[231,-129],[271,-52]]
];

// The dial starts at Aries on the right and counts ecliptic longitude counterclockwise.
export function CardDial({index,reverse}:{index:number;reverse:boolean}){
  const constellation=motifs[index%motifs.length];
  return <svg className="day-dial" aria-hidden="true" viewBox="-295 -240 590 480" fill="none" stroke="#734826">
    <defs><radialGradient id="dd-sun" cy=".25" r=".86"><stop stopColor="#ce4a25"/><stop offset="1" stopColor="#932914"/></radialGradient></defs>
    <g strokeWidth=".85">
      <circle r="210.5"/><circle r="207.5"/><circle r="193" strokeWidth="1.35"/><circle r="189"/>
      <path d={dialTicks} strokeWidth=".82"/>
      <circle r="161" strokeDasharray="1.5 3"/>
      <circle r="142" stroke="#a84320"/><circle r="134" fill="url(#dd-sun)"/>
      <path d={corona} fill="#aa4922" stroke="none"/>
      {Array.from({length:12},(_,i)=><g key={i} transform={'rotate('+i*30+')'}>
        <path d="M0 -193V-207M-2 -190H2L0 -183Z" fill="#79492a"/>
        <path d={star} fill="#86572d" transform="translate(0 -174) scale(.5)"/>
      </g>)}
      {[0,90,180,270].map(a=><g transform={'rotate('+a+') translate(0 -211)'} key={a}>
        <path d="M0 -21L5 -4 17 0 5 4 0 20 -5 4 -17 0 -5 -4Z" fill="#f8ecd2"/>
        <path d="M0 -21L5 -4 0 0 17 0 5 4 0 0 0 20 -5 4 0 0 -17 0 -5 -4 0 0Z" fill="#824727"/>
        <circle r="4" fill="#a32a16" stroke="#ffedc6"/>
      </g>)}
    </g>
    <g className="day-orbits" transform={reverse?'scale(-1 1)':undefined}>
      <ellipse rx="285" ry="83" transform="rotate(-21)" strokeWidth=".9"/>
      <ellipse rx="275" ry="106" transform="rotate(20)" strokeWidth=".8" strokeDasharray="3 5"/>
      {[-1,1].map(side=><g key={side}>
        <polyline points={constellation.slice(side===1?4:0,side===1?8:4).map(p=>p.join(',')).join(' ')} strokeWidth=".65"/>
      </g>)}
      {constellation.map(([x,y],i)=><g key={x} transform={'translate('+x+' '+y+')'}>
        <path d={star} transform={'scale('+(i===5?1.62:i===1?1.24:.61)+')'} fill="#9f311c" stroke="none"/>
        {i===5&&<path d={star} transform="rotate(45) scale(.87)" fill="#9f311c" stroke="none"/>}
      </g>)}
    </g>
  </svg>;
}

export function MoonMarker({longitude,shadow}:{longitude:number;shadow:string}){
  return <div className="day-marker" aria-hidden="true" style={{
    left:50+100*208*Math.cos(longitude*Math.PI/180)/590+'%',
    top:50-100*208*Math.sin(longitude*Math.PI/180)/480+'%',
    '--shadow':shadow
  } as CSSProperties}><i className="day-moon"/></div>;
}

export function Issue({day}:{day:string}){
  return <small className="day-issue">Nº {issueNumber(day)}</small>;
}

export function ObservatoryMoon({at}:{at:number}){
  const {light}=lunarState(new Date(at));
  return <div className="day-night-moon" aria-hidden="true">
    <svg viewBox="-150 -150 300 300" fill="none" stroke="currentColor">
      <circle r="114"/><circle r="128" strokeWidth=".6"/><circle r="143" strokeDasharray="1 5"/>
      <path d={graduations(126,180)} strokeWidth=".7"/>
      <ellipse rx="148" ry="51" transform="rotate(-23)"/>
      <path d={star} transform="translate(127 -64)" fill="currentColor"/>
    </svg>
    <i className="day-moon"/>
    <span>LUNA　·　{(light*100).toFixed(1)}%</span>
  </div>;
}

export function Instrument({planet,score,label}:{planet:string;score:number;label:string}){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const el=ref.current;
    if(!el||!window.IntersectionObserver||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){
        el.classList.add('day-sweep');
        observer.disconnect();
      }
    },{threshold:.4});
    observer.observe(el);
    return ()=>observer.disconnect();
  },[]);
  const angle=score*1.8-90;
  return <div ref={ref} className="day-meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}
    style={{'--needle':angle+'deg','--amount':score} as CSSProperties}>
    <svg viewBox="-136 -143 272 161" fill="none" stroke="#634323" aria-hidden="true">
      <path d="M-122 0A122 122 0 0 1 122 0M-119 0A119 119 0 0 1 119 0" strokeWidth=".85"/>
      <path d="M-115 0A115 115 0 0 1 115 0" stroke="#ab864c" strokeWidth="4"/>
      <path className="day-fill" d="M-115 0A115 115 0 0 1 115 0" pathLength="100" stroke="#a6301b" strokeWidth="5.3" strokeDasharray={score+' 100'}/>
      <path d={gaugeTicks} strokeWidth=".88"/>
      <path d="M-96 0A96 96 0 0 1 96 0M-93 0A93 93 0 0 1 93 0" strokeWidth=".65"/>
      <path d="M-133 0H-63L-57 -2 -51 0 -57 2 -63 0M133 0H63L57 -2 51 0 57 2 63 0" strokeWidth="1.05"/>
      {[-123,123].map(x=><g key={x} transform={'translate('+x+' 0)'}>
        <circle r="5" fill="#ead5ac"/><circle r="2.5" fill="#69462e"/>
      </g>)}
      <g className="day-pointer" transform={'rotate('+angle+')'}>
        <path d="M0 -136L7 -116L0 -93L-7 -116Z" fill="#a22e18" stroke="#fcf2df" strokeWidth="1.3"/>
        <circle cy="-116" r="2.3" stroke="none" fill="#fff2d1"/>
      </g>
      <g fill="#301e12" stroke="none" textAnchor="middle" fontFamily="Georgia,serif">
        <text y="-5" fontSize="48">{score}</text>
        <text y="12" fontSize="12" letterSpacing="2">/ 100</text>
        <text y="14" x="-108" fontSize="10">0</text><text x="108" y="14" fontSize="10">100</text>
      </g>
    </svg>
    {planet==='venus'?<svg className="day-venus" viewBox="-25 -25 50 50" aria-hidden="true">
      <defs>
        <radialGradient id="day-venus" cx=".28" cy=".25" r=".73"><stop stopColor="#fff4ca"/><stop offset=".42" stopColor="#e6c078"/><stop offset=".78" stopColor="#b27234"/><stop offset="1" stopColor="#4e2b15"/></radialGradient>
        <clipPath id="day-venus-edge"><circle r="22"/></clipPath>
      </defs>
      <circle r="22" fill="url(#day-venus)" stroke="#5b3f28"/>
      <g clipPath="url(#day-venus-edge)" fill="none" transform="rotate(-16)">
        {Array.from({length:39},(_,i)=><path key={i} transform={'translate(0 '+(i*1.22-24)+')'}
          d={'M-25 0Q-13 '+(Math.sin(i*.6)*8)+' 0 0T25 -6'} stroke={i%4?'#633713':'#fff2cd'} opacity=".6" strokeWidth={i%3?.45:1}/>)}
      </g>
    </svg>:<img alt="" className={'day-'+planet} src={window.press.asset('press/'+planet+'.webp')}/>}
  </div>;
}

// Three ridges share an edge with the sky. The hatching follows each slope.
function ridge(layer:number){
  const vertices=Array.from({length:721},(_,i)=>{
    const x=i*2;
    const y=34+layer*26+Math.sin(i/53+layer*2)*16+Math.sin(i/13+layer)*6+
      Math.cos(i/5+layer)*3+Math.sin(i*2+layer)*1.5+Math.sin(i/720*Math.PI)*22;
    return [x,Math.round(y)];
  });
  const edge='M'+vertices.map(p=>p.join(' ')).join('L')+'V150H0Z';
  const hatch=vertices.map(([x,y],i)=>{
    const slope=vertices[Math.max(0,i-7)][1]-y;
    return 'M'+x+' '+y+'l'+Math.round(slope-11)+' '+(14+i%7*3);
  }).join('');
  return {edge,hatch};
}
const ridges=[0,1,2].map(ridge);
export function Horizon(){
  return <svg className="day-ridge" viewBox="0 0 1440 150" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="day-fade" x2="0" y2="1">
      <stop offset="0" stopColor="white"/><stop offset=".5" stopColor="white"/>
      <stop offset=".98" stopColor="black"/>
    </linearGradient><mask id="day-mountains"><rect width="1440" height="150" fill="url(#day-fade)"/></mask></defs>
    <g mask="url(#day-mountains)">
      <rect width="1440" height="150" fill="#f7efde"/>
      {ridges.map(({edge,hatch},i)=><g key={i}>
        <path d={edge} fill={['#ded3bd','#aa9f84','#293234'][i]}/>
        <path d={hatch} stroke={i===2?'#eee2c2':'#3e3829'} strokeWidth=".85" opacity=".5"/>
      </g>)}
    </g>
  </svg>;
}
