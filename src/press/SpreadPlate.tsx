import {memo} from 'react';
import {lifeStars,starLinks} from './spread-model.mjs';

// Zodiac at mid-month, starting with Capricorn in January. Paths avoid platform emoji fonts.
const glyphs=[
  'M-13 -8Q-9 -13 -8 -7L-5 6Q-3 -16 3 -10Q6 -8 4 2C16 -9 15 11 6 8C1 6 5 -2 5 -2Q4 10 -4 12',
  'M-13 -1L-6 -7L-5 -1L2 -7L3 -1L10 -7M-13 8L-6 2L-5 8L2 2L3 8L10 2',
  'M-10 -11Q1 0 -10 11M10 -11Q-1 0 10 11M-12 0H12',
  'M-10 0C-18 -13 -1 -17 0 -2V12V-2C1 -17 18 -13 10 0',
  'M-13 -11C-7 -11 -10 -3 0 -3S7 -11 13 -11M0 -3A7 7 0 1 1 0 11A7 7 0 1 1 0 -3',
  'M-11 -11Q0 -7 11 -11M-11 11Q0 7 11 11M-5 -9V9M5 -9V9',
  'M12 -7C-1 -14 -16 -8 -10 -1C-5 4 2 -5 -6 -7M-12 7C1 14 16 8 10 1C5 -4 -2 5 6 7',
  'M-5 2a4 4 0 1 1 -8 0a4 4 0 1 1 8 0C-4 -19 12 -13 7 0S9 12 13 6',
  'M-14 -9Q-11 -12 -10 -6V6M-10 -5Q-5 -15 -4 -6V6M-4 -5Q1 -15 2 -6V3Q3 11 12 10M2 1Q10 -10 11 -3Q12 5 -2 11',
  'M-12 9H12M-12 4H-4A7 7 0 1 1 4 4H12',
  'M-14 -9Q-11 -12 -10 -6V6M-10 -5Q-5 -15 -4 -6V6M-4 -5Q1 -15 2 -6V4Q2 11 13 6L8 5M13 6L10 11',
  'M-10 11L10 -10M1 -10H10V-1M-9 -2L3 10'
];
const star='M0 -17Q1 -2 12 0Q1 2 0 17Q-1 2 -12 0Q-1 -2 0 -17Z';
function ticks(radius:number,n:number){
  return Array.from({length:n},(_,i)=>{
    const a=2*i*Math.PI/n, r=radius-(i%15===0?22:i%5===0?14:7);
    return 'M'+r*Math.sin(a)+' '+(-r*Math.cos(a))+'L'+radius*Math.sin(a)+' '+(-radius*Math.cos(a));
  }).join('');
}
const outer=ticks(421,360),inner=ticks(166,144);
export const CalendarPlate=memo(function CalendarPlate({active}:{active:number}){
  return <svg className="sp-dial" viewBox="-500 -500 1000 1000" fill="none" stroke="currentColor" aria-hidden>
    <g className="sp-rulings" opacity=".76" strokeWidth="1.4">
      <circle r="479" strokeWidth=".8" strokeDasharray="2 5"/>
      <circle r="439"/><circle r="431" strokeWidth="3"/><circle r="399"/>
      <circle r="333" strokeDasharray="2 7"/><circle r="244"/><circle r="234"/>
      <circle r="178"/><circle r="170"/><path d={outer}/><path d={inner} opacity=".68"/>
    </g>
    <circle className="sp-thread" r="399" pathLength="1" transform="rotate(-90)" strokeDasharray="1"
      opacity="0" stroke="#ffe5a4" strokeWidth="3"/>
    {glyphs.map((glyph,i)=><g key={i} transform={'rotate('+i*30+')'}>
      <path d="M0 -473L62 -467 M0 -473L-62 -467" opacity=".36"/>
      <path d="M-86 -321A332.3 332.3 0 0 1 86 -321" strokeWidth="3" stroke={['#94b8c1','#b99672','#d88456','#b78477'][Math.floor(((i+1)%12)/3)]} opacity=".64"/>
      <g transform="rotate(15)">
        <path d="M0 -465V-178" opacity=".42" strokeWidth="1.4"/>
        <path d={star} transform="translate(0 -431)" fill="currentColor"/>
        <circle cy="-240" r="5" fill="#112025" strokeWidth="1.5"/>
      </g>
      <path d={glyph} transform={'translate(0 -206) rotate('+(-30*i)+') scale(1.23)'} strokeWidth="2.35" opacity=".95"/>
    </g>)}
    {active>0&&<g key={active} transform={'rotate('+(active-1)*30+')'} className="sp-ray">
      <path d="M-112 -416A431 431 0 0 1 112 -416" stroke="#fff1be" strokeWidth="5"/>
      <path d="M0 -427L-7 -404L0 -410L7 -404Z" fill="#ffe3a2"/>
      <circle cy="-206" r="27" stroke="#ffdca5" strokeWidth="2"/>
    </g>}
  </svg>;
});
export function StarPlate({slots}:{slots:(number|null)[]}){
  return <svg className="sp-dial" viewBox="0 0 1500 1000" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden>
    <g transform="translate(750 472)" opacity=".46">
      <circle r="211"/><circle r="222" strokeDasharray="2 6" strokeWidth="3"/>
      <path d={inner} strokeWidth="2"/>
      {[-24,24].map(angle=><g key={angle} transform={'rotate('+angle+')'}>
        <ellipse rx="678" ry="272"/><ellipse rx="669" ry="264" strokeDasharray="3 6"/>
        <ellipse rx="605" ry="200" strokeWidth=".65"/>
      </g>)}
    </g>
    {starLinks.map(([a,b])=>{
      const x=lifeStars[a].x*15,y=lifeStars[a].y*10,dx=lifeStars[b].x*15-x,dy=lifeStars[b].y*10-y;
      const on=slots[a]!==null&&slots[b]!==null;
      return <g key={a+'-'+b}>
        <path d={'M'+x+' '+y+'l'+dx+' '+dy} strokeDasharray="3 8" strokeWidth="2" opacity=".72"/>
        {on&&<path className="sp-link" pathLength="1" d={'M'+x+' '+y+'l'+dx+' '+dy} strokeWidth="2.4" stroke="#ffdaa2"/>}
        <path d={star} transform={'translate('+(x+dx*.53)+' '+(y+dy*.53)+') scale('+(on?1.25:.72)+')'} fill="currentColor"/>
      </g>;
    })}
    {lifeStars.map(({x,y},i)=><g transform={'translate('+x*15+' '+y*10+')'} key={i}>
      <circle r={i?138:207} strokeWidth="1.7" opacity=".58"/><circle r={i?145:217} strokeDasharray="2 8" strokeWidth="2"/>
    </g>)}
  </svg>;
}

