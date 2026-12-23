import {NatalIndex} from './NatalIndex';
import {memo,useState,type CSSProperties} from 'react';
import {alignSign} from './reader-input.mjs';

const star='M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12Z';
const signs=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];

export const signName=(index:number)=>signs[(index+9)%12];

// Centres and crop diameters in the 1448 × 1086 engraving, Aries first.
// Optical centres keep horns, scales and faces clear of neighbouring cells.
const portraits=[
  [187,182,350], [538,164,356], [906,181,352], [1266,176,351],
  [189,540,350], [546,539,354], [906,535,360], [1265,539,360],
  [181,899,360], [541,901,358], [904,901,356], [1266,901,354]
] as const;

// Reuse the dial's engraving at both sizes of the reader's portrait.
export function portraitBox(sign:number){
  const [x,y,size]=portraits[(sign+9)%12];
  return [x-size/2,y-size/2,size,size].join(' ');
}

export function ZodiacSource({asset}:{asset:(name:string)=>string}){
  return <image id="zodiac-print" href={asset('press/natal-zodiac.webp')} width="1448" height="1086"/>;
}

export function ZodiacPortrait({index}:{index:number}){
  const [x,y,diameter]=portraits[index];
  return <>
    {/* Back the crop with paper where the bull's horns meet the top edge. */}
    <circle r="41" stroke="none" fill="#ffe5ae"/>
    <use href="#zodiac-print" x={-x} y={-y} transform={`scale(${82/diameter})`}/>
  </>;
}

const Plate=memo(function Plate({asset}:{asset:(name:string)=>string}){
  return <g>
    <defs>
      <ZodiacSource asset={asset}/>
      <clipPath id="natal-cut"><circle r="41"/></clipPath>
      <clipPath id="natal-moon"><circle r="151"/></clipPath>
      <pattern id="natal-etch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path d="M1 0V3" stroke="#ddbd81" strokeWidth=".5"/>
      </pattern>
    </defs>
    <circle r="309" fill="#fbefdb" stroke="none"/>
    <circle r="267" fill="#162728" strokeWidth="3"/>
    <circle r="262" fill="url(#natal-etch)" opacity=".32" stroke="#efce92"/>
    {[154,159,163,255,259,264].map(r=><circle r={r} key={r} stroke="#eacf9e" strokeWidth={r===154?2:.9}/>)}
    <g clipPath="url(#natal-moon)">
      <image x="-151" y="-151" width="302" height="302" href={asset('press/luna-natal.webp')}/>
    </g>
    <g className="natal-zodiac">
    {signs.map((name,i)=>{
      const a=i*Math.PI/6,dx=Math.sin(a),dy=-Math.cos(a);
      return <g key={name}>
        <g transform={`translate(${209*dx} ${209*dy})`}>
          <circle r="44" stroke="#efd9a6" fill="#19140e" strokeWidth="1.35"/>
          <g className="natal-portrait" clipPath="url(#natal-cut)">
            <ZodiacPortrait index={i}/>
          </g>
        </g>
        <g transform={`rotate(${i*30+15})`} stroke="#efd9a6">
          <path d="M0 -257V-165" strokeWidth=".8"/>
          <path d={star} fill="#f6d18d" transform="translate(0 -219) scale(.75 1.4)" strokeWidth=".5"/>
          <circle cy="-187" r="2.6" fill="#f3d399"/>
        </g>
        <g transform={`rotate(${i*30})`}>
          <text y="-275" fontSize="11.8" letterSpacing="1.6" textAnchor="middle" fill="currentColor" stroke="none">{name.toUpperCase()}</text>
          <path d={star} fill="currentColor" transform="rotate(15) translate(0 -280) scale(.55)"/>
        </g>
      </g>;
    })}
    </g>
    {[270,290,293,309].map(r=><circle key={r} r={r} strokeWidth={r===290?1.4:.7}/>)}
    <g className="natal-scale">
    {Array.from({length:180},(_,i)=><path key={i} style={{animationDelay:(i*3)+'ms'}} transform={'rotate('+i*2+')'} strokeWidth={i%5?.7:1.55} d={'M0 -294v-'+(i%5?6:14)}/>)}
    </g>
  </g>;
});

export function NatalDial({index,asset,time}:{index:number|null;asset:(s:string)=>string;time:string}){
  const [hours,minutes]=time.split(':').map(Number);
  const [turn,setTurn]=useState(()=>alignSign(0,index));
  const angle=alignSign(turn,index);
  if(turn!==angle)setTurn(angle);
  return <div className="reader-dial" aria-hidden="true"
    style={{'--zodiac-turn':angle+'deg','--clock-turn':time?(hours+minutes/60)*15+'deg':'0deg'} as CSSProperties}>
    <svg viewBox="-333 -333 666 666" fill="none" stroke="currentColor">
      <g className="natal-orbit" transform="rotate(-19)" strokeWidth=".75">
        <ellipse rx="491" ry="167"/><ellipse rx="509" ry="175" strokeDasharray="1 5" strokeLinecap="round"/>
        {[-144,-139,-124,-31,12,24,142,158,169].map((a,i)=>
          <path key={a} d={star} fill={i%3?'currentColor':'#a62d0e'}
            transform={`translate(${491*Math.cos(a*Math.PI/180)} ${167*Math.sin(a*Math.PI/180)}) rotate(19) scale(${[1.55,.43,.82][i%3]})`}/>)}
      </g>
      <Plate asset={asset}/>
      <g className="natal-hour" opacity={time?1:0}>
        <g transform="translate(0 -145)">
          <circle r="12" fill="#34231a" stroke="#ffdfa2" strokeWidth="1.6"/>
          <path d={star} fill="#ffebbb" stroke="#f9c05d" strokeWidth="1.5" transform="scale(1.15)"/>
          <path d={star} fill="#fff5cb" stroke="none" transform="rotate(45) scale(.65)"/>
        </g>
      </g>
      {index!==null&&<g key={index} className="natal-selected">
        <g transform="translate(0 -209)">
          {Array.from({length:32},(_,i)=><path key={i} transform={'rotate('+11.25*i+')'}
            d={'M0 -48v-'+(i%2?2.5:4.5)} stroke="#ffe3a4" strokeWidth={i%2?1:1.55}/>)}
          <circle r="45" stroke="#492409" strokeWidth="8"/>
          <circle r="45" stroke="#efbd68" strokeWidth="6.4"/>
          <circle r="45" stroke="#9a2d15" strokeWidth="4.5"/>
          <circle className="natal-beading" r="45" stroke="#ffe2a6" strokeWidth="1.7" strokeDasharray="1.8 7.036"/>
          <circle r="41.5" stroke="#fff1c5" strokeWidth="1.35"/>
        </g>
        <path d="M-73 -284A293 293 0 0 1 73 -284" stroke="#962b16" strokeWidth="2"/>
        <NatalIndex/>
      </g>}
    </svg>
  </div>;
}
