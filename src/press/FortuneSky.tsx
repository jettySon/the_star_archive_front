const star='M0 -16L2 -3L8 -8L3 -2L14 0L3 2L8 8L2 3L0 16L-2 3L-8 8L-3 2L-14 0L-3 -2L-8 -8L-2 -3Z';
function EtchedGlobe({venus,texture}:{venus:boolean;texture:string}){
  return <g transform={venus?'rotate(-32)':'rotate(23)'}>
    <circle r="100" fill="url(#atlas-ochre)"/>
    {Array.from({length:89},(_,i)=>{
      const y=(i-44)*2.24,x=Math.sqrt(10000-y*y);
      const bow=venus?Math.sin(y*.1)*.21:.07;
      return <path key={i} d={`M${-x} ${y}q${x} ${x*bow} ${2*x} 0`} strokeWidth={.45+(1+Math.cos(i*(venus ? .35 : 2.3)))*.36}/>;
    })}
    {!venus&&<image href={texture} x="-100" y="-100" width="200" height="200" opacity=".78" style={{mixBlendMode:'multiply'}}/>}
  </g>;
}
export function FortuneSky({planet,asset}:{planet:string;asset:(path:string)=>string}){
  return <svg className="atlas-sky" viewBox="-300 -140 600 280" fill="none" stroke="currentColor">
    <defs>
      <radialGradient id="atlas-ochre" cx=".27" cy=".25" r=".76">
        <stop stopColor="#fff2d5"/><stop offset=".58" stopColor="#d4a865"/><stop offset="1" stopColor="#392211"/>
      </radialGradient>
    </defs>
    <g strokeWidth="1.6" opacity=".8">
      <path d="M-665 338Q-544 -30 -74 -26" strokeDasharray="2 7" strokeLinecap="round"/>
      <path d="M-649 299Q-474 5 -182 -6" opacity=".6"/>
      {[-495,-382,-286].map((x,i)=>
        <path key={x} d={star} fill="currentColor" transform={`translate(${x} ${[111,53,18][i]}) scale(${[1.45,.65,.92][i]})`}/>)}
    </g>
    <g transform="rotate(-12)">
      <ellipse rx="290" ry="64" strokeWidth="2"/>
      <path d={star} transform="translate(-154 -54) scale(1.2)" fill="currentColor"/>
      <path d={star} transform="translate(204 46) scale(1.7)" fill="currentColor"/>
    </g>
    {planet==='venus'&&<g className="venus-stars">
      <path d="M-244 -35L-156 -125L-93 -93L-68 -137" strokeDasharray="3 4" strokeWidth="2"/>
      {[[ -244,-35],[-156,-125],[-93,-93],[-68,-137]].map(([x,y])=>
        <path key={x} d={star} fill="currentColor" transform={`translate(${x} ${y})`}/>)}
    </g>}
    <g key={planet} className={'atlas-planet globe-'+planet}>
      {planet==='saturn'?<Saturn/>:planet==='mercury'||planet==='venus'?<EtchedGlobe venus={planet==='venus'} texture={asset('press/moon.webp')}/>:
        <image href={asset('press/'+planet+'.webp')} x="-98" y="-98"
          width="196" height="196"/>}
      {(planet==='jupiter'||planet==='moon')&&<g opacity=".62" transform={planet==='moon'?'rotate(32)':'rotate(-14)'}>
        {Array.from({length:43},(_,i)=>{
          const y=(i-21)*4.5,x=Math.sqrt(96**2-y*y);
          return <path key={i} d={`M${-x} ${y}q${x} ${x*.14} ${2*x} 0`} strokeWidth={1.4+Math.cos(.7*i)}/>;
        })}
      </g>}
    </g>
  </svg>;
}

