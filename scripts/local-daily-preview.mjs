import {randomUUID} from 'node:crypto';
import {dailyNarrative} from '../src/daily-reading.mjs';
import {createAppServer} from '../server.mjs';
import {pathToFileURL} from 'node:url';

const model='qwen3.5:9b-q4_K_M';
// The model can combine only the two reviewed halves of one scene sentence.
export function validate(value,slot){
  return !!value && Object.keys(value).sort().join() === 'ending,opening'
    && slot.openings.includes(value.opening) && slot.endings.includes(value.ending);
}
function insertSentence(paragraphs, sentence){
  const [lead,scene,...rest]=paragraphs;
  const boundary=scene.indexOf('. ');
  if(boundary<0)throw Error('missing scene boundary');
  return [lead,scene.slice(0,boundary+2)+sentence+' '+scene.slice(boundary+2),...rest];
}
async function generate(slot,signal) {
  const schema={type:'object',additionalProperties:false,required:['opening','ending'],properties:{
    opening:{type:'string',enum:slot.openings},ending:{type:'string',enum:slot.endings}}};
  const reply=await fetch('http://127.0.0.1:11576/api/generate',{method:'POST',redirect:'error',signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({model,stream:false,think:false,format:schema,system:'이어지는 두 문장 사이에서 말이 자연스럽게 이어지도록 opening과 ending에서 하나씩 골라 한 문장을 구성하세요. 두 표현은 그대로 반환하세요.',
      prompt:JSON.stringify(slot),options:{temperature:0.35,seed:17,num_predict:160}})});
  if(!reply.ok)throw Error();
  const data=await reply.json();
  if(data.done_reason!=='stop')throw Error();
  return JSON.parse(data.response);
}
export function createDailyPreview(render=generate,timeout=65000){
  const entries=new Map();let active=0;
  return {
    register(report){
      if(report.fortuneType!=='DAILY'||report.cards?.length!==1)return;
      const view=dailyNarrative(report,false);
      if(!view.day || !view.phrasing)return;
      const plan={paragraphs:view.paragraphs,slot:{scene:view.paragraphs[1],...view.phrasing}};
      const key=JSON.stringify(plan);
      for(const [id,e] of entries)if(e.key===key)return id;
      if(entries.size>=256)entries.delete(entries.keys().next().value);
      const id=randomUUID();entries.set(id,{key,plan});return id;
    },
    basic:report=>dailyNarrative(report,false).paragraphs,
    async compose(report,signal){
      const id=this.register(report);if(!id)return null;
      const entry=entries.get(id);
      const value=await render(entry.plan.slot,signal);
      return validate(value,entry.plan.slot)?insertSentence(entry.plan.paragraphs,value.opening+' '+value.ending):null;
    },
    async handle(req,res){
      const fail=status=>res.writeHead(status,{'Cache-Control':'no-store'}).end();
      if(req.method!=='POST'||req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')return fail(403);
      const abort=new AbortController();res.once('close',()=>abort.abort());
      let acquired=false;
      try{
        let bytes=0;const chunks=[];
        for await (const chunk of req){bytes+=chunk.length;if(bytes>128)return fail(413);chunks.push(chunk);}
        const body=JSON.parse(Buffer.concat(chunks));
        if(!body||Object.keys(body).join()!=='ticket'||typeof body.ticket!=='string')return fail(400);
        const e=entries.get(body.ticket);if(!e)return fail(404);
        if(!e.paragraphs){
          if(active>=1)return fail(503);
          active++;acquired=true;
          const value=await render(e.plan.slot,AbortSignal.any([abort.signal,AbortSignal.timeout(timeout)]));
          if(!validate(value,e.plan.slot))return fail(422);
          e.paragraphs=insertSentence(e.plan.paragraphs,value.opening+' '+value.ending);
        }
        res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({paragraphs:e.paragraphs}));
      }catch{if(!res.destroyed)fail(503);}finally{if(acquired)active--;}
    }
  };
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.env.STAR_LOCAL_DAILY_LLM!=='1')throw Error('STAR_LOCAL_DAILY_LLM=1 required');
  createAppServer(undefined,createDailyPreview()).listen(4176,'127.0.0.1');
}
