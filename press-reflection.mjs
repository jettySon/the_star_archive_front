import {createHash} from 'node:crypto';
import {readingScope,letterLimit} from './src/press/allowance.mjs';
import {validReflection} from './src/press/history.mjs';
import deck from './assets/cards.json' with {type:'json'};
import {annualDomains,annualPairs} from './src/press/almanac.mjs';
import {roles} from './src/press/spread-model.mjs';
import {validChart,chartPhase} from './src/press/reading-chart.mjs';
import {questionPolicy} from './src/question-policy.mjs';
import {koreanDay} from './guest-daily-ledger.mjs';

export const readingPaused=Symbol('reading paused');
const pauseMs=15*60_000;

export const pressRoles = new Map([
  ['ORACLE',['지금의 상황','놓치고 있는 점','생각해 볼 선택']],
  ['DAILY', ['TODAY']], ['ALMANAC', roles.annual], ['FORTUNA', roles.life],
]);
const ids = new Set(deck.map(c=>c.id));

function valid(body) {
  const labels = pressRoles.get(body?.spread);
  if (!labels || !validChart(body.chart,body.spread==='ALMANAC')) return false;
  const pairs = body.pairs;
  const keys=['cards','chart','spread'];
  if (body.spread==='ORACLE') {
    if (typeof body.question!=='string' || body.question.trim().length<2 ||
        questionPolicy(body.question)!=='ok') return false;
    keys.push('question');
  }
  if (pairs!==undefined) keys.push('pairs');
  if (pairs !== undefined && (body.spread !== 'ALMANAC' || !Array.isArray(pairs) ||
      pairs.length !== annualDomains.length || !pairs.every(p => Array.isArray(p) && p.length === 2 &&
        p.every(Number.isInteger) && p[0] >= 1 && p[0] < p[1] && p[1] <= 12))) return false;
  return Object.keys(body).sort().join() === keys.sort().join() &&
    Array.isArray(body.cards) && body.cards.length === labels.length &&
    body.cards.every(c => c && Object.keys(c).sort().join() === 'id,reversed' &&
      ids.has(c.id) && typeof c.reversed === 'boolean') &&
    new Set(body.cards.map(c=>c.id)).size === labels.length;
}

