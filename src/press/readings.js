// The cover stays mounted, including the original hand-lettered daily edition.
const editions = [
  {name:'오늘의 운세',en:'Daily Horoscope',plate:'nib',title:['하늘이 건넨','한 장'],letters:['sky','card'],deck:'오늘의 달과 타로가 가리키는 하루의 방향.'},
  {name:'신년 운세',en:'Annual Edition',plate:'ticket',art:'annual',letters:['cycle','orbit'],deck:'올해의 카드 한 장과 열두 달의 운세를 펼쳐 봅니다.',title:['열두 달의','궤도']},
  {name:'종합 운세',en:'Fortuna',plate:'atlas',art:'press/fortuna-book',title:['나를 이루는','별들'],letters:['compose','constellation'],deck:'일곱 장의 카드로 전체 흐름과 분야별 운세를 살펴봅니다.'},
  {name:'고민 상담',en:'The Oracle',plate:'letter',art:'letter',title:['별에게 띄운','편지'],letters:['send','letter'],deck:'질문 하나에 세 장의 카드로 답장을 드립니다.',roles:['지금의 상황','놓치고 있는 점','생각해 볼 선택']}
];
const editionIds=['daily','annual','life','oracle'];
let edition=editionFromLocation();
function editionFromLocation(){
  return Math.max(0,editionIds.indexOf(location.hash.slice(1)));
}
const buttonList = () => [...$('links').querySelectorAll('button')];
function syncLinks(n){
  buttonList().forEach((b,i)=>b.classList.toggle('active',i===n));
}
function recommendedYear(){
  const date=day();
  return Number(date.slice(0,4))+(date.slice(5,7)==='12'?1:0);
}
let annualChoice;
function selectedYear(){
  const current=Number(day().slice(0,4));
  return [current,current+1].includes(annualChoice)?annualChoice:recommendedYear();
}
// Only the server sees the connection address. The browser keeps results local.
let ipUsage, usageRevision=0;
async function refreshUsage(){
  if(profileMode==='preview'||document.body.dataset.gpt!=='enabled')return;
  const revision=++usageRevision;
  try{
    const response=await fetch('./guest/press/usage',{method:'POST',headers:{'Content-Type':'application/json'},
      body:'{}',redirect:'error',signal:AbortSignal.timeout?.(5000)});
    if(!response.ok)return;
    const {usage}=await response.json();
    if(usage&&revision===usageRevision){
      ipUsage=usage;
      window.dispatchEvent(new Event('press:usage'));
    }
  }catch{} // The server still checks the allowance before every reading.
}
function usedOnIP(kind=edition,year=selectedYear()){
  if(!ipUsage||document.body.dataset.gpt!=='enabled')return false;
  if(kind===0)return ipUsage.day===day()&&ipUsage.daily;
  if(kind===1)return ipUsage.annual.includes(year);
  return kind===2&&ipUsage.life;
}
function profileReading(kind=edition,year=selectedYear()){
  const saved=window.press.savedReading(state.log,state,kind,day(),year);
  if(!saved||!ipUsage||document.body.dataset.gpt!=='enabled')return saved;
  // A different network can have a fresh allowance. Old reports stay in history.
  return usedOnIP(kind,year)===!!saved.gpt?saved:undefined;
}
function lettersRemaining(){
  if(document.body.dataset.gpt==='enabled')return ipUsage?.remaining??window.press.letterLimit;
  const used=state.log.filter(r=>r.kind===3&&r.localOnly&&!r.example).length;
  return Math.max(0,window.press.letterLimit-used);
}
function showUsageLimit(){
  const historyNote='운세를 본 브라우저의 ‘읽은 기록’에서 다시 볼 수 있어요.';
  const [title,note]=[
    ['내일 다시 만나요','오늘의 운세는 하루에 한 번 볼 수 있어요. 한국 시간으로 자정이 지나면 새 카드를 뽑아 보세요.'],
    [selectedYear()+'년 신년운세','신년운세는 연도별로 한 번씩만 볼 수 있어요. '+historyNote],
    ['종합운세 이용 안내','종합운세는 한 번만 무료로 볼 수 있어요. '+historyNote],
    [window.press.letterLimitTitle,window.press.letterLimitNote]
  ][edition];
  selectEdition(edition);
  dialog('<h2>'+title+'</h2><p>'+note+'</p><button class="entry" onclick="box.close();historyList()">읽은 기록 보기</button>');
}
function bookmarkIcon(i){
  if(i===0)return svg(40,40,circ(20,20,14)+solid('M23 6A14 14 0 0 0 23 34A16 16 0 0 1 23 6')+star(26,15,6)+star(18,24,3));
  if(i===1)return svg(40,40,rays(28,12,7)+circ(20,20,10)+circ(20,20,7)+solid('M20 13A7 7 0 0 1 20 27Z'));
  if(i===2)return icon(2);
  return svg(40,40,path('M3 9H37V32H3ZM3 9L16 21M37 9L24 21M3 32L14 21M37 32L26 21')+circ(20,22,5)+star(20,22,4));
}
  $('links').replaceChildren();
  [...editions,{name:'읽은 기록'}].forEach((e,i)=>{
    const b=document.createElement('button');
    b.textContent=e.name;
    b.onclick=()=>i===4?historyList():selectEdition(i);
    $('links').append(b);
  });
