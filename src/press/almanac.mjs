const domains=[
  {id:'work',label:'일·학업운',suit:'WA',keys:['MA01','MA04','MA05','MA07','MA20','PE03','PE08','SW01']},
  {id:'love',label:'연애운',suit:'CU',keys:['MA06','MA14','MA17','CU01','CU02','CUKN']},
  {id:'people',label:'대인운',suit:'CU',keys:['MA03','MA11','MA19','CU03','CU06','PE03','PE06']},
  {id:'money',label:'재물운',suit:'PE',keys:['MA10','MA11','PE01','PE04','PE07','PE09','PE10']},
  {id:'rest',label:'생활 리듬',suit:'SW',keys:['MA08','MA09','MA12','MA14','MA18','SW04','WA10']}
];
export const annualDomains=domains.map(({id,label})=>({id,label}));

// Domain order stays fixed even when the result page ranks fields by score.
/** @param {{id:string}[]} cards */
export function annualPairs(cards){
  return domains.map(({keys,suit})=>{
    const affinity=i=>keys.includes(cards[i].id)?3:cards[i].id.startsWith(suit)?2:1;
    return cards.slice(1).map((_,i)=>i+1).sort((a,b)=>affinity(b)-affinity(a)).slice(0,2).sort((a,b)=>a-b);
  });
}

// Interpolate in polar coordinates, keeping extrema at the month markers.
export function orbitPath(scores){
  const slope=i=>{
    if(i===0)return scores[1]-scores[0];
    if(i===11)return scores[11]-scores[10];
    const a=scores[i]-scores[i-1],b=scores[i+1]-scores[i];
    return a*b<=0?0:2*a*b/(a+b);
  };
  return Array.from({length:11*24+1},(_,k)=>{
    const i=Math.min(10,Math.floor(k/24)),t=k/24-i,u=1-t,angle=k*Math.PI/144;
    const r=1.65*(u*u*(1+2*t)*scores[i]+t*t*(1+2*u)*scores[i+1]+u*u*t*slope(i)-u*t*t*slope(i+1));
    return (k?'L':'M')+(r*Math.sin(angle)).toFixed(2)+' '+(-r*Math.cos(angle)).toFixed(2);
  }).join('');
}
