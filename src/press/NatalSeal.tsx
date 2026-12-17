// Draw the signs in calendar order so the seal never falls back to emoji fonts.
const signs=[
  'M-18 -12Q-11 -22 -8 -6L-6 12L-1 -12Q3 -23 5 -10L6 7C8 23 25 10 16 4C8 -1 3 18 -9 18',
  'M-20 -3l8 -8 8 8 8 -8 8 8 8 -8M-20 11l8 -8 8 8 8 -8 8 8 8 -8',
  'M-14 -17Q3 0 -14 17M14 -17Q-3 0 14 17M-17 0H17',
  'M0 18C0 -29 -26 -23 -15 -4M0 18C0 -29 26 -23 15 -4',
  'M-17 -17Q0 6 17 -17M0 -6a12 12 0 1 0 .1 0',
  'M-16 -17Q0 -11 16 -17M-16 17Q0 11 16 17M-8 -14V14M8 -14V14',
  'M18 -8C3 -19 -24 -11 -16 -1C-10 6 0 -5 -9 -9M-18 8C-3 19 24 11 16 1C10 -6 0 5 9 9',
  'M-8 2a7 7 0 1 0 .1 0C-26 -23 13 -24 7 -4S7 20 17 9',
  'M-19 -13Q-13 -20 -13 -8V12M-13 -8Q-5 -24 -5 -8V12M-5 -8Q4 -24 4 -8V5Q4 14 16 17M-3 17Q17 9 16 -3Q16 -11 5 -5',
  'M-18 14H18M-18 6H-7C-25 -20 25 -20 7 6H18',
  'M-20 -13Q-14 -20 -14 -8V11M-14 -8Q-6 -24 -6 -8V11M-6 -8Q3 -24 3 -8V8Q3 21 18 7M11 7H18V14',
  'M-16 16L15 -15M-2 -15H15V2M-15 -3L3 15'
];

// Keep the four compass points aligned with the cut marks on the rim.
const rim=Array.from({length:40},(_,i)=>
  <path key={i} transform={`rotate(${9*i})`} d={i%5?'M-1 -46H1V-43H-1Z':'M0 -47L2.2 -44.5L0 -42L-2.2 -44.5Z'}/>
);

export function NatalSeal({index}:{index?:number}){
  const aquarius=index===1;
  return <svg className="natal-seal" viewBox="-52 -52 104 104" aria-hidden="true" fill="currentColor">
    <g stroke="currentColor" fill="none">
      <circle r="49.5" strokeWidth="2.6"/>
      <circle r="39.5" strokeWidth="1.8"/>
    </g>
    {rim}
    {[0,90,180,270].map(a=><path key={a} transform={`rotate(${a})`} d="M0 -36L1.6 -31.6L5.5 -30L1.6 -28.4L0 -24L-1.6 -28.4L-5.5 -30L-1.6 -31.6Z"/>)}
    {index===undefined?<path d="M6 -20C-23 -18 -8 21 14 9A19 19 0 1 1 6 -20M8 -14Q9 -6 16 -5Q9 -4 8 4Q7 -4 0 -5Q7 -6 8 -14"/>:
      <path key={index} className="natal-glyph" d={signs[index]} fill="none" stroke="currentColor"
        strokeWidth={aquarius?4.4:3.8} strokeLinecap={aquarius?'butt':'round'} strokeLinejoin={aquarius?'miter':'round'}/>}
  </svg>;
}