function startEdition(){
  syncReadings();
  const saved=profileReading();
  if(saved)openRecord(state.log.indexOf(saved));
  else if(usedOnIP()||(edition===3&&!lettersRemaining()))showUsageLimit();
  else if(!state.date)return false;
  else show('sky');
  return true;
}
function historyList(){
  dialog('<h2>읽은 기록</h2>'+(historyFailed?'<p>브라우저에 저장하지 못한 기록이 있어요.</p>':'')+(state.log.map((r,i)=>{
    const label=editions[r.kind||0].name;
    const detail=r.kind===3?r.name:r.kind===1?r.year+'년 · '+r.name:r.kind===2?r.name:r.name+' · '+window.press.deck[r.card].name_ko;
    return '<button class="entry" onclick="openRecord('+i+')">'+r.day+'<br>'+label+' · '+esc(detail)+arrow(pref.arrow)+'</button>';
  }).join('')||'<p>아직 펼쳐 본 판본이 없어요.</p>'));
}
function openRecord(i){
  box.close();
  entry=state.log[i];
  selectEdition(entry.kind||0);
  if(entry.spread){
    show('sky',{...entry.spread,reader:entry.name,birth:entry.date,time:entry.time||''});
  }else if(entry.kind)renderReading(entry); else show('result');
}
function printPage(content){
  if(page==='sky')window.dispatchEvent(new Event('press:leave-sky'));
  page='edition';
  document.body.className='edition';
  app.innerHTML='<main class="pages" tabindex="-1">'+content+'</main>';
  window.scrollTo(0,0);
  app.firstChild.focus({preventScroll:true});
}
function heading(title,caption){
  return '<div class="edition-label">'+editions[edition].en.toUpperCase()+'　/　'+editions[edition].name+'</div><h2>'+esc(title)+'</h2><p>'+esc(caption)+'</p>';
}
// Store the three revealed card indices in role order. The letter itself stays out of history.
function readLetter(question,draw,reversed,at){
  if(edition!==3||page!=='sky'||draw.length!==3||new Set(draw).size!==3)return;
  const example=!question;
  syncReadings();
  if(!example&&!lettersRemaining()){showUsageLimit();return}
  const r={kind:3,day:day(),at,draw,reversed,phase:lunarState(new Date(at)).index,
    name:state.name||'방문자',date:state.date,time:state.readerTime||'',example,localOnly:document.body.dataset.gpt!=='enabled'||undefined};
  if(!example)recordReading(r);
  renderReading(r,question);
}
function renderReading(r,question=''){
  const e=editions[r.kind];
  const sky=(r.example?'미리보기　·　':'')+phases[r.phase]+' 아래서 쓴 편지';
  const request={spread:'ORACLE',chart:window.press.readingChart(r.date,r.time,r.at),question,
    cards:r.draw.map((id,i)=>({id:window.press.deck[id].id,reversed:r.reversed[i]}))};
  function body(gpt){
    const lines=r.draw.map((id,i)=>{
      const card=window.press.deck[id],reversed=r.reversed[i],detail=gpt?.details[i];
      return '<article><img '+(reversed?'style="rotate:180deg" ':'')+'src="'+dailyArt({card:id})+'" alt="'+card.name_ko+'"><div><small>'+
        e.roles[i]+'　/　'+card.name_ko+' · '+window.press.directionLabel(reversed)+'</small>'+
        (detail?'<h3>'+esc(detail.title)+'</h3><p>'+esc(detail.reading)+'</p><p class="letter-step">'+esc(detail.action)+'</p>':'')+'</div></article>';
    }).join('');
    if(!gpt)return lines;
    return '<small class="reading-credit">별도서관 운세 해석 시스템</small><p class="letter-lead">'+esc(gpt.passage)+'</p>'+skyConnection(gpt)+lines+
      '<h3>고민에 대한 조언</h3><p class="letter-step">'+esc(gpt.action)+'</p>'+
      '<details class="daily-evidence"><summary>세 장을 이렇게 읽은 이유</summary><p>'+esc(gpt.reason)+'</p><p>'+esc(gpt.question)+'</p>'+
      gpt.details.map((d,i)=>'<p>'+e.roles[i]+'　'+esc(d.basis)+'</p>').join('')+'</details>';
  }
  printPage('<div class="report kind3">'+heading('마음에 보낸 답신',sky+'　 /　'+r.day)+
    (question?'<blockquote>'+esc(question)+'</blockquote>':'')+'<div id="letter-copy"></div>'+
    '<p class="fineprint">천체 위치는 근삿값이며 카드 해석은 가볍게 참고해 주세요.</p></div><button class="plain" id="returnEdition">표지로</button><button id="records" class="plain">읽은 기록</button><button class="inkButton" id="printReport">인쇄 · PDF</button>');
  writeReading(r,$('letter-copy'),request,body,[$('printReport')]);
  $('returnEdition').onclick=()=>selectEdition(edition);
  $('records').onclick=historyList;
  $('printReport').onclick=()=>window.print();
}

