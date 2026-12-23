import {birthSky,skyAt,names,lunarPhases} from './observatory-data.mjs';
import {zodiac} from '../reading.mjs';

export const bodies=Object.keys(names);

// Fixed order, tenths of a degree. Do not round a position across a sign boundary.
export function longitudes(sky){
  return bodies.map(id=>{
    const body=sky.find(b=>b.id===id);
    if(!body||body.sign==='경계 미확정')return null;
    return Math.floor(((body.longitude%360+360)%360)*10);
  });
}

/** @param {string} birth @param {string} time @param {number} at @param {number} [year] */
export function readingChart(birth,time,at,year=undefined){
  if(!birth||!at)return undefined;
  const natal=longitudes(birthSky(birth,time));
  const now=longitudes(skyAt(new Date(at)));
  // Only the natal chart may omit bodies. The reading and the lunar dial need a full draw chart.
  if(!now.every(value=>value!==null))return undefined;
  return year?{natal,now,year}:{natal,now};
}

export function validChart(chart,annual){
  if(!chart||Object.keys(chart).sort().join()!==(annual?'natal,now,year':'natal,now'))return false;
  if(annual&&(!Number.isInteger(chart.year)||chart.year<1900||chart.year>2100))return false;
  const angle=n=>Number.isInteger(n)&&n>=0&&n<3600;
  const vector=v=>Array.isArray(v)&&v.length===bodies.length;
  return vector(chart.now)&&chart.now.every(angle)&&vector(chart.natal)&&
    chart.natal.every((n,i)=>angle(n)||(i<=1&&n===null&&chart.natal[1]===null));
}

export function chartPhase(v){
  return lunarPhases[Math.round(((v[1]-v[0]+3600)%3600)/450)%8];
}
export function position(v,i){
  return v[i]==null?'':names[bodies[i]]+' · '+zodiac[Math.floor(v[i]/300)];
}
export function chartLines(chart){
  const list=v=>bodies.map((_,i)=>position(v,i)).filter(Boolean).join('　/　');
  return [
    '태어난 하늘　'+list(chart.natal),
    '뽑은 순간　'+list(chart.now)+'　/　'+chartPhase(chart.now),
    ...(chart.natal[1]===null?['출생 시각을 몰라 한국 정오 기준으로 계산하고 출생 달은 제외했어요.'+(chart.natal[0]===null?' 이날은 태양의 별자리도 바뀌어 제외했어요.':'')]:[]),
  ];
}
