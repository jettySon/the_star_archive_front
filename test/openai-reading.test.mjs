import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer,request} from 'node:http';
import {once} from 'node:events';
import deck from '../assets/cards.json' with {type:'json'};
import symbols from '../assets/card-symbols.json' with {type:'json'};
import {createReflection} from '../openai-reading.mjs';
import {intersectionSlots,roles as editionRoles} from '../src/press/spread-model.mjs';
import {createAppServer} from '../server.mjs';
import {dailyLedger} from '../guest-daily-ledger.mjs';

const chart={natal:[100,600,3200,2300,1450,1610,1980],now:[0,1350,880,3470,2030,1800,2340]};
const connection='혼자 애쓰던 일에 다른 사람이 힘을 보태는 흐름이 강해요.';
const sample = {passage:'오늘은 가벼운 마음으로 첫발을 내디뎌 보세요.',question:'어떤 일을 시작하고 싶나요?'};
function manuscript(payload) {
  const {properties}=payload.text.format.schema;
  const explanation={[properties.connection.required[0]]:connection};
  const brief={...sample,connection:explanation,reason:'카드에서 확인한 해석의 근거예요.',action:'저녁에 다시 확인해 보세요.'};
  if(properties.work)return {...brief,scores:{work:78,relationships:91,money:32},title:'먼저 다가오는 사람',
    passage:'뜻밖의 제안이 들어올 거예요. 가볍게 나눈 대화가 새 인연으로 이어질 운이에요.',
    work:'누군가 건넨 힌트 덕분에 막혔던 문제가 풀릴 거예요.',
    relationships:'처음 만난 사람과 취향이 잘 맞아 금세 가까워질 거예요. 상대가 먼저 연락처를 물어올 수도 있어요.',
    money:'예상하지 못한 수수료가 붙어 생각보다 돈이 더 나가겠어요.',
    action:'다시 만나고 싶은 사람에게는 오늘 나눈 이야기로 안부를 건네 보세요.'};
  if(!properties.details)return sample;
  if(properties.answer){
    const details=Object.fromEntries([...properties.details.required].reverse().map(key=>[key,{
      title:'제목 '+key,reading:'해석 '+key+' 내용이에요.',signal:key+'의 변화가 나타나요.'
    }]));
    return {passage:'사정은 이해해도 선뜻 받아들이기는 어려울 듯해요. 처음에는 대답을 망설일 수 있어요.',
      connection:explanation,question:'어떤 반응이 가장 중요할까요?',reason:'카드에서 확인한 해석의 근거예요.',
      details,answer:{conclusion:'마음은 열리겠지만 받아들일 범위에는 서로 차이가 남을 것 같아요.',
        outlook:'이야기를 들은 뒤에도 자신이 감당할 부분을 두고 한동안 고민할 수 있어요.',advice:''}};
  }
  const chapters=group=>Object.fromEntries([...group.required].reverse().map(key=>[key,{
    ...(properties.fields?{score:65}:{}),title:'제목 '+key,reading:'해석 '+key+' 내용이에요.',action:key+'의 실천을 시도해요.',
  }]));
  return {...sample,connection:explanation,details:chapters(properties.details), letter:'마지막 인사예요.',
    ...(properties.fields?{fields:chapters(properties.fields)}:{intersectionPair:'연애운 × 직업·학업운',intersection:'함께 하게 된 일로 뜻밖의 인연을 만날 수 있어요.'})};
}
const reply = (value=sample) => Response.json({status:'completed',output:[{
  type:'message',role:'assistant',content:[{type:'output_text',text:JSON.stringify(value)}],
}]});
function detail(role, index) {
  const card = {cardId:'MA0'+index, orientation:'UPRIGHT',position:index+1};
  return {card,role,symbolism:'새로운 시작',evidenceIds:['TAROT:'+card.cardId+':UPRIGHT'],interpretationPolicy:'GENERAL'};
}
function report(cards,fortuneType='DAILY') {
  return {topic:'GENERAL',fortuneType,cards, evidence:cards.map(c=>({id:c.evidenceIds[0],text:c.symbolism,kind:'TAROT'})),
    readingId:'excluded',natal:{sunSign:'excluded'},celestial:{natal:'excluded'},summary:{text:'excluded'},question:'excluded'};
}
test('only verified card data goes to Responses, never private fields or the full reading',async()=>{
  let call;
  const reflect=createReflection({key:'test-only',model:'test-model',request:async(url,options)=>{
    call={url,options}; return reply();
  }});
  const input=report([detail('TODAY',0)]);
  assert.deepEqual(await reflect(input),sample);
  assert.equal(call.url,'https://api.openai.com/v1/responses');
  assert.equal(call.options.headers.Authorization,'Bearer test-only');
  assert.equal(call.options.redirect,'error');
  const payload=JSON.parse(call.options.body);
  assert.equal(payload.store,false);
  assert.equal(payload.text.format.strict,true);
  assert.equal(payload.model,'test-model');
  assert.doesNotMatch(call.options.body,/test-only|excluded/);
  assert.deepEqual(JSON.parse(payload.input),{spread:'DAILY',cards:[
    {name:'바보',role:'TODAY',orientation:'UPRIGHT',meaning:'새로운 시작'}]});
  call=null;
  for(const change of [{topic:'MONEY'},{evidence:[]},{cards:[]},{fortuneType:'OTHER'}]){
    assert.equal(await reflect({...input,...change}),null);
  }
  assert.equal(call,null);
});
test('failed, refused, incomplete and invalid responses leave the local reading intact',async()=>{
  const logs=[];
  for(const request of [
    async()=>{ throw new Error('sensitive'); },
    async()=>new Response('sensitive',{status:401}),
    async()=>new Response('sensitive',{status:429}),
    async()=>Response.json({status:'incomplete',output:(await reply().json()).output}),
    async()=>Response.json({status:'completed',output:[{type:'message',role:'assistant',content:[{type:'refusal'}]}]}),
    async()=>reply({...sample,passage:'<b>숨김</b>'}),async()=>reply({...sample,question:''}),
    async()=>new Response('bad-json'),
  ]){
    const reflect=createReflection({key:'sensitive',model:'test',request,warn:msg=>logs.push(msg)});
    assert.equal(await reflect(report([detail('TODAY',0)])),null);
  }
  assert.doesNotMatch(JSON.stringify(logs),/sensitive/);
});

