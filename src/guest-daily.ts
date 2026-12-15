import type {Chart,FortuneReport} from './view-model';
const signs='ARIES TAURUS GEMINI CANCER LEO VIRGO LIBRA SCORPIO SAGITTARIUS CAPRICORN AQUARIUS PISCES'.split(' ');
class ExpiredDraw extends Error {}
async function post(path:string,body:object,signal:AbortSignal){
  const response=await fetch('./guest/daily/'+path,{method:'POST',credentials:'same-origin',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const value=await response.json();
  if(!response.ok && value.code==='DRAW_EXPIRED')throw new ExpiredDraw();
  if(!response.ok)throw Error(value.code==='OTHER_PROFILE'?'오늘은 다른 프로필로 이미 카드를 열었어요. 그 프로필에서 다시 볼 수 있어요.':
    value.code==='DAY_CHANGED'?'한국 날짜가 바뀌었어요. 처음으로 돌아가 주세요.':'오늘의 기록을 열 수 없어요. 잠시 뒤 다시 시도해 주세요.');
  return value;
}
export async function guestSession(signal:AbortSignal){
  const start=()=>post('session',{},signal);
  return navigator.locks ? await navigator.locks.request('star-guest-start',{signal},start) : await start();
}
export async function openDaily(chart:Chart,signal:AbortSignal){
  const session=await guestSession(signal);
  if(!chart.profileId){
    const bytes=new TextEncoder().encode(JSON.stringify([session.scopeSalt,chart.manualProfileFields]));
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    const hex=Array.from(digest.slice(0,16),byte=>byte.toString(16).padStart(2,'0')).join('');
    chart.profileId=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
  }
  return post(chart.mode==='daily'?'open':chart.mode+'-open',{profile:chart.profileId},signal);
}
export async function confirmDaily(profile:string,chart:Chart,draw:string,position:number,signal:AbortSignal):Promise<FortuneReport>{
  const {report}=await post('confirm',{profile,draw,position,natal:{sunSign:signs[chart.natalSun.index],...(chart.natalMoon?{moonLongitudeDeg:chart.natalMoon.longitude}:{})}},signal);
  if(report?.fortuneType!=='DAILY'||report?.cards?.length!==1)throw Error('오늘의 카드 기록을 확인하지 못했어요.');
  return report;
}

async function confirmOnce(chart:Chart,draw:string,positions:number[],signal:AbortSignal):Promise<FortuneReport>{
  if(chart.mode==='daily')return confirmDaily(chart.profileId,chart,draw,positions[0],signal);
  const {report}=await post(chart.mode+'-confirm',{profile:chart.profileId,draw,positions,natal:{
    sunSign:signs[chart.natalSun.index],...(chart.natalMoon?{moonSign:signs[chart.natalMoon.index]}:{})
  }},signal);
  return report;
}

export async function confirmScoped(chart:Chart,draw:string,positions:number[],signal:AbortSignal):Promise<FortuneReport>{
  try{return await confirmOnce(chart,draw,positions,signal);}
  catch(error){
    if(!(error instanceof ExpiredDraw)||signal.aborted)throw error;
    const replacement=await openDaily(chart,signal);
    return replacement.report??await confirmOnce(chart,replacement.draw.sessionId,positions,signal);
  }
}