function Saturn(){
  // The near arcs cross the globe. The far halves disappear behind it.
  const rings=(front:boolean)=>Array.from({length:19},(_,i)=>{
    const r=129+i*4.2+(i>12?9:0);
    return <path key={i} d={`M${-r} 0 A${r} ${r*.24} 0 0 ${front?0:1} ${r} 0`}
      strokeWidth={i===12||i===18?4:2} opacity={i<4?.55:1}/>;
  });
  return <g transform="rotate(-19)">
    {rings(false)}
    <circle r="102" fill="url(#atlas-ochre)" strokeWidth="3"/>
    {Array.from({length:52},(_,i)=>{
      const y=i*3.9-99,x=Math.sqrt(102**2-y*y);
      return <path key={i} d={`M${-x} ${y} q${x} ${x*.31} ${x*2} 0`} strokeWidth={1.65+Math.sin(i*.72)*1.1}/>;
    })}
    <path d="M-215 0A215 52 0 0 0 215 0H129A129 31 0 0 1 -129 0Z" fill="#f5e4c9"/>
    {rings(true)}
  </g>;
}

const marks:Record<string,number[][]>={
  moon:[[301,574],[361,582],[421,586],[492,592],[533,595]],
  mercury:[[604,425],[690,509],[623,580],[518,498],[604,425]],
  venus:[[846,407],[905,357],[996,362],[1090,397],[1168,347]],
  saturn:[[910,471],[1041,560],[1130,456]],
  jupiter:[[220,303],[350,237],[503,284],[566,370],[491,423]]
};
function PlateMarks({planet}:{planet:string}){
  const points=marks[planet];
  return <g className="plate-marks" fill="#af300e" stroke="#fff0c8" strokeWidth="1.6">
    <polyline points={points.join(' ')} fill="none" stroke="#aa3614" strokeWidth="3" strokeDasharray="5 5"/>
    {points.map(([x,y],i)=><path key={i} d={star} transform={`translate(${x} ${y}) scale(${i===points.length-1?1.85:1.06})`}/>)}
  </g>;
}

// Register the engraving to the original plate, excluding its painted backdrop.
export function FortunaBook({src,planet}:{src:string;planet?:string}){
  return <svg className="atlas-book" viewBox="0 0 1536 1024" aria-hidden="true">
    <defs>
      <clipPath id="binding"><path d="M0 0H1536V1024H718L712 788L656 782L600 794L240 882H0Z"/></clipPath>
      <clipPath id="leaf-edge">
        <path d="M154 154C452 201 604 241 690 449C746 382 986 326 1257 262Q1266 262 1281 290Q1292 289 1299 302L1501 588Q1509 601 1487 606Q1088 699 858 762Q827 815 733 789L709 788Q682 854 672 875Q647 934 585 949L516 968Q457 983 391 948Q322 910 256 944Q218 977 159 982Q123 982 115 969Q131 989 178 957Q195 943 258 934Q315 860 441 921Q506 953 549 949Q609 918 656 782Q477 815 239 876Q225 879 219 868L53 612Q44 595 62 591L85 584L100 565L96 557L113 552L106 540L132 535L121 516L213 499Z"/>
      </clipPath>
    </defs>
    <g className="book-plate">
      <image width="1536" height="1024" href={src} clipPath="url(#leaf-edge)"/>
      {planet&&<PlateMarks key={planet} planet={planet}/>}
    </g>
  </svg>;
}

// A single engraved orbit runs behind both pages of the book.
export function AtlasOrbit(){
  return <svg className="atlas-orbit" viewBox="0 0 1500 520" aria-hidden="true" fill="none" stroke="currentColor">
    <g transform="rotate(-11 750 260)">
      <ellipse cx="750" cy="260" rx="749" ry="180" strokeWidth=".8"/>
      <ellipse cx="750" cy="260" rx="765" ry="189" strokeDasharray="1 6" strokeLinecap="round"/>
      {[-159,-150,-138,-130,-42,-30,-23,-18,8,18,26,35,140,148,155,166].map((a,i)=>{
        const t=a*Math.PI/180;
        return <path key={a} d={star} stroke="none" fill={i%4?'currentColor':'#a42b13'}
          transform={`translate(${750+749*Math.cos(t)} ${260+180*Math.sin(t)}) rotate(11) scale(${[1.4,.36,.72,.26][i%4]})`}/>;
      })}
    </g>
  </svg>;
}