const roles={DAILY:['TODAY'],NEW_YEAR_2027:['YEAR_THEME','OPPORTUNITY','ACTION_DIRECTION'],
  LIFE_OVERVIEW:['PAST','PRESENT','RECURRING_PATTERN','PERSONAL_STRENGTH','FUTURE_DIRECTION']};
async function listen(t,server) {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>{server.closeAllConnections();server.close();});
  return 'http://127.0.0.1:'+server.address().port;
}
test('each spread composes once across concurrent confirmations and reopens, without exposing the key',async t=>{
  const db=dailyLedger(':memory:');
  t.after(()=>db.close());
  const draws=new Map();
  const backend=await listen(t,createServer(async(req,res)=>{
    let raw='';for await(const chunk of req)raw+=chunk;
    const body=JSON.parse(raw);
    const send=data=>res.end(JSON.stringify(data));
    if(body.fortuneType){
      const sessionId=randomUUID();
      draws.set(sessionId,body.fortuneType);
      return send({sessionId,fortuneType:body.fortuneType,roles:roles[body.fortuneType]});
    }
    const mode=draws.get(body.drawSessionId??req.url.split('/').at(-2));
    const cards=roles[mode].map(detail);
    if(req.method==='PUT')return send({selections:cards});
    send({...report(cards,mode),readingId:body.requestId});
  }));
  let calls=0;
  const reflect=createReflection({key:'server-only',model:'test',request:async()=>{calls++;return reply();}});
  const url=await listen(t,createAppServer(backend,null,{ledger:db,reflect}));
  for(const path of ['/.local/openai.key','/openai-reading.mjs','/setup-openai.command']){
    assert.equal((await fetch(url+path)).status,404);
  }
  let cookie='';
  const post=async(path,body)=>{
    const result=await fetch(url+'/guest/daily/'+path,{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal(result.status,200);
    if(path==='session')cookie=result.headers.get('set-cookie').split(';')[0];
    return result.json();
  };
  await post('session',{});
  const profile=randomUUID();
  for(const [prefix,count] of [['',1],['annual-',3],['life-',5]]){
    const {draw}=await post(prefix+'open',{profile});
    const confirm=()=>post(prefix+'confirm',{profile,draw:draw.sessionId,natal:{sunSign:'ARIES'},
      ...(prefix?{positions:Array.from({length:count},(_,i)=>i+1)}:{position:1})});
    const [a,b]=await Promise.all([confirm(),confirm()]);
    assert.deepEqual(a.report.gptReflection,sample);
    assert.doesNotMatch(JSON.stringify(a),/server-only/);
    assert.deepEqual(a,b);
    assert.deepEqual(await post(prefix+'open',{profile}),a);
  }
  assert.equal(calls,3);
});

test('the print editions resolve published meanings in the exact order and deduplicate requests',async t=>{
  let lookups=0;
  const backend=await listen(t, createServer((req,res)=>{
    if(req.url!=='/api/v1/knowledge/release')return res.writeHead(404).end();
    lookups++;
    res.end(JSON.stringify({content:{tarot:cards.map(c=>({cardId:c.id,orientation:c.reversed?'REVERSED':'UPRIGHT',summary:'합성 의미 '+c.id,situations:{
      ROMANCE:{policy:'SPECIFIC',text:'연애 상황 '+c.id},CAREER:{policy:'SPECIFIC',text:'업무 상황 '+c.id},
      MONEY:{policy:'GENERAL_FALLBACK',text:'사용 금지'},RECONNECTION:{policy:'SPECIFIC',text:'사용 금지'}}}))}}));
  }));
  const cards=Array.from({length:13},(_,i)=>({id:'MA'+String(i).padStart(2,'0'),reversed:i%2===1}));
  const requests=[];
  const reflect=createReflection({key:'test-only',model:'test',request:async(_,o)=>{
    const payload=JSON.parse(o.body);
    requests.push(JSON.parse(payload.input));
    return reply(manuscript(payload));
  }});
  let now=new Date('2026-12-20T00:00:00Z');
  const url=await listen(t,createAppServer(backend,null,{reflect,clock:()=>now}));
  const send=(body,origin=url)=>fetch(url+'/guest/press/reflection',{method:'POST',
    headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const body={spread:'ALMANAC',cards,chart:{...chart,year:2027}};
  assert.equal((await send(body,'https://example.invalid')).status,403);
  for(const invalid of [{...body,birth:'extra'}, {...body,cards:[cards[0],...cards.slice(0,12)]},
    {...body,cards:cards.slice(0,1)}, {...body,cards:[{...cards[0],question:'extra'},...cards.slice(1)]}]){
    assert.equal((await send(invalid)).status,400);
  }
  for(const pair of [[0,1],[2,2],[12,13],[1,'2'],[3,1],[1,2,3]]){
    assert.equal((await send({...body,pairs:Array(5).fill(pair)})).status,400);
  }
  assert.equal(lookups,0);
  for(const [spread,count] of [['DAILY',1],['FORTUNA',7],['ALMANAC',13]]){
    const input={spread,cards:cards.slice(0,count),chart:spread==='ALMANAC'?body.chart:chart};
    const [a,b]=await Promise.all([send(input),send(input)]);
    const value=(await a.json()).reflection;
    assert.deepEqual((await b.json()).reflection,value);
    assert.deepEqual((await (await send(input)).json()).reflection,value);
    const sent=requests.at(-1);
    if(spread==='DAILY'){
      assert.match(value.work,/막혔던 문제가 풀릴/);
      assert.match(value.relationships,/상대가 먼저 연락처를/);
      assert.match(value.money,/예상하지 못한 수수료/);
      assert.deepEqual(value.scores,{work:78,relationships:91,money:32});
      assert.match(value.action,/안부를 건네 보세요/);
      assert.ok(!('conversation' in value));
      assert.equal(value.reason,'카드에서 확인한 해석의 근거예요.');
      assert.deepEqual(sent.cards[0].symbols,['흰 꽃','작은 보따리','절벽','개']);
      assert.deepEqual(Object.keys(sent.cards[0]).sort(),['name','orientation','role','symbols']);
    }
    else {
      assert.deepEqual(value.details.map(d=>d.reading),sent.cards.map((c,i)=>
        '해석 '+[c.role,c.name,input.cards[i].reversed?'역방향':'정방향'].join(' · ')+' 내용이에요.'));
      assert.equal(value.letter,'마지막 인사예요.');
      assert.ok(sent.cards.every(c=>c.symbols.length));
      assert.ok(value.details.every(d=>d.reading&&d.action));
      assert.doesNotMatch(JSON.stringify(sent),/사용 금지/);
      if(spread==='ALMANAC')assert.equal(Object.keys(value.fields).length,5);
      else {
        assert.ok(!('intersection' in sent));
        assert.equal(value.intersectionPair,'연애운 × 직업·학업운');
        assert.match(value.intersection,/뜻밖의 인연/);
      }
    }
    assert.equal(sent.spread,spread);
    assert.doesNotMatch(JSON.stringify(sent),/"(scene|example|motif|habit|choice)"\s*:/);
    assert.equal(value.connection,connection);
    assert.ok(value.pair.startsWith(sent.cards[0].name+' · 정방향'));
    for(const body of sent.chart.main.bodies)assert.ok(value.pair.includes(body));
    assert.match(value.sky[0],/태어난 하늘/);
    assert.equal(sent.chart.birth.length,7);
    assert.equal(sent.chart.draw.length,7);
    assert.ok(sent.chart.aspects.length>0);
    if(spread==='ALMANAC') {
      assert.equal(sent.chart.year,2027);
      assert.equal(sent.cards.filter(c=>c.month?.phase).length,12);
    }
    if(spread==='FORTUNA')assert.ok(sent.cards.every(c=>c.focus.sky&&c.focus.birth));
    assert.deepEqual(sent.cards.map(c=>c.symbols),input.cards.map(c=>symbols[c.id]));
    assert.doesNotMatch(JSON.stringify(sent),/합성 의미|연애 상황|업무 상황|사용 금지|"(meaning|summary|theme|text|specific|situations|score|guidance)":/);
    assert.deepEqual(sent.cards.map(c=>c.orientation),input.cards.map(c=>c.reversed?'REVERSED':'UPRIGHT'));
  }
  assert.equal(requests.length,3);
  assert.equal(lookups,3);
  now=new Date('2026-12-21T00:00:00Z');
  const unknown=await send({spread:'DAILY',chart,cards:[{id:'MA00',reversed:true}]});
  assert.equal((await unknown.json()).reflection,null);
  assert.equal(requests.length,3);
  for(const pair of [[2,8],[4,10]]){
    const res=await send({...body,chart:{...chart,year:2027+pair[0]},pairs:[pair,[1,5],[3,9],[4,6],[7,12]]});
    const value=(await res.json()).reflection;
    assert.equal(value.fields.work.reading,'해석 일·학업운 · '+pair.join('월 · ')+'월 내용이에요.');
    const field=requests.at(-1).fields[0];
    assert.equal(field.label,'일·학업운');
    assert.deepEqual(field.months,pair.map(m=>m+'월'));
    assert.deepEqual(Object.keys(field).sort(),['label','months']);
  }
  assert.equal(requests.length,5);
  const oracle={spread:'ORACLE',cards:cards.slice(0,3),chart};
  for(const question of [undefined,'','주식 투자','hello@example.org','가'.repeat(161)]){
    assert.equal((await send({...oracle,question})).status,400);
  }
  for(const invalid of [null,undefined,{...chart,birth:'private'},{...chart,now:[]},{...chart,year:2027},
    {...chart,now:[...chart.now.slice(1),3600]},{...chart,natal:[null,...chart.natal.slice(1)]}])
    assert.equal((await send({spread:'DAILY',cards:cards.slice(0,1),chart:invalid})).status,400);
  for(const question of ['동아리를 옮길까요?','다음 발표를 맡을까요?','동아리를 옮길까요?']){
    const result=(await (await send({...oracle,question})).json()).reflection;
    const prompt=requests.at(-1);
    assert.equal(prompt.concern,question);
    assert.deepEqual(prompt.cards.map(c=>c.symbols),cards.slice(0,3).map(c=>symbols[c.id]));
    assert.doesNotMatch(JSON.stringify(prompt),/합성 의미|연애 상황|업무 상황|사용 금지|"(meaning|summary|theme|text|specific|situations|score|guidance)":/);
    assert.equal(prompt.moon,'차오르는 달');
    assert.deepEqual(prompt.cards.map(c=>c.role),['지금의 상황','놓치고 있는 점','생각해 볼 선택']);
    assert.equal(result.details.length,3);
    assert.ok(result.details[1].title.includes('마법사 · 역방향'));
    assert.ok(!JSON.stringify(result).includes(question));
  }
  assert.equal(requests.length,8);
  const daily={spread:'DAILY',cards:cards.slice(0,1)};
  for(const other of [{...chart,natal:[100,null,...chart.natal.slice(2)]},
    {...chart,natal:[300,...chart.natal.slice(1)]},{...chart,now:[100,...chart.now.slice(1)]}]){
    now=new Date(now.getTime()+86400000);
    const answer=await (await send({...daily,chart:other})).json();
    assert.ok(answer.reflection.connection);
  }
  assert.equal(requests.length,11);
  assert.equal(requests[8].chart.timeUnknown,true);
  assert.equal(requests[8].chart.birth.length,6);
  assert.ok(requests[8].chart.birth.every(s=>!s.startsWith('달')));
  assert.equal(requests[9].chart.timeUnknown,false);
  assert.notDeepEqual(requests[9].chart.birth,requests[10].chart.birth);
  assert.notDeepEqual(requests[9].chart.draw,requests[10].chart.draw);
});

test('each life intersection can be selected from the five domains and restored independently of career direction',async()=>{
  const input={...report(editionRoles.life.map(detail),'FORTUNA'),press:true,chart};
  let pair,options;
  const reflect=createReflection({key:'test',model:'test',request:async(_,o)=>{
    const payload=JSON.parse(o.body);
    options=payload.text.format.schema.properties.intersectionPair.enum;
    return reply({...manuscript(payload),intersectionPair:pair});
  }});
  for(let i=1;i<=4;i++)for(let j=i+1;j<=5;j++){
    pair=editionRoles.life[i]+' × '+editionRoles.life[j];
    const result=await reflect(input);
    assert.equal(options.length,10);
    assert.ok(options.includes(pair));
    assert.equal(result.intersectionPair,pair);
    for(const reversed of [true,false])assert.deepEqual(intersectionSlots(reversed,result.intersectionPair),[i,j]);
  }
  assert.deepEqual(intersectionSlots(false),[2,3]);
  assert.deepEqual(intersectionSlots(true),[3,5]);
});

test('annual and life editions forecast events while letters answer outcome and choice questions',async()=>{
  let payload;
  const reflect=createReflection({key:'test',model:'test',request:async(_,o)=>{
    payload=JSON.parse(o.body);
    return reply(manuscript(payload));
  }});
  for(const [spread,labels] of [['ALMANAC',editionRoles.annual],['FORTUNA',editionRoles.life],['ORACLE',['지금의 상황','놓치고 있는 점','생각해 볼 선택']]]){
    const cards=labels.map((role,i)=>{
      const cardId=deck[i].id;
      return {...detail(role,i),card:{cardId,orientation:'UPRIGHT'},evidenceIds:['TAROT:'+cardId+':UPRIGHT']};
    });
    const input={...report(cards,spread),press:true,chart};
    if(spread==='ALMANAC')Object.assign(input,{chart:{...chart,year:2027},pairs:[[1,3],[2,6],[4,7],[8,10],[9,12]]});
    if(spread==='ORACLE')input.concern='다시 연락이 올까요?';
    assert.ok(await reflect(input),spread);
    const {instructions}=payload;
    assert.doesNotMatch(instructions,/짧은 조건으로만|적극적으로 움직이기|~도 괜찮아요/);
    if(spread==='ORACLE'){
      assert.match(instructions,/결과를 물으면.*선택을 물으면/);
      assert.match(instructions,/반응이나 결과만 물었다면 빈 문자열/);
      assert.match(instructions,/이해할지와 실제로 받아들일지는 따로/);
      const fields=payload.text.format.schema.properties;
      assert.deepEqual(fields.answer.required,['conclusion','outlook','advice']);
      assert.ok(!fields.action);
      assert.match(instructions,/속마음을 지어내거나/);
      for(const item of Object.values(payload.text.format.schema.properties.details.properties)){
        assert.match(item.properties.signal.description,/신호/);
      }
    }else{
      assert.match(instructions,/첫 문장에 무슨 일이 생길지.*어떻게 전개/);
      assert.match(instructions,/조언은 action에만/);
      if(spread==='ALMANAC')assert.match(instructions,/순조롭게 풀릴지.*높은 점수.*낮은 점수/);
      else assert.match(instructions,/intersectionPair.*카드 방향과 상징/);
    }
  }
});

test('letters separate a mixed verdict from observable signs and optional practical advice',async()=>{
  const roles=['지금의 상황','놓치고 있는 점','생각해 볼 선택'];
  const cards=['WA10','MA17','WA05'].map((cardId,i)=>({...detail(roles[i],i),
    card:{cardId,orientation:'UPRIGHT'},evidenceIds:['TAROT:'+cardId+':UPRIGHT']}));
  const input={...report(cards,'ORACLE'),press:true,chart,concern:'상대가 제 사정을 이해하고 받아들일까요?'};
  let change=()=>{};
  const reflect=createReflection({key:'test',model:'test',request:async(_,o)=>{
    const payload=JSON.parse(o.body);
    const value=manuscript(payload);
    const signs=['상대가 대답하기 전에 잠시 말을 멈출 수 있어요.','한 번 들은 사정을 다시 자세히 물어볼 수 있어요.',
      '함께할 수 있는 일과 어려운 일을 나눠 말할 수 있어요.'];
    const rows=payload.text.format.schema.properties.details.required.map(key=>value.details[key]);
    rows.forEach((row,i)=>{row.signal=signs[i]});
    change(value,rows);
    return reply(value);
  }});
  const answer=await reflect(input);
  assert.match(answer.action,/받아들일 범위/);
  assert.match(answer.outlook,/감당할 부분/);
  assert.equal(answer.advice,undefined);
  assert.match(answer.details[2].action,/함께할 수 있는 일/);
  for(change of [
    (v,rows)=>{v.answer.conclusion=rows[2].signal.replaceAll(' ','').replace('.','!')},
    (v,rows)=>{v.answer.outlook+=' '+rows[0].reading},
    (v,rows)=>{rows[1].signal='질문 하나로 뜻을 확인해 보세요.'},
    v=>{v.answer.conclusion='서로의 입장을 잘 생각해 보세요.'},
    v=>{v.answer.conclusion=v.passage.split('. ')[0]+'.'},
    v=>{delete v.answer.outlook},
    v=>{v.answer.advice='<br>'}
  ])assert.equal(await reflect(input),null);
  change=v=>{v.answer.advice='상대에게 원하는 도움이 무엇인지 먼저 알려 주세요.'};
  assert.match((await reflect({...input,concern:'어떻게 도움을 청할까요?'})).advice,/원하는 도움/);
});

test('partial, misplaced or unsafe details never get presented as a complete GPT report',async()=>{
  const roles=['전체 흐름','연애운','재물운','직업·학업운','인간관계운','건강운','별의 조언'];
  const input={...report(roles.map(detail),'FORTUNA'),press:true,chart};
  const valid=createReflection({key:'test',model:'test',request:async(_,o)=>reply(manuscript(JSON.parse(o.body)))});
  assert.equal((await valid(input)).details.length,7);
  for(const change of [
    v=>delete v.connection, v=>{const [key]=Object.keys(v.connection);v.connection={[key.replace('바보','은둔자')]:connection}},
    v=>{const [key]=Object.keys(v.connection);v.connection={[key.split('　/　')[0]]:connection}},
    v=>v.connection='바보 카드만 살펴봤어요.',
    v=>delete v.details, v=>delete v.intersection, v=>v.letter='',
    v=>delete v.intersectionPair, v=>v.intersectionPair='연애운 × 연애운', v=>v.intersectionPair='전체 흐름 × 별의 조언',
    (v,k)=>delete v.details[k],(v,k)=>v.details[k].action='<br>',
    (v,k)=>delete v.details[k].reading,(v,k)=>v.details[k].reading='연락이 오면',
    (v,k)=>v.details[k].action=Object.values(v.details)[1].action,
    (v,k)=>delete v.details[k].action,
    (v,k)=>{v.details[k.replace('정방향','역방향')]=v.details[k];delete v.details[k]},
  ]){
    const reflect=createReflection({key:'test',model:'test',request:async(_,o)=>{
      const payload=JSON.parse(o.body);
      const value=manuscript(payload);
      change(value,Object.keys(value.details)[0]);
      return reply(value);
    }});
    assert.equal(await reflect(input),null);
  }
});

test('daily Six of Pentacles uses its meaning and chart without invented props or dialogue',async()=>{
  const card=detail('TODAY',0);
  card.card.cardId='PE06';
  card.evidenceIds=['TAROT:PE06:UPRIGHT'];
  card.symbolism='도움을 주고받을 때 각자의 여유를 살펴요.';
  let payload;
  const reflect=createReflection({key:'test',model:'test',request:async(_,o)=>{
    payload=JSON.parse(o.body);
    return reply(manuscript(payload));
  }});
  const result=await reflect({...report([card]),press:true,chart});
  assert.ok(result.work&&result.relationships&&result.money);
  assert.match(payload.instructions,/첫 문장에 오늘 일어날 법한 일/);
  assert.match(payload.instructions,/조언은 action에만/);
  assert.match(payload.instructions,/높은 점수는 호재.*낮은 점수는 차질/);
  assert.doesNotMatch(payload.instructions,/짧은 조건으로만|먼저 행동하기 좋|가까운 사람과 대화할 때/);
  const {work,relationships,money}=payload.text.format.schema.properties;
  assert.match(work.description,/성과나 차질/);
  assert.match(relationships.description,/새 인연.*호감/);
  assert.match(money.description,/돈이 들어오거나 나갈 일/);
  const {daily}=JSON.parse(payload.input).chart;
  for(const field of ['work','relationships','money']){
    assert.ok(daily[field].sky&&daily[field].birth);
    assert.ok(!('score' in daily[field])&&!('guidance' in daily[field]));
    assert.ok(Number.isInteger(result.scores[field]));
  }
  assert.deepEqual(JSON.parse(payload.input).cards[0].symbols,['펜타클 여섯 개','작은 저울','열린 손']);
  assert.ok(!payload.input.includes(card.symbolism));
  assert.equal(result.connection,connection);
  assert.match(result.pair,/펜타클 6 · 정방향 · 태어날 때 .*현재 /);
  assert.doesNotMatch(payload.input,/무엇을 스스로 정하고 싶은지|무엇을 물어보고 어떻게 전할지/);
  assert.doesNotMatch(payload.input,/택배|영수증|저녁|여섯 개의 별|주말|메모지/);
  assert.doesNotMatch(JSON.stringify(payload.text.format),/conversation|check/);
});

test('a truncated financial reading fails closed even when the model says completed',async()=>{
  const input={...report([detail('TODAY',0)]),press:true,chart};
  const reflect=createReflection({key:'test',model:'test',request:async(_,o)=>{
    const value=manuscript(JSON.parse(o.body));
    return reply({...value,money:'지출이 늘어나면 '});
  }});
  assert.equal(await reflect(input),null);
});

test('a copied paragraph cannot stand in for another month, field or counselling position',async()=>{
  for (const [spread,roles] of [
    ['DAILY',['TODAY']],
    ['ORACLE',['지금의 상황','놓치고 있는 점','생각해 볼 선택']],
    ['FORTUNA',['전체 흐름','연애운','재물운','직업·학업운','인간관계운','건강운','별의 조언']],
    ['ALMANAC',['올해의 카드',...Array.from({length:12},(_,i)=>i+1+'월')]],
  ]) {
    const annual=spread==='ALMANAC';
    const input={...report(roles.map((role,i)=>{
      const cardId=deck[i].id;
      return {...detail(role,i),card:{cardId,orientation:'UPRIGHT'},evidenceIds:['TAROT:'+cardId+':UPRIGHT']};
    }),spread),press:true,chart:annual?{...chart,year:2027}:chart,
      ...(annual?{pairs:[[1,2],[1,2],[3,4],[5,6],[7,8]]}:{}),
      ...(spread==='ORACLE'?{concern:'동아리를 옮길까요?'}:{})};
    let copy;
    const reflect=createReflection({key:'test',model:'test',request:async(_,o)=>{
      const payload=JSON.parse(o.body);
      const value=manuscript(payload);
      if(copy){
        const repeated=s=>s.replaceAll(' ','').replace(/\.$/,'!');
        if(spread==='DAILY')value.money=repeated(value.work);
        else{
          const [first,next]=Object.values(copy==='fields'?value.fields:value.details).reverse();
          first.reading=repeated(next.reading);
        }
      }
      return reply(value);
    }});
    assert.ok(await reflect(input),spread);
    copy='details';
    assert.equal(await reflect(input),null,spread);
    if(annual){
      copy='fields';
      assert.equal(await reflect(input),null);
    }
  }
});

test('all seven life positions preserve each card and direction without invented examples',async()=>{
  const roles=['전체 흐름','연애운','재물운','직업·학업운','인간관계운','건강운','별의 조언'];
  const inputs=[];
  const reflect=createReflection({key:'test',model:'test',request:async(_,o)=>{
    const payload=JSON.parse(o.body);
    inputs.push(JSON.parse(payload.input));
    return reply(manuscript(payload));
  }});
  for(const orientation of ['UPRIGHT','REVERSED']){
    for(let start=0;start<deck.length;start++){
      const rows=roles.map((role,i)=>{
        const cardId=deck[(start+i)%deck.length].id;
        return {...detail(role,i),card:{cardId,orientation},evidenceIds:['TAROT:'+cardId+':'+orientation]};
      });
      const value=await reflect({...report(rows,'FORTUNA'),press:true,chart});
      assert.equal(value.details.length,7);
      const input=inputs.at(-1);
      assert.ok(input.cards.every(c=>c.orientation===orientation&&c.symbols.length));
      assert.deepEqual(input.cards.map(c=>c.symbols),rows.map(r=>symbols[r.card.cardId]));
      assert.doesNotMatch(JSON.stringify(input),/"(scene|example|motif|habit|choice)"\s*:/);
    }
  }
});

test('press allowances follow the socket IP across profiles, restarts and forged client headers',async t=>{
  const cards=Array.from({length:13},(_,i)=>({id:'MA'+String(i).padStart(2,'0'),reversed:false}));
  const reviewedContent={tarot:cards.map(c=>({cardId:c.id,orientation:'UPRIGHT',summary:'가상 카드'}))};
  let now=new Date('2026-12-20T14:59:59Z'),fail=true;
  const generate=createReflection({key:'test-only',model:'test',request:async(_,o)=>reply(manuscript(JSON.parse(o.body)))});
  const reflect=async input=>fail?null:generate(input);
  const dir=mkdtempSync(join(tmpdir(),'press-usage-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const start=()=>createAppServer(undefined,null,{reflect,reviewedContent,clock:()=>now,usageFile:join(dir,'usage.sqlite')});
  const server=start();
  let url=await listen(t,server);
  const send=(spread,n,year=2027)=>fetch(url+'/guest/press/reflection',{
    method:'POST',headers:{Origin:url,'Content-Type':'application/json','X-Reading-Profile':randomUUID(),
      'X-Real-IP':'192.0.2.45','X-Forwarded-For':'192.0.2.87'},
    body:JSON.stringify({spread,cards:cards.slice(0,n),chart:{...chart,now:[...chart.now.slice(0,6),year],
      ...(spread==='ALMANAC'?{year}:{})},...(spread==='ORACLE'?{question:'다음 발표를 맡을까요?'}:{})})
  });
  const usage=async()=>{const result=await fetch(url+'/guest/press/usage',{method:'POST',
    headers:{Origin:url,'Content-Type':'application/json'},body:'{}'});
    return (await result.json()).usage;
  };
  assert.deepEqual(await usage(),{day:'2026-12-20',daily:false,life:false,annual:[],remaining:3});
  assert.equal((await (await send('DAILY',1)).json()).reflection,null);
  assert.equal((await (await send('ORACLE',3)).json()).reflection,null);
  fail=false;
  for(const [spread,n] of [['DAILY',1],['ALMANAC',13],['FORTUNA',7]]){
    const [first,replay]=await Promise.all([send(spread,n),send(spread,n)]);
    const answer=(await first.json()).reflection;
    assert.ok(answer?.passage);
    assert.deepEqual((await replay.json()).reflection,answer);
    const next=await send(spread,n,2028);
    assert.equal(next.status,spread==='ALMANAC'?200:429);
    if(spread!=='ALMANAC')assert.equal((await next.json()).code,'FREE_LIMIT');
  }
  const four=await Promise.all(Array.from({length:4},()=>send('ORACLE',3)));
  assert.deepEqual(four.map(r=>r.status).sort(),[200,200,200,429]);
  await new Promise(resolve=>server.close(resolve));
  url=await listen(t,start());
  assert.equal((await send('DAILY',1)).status,429);
  assert.equal((await send('ALMANAC',13)).status,429);
  now=new Date('2026-12-20T15:00:00Z');
  assert.equal((await send('DAILY',1,2028)).status,200);
  assert.equal((await send('FORTUNA',7,2028)).status,429);
  assert.equal((await send('ORACLE',3)).status,429);
  assert.deepEqual(await usage(),{day:'2026-12-21',daily:true,life:true,annual:[2027],remaining:0});
});

test('only an explicitly trusted local proxy supplies the client IP, and equivalent addresses share limits',async t=>{
  const publicOrigin='https://archive.example';
  const generate=createReflection({key:'test-only',model:'test',request:async(_,o)=>reply(manuscript(JSON.parse(o.body)))});
  const reviewedContent={tarot:[{cardId:'MA00',orientation:'UPRIGHT',summary:'가상 카드'}]};
  const url=await listen(t,createAppServer(undefined,null,{reflect:generate,reviewedContent,publicOrigin,trustProxy:true}));
  const post=(ip,body={},origin=publicOrigin)=>new Promise((resolve,reject)=>{
    const req=request(url+'/guest/press/'+(body.spread?'reflection':'usage'),{method:'POST',headers:{
      Host:'archive.example',Origin:origin,'Content-Type':'application/json',...(ip?{'X-Real-IP':ip}:{})
    }},res=>{
      let raw='';
      res.on('data',b=>raw+=b);
      res.on('end',()=>resolve({status:res.statusCode,...JSON.parse(raw)}));
    });
    req.on('error',reject);
    req.end(JSON.stringify(body));
  });
  const daily={spread:'DAILY',cards:[{id:'MA00',reversed:false}],chart};
  for(const ip of [null,'unknown','192.0.2.1, 192.0.2.2'])assert.equal((await post(ip)).status,403);
  assert.equal((await post('192.0.2.1',{},'https://other.example')).status,403);
  assert.equal((await post('192.0.2.1',daily)).status,200);
  assert.equal((await post('::ffff:192.0.2.1')).usage.daily,true);
  assert.equal((await post('192.0.2.2')).usage.daily,false);
  assert.equal((await post('192.0.2.2',daily)).usage.daily,true);
  assert.equal((await post('2001:db8::1',daily)).usage.daily,true);
  assert.equal((await post('2001:0db8:0:0:0:0:0:1')).usage.daily,true);
  assert.equal((await post('2001:db8::2')).usage.daily,false);
});

test('container proxy checks its peer, limits concurrent generations and rotates the replay cache',async t=>{
  const publicOrigin='https://archive.example';
  const started=Promise.withResolvers(), release=Promise.withResolvers();
  let trusted=false;
  const generate=createReflection({key:'stub',model:'stub',request:async(_,o)=>{
    started.resolve();
    await release.promise;
    return reply(manuscript(JSON.parse(o.body)));
  }});
  const url=await listen(t,createAppServer(undefined,null,{
    publicOrigin,trustProxy:async peer=>trusted&&peer==='127.0.0.1',maxConcurrent:1,
    reviewedContent:{tarot:[{cardId:'MA00',orientation:'UPRIGHT',summary:'가상 카드'}]},
    reflect:generate
  }));
  const post=i=>new Promise((resolve,reject)=>{
    const req=request(url+'/guest/press/reflection',{method:'POST',headers:{
      Host:'archive.example',Origin:publicOrigin,'Content-Type':'application/json','X-Real-IP':'2001:db8::'+i
    }},res=>{
      let buffer='';
      res.on('data',chunk=>buffer+=chunk);
      res.on('end',()=>resolve({status:res.statusCode,...JSON.parse(buffer)}));
    });
    req.on('error',reject);
    req.end(JSON.stringify({spread:'DAILY',cards:[{id:'MA00',reversed:false}],
      chart:{...chart,now:[i,...chart.now.slice(1)]}}));
  });
  assert.equal((await post(1)).status,403);
  trusted=true;
  const first=post(1);
  await started.promise;
  try{
    const busy=await post(2);
    assert.equal(busy.code,'BUSY');
    assert.equal(busy.status,429);
  }finally{release.resolve()}
  assert.equal((await first).usage.daily,true);
  for(let i=2;i<=257;i++)assert.equal((await post(i)).usage.daily,true);
  assert.equal((await post(1)).code,'FREE_LIMIT');
});

test('balance errors pause all readers across restarts without charging a draw; rate limits do not',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'reading-pause-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  let now=new Date('2026-12-23T14:58:00Z');
  const failures=['rate_limit_exceeded','credit_balance_exhausted'];
  let calls=0;
  const reflect=createReflection({key:'stub',model:'stub',warn:()=>{},request:async(_,o)=>{
    calls++;
    if(failures.length)return Response.json({error:{code:failures.shift(),message:'private'}},{status:429});
    return reply(manuscript(JSON.parse(o.body)));
  }});
  const publicOrigin='https://archive.example';
  const start=()=>createAppServer(undefined,null,{publicOrigin,trustProxy:true,reflect,clock:()=>now,
    usageFile:join(dir,'usage.sqlite'),
    reviewedContent:{tarot:[{cardId:'MA00',orientation:'UPRIGHT',summary:'가상 카드'}]}});
  const server=start();
  let url=await listen(t,server);
  const post=(ip,usage=false)=>new Promise((resolve,reject)=>{
    const req=request(url+'/guest/press/'+(usage?'usage':'reflection'),{method:'POST',headers:{
      Host:'archive.example',Origin:publicOrigin,'Content-Type':'application/json','X-Real-IP':ip
    }},res=>{
      let body='';
      res.on('data',c=>body+=c);
      res.on('end',()=>resolve({status:res.statusCode,...JSON.parse(body)}));
    });
    req.on('error',reject);
    req.end(JSON.stringify(usage?{}:{spread:'DAILY',cards:[{id:'MA00',reversed:false}],chart}));
  });
  const a='192.0.2.1',b='192.0.2.2';
  assert.equal((await post(a)).status,200);
  assert.equal((await post(a,true)).usage.paused,undefined);
  const [first,replay]=await Promise.all([post(a),post(a)]);
  for(const result of [first,replay]){
    assert.equal(result.status,503);
    assert.equal(result.code,'READING_PAUSED');
    assert.equal(result.usage.daily,false);
    assert.doesNotMatch(JSON.stringify(result),/credit|private|quota/i);
  }
  assert.equal((await post(b,true)).usage.paused,true);
  await new Promise(resolve=>server.close(resolve));
  url=await listen(t,start());
  now=new Date(now.getTime()+14*60_000);
  assert.equal((await post(b)).code,'READING_PAUSED');
  assert.equal(calls,2);
  now=new Date(now.getTime()+60_000);
  assert.equal((await post(a,true)).usage.paused,undefined);
  assert.equal((await post(a)).usage.daily,true);
  assert.equal(calls,3);
});

test('an admin can replay encrypted requests after restart, with metered calls and private versioned updates',async t=>{
  const {readFileSync}=await import('node:fs');
  const {randomBytes}=await import('node:crypto');
  const dir=mkdtempSync(join(tmpdir(),'archive-replay-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const usageFile=join(dir,'archive.sqlite');
  const adminKey=randomBytes(32).toString('base64url');
  const cards=Array.from({length:13},(_,i)=>({id:'MA'+String(i).padStart(2,'0'),reversed:false}));
  const reviewedContent={tarot:cards.map(c=>({cardId:c.id,orientation:'UPRIGHT',summary:'가상 카드'}))};
  const sent=[];
  let mode='ok',now=new Date('2026-12-20T13:00:00Z'),url,cookie='';
  const ready=Promise.withResolvers(),release=Promise.withResolvers();
  const server=model=>createAppServer(undefined,null,{adminKey,usageFile,reviewedContent,clock:()=>now,
    reflect:createReflection({key:'only-for-test',model,warn(){},request:async(_,options)=>{
      sent.push(options.body);
      if(mode==='delay'){ready.resolve();await release.promise}
      if(mode==='fail')return new Response('',{status:500});
      const value=manuscript(JSON.parse(options.body));
      if(sent.length>4)value.passage='새로운 만남이 기다리고 있어요.';
      const json=await reply(value).json();
      json.usage={input_tokens:108,output_tokens:34,total_tokens:142,
        input_tokens_details:{cached_tokens:9},output_tokens_details:{reasoning_tokens:4}};
      if(mode==='invalid')json.output=[];
      return Response.json(json);
    }})});
  const post=async(path,body={})=>{
    const response=await fetch(url+path,{method:'POST',headers:{origin:url,'Content-Type':'application/json',cookie},
      body:JSON.stringify(body)});
    if(path==='/admin/login')cookie=response.headers.get('set-cookie').split(';')[0];
    return {status:response.status,...await response.json()};
  };
  const first=server('first-model');
  url=await listen(t,first);
  const records=[];
  for(const [spread,n] of [['DAILY',1],['ALMANAC',13],['FORTUNA',7],['ORACLE',3]]){
    const body={spread,cards:cards.slice(0,n),chart:spread==='ALMANAC'?{...chart,year:2027}:chart,
      ...(spread==='ORACLE'?{question:'가상 발표를 맡을까요?'}:{})};
    const result=await post('/guest/press/reflection',body);
    assert.ok(result.reflection,spread);
    assert.match(result.ticket,/^[-\w]{43}$/);
    records.push(result);
    if(spread==='DAILY')await post('/guest/press/reflection',body);
  }
  assert.equal(sent.length,4);
  const before=(await post('/guest/press/usage')).usage;
  await new Promise(resolve=>first.close(resolve));
  url=await listen(t,server('other-model'));
  for(const op of ['regenerate','calls','exchange'])assert.equal((await post('/admin/'+op)).status,401);
  await post('/admin/login',{key:adminKey});
  const rows=(await post('/admin/events')).rows.reverse();
  assert.equal(rows.length,4);
  assert.doesNotMatch(JSON.stringify(rows),/가상 발표|instructions|ticket|original/);
  for(const [i,{ref,version}] of rows.entries()){
    assert.equal(version,0);
    const result=await post('/admin/regenerate',{ref,version});
    assert.equal(result.version,1);
    assert.equal(sent[4+i],sent[i]);
    const ticket=records[i].ticket;
    const update=await post('/guest/press/update',{ticket,version:0});
    assert.equal(update.version,1);
    assert.match(update.reflection.passage,/새로운 만남/);
    assert.equal((await post('/guest/press/update',{ticket,version:1})).reflection,undefined);
    assert.equal((await post('/guest/press/update',{ticket:ref,version:0})).reflection,undefined);
  }
  const {ref}=rows[3];
  assert.equal((await post('/admin/regenerate',{ref,version:0})).error,'STALE');
  mode='fail';
  assert.equal((await post('/admin/regenerate',{ref,version:1})).error,'FAILED');
  mode='invalid';
  assert.equal((await post('/admin/regenerate',{ref,version:1})).error,'FAILED');
  assert.equal((await post('/guest/press/update',{ticket:records[3].ticket,version:0})).version,1);
  mode='delay';
  const replay=post('/admin/regenerate',{ref,version:1});
  await ready.promise;
  try{
    assert.equal((await post('/admin/regenerate',{ref,version:1})).error,'BUSY');
  }finally{release.resolve()}
  assert.equal((await replay).version,2);
  assert.equal(sent.length,11);
  assert.deepEqual((await post('/guest/press/usage')).usage,before);
  const calls=await post('/admin/calls',{days:1});
  assert.deepEqual(calls.totals,{calls:11,failed:2,measured:10,input:1080,output:340,total:1420});
  assert.equal(calls.rows[0].model,'first-model');
  assert.equal(calls.rows[0].cached,9);
  assert.equal(calls.rows[0].reasoning,4);
  assert.equal(calls.rows[1].outcome,'invalid');
  assert.equal(calls.rows[2].status,500);
  assert.equal(calls.rows[2].total,null);
  assert.doesNotMatch(JSON.stringify(calls),/가상 발표|새로운 만남|instructions|뜻밖의 제안/);
  for(const [index,call] of [...calls.rows].reverse().entries()){
    if(call.scope==='oracle'){
      assert.equal(call.exchange,null);
      continue;
    }
    const detail=await post('/admin/exchange',{ref:call.exchange});
    assert.equal(detail.request,sent[index]);
    const expected=manuscript(JSON.parse(sent[index]));
    if(index>=4)expected.passage='새로운 만남이 기다리고 있어요.';
    assert.equal(detail.answer,JSON.stringify(expected));
    assert.doesNotMatch(JSON.stringify(detail),/only-for-test|Authorization|parser/);
  }
  assert.equal((await post('/admin/exchange',{ref})).error,'STALE');
  assert.equal((await post('/admin/exchange',{ref:records[3].ticket})).error,'STALE');
  assert.equal((await post('/admin/exchange',{ref:1})).status,400);
  assert.equal(sent.length,11);
  assert.doesNotMatch(readFileSync(usageFile,'utf8'),/가상 발표|새로운 만남|only-for-test|instructions|뜻밖의 제안/);
  now=new Date(+now+86400000);
  await post('/admin/login',{key:adminKey});
  assert.equal((await post('/admin/calls')).totals.calls,0);
  assert.equal((await post('/admin/calls',{days:7})).totals.calls,11);
  now=new Date(+now+89*86400000);
  await post('/admin/login',{key:adminKey});
  assert.equal((await post('/admin/calls',{days:90})).totals.calls,0);
  assert.equal((await post('/admin/exchange',{ref:calls.rows.at(-1).exchange})).error,'STALE');
  assert.equal((await post('/admin/regenerate',{ref,version:2})).error,'STALE');
  assert.equal((await post('/guest/press/update',{ticket:records[3].ticket,version:0})).reflection,undefined);
});
