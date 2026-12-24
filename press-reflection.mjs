import {DatabaseSync} from 'node:sqlite';
import {createHash,createHmac} from 'node:crypto';
import {isIP} from 'node:net';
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
async function assemble(origin, {spread, cards, pairs, chart, question}, reflect, content) {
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
    press:true, chart, moon:chartPhase(chart.now), concern:question});
}

// Collapse IPv4-mapped IPv6 and alternate IPv6 spellings into one address.
function canonicalIP(raw){
  if(!isIP(raw)||raw.includes('%'))return;
  if(isIP(raw)===4)return raw;
  const address=new URL('http://['+raw+']/').hostname.slice(1,-1);
  if(!address.startsWith('::ffff:'))return address;
  return address.slice(7).split(':').flatMap(hex=>{
    const n=parseInt(hex,16);
    return [n>>8,n&255];
  }).join('.');
}

async function clientIP(req,publicOrigin,trustProxy){
  const peer=canonicalIP(req.socket.remoteAddress);
  const loopback=peer==='127.0.0.1'||peer==='::1';
  const {host,origin}=req.headers;
  if(publicOrigin){
    if(origin!==publicOrigin||host!==new URL(publicOrigin).host)return;
    // Local mode only trusts loopback. Containers must verify their own proxy peer.
    if(trustProxy){
      const trusted=typeof trustProxy==='function'?await trustProxy(peer):loopback;
      return trusted?canonicalIP(req.headers['x-real-ip']):undefined;
    }
  }else{
    if(trustProxy||!loopback||origin!=='http://'+host||
      !['localhost:'+req.socket.localPort,'127.0.0.1:'+req.socket.localPort].includes(host))return;
  }
  return peer;
}

export function createPressReflection(origin, reflect, content, {
  usageFile=':memory:',clock=()=>new Date(),publicOrigin,trustProxy=false,maxConcurrent=Infinity
}={}) {
  const pending = new Map(), active=new Map();
  const completed=new Set();
  let inFlight=0;
  let day = koreanDay(clock());
  const db=reflect?new DatabaseSync(usageFile):null;
  db?.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS reading_pause(id INTEGER PRIMARY KEY, until_ms INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS ip_key(id INTEGER PRIMARY KEY, secret BLOB NOT NULL);
    INSERT OR IGNORE INTO ip_key VALUES(1,randomblob(32));
    CREATE TABLE IF NOT EXISTS ip_usage(address TEXT,scope TEXT,used INTEGER,stamp TEXT,
      PRIMARY KEY(address,scope))`);
  const secret=db?.prepare('SELECT secret FROM ip_key WHERE id=1').get().secret;
  const pause=db?.prepare('INSERT OR REPLACE INTO reading_pause VALUES(1,?)');
  let resumeAt=db?.prepare('SELECT until_ms FROM reading_pause WHERE id=1').get()?.until_ms??0;
  const paused=()=>clock().getTime()<resumeAt;
  const lookup=db?.prepare('SELECT used,stamp FROM ip_usage WHERE address=? AND scope=?');
  const save=db?.prepare(`INSERT INTO ip_usage VALUES(?,?,1,?)
    ON CONFLICT(address,scope) DO UPDATE SET used=used+1 WHERE used<?`);
  const hash=input=>createHash('sha256').update(input).digest('hex');
  async function handle(req,res){
    const send = (status, reflection=null, code=undefined, usage=undefined) => res.writeHead(status,{
      'Content-Type':'application/json','Cache-Control':'no-store',
    }).end(JSON.stringify({reflection,code,usage}));
    if (!reflect) return send(404);
    const ip=await clientIP(req,publicOrigin,trustProxy);
    if(!ip||req.method!=='POST'||req.headers['content-type']!=='application/json')return send(403);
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
    const address=createHmac('sha256',secret).update(ip).digest('hex');
    const today=koreanDay(clock());
    if(day!==today){
      day=today;
      pending.clear();
      completed.clear();
      db.prepare("DELETE FROM ip_usage WHERE scope LIKE 'daily:%' AND scope<?").run('daily:'+today);
    }
    // Never send the address, a persistent identifier or another reader's results.
    function status(){
      const year=Number(today.slice(0,4));
      const used=scope=>lookup.get(address,scope)?.used??0;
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
    // Never cache a question or its answer. Other editions can replay an
    // identical completed request from the existing in-memory result cache.
    const key=oracle?null:hash(JSON.stringify([body.spread,body.cards.map(c=>[c.id,c.reversed]),
      body.pairs,body.chart.natal,body.chart.now,body.chart.year]));
    const receipt=lookup.get(address,scope);
    const busy=active.get(owner);
    if(!oracle&&pending.has(key)&&(receipt?.stamp===key||busy?.key===key)){
      const result=await pending.get(key);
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
      const task=cached??assemble(origin,body,reflect,content)
        .then(value=>{
          if(value===readingPaused){
            // Only a real request after the cooldown can recheck availability.
            resumeAt=clock().getTime()+pauseMs;
            pause.run(resumeAt);
            return readingPaused;
          }
          return validReflection(kind,value)?value:null;
        }).catch(()=>null)
        .finally(()=>{inFlight--});
      if(!oracle&&!cached)pending.set(key,task);
      const result=await task;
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
      if(!save.run(address,scope,key,limit).changes)return send(429,null,'FREE_LIMIT',status());
      return send(200,result,undefined,status());
    }finally{
      if(!--reservation.count)active.delete(owner);
    }
  }
  handle.close=()=>db?.close();
  return handle;
}
