'use strict';
const $=id=>document.getElementById(id);
const dialog=$('confirmation');
const exchange=$('exchange');
let tab='list',offset=0,detailOffset=0,selected,expiry,pending=false;
let days=1,filterIP;
const short=id=>'#'+id.slice(0,12);
const when=ms=>new Date(ms+9*3600000).toISOString().slice(0,19).replace('T',' ');
function label(scope){
  if(scope.startsWith('annual:'))return scope.slice(7)+'년 신년운세';
  if(scope.startsWith('daily:'))return '오늘의 운세';
  return {life:'종합운세',oracle:'고민 상담',all:'모든 운세'}[scope];
}
function description(row){
  if(row.action==='refresh')return label(row.scope)+' 갱신 · '+row.amount+'차';
  if(row.action==='block')return '접근 차단';
  if(row.action==='unblock')return '차단 해제';
  return label(row.scope)+(row.action==='read'?' 이용':' '+row.amount+'회 초기화');
}
function element(tag,text,cls){
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  if(cls)el.className=cls;
  return el;
}
function button(text,handler,cls){
  const el=element('button',text,cls);
  el.type='button';
  el.onclick=()=>run(handler);
  return el;
}
function note(text,error=false){
  $('notice').className=error?'error':'';
  $('notice').textContent=text;
}
function lock(){
  clearTimeout(expiry);
  selected=filterIP=undefined;
  tab='list';
  offset=detailOffset=0;
  if(dialog.open)dialog.close();
  clearExchange();
  $('ip').value=$('key').value='';
  $('listing').replaceChildren();
  $('detail').replaceChildren();
  $('desk').hidden=$('logout').hidden=true;
  $('gate').hidden=false;
  $('key').focus();
}
async function api(op,data={}){
  const response=await fetch('/admin/'+op,{method:'POST',headers:{'Content-Type':'application/json'},
    redirect:'error',body:JSON.stringify(data),signal:AbortSignal.timeout(op==='regenerate'?165000:10000)});
  if(response.status===401){
    const initial=op==='list'&&$('desk').hidden;
    lock();
    if(initial)return;
    throw Error(op==='login'?'관리자 키를 확인하세요.':'다시 로그인해 주세요.');
  }
  if(response.status===429)throw Error('로그인 시도가 많습니다. 1분 뒤에 다시 시도하세요.');
  const result=await response.json();
  if(!response.ok)throw Error({
    INVALID:'정확한 IPv4 또는 IPv6 주소를 입력하세요.',SELF:'현재 접속한 IP는 차단할 수 없습니다.',
    FAILED:'새 해석을 받지 못했습니다. 기존 결과를 유지합니다.',PAUSED:'잔액 부족으로 해석이 일시 중단됐습니다.',
    OFFLINE:'해석 서버가 꺼져 있습니다. GPT 서버에서 갱신하세요.',
    STALE:'이미 변경된 내역입니다. 새로고침해 주세요.',BUSY:'해석이 진행 중입니다. 완료 후 다시 시도하세요.'
  }[result.error]||'요청을 처리하지 못했습니다.');
  if(result.expiresIn){
    clearTimeout(expiry);
    expiry=setTimeout(()=>{lock();note('로그인 시간이 만료되었습니다.')},result.expiresIn);
  }
  return result;
}
async function run(fn){
  if(pending)return;
  pending=true;
  note('');
  try{await fn()}
  catch(error){note(error.constructor===Error?error.message:'서버에 연결할 수 없습니다. 다시 시도하세요.',true)}
  finally{pending=false}
}
function pager(container,start,result,load){
  if(!start&&!result.more)return;
  const bar=element('div',null,'pager');
  const prev=button('이전',()=>load(start-12));
  const next=button('다음',()=>load(start+12));
  prev.disabled=!start;
  next.disabled=!result.more;
  bar.append(prev,element('span',String(start/12+1)),next);
  container.append(bar);
}
function empty(host,title,message){
  const p=element('p',null,'empty');
  p.append(element('b',title),message);
  host.append(p);
}
function markSelection(){
  for(const row of $('listing').querySelectorAll('button[data-id]'))
    row.setAttribute('aria-current',String(row.dataset.id===selected?.address));
}
async function list(start=offset,mode=tab){
  const events=mode==='events',calls=mode==='calls';
  const data=await api(calls?'calls':events?'events':'list',{offset:start,blocked:mode==='blocked',days,address:filterIP});
  if(!data)return;
  offset=start;
  tab=mode;
  for(const item of document.querySelectorAll('nav button')){
    item.setAttribute('aria-pressed',String(item.dataset.tab===tab));
    if(item.dataset.tab==='blocked'&&!events&&!calls)$('blocks').textContent=String(data.blocks);
  }
  const host=$('listing');
  host.replaceChildren();
  if(calls)usageSummary(host,data.totals);
  if(!events&&!calls&&data.rows.length){
    const heading=element('div',null,'addresses labels');
    for(const title of ['IP 식별자','최근 활동','이용 횟수','접근 상태'])heading.append(element('span',title));
    host.append(heading);
  }
  if(!data.rows.length)empty(host,tab==='blocked'?'차단한 IP가 없습니다.':'표시할 내역이 없습니다.',
    calls?'이 기간에 완료된 API 요청이 없습니다.':events?'새로운 운세 이용과 관리자 조치가 여기에 표시됩니다.':'위에서 IP를 직접 조회할 수 있습니다.');
  for(const row of data.rows){
    const b=button('',()=>detail(row.address,0,true),'row');
    b.dataset.id=row.address;
    b.append(element('code',short(row.address)));
    if(calls)callDetails(b,row);
    else if(events)b.append(element('span',description(row)),element('time',when(row.at)));
    else{
      b.classList.add('addresses');
      b.append(element('time',row.last===null?'시각 미기록':when(row.last)),element('span',number(row.used)+'회','used'),
        element('span',row.since===null?'허용':'차단',row.since===null?'badge':'badge banned'));
    }
    if(events||calls){
      const line=element('div',null,'history');
      line.append(b);
      if(events)refreshAction(line,row);
      else if(row.exchange)line.append(button('원문 보기',()=>showExchange(row),'inspect'));
      else line.append(element('small',row.scope==='oracle'?'상담 비공개':'원문 없음'));
      host.append(line);
    }else host.append(b);
  }
  pager(host,start,data,n=>list(n));
  markSelection();
  $('gate').hidden=true;
  $('desk').hidden=$('logout').hidden=false;
  if(!selected){
    $('detail').replaceChildren();
    empty($('detail'),'IP 상세 정보','목록에서 IP를 선택하거나 주소를 조회해 주세요.');
  }
}
const number=n=>n==null?'미제공':n.toLocaleString('ko-KR');
function usageSummary(host,totals){
  const options=element('div',null,'period');
  for(const d of [1,7,90]){
    const b=button(d===1?'오늘':'최근 '+d+'일',()=>{days=d;return list(0)});
    b.setAttribute('aria-pressed',String(days===d));
    options.append(b);
  }
  if(filterIP)options.append(button(short(filterIP)+' ×',()=>{filterIP=undefined;return list(0)}));
  const grid=element('div',null,'totals');
  for(const [title,value] of [['호출',totals.calls],['실패',totals.failed],['전체 토큰',totals.total],['입력 토큰',totals.input],['출력 토큰',totals.output]]){
    const item=element('div');
    item.append(element('small',title),element('b',number(value)));
    grid.append(item);
  }
  host.append(options,grid,element('p','토큰 수가 제공된 '+number(totals.measured)+'건의 합계입니다. 고민 상담 원문은 비공개입니다.','note'));
}
function clearExchange(){
  if(exchange.open)exchange.close();
  $('exchange-text').replaceChildren();
  $('exchange-info').textContent='';
  $('answer-view').onclick=$('request-view').onclick=$('raw-view').onchange=null;
}
exchange.onclose=clearExchange;
window.addEventListener('pagehide',clearExchange);
function formatted(text){
  try{return JSON.stringify(JSON.parse(text),null,2)}
  catch{return text}
}
async function showExchange(row){
  const data=await api('exchange',{ref:row.exchange});
  if($('desk').hidden||!data.expiresIn)return;
  const host=$('exchange-text'),raw=$('raw-view');
  $('exchange-info').textContent=[label(row.scope),row.operation==='refresh'?'갱신':'최초 요청',
    when(row.at),row.model,row.status?'HTTP '+row.status:'연결 오류'].join(' · ');
  raw.checked=false;
  function render(request){
    $('request-view').setAttribute('aria-pressed',String(request));
    $('answer-view').setAttribute('aria-pressed',String(!request));
    const text=request?data.request:data.answer;
    raw.disabled=text===null;
    host.replaceChildren();
    if(text===null)empty(host,'모델 답변이 없습니다.','오류 응답 본문은 보관하지 않습니다.');
    else if(request&&!raw.checked){
      const {instructions,input,...settings}=JSON.parse(text);
      host.append(element('h3','입력 데이터'),element('pre',formatted(input)),
        element('h3','모델 지시문'),element('pre',instructions),
        element('h3','모델 설정과 응답 형식'),element('pre',JSON.stringify(settings,null,2)));
    }else host.append(element('pre',raw.checked?text:formatted(text)));
    host.scrollTop=0;
    raw.onchange=()=>render(request);
  }
  $('answer-view').onclick=()=>render(false);
  $('request-view').onclick=()=>render(true);
  render(data.answer===null);
  exchange.showModal();
}
function callDetails(b,row){
  b.classList.add('call');
  const result={ok:'성공',quota:'잔액 부족',network:'연결 오류',http:'요청 오류',invalid:'응답 오류'}[row.outcome];
  b.append(element('b',result+(row.status?' · '+row.status:''),row.outcome==='ok'?'badge':'badge banned'),
    element('span',label(row.scope)+(row.operation==='refresh'?' · 갱신':' · 최초 요청')),
    element('b',row.total==null?'토큰 미제공':number(row.total)+' 토큰'),
    element('time',when(row.at)),element('small',row.model+' · '+(row.elapsed/1000).toFixed(1)+'초'),
    element('small','입력 '+number(row.input)+' · 출력 '+number(row.output)));
  if(row.cached!=null||row.reasoning!=null)
    b.append(element('small','캐시 '+number(row.cached)+' · 추론 '+number(row.reasoning)));
}
function refreshAction(line,row){
  if(row.action!=='read')return;
  if(!row.ref){line.append(element('small','원본 없음'));return}
  const b=button('결과 갱신',()=>ask('regenerate',row.scope,row),'regenerate');
  b.setAttribute('aria-label',label(row.scope)+' 결과 갱신');
  if(row.version)b.append(element('small',' · '+row.version+'회'));
  line.append(b);
}
function ask(op,scope,row){
  if(op==='regenerate'){
    $('title').textContent=label(scope)+' 결과 갱신';
    $('explain').textContent=short(row.address)+' · '+when(row.at)+'\n기존 카드와 같은 요청을 다시 보내며 API 비용이 발생합니다. 새 해석에 성공하면 저장된 결과가 바뀝니다. 이용 횟수는 그대로입니다.';
    $('confirm').textContent='다시 요청';
    $('confirm').className='primary';
    confirmAction(async()=>{
      note('새 해석을 요청했습니다. 최대 2분 30초 정도 걸릴 수 있습니다.');
      $('desk').inert=true;
      try{
        await api(op,{ref:row.ref,version:row.version});
        await detail(row.address);
        await list(0);
        note('갱신 완료 · 이용자가 기록을 다시 열면 새 결과가 표시됩니다.');
      }finally{$('desk').inert=false}
    });
    return;
  }
  const target=selected.address;
  const title=op==='reset'?label(scope)+' 초기화':op==='block'?'IP 접근 차단':'차단 해제';
  $('title').textContent=title;
  $('explain').textContent=(selected.input?selected.input+' · ':'')+short(target)+'\n'+({
    reset:'같은 IP를 쓰는 모든 이용자의 해당 횟수를 복구합니다. 브라우저에 저장된 기록은 유지됩니다.',
    block:'같은 IP를 쓰는 모든 이용자의 사이트 및 운세 API 접근을 차단합니다.',
    unblock:'이 IP에서 사이트를 다시 이용할 수 있습니다. 사용 횟수는 유지됩니다.'
  }[op]);
  $('confirm').textContent=op==='reset'?'초기화':op==='block'?'차단':'해제';
  $('confirm').className=op==='block'?'danger':'primary';
  confirmAction(async()=>{
    await api(op,{target,scope});
    await detail(target);
    await list(0);
    note(title+' 완료 · '+short(target));
  });
}
function confirmAction(action){
  dialog.returnValue='';
  dialog.onclose=()=>{if(dialog.returnValue==='yes')run(action)};
  dialog.showModal();
}
async function detail(target,start=0,focus=false){
  const data=await api('detail',{target,offset:start});
  if(target!==data.address)data.input=target;
  else if(selected?.address===target)data.input=selected.input;
  selected=data;
  detailOffset=start;
  markSelection();
  const host=$('detail'),blocked=data.since!==null;
  const top=element('div',null,'line');
  const action=button(blocked?'차단 해제':'접근 차단',()=>ask(blocked?'unblock':'block'),blocked?'':'danger');
  action.disabled=data.self;
  top.append(element('h2',short(data.address)),action);
  const status=element('p',data.self?'현재 접속한 IP입니다.':blocked?when(data.since)+'부터 접근 차단 중':'접근 허용 중','note');
  host.replaceChildren(top,status);
  if(data.input)host.append(element('code',data.input));
  const head=element('div',null,'line section-title');
  head.append(element('strong','운세별 사용 횟수'));
  if(data.usage.length)head.append(button('전체 초기화',()=>ask('reset','all')));
  host.append(head,element('p',data.day+' 기준','note'));
  if(!data.usage.length)host.append(element('p','현재 차감된 횟수가 없습니다.','note'));
  for(const {scope,used} of data.usage){
    const line=element('div',null,'line');
    const reset=button('초기화',()=>ask('reset',scope));
    reset.setAttribute('aria-label',label(scope)+' 초기화');
    line.append(element('span',label(scope)),element('b',used+'회'),reset);
    host.append(line);
  }
  const activity=element('div',null,'line section-title');
  activity.append(element('strong','이용 및 관리 이력'),button('이 IP의 API 이력',async()=>{
    filterIP=data.address;
    days=90;
    await list(0,'calls');
    $('listing').scrollIntoView({block:'start'});
  }));
  host.append(activity);
  if(!data.rows.length)host.append(element('p','최근 90일에 수집된 이력이 없습니다.','note'));
  for(const row of data.rows){
    const line=element('div',null,'event');
    line.append(element('span',description(row)),element('time',when(row.at)));
    refreshAction(line,row);
    host.append(line);
  }
  pager(host,start,data,n=>detail(data.address,n));
  host.append(button('목록으로 돌아가기',()=>{
    const active=document.querySelector('nav [aria-pressed=true]');
    active.focus({preventScroll:true});
    active.closest('.sheet').scrollIntoView({block:'start'});
  },'to-list'));
  if(focus){
    $('ip').value='';
    host.focus({preventScroll:true});
    host.scrollIntoView({block:matchMedia('(max-width:900px)').matches?'start':'nearest'});
  }
}
$('login').onsubmit=e=>{
  e.preventDefault();
  run(async()=>{
    const key=$('key').value.trim();
    $('key').value='';
    await api('login',{key});
    await list();
  });
};
$('logout').onclick=()=>run(async()=>{await api('logout');lock()});
$('search').onsubmit=e=>{
  e.preventDefault();
  run(async()=>{
    selected=undefined;
    $('detail').replaceChildren();
    markSelection();
    await detail($('ip').value.trim(),0,true);
  });
};
$('refresh').onclick=()=>run(async()=>{
  await list();
  if(selected)await detail(selected.address,detailOffset);
});
for(const item of document.querySelectorAll('nav button'))item.onclick=()=>run(()=>{filterIP=undefined;return list(0,item.dataset.tab)});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
run(()=>list());