// The printed editions deal their own cards. Resolve those exact cards against the published
// meanings without drawing another hand. Only ORACLE includes a reader's question.
async function assemble(origin, {spread, cards, pairs, chart, question}, reflect, content, observe) {
  if(!content){
    const response = await fetch(new URL('/api/v1/knowledge/release',origin), {
      redirect:'error',signal:AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    content=(await response.json()).content;
  }
  const evidence = [];
  const details = [];
  for (const [i, {id:cardId, reversed}] of cards.entries()) {
    const orientation = reversed ? 'REVERSED' : 'UPRIGHT';
    const row = content.tarot.find(t=>t.cardId===cardId && t.orientation===orientation);
    if (!row?.summary) return null;
    const id = 'TAROT:'+cardId+':'+orientation;
    evidence.push({kind:'TAROT',id,text:row.summary});
    details.push({role:pressRoles.get(spread)[i],card:{cardId,orientation},interpretationPolicy:'GENERAL',
      evidenceIds:[id],symbolism:row.summary});
  }
  return reflect({fortuneType:spread, pairs, topic:'GENERAL', cards:details, evidence,
    press:true, chart, moon:chartPhase(chart.now), concern:question},observe);
}

export function createPressReflection(origin, reflect, content, {
  ledger,clock=()=>new Date(),maxConcurrent=Infinity
}={}) {
  const pending = new Map(), active=ledger?.active;
  const completed=new Set();
  let inFlight=0;
  let day = koreanDay(clock());
  let resumeAt=ledger?.resumeAt??0;
  const paused=()=>clock().getTime()<resumeAt;
  const refreshing=new Set();
  function pause(){
    resumeAt=clock().getTime()+pauseMs;
    ledger.pause(resumeAt);
  }
  // Only called by the authenticated admin handler. Never accept a prompt from the browser.
  async function regenerate({ref,version}){
    if(typeof ref!=='string'||!Number.isSafeInteger(version))return {error:'INVALID'};
    if(!reflect?.replay)return {error:'OFFLINE'};
    if(paused())return {error:'PAUSED'};
    if(refreshing.has(ref)||inFlight>=maxConcurrent)return {error:'BUSY'};
    ledger.maintain();
    const row=ledger.archive.original(ref);
    if(!row||row.version!==version)return {error:'STALE'};
    const kind=['daily','annual','life','oracle'].indexOf(row.scope.split(':')[0]);
    refreshing.add(ref);
    inFlight++;
    try{
      const value=await reflect.replay(row.snapshot,(meta,_,answer)=>{
        // Earlier requests were kept for replay only, even if refreshed now.
        const exchange=row.snapshot.inspectable?{request:row.snapshot.body,answer,ref}:undefined;
        ledger.archive.observe(row.address,row.scope,'refresh',meta,exchange);
      });
      if(value===readingPaused){pause();return {error:'PAUSED'}}
      if(!validReflection(kind,value))return {error:'FAILED'};
      ledger.maintain();
      if(!ledger.publish(ref,row,value))return {error:'STALE'};
      return {ok:true,version:version+1};
    }finally{
      refreshing.delete(ref);
      inFlight--;
    }
  }
  const hash=input=>createHash('sha256').update(input).digest('hex');
  async function handle(req,res,address){
    const send = (status, reflection=null, code=undefined, usage=undefined,ticket=undefined) => res.writeHead(status,{
      'Content-Type':'application/json','Cache-Control':'no-store',
    }).end(JSON.stringify({reflection,code,usage,ticket}));
    if (!reflect&&req.url!=='/guest/press/update') return send(404);
    if(!address||req.method!=='POST'||req.headers['content-type']!=='application/json')return send(403);
    let body;
    try {
      let size=0;
      const chunks=[];
      for await (const chunk of req) {
        size+=chunk.length;
        if (size>2048) return send(413);
        chunks.push(chunk);
      }
      body=JSON.parse(Buffer.concat(chunks).toString());
    } catch {return send(400);}
    if(ledger.blocked(address))return send(403,null,'BLOCKED');
    const today=ledger.maintain();
    if(req.url==='/guest/press/update'){
      const update=ledger.archive.update(body?.ticket,body?.version);
      return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(update??{}));
    }
    if(day!==today){
      day=today;
      pending.clear();
      completed.clear();
    }
    // Usage never includes the address, tickets or another reader’s results.
    function status(){
      const year=Number(today.slice(0,4));
      const used=scope=>ledger.lookup(address,scope)?.used??0;
      return {
        day:today,daily:!!used(readingScope(0,today)),life:!!used('life'),
        annual:[year,year+1].filter(y=>used(readingScope(1,today,y))),
        remaining:Math.max(0,letterLimit-used('oracle')),
        ...(paused()?{paused:true}:{})
      };
    }
    if(req.url==='/guest/press/usage'){
      if(!body||Array.isArray(body)||typeof body!=='object'||Object.keys(body).length)return send(400);
      return send(200,null,undefined,status());
    }
    if (!valid(body)) return send(400);
    const unavailable=()=>send(503,null,'READING_PAUSED',status());
    const kind=['DAILY','ALMANAC','FORTUNA','ORACLE'].indexOf(body.spread);
    const scope=readingScope(kind,today,body.chart.year);
    const owner=address+'/'+scope;
    const oracle=kind===3,limit=oracle?letterLimit:1;
    if(kind===1)body.pairs??=annualPairs(body.cards);
    // Keep consultations out of the shared cache. Other editions can replay an
    // identical completed request from the existing in-memory result cache.
    const key=oracle?null:hash(JSON.stringify([body.spread,body.cards.map(c=>[c.id,c.reversed]),
      body.pairs,body.chart.natal,body.chart.now,body.chart.year]));
    const receipt=ledger.lookup(address,scope);
    const busy=active.get(owner);
    if(!oracle&&pending.has(key)&&(receipt?.stamp===key||busy?.key===key)){
      const {result}=await pending.get(key);
      if(ledger.blocked(address))return send(403,null,'BLOCKED');
      if(result===readingPaused)return unavailable();
      return send(200,result,undefined,status());
    }
    if((receipt?.used??0)>=limit)return send(429,null,'FREE_LIMIT',status());
    if((receipt?.used??0)+(busy?.count??0)>=limit)return send(429,null,'BUSY',status());
    const cached=pending.get(key);
    if(!cached&&paused())return unavailable();
    if(!cached && inFlight>=maxConcurrent)return send(429,null,'BUSY');
    const reservation=busy??{key,count:0};
    reservation.count++;
    active.set(owner,reservation);
    try{
      if(!cached)inFlight++;
      let snapshot;
      const observe=(meta,original,answer)=>{
        ledger.archive.observe(address,scope,'read',meta,{request:original?.body,answer});
        if(meta.outcome==='ok'&&original)snapshot={...original,inspectable:!oracle};
      };
      const task=cached??assemble(origin,body,reflect,content,observe)
        .then(value=>{
          if(value===readingPaused)pause();
          const result=value===readingPaused||validReflection(kind,value)?value:null;
          return {result,snapshot};
        }).catch(()=>({result:null}))
        .finally(()=>{inFlight--});
      if(!oracle&&!cached)pending.set(key,task);
      const {result,snapshot:original}=await task;
      if(!result||result===readingPaused){
        if(pending.get(key)===task)pending.delete(key);
        if(result===readingPaused)return unavailable();
        return send(200);
      }
      // Only evict finished entries. A full replay cache must not block new readers.
      if(!oracle&&pending.get(key)===task){
        completed.add(key);
        if(completed.size>256){
          const oldest=completed.values().next().value;
          completed.delete(oldest);
          pending.delete(oldest);
        }
      }
      // A disconnected letter cannot be replayed because its text is never cached.
      if(oracle&&res.destroyed)return;
      if(ledger.blocked(address))return send(403,null,'BLOCKED');
      const charged=ledger.charge(address,scope,key,limit,original);
      if(!charged)return send(429,null,'FREE_LIMIT',status());
      return send(200,result,undefined,status(),charged.ticket);
    }finally{
      if(!--reservation.count)active.delete(owner);
    }
  }
  handle.regenerate=regenerate;
  return handle;
}