// Fine alternating rays and a copper corona mark the collection point before the chart appears.
const rays=Array.from({length:240},(_,i)=>{
  const angle=Math.PI*2*i/240,x=Math.cos(angle),y=Math.sin(angle);
  const length=(i%12===0?156:i%4===0?125:i%2===0?99:78)+Math.sin(31*i)*7;
  const inner=50+Math.cos(i*1.3)*3;
  return 'M'+inner*x+' '+inner*y+'L'+length*x+' '+length*y;
}).join('');
export const PacketSun=memo(function PacketSun(){
  return <svg className="sp-sun" viewBox="-280 -170 560 340" aria-hidden fill="none" stroke="currentColor">
    <path d={rays} strokeWidth=".85"/>
    <path d="M-251 0H-59M59 0H251M-186 -4H-108M108 -4H186" opacity=".56"/>
    {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
      <path d={star} transform="translate(192 0) scale(.63)" fill="currentColor"/>
      <path d={star} transform="translate(252 0) scale(.25)" fill="currentColor"/>
      <circle cx="219" r="2"/>
    </g>)}
    <circle r="54" strokeDasharray="1 4" strokeWidth="2"/>
    <circle r="47" strokeWidth="2" fill="#ad351e"/>
    <circle cx="-5" cy="-3" r="43" fill="#07121a" stroke="#ffdd99"/>
    <path d={star} transform="translate(-4 -3) scale(1.13)" fill="currentColor"/>
  </svg>;
});

// The illuminated limb faces right while waxing. The inner arc reverses at half moon.
export function MonthMoon({light,waxing}:{light:number;waxing:boolean}){
  const radius=20*(1-2*light);
  return <svg viewBox="-24 -24 48 48" aria-hidden>
    <circle r="22.7" fill="none" stroke="currentColor" strokeDasharray="1 3" opacity=".8"/>
    <circle r="20" fill="#0a1519" stroke="currentColor" strokeWidth="1.25"/>
    <path transform={waxing?undefined:'scale(-1 1)'} fill="currentColor"
      d={'M0 -20A20 20 0 0 1 0 20A'+Math.abs(radius)+' 20 0 0 '+(radius<0?1:0)+' 0 -20Z'}/>
  </svg>;
}
