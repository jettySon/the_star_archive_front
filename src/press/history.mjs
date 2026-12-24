import {birthDate,clockTime} from './reader-input.mjs';
import {intersectionPairs} from './spread-model.mjs';

const prefix='star-archive.press.reading.v1.';
const key=r=>prefix+(r.spread?.at??r.at);
const text=v=>typeof v==='string'&&!!v.trim();
const score=v=>Number.isInteger(v)&&v>=0&&v<=100;
const section=v=>text(v?.title)&&text(v.reading)&&text(v.action);

export function validReflection(kind,v){
  if(!text(v?.passage)||!text(v.connection)||!text(v.question)||!text(v.pair)||
     !Array.isArray(v.sky)||!v.sky.length||!v.sky.every(text))return false;
  if((!kind||kind===3)&&(!text(v.action)||!text(v.reason)))return false;
  if(!kind)return text(v.title)&&['work','relationships','money'].every(k=>text(v[k])&&score(v.scores?.[k]));
  if(!Array.isArray(v.details)||v.details.length!==[0,13,7,3][kind]||!v.details.every(section))return false;
  if(kind===3)return (v.outlook===undefined||text(v.outlook))&&(v.advice===undefined||text(v.advice));
  if(!text(v.letter))return false;
  if(kind===2)return text(v.intersection)&&(v.intersectionPair===undefined||intersectionPairs.has(v.intersectionPair));
  return v.details.every(d=>score(d.score))&&['work','love','people','money','rest'].every(k=>
    section(v.fields?.[k])&&score(v.fields[k].score));
}

function validRecord(r,today){
  if(!text(r?.name)||r.name.length>12||!text(r.day)||birthDate(r.day,today)!==r.day||
    typeof r.time!=='string'||clockTime(r.time)!==r.time||r.example)return false;
  if(!(r.kind===3&&r.date==='')&&(!text(r.date)||birthDate(r.date,today)!==r.date))return false;
  if(r.kind!==undefined&&![1,2,3].includes(r.kind))return false;
  const multi=r.kind===1||r.kind===2;
  if(multi!==!!r.spread||r.spread?.example)return false;
  const at=multi?r.spread?.at:r.at;
  if(!Number.isSafeInteger(at)||at<=0||at>8640000000000000)return false;
  if(multi&&(!Number.isInteger(r.year)||r.year!==r.spread.year||r.year<1900||r.year>2100))return false;
  if(r.kind===3&&(!Number.isInteger(r.phase)||r.phase<0||r.phase>7))return false;
  const picks=multi?r.spread.picks:r.kind===3?r.draw:[r.card];
  const reversed=multi?r.spread.reversed:r.kind===3?r.reversed:[r.reversed];
  const count=[1,13,7,3][r.kind??0];
  return Array.isArray(picks)&&picks.length===count&&new Set(picks).size===count&&
    picks.every(n=>Number.isInteger(n)&&n>=0&&n<78)&&Array.isArray(reversed)&&
    reversed.length===count&&reversed.every(v=>typeof v==='boolean');
}

// Only persist the draw and the completed answer. A letter's original question stays in the form.
export function saveReading(r,update=false){
  const id=key(r);
  if(update&&!localStorage.getItem(id))return;
  const {name,date,time,day,kind,card,reversed,at,year,spread,phase,draw,gpt,localOnly,ticket,version}=r;
  localStorage.setItem(id,JSON.stringify({name,date,time,day,kind,card,reversed,at,year,spread,phase,draw,gpt,localOnly,ticket,version}));
}
function keys(){
  return Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(k=>k?.startsWith(prefix));
}
export function loadHistory(today){
  const log=[];
  for(const id of keys()){
    const raw=localStorage.getItem(id);
    try{
      const r=JSON.parse(raw);
      if(!validRecord(r,today)||key(r)!==id)continue;
      if(r.localOnly!==true)delete r.localOnly;
      if(!validReflection(r.kind,r.gpt))delete r.gpt;
      if(typeof r.ticket!=='string'||!/^[-_a-zA-Z0-9]{43}$/.test(r.ticket))delete r.ticket;
      if(!Number.isSafeInteger(r.version)||r.version<0)delete r.version;
      log.push(r);
    }catch{} // One damaged record must not hide the others.
  }
  return log.sort((a,b)=>(b.spread?.at??b.at)-(a.spread?.at??a.at));
}
export function clearHistory(){
  for(const id of keys())localStorage.removeItem(id);
}
