import {randomUUID} from 'node:crypto';

const activeByLedger=new WeakMap();
const modes={
 annual:{type:'NEW_YEAR_2027',count:3,scope:'annual:2027'},
 life:{type:'LIFE_OVERVIEW',count:5,scope:'life'},
};
export function scopedRoute(path){
 const match=/^(annual|life)-(open|confirm)$/.exec(path);
 return match && {...modes[match[1]],action:match[2]};
}
function reject(status,message){throw Object.assign(Error(message),{status});}
export async function scopedReading(route,body,{db,day,guest,upstream,uuid,signs,reflect}){
 const {profile}=body;
 const receipt=db.receipt(guest,profile,route.scope);
 if(receipt)return {report:receipt};
 const owner=route.scope+'/'+profile;
 if(route.action==='open'){
   const draw=await upstream('fortune-draw-sessions','POST',{fortuneType:route.type});
   if(draw.fortuneType!==route.type||!uuid.test(draw.sessionId)||draw.roles?.length!==route.count)reject(502,'INVALID_DRAW');
   db.open(draw.sessionId,guest,day,owner);return {draw};
 }
 const {draw,positions,natal}=body;
 if(!uuid.test(draw)||!Array.isArray(positions)||positions.length!==route.count||
   new Set(positions).size!==route.count||!positions.every(p=>Number.isInteger(p)&&p>=1&&p<=78)||
   !natal||!signs.has(natal.sunSign)||Object.keys(natal).some(k=>!['sunSign','moonSign'].includes(k))||
   ('moonSign' in natal&&!signs.has(natal.moonSign)))reject(400,'INVALID_SELECTION');
 if(!db.owns(draw,guest,day,owner))reject(409,'DAY_CHANGED');
 let active=activeByLedger.get(db);
 if(!active){active=new Map();activeByLedger.set(db,active);}
 const key=JSON.stringify([guest,profile,route.scope]);
 if(active.has(key))return active.get(key);
 const pending=finalize();
 active.set(key,pending);
 try{return await pending;}finally{active.delete(key);}
 async function finalize(){
   const selection=await upstream('fortune-draw-sessions/'+draw+'/selection','PUT',{positions});
   const requestId=randomUUID();
   const report=await upstream('fortune-readings','POST',{requestId,drawSessionId:draw,natal});
   if(report.fortuneType!==route.type||report.readingId!==requestId||report.cards?.length!==route.count||
     report.cards.some((v,i)=>{const s=selection.selections?.[i];return !s?.card||!v.card||v.role!==s.role||
       v.card.position!==positions[i]||v.card.position!==s.card.position||v.card.cardId!==s.card.cardId||v.card.orientation!==s.card.orientation;}))
     reject(502,'INVALID_READING');
   delete report.gptReflection;
   const reflection=await reflect?.(report);
   if(reflection)report.gptReflection=reflection;
   return {report:db.saveReceipt(guest,profile,route.scope,report)};
 }
}
