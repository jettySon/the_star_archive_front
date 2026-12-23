import {reviewedDaily,singlePositionFallback} from './reviewed-daily.mjs';
import {concernReading} from './concern-reading.mjs';
import {scopedRoute,scopedReading} from './scoped-readings.mjs';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {dailyLedger,koreanDay} from './guest-daily-ledger.mjs';

const uuid=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const signs=new Set('ARIES TAURUS GEMINI CANCER LEO VIRGO LIBRA SCORPIO SAGITTARIUS CAPRICORN AQUARIUS PISCES'.split(' '));
const hash=x=>createHash('sha256').update(x).digest('hex');
function problem(status,code){return Object.assign(new Error(code),{status});}

export function createGuestDaily(apiOrigin,{ledger,clock=()=>new Date(),basic,compose,reflect,metrics,deadlineMs=15000}={}){
  function storage(){
    if(!ledger){
      const dir=join(homedir(),'.local','share','the-star-archive');
      mkdirSync(dir,{recursive:true,mode:0o700});
      ledger=dailyLedger(join(dir,'guest-daily.sqlite'));
    }
    return ledger;
  }
  async function upstream(path,method,body){
    const res=await fetch(new URL('/api/v1/'+path,apiOrigin),{method,redirect:'error',signal:AbortSignal.timeout(20000),
      headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!res.ok){
      if(res.status===404 && (await res.json().catch(()=>null))?.code==='DRAW_SESSION_NOT_FOUND')throw problem(409,'DRAW_EXPIRED');
      throw problem(503,'API_UNAVAILABLE');
    }
    return res.json();
  }
  async function finalize(db,row){
    let current=db.find(row.guest,row.day);
    const now=Date.now();
    db.abandonExpired(row.request,now);
    if(db.beginProse(row.request,now+deadlineMs)){
      let prose=null;
      const signal=AbortSignal.timeout(deadlineMs);
      const started=performance.now();
      try{
        if(reflect){
          prose=await reflect(JSON.parse(current.basic));
        }else if(compose){
          const timeout=new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error()),{once:true}));
          const value=await Promise.race([compose(JSON.parse(current.basic),signal),timeout]);
          if(!signal.aborted && Array.isArray(value)&&value.every(p=>typeof p==='string'))prose=value;
        }
      }catch{}
      if(compose || reflect)metrics?.composition(Boolean(prose),performance.now()-started);
      db.finish(row.request,prose);
    }
    for(;;){
      current=db.find(row.guest,row.day);
      if(!current)throw problem(409,'DAY_CHANGED');
      if(current.state==='done')break;
      db.abandonExpired(row.request,Date.now());
      await delay(80);
    }
    const report=JSON.parse(current.basic);
    const prose=JSON.parse(current.prose ?? 'null');
    if(Array.isArray(prose))report.finalDailyParagraphs=prose;
    else if(prose)report.gptReflection=prose;
    return {report};
  }
  return async(req,res)=>{
    const type=({'/guest/daily/confirm':'daily','/guest/daily/annual-confirm':'annual',
      '/guest/daily/life-confirm':'life','/guest/daily/concern-confirm':'concern'})[req.url];
    const send=(status,value)=>{
      if(type&&req.method==='POST')metrics?.confirmation(type,status);
      if(status===409&&value.code==='OTHER_PROFILE')metrics?.profileLimit();
      return res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(value));
    };
    try{
      const secure=process.env.NODE_ENV==='production'||!!req.socket.encrypted;
      const origin=secure?process.env.STAR_PUBLIC_ORIGIN:('http://'+req.headers.host);
      if(!origin||(!secure&&!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host??'')))throw problem(403,'ORIGIN_REQUIRED');
      if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')throw problem(403,'ORIGIN_REQUIRED');
      const chunks=[];let bytes=0;
      for await(const x of req){bytes+=x.length;if(bytes>1024)throw problem(413,'TOO_LARGE');chunks.push(x);}
      let body;try{body=JSON.parse(Buffer.concat(chunks));}catch{throw problem(400,'INVALID');}
      const endpoint=req.url.slice('/guest/daily/'.length);
      const scoped=scopedRoute(endpoint);
      const concernAction=endpoint==='concern-open'?'open':endpoint==='concern-confirm'?'confirm':null;
      const keys=concernAction?(concernAction==='open'?[]:['draw','positions','category']):scoped?(scoped.action==='open'?['profile']:['profile','draw','positions','natal']):{session:[],open:['profile'],confirm:['profile','draw','position','natal']}[endpoint];
      if(!keys||!body||Object.keys(body).sort().join()!==[...keys].sort().join())throw problem(400,'INVALID');
      const at=clock(),day=koreanDay(at),db=storage();
      const cookieName=secure?'__Host-star_guest':'star_guest';
      const supplied=(req.headers.cookie??'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
      let token=supplied;
      let guest=supplied&&/^[a-f0-9]{64}$/.test(supplied)?hash(supplied):null;
      if(endpoint==='session'){
        db.expire(day);
        if(!guest||!db.known(guest)){
          token=randomBytes(32).toString('hex');guest=hash(token);

        }
        res.setHeader('Set-Cookie',cookieName+'='+token+'; Path=/; Max-Age=34560000; HttpOnly; SameSite=Strict'+(secure?'; Secure':''));
        db.guest(guest,day);return send(200,{scopeSalt:hash('manual-profile:'+token)});
      }
      if(!guest||!db.known(guest))throw problem(401,'SESSION_REQUIRED');
      if(concernAction)return send(200,concernReading(concernAction,body,{db,guest,day}));
      if(!uuid.test(body.profile))throw problem(400,'INVALID_PROFILE');
      if(scoped)return send(200,await scopedReading(scoped,body,{db,day,guest,upstream,uuid,signs,reflect}));
      let row=db.find(guest,day);
      if(row && row.profile!==body.profile)throw problem(409,'OTHER_PROFILE');
      if(row?.basic)return send(200,await finalize(db,row));
      if(endpoint==='open'){
        const draw=await upstream('fortune-draw-sessions','POST',{fortuneType:'DAILY'});
        if(draw.fortuneType!=='DAILY'||!uuid.test(draw.sessionId))throw problem(502,'INVALID_DRAW');
        db.open(draw.sessionId,guest,day,body.profile);return send(200,{draw});
      }
      const natal=body.natal;
      if(!uuid.test(body.draw)||!Number.isInteger(body.position)||body.position<1||body.position>78||!natal||
        !signs.has(natal.sunSign)||Object.keys(natal).some(k=>!['sunSign','moonLongitudeDeg'].includes(k))||
        ('moonLongitudeDeg' in natal&&!(Number.isFinite(natal.moonLongitudeDeg)&&natal.moonLongitudeDeg>=0&&natal.moonLongitudeDeg<360)))throw problem(400,'INVALID_SELECTION');
      if(!db.owns(body.draw,guest,day,body.profile))throw problem(409,'DAY_CHANGED');
      const selected=await upstream('fortune-draw-sessions/'+body.draw+'/selection','PUT',{positions:[body.position]});
      const requestId=randomUUID();
      const report=await upstream('fortune-readings','POST',{requestId,drawSessionId:body.draw,at:at.toISOString(),natal});
      const expected=selected.selections?.[0]?.card,card=report.cards?.[0]?.card;
      if(!expected||!card||report.readingId!==requestId||report.fortuneType!=='DAILY'||report.cards.length!==1||
        card.position!==body.position||card.cardId!==expected.cardId||card.orientation!==expected.orientation)throw problem(502,'INVALID_READING');
      delete report.localDailyTicket;
      delete report.gptReflection;
      delete report.finalDailyParagraphs;
      const base=reviewedDaily(report)??basic?.(report)??singlePositionFallback(report);
      if(Array.isArray(base)&&base.every(p=>typeof p==='string'))report.finalDailyParagraphs=base;
      row=db.claim(guest,day,body.profile,body.draw,body.position,at,report);
      if(row.profile!==body.profile)throw problem(409,'OTHER_PROFILE');
      return send(200,await finalize(db,row));
    }catch(e){return send(e.status??503,{code:e.status?e.message:'DAILY_UNAVAILABLE'});}
  };
}
