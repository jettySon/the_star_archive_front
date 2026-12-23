import deck from './assets/cards.json' with {type:'json'};
import {annualDomains,annualPairs} from './src/press/almanac.mjs';
import {roles} from './src/press/spread-model.mjs';
import {validChart,chartPhase} from './src/press/reading-chart.mjs';
import {questionPolicy} from './src/question-policy.mjs';
import {koreanDay} from './guest-daily-ledger.mjs';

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

export function createPressReflection(origin, reflect, content) {
  const pending = new Map();
  let day = koreanDay(new Date());
  return async (req,res) => {
    const send = (status, reflection=null) => res.writeHead(status,{
      'Content-Type':'application/json','Cache-Control':'no-store',
    }).end(JSON.stringify({reflection}));
    if (!reflect) return send(404);
    const host = req.headers.host;
    if (req.method!=='POST' || req.socket.remoteAddress!=='127.0.0.1' ||
      !['localhost:'+req.socket.localPort,'127.0.0.1:'+req.socket.localPort].includes(host) ||
      req.headers.origin!=='http://'+host || req.headers['content-type']!=='application/json') return send(403);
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
    if (!valid(body)) return send(400);
    // Personal letters never enter the server's shared cache, including in-flight requests.
    if (body.spread==='ORACLE') return send(200,await assemble(origin,body,reflect,content).catch(()=>null));
    const today=koreanDay(new Date());
    if (today!==day) { day=today; pending.clear(); }
    // Older clients omit the month pairs. Derive them from the card positions.
    if (body.spread==='ALMANAC') body.pairs ??= annualPairs(body.cards);
    const key=body.spread+JSON.stringify([body.cards.map(c=>[c.id,c.reversed]),body.pairs,body.chart.natal,body.chart.now,body.chart.year]);
    if (!pending.has(key)) {
      if (pending.size>=256) return send(429);
      const task=assemble(origin,body,reflect,content).catch(()=>null);
      pending.set(key,task);
      task.then(result=>{if(!result && pending.get(key)===task)pending.delete(key)});
    }
    return send(200,await pending.get(key));
  };
}
