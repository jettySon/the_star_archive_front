import {skyAt,names,birthSky} from './observatory-data.mjs';

export const roles={
  annual:['올해의 카드',...Array.from({length:12},(_,i)=>(i+1)+'월')],
  life:['전체 흐름','연애운','재물운','직업·학업운','인간관계운','건강운','별의 조언']
};
// Only the five domain cards can form a pair. The opening and advice have separate roles.
/** @type {Map<string, number[]>} */
export const intersectionPairs=new Map();
for(let i=1;i<roles.life.length-1;i++){
  for(let j=i+1;j<roles.life.length-1;j++){
    intersectionPairs.set(roles.life[i]+' × '+roles.life[j],[i,j]);
  }
}
// Earlier saved reports selected their pair from the career card's orientation.
export const intersectionSlots=(careerReversed,pair='')=>intersectionPairs.get(pair)??(careerReversed?[3,5]:[2,3]);
export function place(slots,index,card){
  if(!Number.isInteger(index)||index<0||index>=slots.length)return slots;
  if(card!==null&&(slots[index]!==null||slots.includes(card)||!Number.isInteger(card)||card<0||card>=78))return slots;
  return slots.map((c,i)=>i===index?card:c);
}
export function complete(slots,order){
  const remaining=[...new Set(order)].filter(c=>!slots.includes(c)&&Number.isInteger(c)&&c>=0&&c<78);
  return slots.map(c=>c??remaining.shift()??null);
}
export function orbitPoint(index,total,radius){
  const a=2*Math.PI*(index-1)/(total-1);
  return index===0?{x:50,y:50}:{x:50+radius*Math.sin(a),y:50-radius*Math.cos(a)};
}

/** @type {readonly ['sun','venus','jupiter','saturn','mercury','moon','mars']} */
export const planets=['sun','venus','jupiter','saturn','mercury','moon','mars'];
// Dates are samples, not forecasts of events. The clock is always KST.
export function observation(kind,index,year,at,birth='',time=''){
  const annual=kind==='annual';
  const instant=annual?new Date(Date.UTC(year,(index||1)-1,index?15:1,3)):new Date(at);
  const date=instant.toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'}).replaceAll('-','.');
  const clock=instant.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'});
  const bodyId=annual?(index?'moon':'sun'):planets[index];
  const bodies=skyAt(instant);
  const body=bodies.find(b=>b.id===bodyId);
  const natalSky=birthSky(birth,time);
  const natal=natalSky.find(b=>b.id===bodyId);
  // Keep the almanac's comparison to the natal Sun when the birth time is known.
  const separation=b=>Math.abs((b.longitude-natalSky[0].longitude+540)%360-180);
  const closest=annual&&index&&time&&natalSky.length?
    bodies.slice(2).sort((a,b)=>separation(a)-separation(b))[0]:null;
  return {
    moonAngle:annual&&index&&time&&natal?Math.abs((body.longitude-natal.longitude+540)%360-180):null,
    moon:bodyId==='moon'?{light:body.illuminated,waxing:body.waxing,phase:body.phase}:null,
    when:date+' '+clock+' KST',
    sky:names[bodyId]+' · '+body.sign+(body.phase?' · '+body.phase:''),
    alignment:closest?'탄생 태양과 황경 차이가 가장 작은 행성 · '+names[closest.id]+' ('+separation(closest).toFixed(1)+'°)':'',
    natal:natal?names[bodyId]+' · '+natal.sign+(natal.unknown?' (정오 기준)':''):'',

  };
}

// Coordinates are percentages of a 3:2 plate. Each additional star has a path back to the Sun.
export const lifeStars=[
  {x:50,y:47},{x:29,y:19},{x:9,y:49},{x:31,y:78},
  {x:70,y:75},{x:91,y:43},{x:69,y:17}
];
export const starLinks=[[0,1],[1,2],[2,3],[0,3],[3,4],[4,5],[0,5],[5,6],[6,0]];
export function spreadPosition(annual,index){
  if(annual){
    const pos=orbitPoint(index,13,33.3),caption=orbitPoint(index,13,46.8);
    return {...pos,lx:caption.x-pos.x,ly:index?caption.y-pos.y:16.7};
  }
  return {...lifeStars[index],lx:0,ly:index?10:13};
}
const suitGuide={MA:'메이저 아르카나',WA:'완드',CU:'컵',SW:'소드',PE:'펜타클'};
export function spreadSummary(ids,annual){
  const groups=Object.keys(suitGuide).map(key=>({
    key,positions:ids.flatMap((id,i)=>id.startsWith(key)?[i]:[])
  })).sort((a,b)=>b.positions.length-a.positions.length);
  const top=groups[0], name=suitGuide[top.key];
  const leaders=groups.filter(g=>g.positions.length===top.positions.length);
  const labels=annual?roles.annual:roles.life;
  if(leaders.length>1){
    const partners=leaders.slice(0,2).map(g=>g.positions.find(i=>i!==0)).sort((a,b)=>a-b);
    return {
      headline:leaders.length===2?leaders.map(g=>suitGuide[g.key]).join(' · '):'여러 주제가 만나는 자리',
      text:partners.map(i=>labels[i]).join(' · ')
    };
  }
  const edges=top.positions.filter(i=>i!==0);
  const selected=edges.length===1?[0,...edges]:[edges[0],edges.at(-1)];
  const connection=selected.map(i=>labels[i]).join(' · ');
  return {
    headline:name+' '+top.positions.length+'장',
    text:connection
  };
}
