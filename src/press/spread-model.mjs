import {skyAt,names,birthSky} from './observatory-data.mjs';

export const roles={
  annual:['올해의 카드',...Array.from({length:12},(_,i)=>(i+1)+'월')],
  life:['전체 흐름','연애운','재물운','직업·학업운','인간관계운','건강운','별의 조언']
};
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
const questions=[
  '요즘 가장 많은 시간을 쓰는 일에 이 카드를 대입해 보세요.',
  '마음을 표현하고 싶은 상대를 떠올려 보세요.',
  '지금 쓰고 있는 돈과 남겨 두고 싶은 돈을 함께 살펴보세요.',
  '일이나 공부에서 다음으로 끝내고 싶은 일을 떠올려 보세요.',
  '최근 누군가와 나눈 대화 한 장면을 돌아보세요.',
  '최근의 수면과 휴식 습관을 돌아보세요.',
  '앞의 여섯 분야 중 마음에 남은 한 곳에 이 조언을 적용해 보세요.'
];
const phases=['시작하고 싶은 일','이어 갈 작은 습관','결정이 필요한 일','마무리 전 점검할 일','함께 나눌 성과','다른 사람에게 돌려줄 것','덜어낼 약속','쉬어 갈 시간'];
// Dates are samples, not forecasts of events. The clock is always KST.
export function observation(kind,index,year,at,birth='',time=''){
  const annual=kind==='annual';
  const instant=annual?new Date(Date.UTC(year,(index||1)-1,index?15:1,3)):new Date(at);
  const date=instant.toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'}).replaceAll('-','.');
  const clock=instant.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'});
  const bodyId=annual?(index?'moon':'sun'):planets[index];
  const bodies=skyAt(instant);
  const body=bodies.find(b=>b.id===bodyId);
  const sun=bodies[0];
  const natalSky=birthSky(birth,time);
  const natal=natalSky.find(b=>b.id===bodyId);
  // Keep the almanac's comparison to the natal Sun when the birth time is known.
  const separation=b=>Math.abs((b.longitude-natalSky[0].longitude+540)%360-180);
  const closest=annual&&index&&time&&natalSky.length?
    bodies.slice(2).sort((a,b)=>separation(a)-separation(b))[0]:null;
  const phase=Math.round(((body.longitude-sun.longitude+360)%360)/45)%8;
  return {
    moon:bodyId==='moon'?{light:body.illuminated,waxing:body.waxing,phase:body.phase}:null,
    when:date+' '+clock+' KST',
    sky:names[bodyId]+' · '+body.sign+(body.phase?' · '+body.phase:''),
    alignment:closest?'탄생 태양과 황경 차이가 가장 작은 행성 · '+names[closest.id]+' ('+separation(closest).toFixed(1)+'°)':'',
    natal:natal?names[bodyId]+' · '+natal.sign+(natal.unknown?' (정오 기준)':''):'',
    prompt:annual?(index?index+'월에는 '+phases[phase]+'에 초점을 맞춰 보세요.':'한 해 동안 지키고 싶은 기준을 한 가지 떠올려 보세요.'):questions[index]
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
const suitGuide={
  MA:['메이저 아르카나','작은 결정을 내릴 때도 오래 지키고 싶은 기준을 먼저 정해 보세요.'],
  WA:['완드','시작하고 싶은 일 가운데 이번 주에 직접 해 볼 수 있는 것을 고르세요.'],
  CU:['컵','마음에 남은 대화를 떠올려 보세요. 미처 표현하지 못한 감정이 실마리가 될 수 있어요.'],
  SW:['소드','확인한 사실과 아직 짐작에 머무는 생각을 구분해 보세요.'],
  PE:['펜타클','시간과 비용을 가늠해 오래 이어 갈 수 있는 방법을 찾아보세요.']
};
export function spreadSummary(ids,annual){
  const groups=Object.keys(suitGuide).map(key=>({
    key,positions:ids.flatMap((id,i)=>id.startsWith(key)?[i]:[])
  })).sort((a,b)=>b.positions.length-a.positions.length);
  const top=groups[0], [name,advice]=suitGuide[top.key];
  const leaders=groups.filter(g=>g.positions.length===top.positions.length);
  const labels=annual?roles.annual:roles.life;
  if(leaders.length>1){
    const partners=leaders.slice(0,2).map(g=>g.positions.find(i=>i!==0)).sort((a,b)=>a-b);
    return {
      headline:leaders.length===2?leaders.map(g=>suitGuide[g.key][0]).join(' · '):'여러 주제가 만나는 자리',
      text:partners.map(i=>labels[i]).join(' · ')+' 카드를 함께 읽어 보세요. '+(annual?'앞선 달에 내린 결정이 뒤에 어떤 변화로 이어질까요?':'한 분야에서 바꾼 습관이 다른 분야에도 도움이 될까요?')
    };
  }
  const edges=top.positions.filter(i=>i!==0);
  const selected=edges.length===1?[0,...edges]:[edges[0],edges.at(-1)];
  const connection=selected.map(i=>labels[i]).join(' · ');
  return {
    headline:name+' '+top.positions.length+'장',
    text:connection+' 카드를 함께 읽어 보세요. '+advice
  };
}