// Share a pending reading with the same tab's history. Never attach the question to a record.
const pendingReadings=new WeakMap();
async function sendReading(record,request){
  syncReadings();
  if(!state.log.includes(record)||record.gpt||record.example)return;
  const api=window.press;
  if(!record.kind&&record.day!==day()){record.limited=true;return}
  record.limited=false;
  const response=await fetch('./guest/press/reflection',{method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(request),redirect:'error',signal:AbortSignal.timeout?.(160000)});
  if(!response.ok&&response.status!==429)return;
  const {reflection,code,usage}=await response.json();
  if(usage){usageRevision++;ipUsage=usage}
  if(response.status===429){record.limited=code==='FREE_LIMIT';return}
  if(!api.validReflection(record.kind,reflection))return;
  record.gpt=reflection;
  persistReading(record,true);
}
function requestReading(record,request){
  if(!pendingReadings.has(record)){
    const run=()=>sendReading(record,request);
    // Reuse any result saved by another tab before starting the request.
    const task=navigator.locks?navigator.locks.request('star-archive.press.'+(record.kind||0),run):run();
    pendingReadings.set(record,task.catch(()=>{}).finally(()=>{
      pendingReadings.delete(record);
      window.dispatchEvent(new Event('press:usage'));
    }));
  }
  return pendingReadings.get(record);
}
async function writeReading(record,target,request,render,controls){
  if(record.example||record.gpt||document.body.dataset.gpt!=='enabled'){
    target.innerHTML=(!record.gpt&&!record.example?'<p>지금은 운세 해석 시스템에 연결되어 있지 않아요.</p>':'')+render(record.gpt);
    return;
  }
  const canSend=!!request.question;
  if(canSend)requestReading(record,request);
  if(pendingReadings.has(record)){
    for(const button of controls)button.disabled=true;
    target.innerHTML='<div class="press-wait" role="status"><span class="letter-stars" aria-hidden="true"><i></i><i></i><i></i></span><strong>답신을 준비하고 있어요</strong></div>';
    await pendingReadings.get(record);
  }
  if(!target.isConnected)return;
  for(const button of controls)button.disabled=false;
  if(record.gpt){
    target.innerHTML=render(record.gpt);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      target.animate?.([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:520,easing:'ease-out'});
    return;
  }
  if(record.limited){
    target.innerHTML='<div class="press-wait" role="status">'+window.press.letterLimitTitle+'. '+window.press.letterLimitNote+'<button type="button">읽은 기록 보기</button></div>';
    target.querySelector('button').onclick=historyList;
    return;
  }
  target.innerHTML='<div class="press-wait" role="status">답신을 불러오지 못했어요. '+
    (canSend?'<button type="button">다시 시도</button>':'질문 원문이 남아 있지 않아 다시 상담하려면 새 편지를 써 주세요.')+'</div>'+render(null);
  if(canSend)target.querySelector('button').onclick=()=>writeReading(record,target,request,render,controls);
}
