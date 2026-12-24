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
    if(response.status===403&&(await response.json()).code==='BLOCKED')return location.reload();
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
function pausedForNewReading(saved){
  return !!ipUsage?.paused&&!saved?.gpt&&!usedOnIP()&&(edition!==3||lettersRemaining()>0);
}
function mountReadingPause(host){
  if(!host)return;
  host.innerHTML=`<section class="reading-pause" role="status">
    <div class="pause-sky" aria-hidden="true">
      <svg viewBox="0 0 258 120" fill="none" stroke="currentColor" stroke-width="1.1">
        <path d="M22 98H236M47 98a82 82 0 0 1 164 0M56 98a73 73 0 0 1 146 0" opacity=".6"/>
        <path d="M129 9v14M122 16h14M45 90v16M213 90v16"/>
        <path d="M139 36a23 23 0 1 0 11 31 24 24 0 0 1-11-31Z" fill="currentColor"/>
        <path d="m161 43 2.5 8 6.5 2-6.5 2-2.5 8-2.5-8-6.5-2 6.5-2ZM88 55l1.8 6.2 5.2 1.8-5.2 1.8L88 71l-1.8-6.2L81 63l5.2-1.8Z" fill="currentColor"/>
        <path d="M129 109q-14-12-48-13l6-12q29 0 42 11 13-11 42-11l6 12q-34 1-48 13Z" fill="#102e33"/>
        <path d="M129 95v14m-43-19q25 1 38 10m48-10q-25 1-38 10"/>
      </svg>
    </div>
    <div class="pause-copy">
      <h2>잠시 쉬어 갑니다</h2>
      <p>새 운세와 고민 상담을 기다리는 동안<br>지난 운세와 답신을 다시 읽어 보세요.</p>
      <button type="button" class="pause-history">${icon(4)}읽은 기록 보기</button>
    </div>
  </section>`;
  host.querySelector('.pause-sky').style.setProperty('--pause-sky','url('+(asset('press/fast-night.webp')||asset('press/nocturne.webp'))+')');
  host.querySelector('.pause-history').onclick=historyList;
}
function showReadingPause(){
  dialog('<div class="pause-slot"></div>','pause-heading');
  mountReadingPause(box.querySelector('.pause-slot'));
  box.querySelector('h2').id='pause-heading';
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
  if(pausedForNewReading(saved))showReadingPause();
  else if(saved)openRecord(saved);
  else if(usedOnIP()||(edition===3&&!lettersRemaining()))showUsageLimit();
  else if(!state.date)return false;
  else show('sky');
  return true;
}
const recordClock=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
const archiveDate=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',weekday:'short'});
const recordTime=r=>r.spread?.at??r.at;
function archiveRow(r){
  const kind=r.kind??0;
  const cards=kind===3?r.draw:kind?r.spread.picks:[r.card];
  const directions=kind===3?r.reversed:kind?r.spread.reversed:[r.reversed];
  const cardName=window.press.deck[cards[0]].name_ko;
  const title=(kind===1?r.year+'년 ':'')+editions[kind].name;
  const detail=cards.length===1?cardName+' · '+window.press.directionLabel(directions[0]):cardName+' 외 '+(cards.length-1)+'장';
  const status=pendingReadings.has(r)?'해석 중':r.gpt||r.example?'':'카드만 저장';
  const images=cards.slice(0,3).map((card,i)=>
    '<img loading="lazy" alt="" src="'+(asset('deck/thumb-'+window.press.deck[card].id+'.webp')||dailyArt({card}))+'" class="'+(directions[i]?'inverted':'')+'">').join('');
  return `<button class="entry archive-row" data-at="${recordTime(r)}">
    <span class="archive-hand" aria-hidden="true">${images}</span>
    <span class="archive-copy"><strong>${title}</strong><span>${detail}</span></span>
    <span class="archive-meta"><span>${esc(r.name)}</span><time>${recordClock.format(recordTime(r))}</time>
      ${status?'<small>'+status+'</small>':''}</span>
    ${svg(20,20,path('M7 4L13 10L7 16'))}
  </button>`;
}

function historyList(){
  showArchive(page==='home'?undefined:archiveOrigin);
}
function showArchive(position){
  const fromProfile=box.open&&!!box.querySelector('.profile-card');
  syncReadings();
  const back=fromProfile?`<button id="archive-back">${svg(20,20,path('M13 4L7 10L13 16'))}나의 열람증</button>`:
    `<small lang="en">${icon(4)} THE ARCHIVE</small>`;
  dialog(`<section class="reading-archive">
    <div class="archive-banner">${back}<h2 id="archive-heading">읽은 기록</h2><span id="archive-count" role="status"></span></div>
    <div class="archive-filters" role="group" aria-label="운세 종류">
      ${['전체','오늘','신년','종합','상담'].map((text,i)=>
        `<button type="button" data-kind="${i-1}" aria-label="${i?editions[i-1].name:'전체'}" aria-pressed="${!i}">${text}</button>`).join('')}
    </div>
    <div id="archive-list"></div>
    <div class="archive-note"></div>
  </section>`,'archive-heading');
  if(fromProfile)$('archive-back').onclick=()=>{profile();$('profile-history').focus()};
  const filters=box.querySelector('.archive-filters');
  filters.onclick=event=>{
    const button=event.target.closest('button');
    if(!button)return;
    // Keep the controls in place as the filtered list gets shorter.
    const panel=filters.parentElement;
    if(button.dataset.kind==='-1')panel.style.removeProperty('--archive-height');
    else if(!panel.style.getPropertyValue('--archive-height'))panel.style.setProperty('--archive-height',panel.offsetHeight+'px');
    filters.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');
    renderArchive();
  };
  $('archive-list').onclick=event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(!button.dataset.at){
      if(state.log.length){
        const all=filters.querySelector('button');
        all.click();
        all.focus();
      }else{
        box.close();
        selectEdition(0);
        requestAnimationFrame(()=>$('admit')?.focus());
      }
      return;
    }
    // A record may have moved while another tab saved a result.
    const item=state.log.find(r=>recordTime(r)===Number(button.dataset.at));
    if(item)openRecord(item);
    else renderArchive();
  };
  renderArchive();
  if(position&&state.log.length){
    filters.querySelector('[data-kind="'+position.kind+'"]').click();
    const list=$('archive-list');
    list.scrollTop=position.scroll;
    list.querySelector('[data-at="'+position.at+'"]')?.focus({preventScroll:true});
  }
}
function renderArchive(preserve=false){
  const list=$('archive-list');
  if(!list||!box.open)return;
  const filters=box.querySelector('.archive-filters');
  if(!state.log.length){
    filters.parentElement.style.removeProperty('--archive-height');
    filters.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false');
    filters.querySelector('button').setAttribute('aria-pressed','true');
  }
  const filter=Number(filters.querySelector('[aria-pressed=true]').dataset.kind);
  const items=state.log.filter(r=>filter===-1||(r.kind??0)===filter);
  const scroll=preserve?list.scrollTop:0;
  const focused=preserve&&list.contains(document.activeElement)?document.activeElement.dataset.at:null;
  const today=day();
  filters.hidden=!state.log.length;
  $('archive-count').textContent=items.length+'건';
  box.querySelector('.archive-note').textContent=historyFailed||profileMode==='unavailable'
    ?'일부 기록은 이 탭에서만 볼 수 있어요.':profileMode==='preview'?'미리보기 · 예시 기록이에요.':'기록은 이 브라우저에만 저장돼요.';
  let last='';
  list.innerHTML=items.map(r=>{
    let heading='';
    if(last!==r.day){
      last=r.day;
      const label=(today===last?'오늘 · ':'')+(last.slice(0,4)===today.slice(0,4)?'':last.slice(0,4)+'년 ')+
        archiveDate.format(new Date(last+'T00:00:00Z'));
      heading='<h3><time datetime="'+last+'">'+label+'</time></h3>';
    }
    return heading+archiveRow(r);
  }).join('')||`<div class="archive-empty">
    <img src="${asset('press/orbit.webp')}" alt="">
    <strong>${state.log.length?'아직 '+editions[filter].name+' 기록이 없어요':'아직 읽은 기록이 없어요'}</strong>
    ${state.log.length?'':'<p>운세를 읽거나 상담을 받으면 여기에 모아둘게요.</p>'}
    <button>${state.log.length?'전체 기록 보기':'오늘의 운세로 가기'}${arrow(0)}</button>
  </div>`;
  list.scrollTop=scroll;
  if(focused)(list.querySelector('[data-at="'+focused+'"]')??filters.querySelector('[aria-pressed=true]')).focus({preventScroll:true});
}
// The in-memory trail holds positions and record keys, never the question or a profile.
let archiveOrigin,returnPosition;
function archivePosition(){
  const list=$('archive-list');
  return {
    fromProfile:!!$('archive-back'),scroll:list.scrollTop,
    kind:box.querySelector('.archive-filters [aria-pressed=true]').dataset.kind,
    at:document.activeElement?.dataset.at
  };
}
function reportPosition(){
  if(!entry||page==='home'||(page==='sky'&&!entry.spread))return;
  const sheet=document.querySelector('.sp-page')||document.scrollingElement;
  const details=document.querySelectorAll('.pages details,.day-paper details,.rp-sheet details');
  return {at:recordTime(entry),origin:archiveOrigin,top:sheet?.scrollTop??scrollY,
    end:sheet&&sheet.scrollHeight-sheet.clientHeight-sheet.scrollTop<8,
    expanded:Array.from(details,d=>d.open)};
}
function restoreReport(position){
  const r=state.log.find(item=>recordTime(item)===position.at);
  // Traversal must never silently retry a failed or discarded paid request.
  if(!r||(!r.draw&&!r.gpt&&!r.example&&!pendingReadings.has(r)&&document.body.dataset.gpt==='enabled'))return false;
  presentRecord(r,position.origin);
  returnPosition=position;
  // Letters render synchronously. React reports first mount their spread and
  // focus the cover, so restore those after the child layout effects have run.
  if(r.draw)restorePosition();
  return true;
}
function restorePosition(){
  if(!returnPosition||!entry||recordTime(entry)!==returnPosition.at)return;
  const position=returnPosition;
  returnPosition=undefined;
  const details=document.querySelectorAll('.pages details,.day-paper details,.rp-sheet details');
  details.forEach((d,i)=>{d.open=!!position.expanded[i]});
  const sheet=entry.spread?document.querySelector('.sp-page'):document.scrollingElement;
  if(sheet)sheet.scrollTop=position.end?sheet.scrollHeight:position.top;
}
window.addEventListener('press:render',restorePosition);
function backFromReading(){
  const origin=archiveOrigin;
  if(!origin){
    selectEdition(edition);
    requestAnimationFrame(()=>$('admit')?.focus({preventScroll:true}));
    return;
  }
  if(!origin.previous||!restoreReport(origin.previous))selectEdition(origin.edition);
  if(origin.fromProfile)profile();
  showArchive(origin);
}
function openRecord(record){
  const fromList=box.open&&$('archive-list');
  if(fromList&&page!=='home'&&entry===record){
    box.close();
    // Reopening a completed letter from history must omit the original question.
    if(record.kind===3&&record.gpt&&$('letter-copy')?.querySelector('blockquote'))renderReading(record);
    checkSavedUpdate(record);
    return;
  }
  const origin=fromList?{...archivePosition(),edition,at:recordTime(record),
    previous:reportPosition(),depth:readingDepth()+1+Number(!!$('archive-back'))}:undefined;
  presentRecord(record,origin);
}
function presentRecord(record,origin){
  box.close();
  selectEdition(record.kind||0);
  entry=record;
  archiveOrigin=origin;
  displaySaved();
  checkSavedUpdate(record);
}
async function checkSavedUpdate(record){
  if(!record.ticket||!record.gpt||record.example||document.body.dataset.gpt!=='enabled')return;
  try{
    const response=await fetch('./guest/press/update',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ticket:record.ticket,version:record.version??0}),redirect:'error',signal:AbortSignal.timeout?.(5000)});
    if(!response.ok)return;
    const {reflection,version}=await response.json();
    syncReadings();
    if(!state.log.includes(record)||!Number.isSafeInteger(version)||version<=(record.version??0)||
       !window.press.validReflection(record.kind,reflection))return;
    Object.assign(record,{gpt:reflection,version});
    persistReading(record,true);
    if(entry===record&&page!=='home'&&!box.open)displaySaved();
  }catch{} // Reopening must still work with the local copy if the network is unavailable.
}
function displaySaved(){
  if(entry.spread){
    show('sky',{...entry.spread,reader:entry.name,birth:entry.date,time:entry.time||''});
  }else if(entry.kind)renderReading(entry); else show('result');
}
function printPage(content){
  if(page==='sky')window.dispatchEvent(new Event('press:leave-sky'));
  page='edition';
  syncLinks(edition);
  document.body.className='edition';
  app.innerHTML='<main class="pages" tabindex="-1">'+content+'</main>';
  window.scrollTo(0,0);
  app.firstChild.focus({preventScroll:true});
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
function letterFace(r,i){
  const card=r.draw[i],direction=window.press.directionLabel(r.reversed[i]);
  return `<img class="letter-face" data-reversed="${r.reversed[i]}" src="${dailyArt({card})}"
    alt="${esc(window.press.deck[card].name_ko)} · ${direction}">`;
}

function waitingLetter(r){
  return `<div class="reading-night letter-night">
    <img class="reading-vault" src="${asset('press/night-vault.webp')}" alt="">
    <img class="reading-shore" src="${asset('press/night-shore.webp')}" alt="">
    <div class="day-head">
      <button data-home aria-label="별도서관 홈"><img src="${asset('press/observatory-wide-light.svg')}" alt="My Star Archive"></button>
      <button data-back data-action="back">${archiveOrigin?'읽은 기록':'처음으로'}</button>
    </div>
    <div class="press-wait" role="status" aria-live="polite">
      <div class="letter-scene" aria-hidden="true">
        <span lang="en">THE ORACLE</span>
        <svg viewBox="-300 -225 600 450" fill="none" stroke="currentColor">
          <circle r="203" stroke-dasharray="1 5"/><circle r="195"/>
          <ellipse rx="294" ry="105" transform="rotate(-12)"/><ellipse rx="294" ry="105" transform="rotate(12)" stroke-dasharray="1 4"/>
          <path d="M-26 -195H26M0 -219V-171"/>
          <path fill="currentColor" d="M0 -213Q2 -196 13 -195Q2 -194 0 -177Q-2 -194 -13 -195Q-2 -196 0 -213"/>
        </svg>
        <div class="letter-hand">${r.draw.map((_,i)=>letterFace(r,i)).join('')}</div>
        <div class="letter-mail"><img src="${asset('press/envelope.webp')}" alt=""><img src="${asset('press/moon-seal.webp')}" alt=""></div>
        ${Array.from({length:12},(_,i)=>`<i style="--angle:${i*30}deg;--delay:${-(i*7%12)*.36}s"></i>`).join('')}
      </div>
      <strong>세 장의 카드를 읽고 있어요</strong>
    </div>
  </div>`;
}

function letterHeading(r,question){
  const date=r.day.replaceAll('-','.');
  const quote=question?`<blockquote>${esc(question)}</blockquote>`:'';
  const prompt=question.length>42?`<details class="letter-question"><summary>보낸 고민<span>${esc(Array.from(question).slice(0,22).join(''))}…</span></summary>${quote}</details>`:quote;
  return `<div class="letter-heading">
    <div class="letter-post" aria-hidden="true"><img src="${asset('press/seal.webp')}" alt="">
      <svg viewBox="0 0 170 100" fill="none" stroke="currentColor">
        <circle cx="57" cy="50" r="46"/><circle cx="57" cy="50" r="41"/>
        <path id="post-arc" d="M23 50a34 34 0 0 1 68 0" stroke="none"/>
        <text><textPath href="#post-arc" startOffset="50%">STAR ARCHIVE</textPath></text>
        <text x="57" y="55">${date}</text><path d="M20 40H94M20 62H94M49 76H65M57 68V84"/>
        ${[34,44,54,64].map(y=>`<path d="M106 ${y}q13 -8 28 0t30 0"/>`).join('')}
      </svg>
    </div>
    <div class="letter-kicker" lang="en">THE ORACLE</div>
    <h1>당신에게 도착한 편지</h1>
    <div class="letter-date">${r.example?'미리보기　·　':''}<time>${date}</time>　✦　${phases[r.phase]}</div>
  </div>${prompt}`;
}

function letterText(r,question,gpt){
  const cards=r.draw.map((id,i)=>{
    const role=editions[3].roles[i],name=window.press.deck[id].name_ko;
    const label=`<span class="letter-role"><i>${['I','II','III'][i]}</i>${role}</span>`;
    const face=letterFace(r,i);
    const caption=`<span class="letter-caption">${esc(name)}<small>${window.press.directionLabel(r.reversed[i])}</small></span>`;
    return `<article>${gpt?`<button data-card="${i}" aria-controls="letter-part-${i}">${label}${face}${caption}</button>`:label+face+caption}</article>`;
  }).join('');
  const hand=`<div class="letter-spread" role="group" aria-label="선택한 세 장의 카드">${cards}</div>`;
  const heading=letterHeading(r,question);
  if(!gpt)return heading+hand;
  const chapters=gpt.details.map((d,i)=>`<section class="letter-chapter" id="letter-part-${i}" tabindex="-1">
    <div class="letter-role"><i>${['I','II','III'][i]}</i>${editions[3].roles[i]} · ${esc(window.press.deck[r.draw[i]].name_ko)}</div>
    <h3>${esc(d.title)}</h3><p>${esc(d.reading)}</p><p class="letter-sign">${esc(d.action)}</p>
  </section>`).join('');
  const [first,...rest]=gpt.passage.split(/(?<=[.!?。！？])\s+/u);
  return heading+`
    <div class="letter-answer"><h2>별도서관의 답신</h2>
      <p class="letter-lead"><strong>${esc(first)}</strong>${rest.length?' '+esc(rest.join(' ')):''}</p>
    </div>
    ${hand}
    <h2 class="letter-divider">앞으로의 전개</h2>${chapters}
    <section class="letter-ending"><h2>고민에 대한 조언</h2><p>${esc(gpt.action)}</p>
      <div><img src="${asset('press/quill.webp')}" alt="">별도서관 드림</div>
    </section>
    <details class="daily-evidence"><summary>세 장을 이렇게 읽은 이유</summary>
      <p>${esc(gpt.reason)}</p><p>${esc(gpt.question)}</p>
      ${skyConnection(gpt)}
      ${gpt.details.map((d,i)=>d.basis?`<p><b>${editions[3].roles[i]}</b>　${esc(d.basis)}</p>`:'').join('')}
    </details>
    <p class="reading-credit">별도서관 운세 해석 시스템</p>
    <p class="fineprint">천체 위치는 근삿값이며 카드 해석은 가볍게 참고해 주세요.</p>`;
}

function renderReading(r,question=''){
  entry=r;
  const request={spread:'ORACLE',chart:window.press.readingChart(r.date,r.time,r.at),question,
    cards:r.draw.map((id,i)=>({id:window.press.deck[id].id,reversed:r.reversed[i]}))};
  printPage(`<div class="letter-nav"><button data-action="back">${archiveOrigin?'읽은 기록':'처음으로'}</button></div>
    <div class="report kind3" id="letter-copy"></div>
    <div class="report-actions" role="group" aria-label="고민상담 결과 메뉴">
      <button data-action="cover" id="returnEdition">처음으로</button>
      <button data-action="records" id="records" aria-haspopup="dialog">읽은 기록</button>
      <button data-action="print" id="printReport">인쇄 · PDF</button>
    </div>`);
  app.querySelector('[data-action="back"]').onclick=backFromReading;
  const target=$('letter-copy');
  target.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-back'))backFromReading();
    if(button.hasAttribute('data-home'))selectEdition(0);
    if(button.dataset.card!==undefined){
      const chapter=$(button.getAttribute('aria-controls'));
      chapter.focus({preventScroll:true});
      chapter.scrollIntoView({block:'start'});
    }
  });
  writeReading(r,target,request,gpt=>letterText(r,question,gpt),[$('printReport')]);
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
  record.paused=!!ipUsage?.paused;
  if(record.paused)return;
  const response=await fetch('./guest/press/reflection',{method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(request),redirect:'error',signal:AbortSignal.timeout?.(160000)});
  if(response.status===403&&(await response.json()).code==='BLOCKED')return location.reload();
  if(!response.ok&&response.status!==429&&response.status!==503)return;
  const {reflection,code,usage,ticket}=await response.json();
  if(usage){usageRevision++;ipUsage=usage}
  if(response.status===503){record.paused=code==='READING_PAUSED';return}
  if(response.status===429){record.limited=code==='FREE_LIMIT';return}
  if(!api.validReflection(record.kind,reflection))return;
  record.gpt=reflection;
  if(ticket)Object.assign(record,{ticket,version:0});
  persistReading(record,true);
}
function requestReading(record,request){
  if(!pendingReadings.has(record)){
    const run=()=>sendReading(record,request);
    // Reuse any result saved by another tab before starting the request.
    const task=navigator.locks?navigator.locks.request('star-archive.press.'+(record.kind||0),run):run();
    pendingReadings.set(record,task.catch(()=>{}).finally(()=>{
      pendingReadings.delete(record);
      renderArchive(true);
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
    target.innerHTML=waitingLetter(record);
    window.scrollTo(0,0);
    const caption=target.querySelector('.letter-night strong');
    const writing=setTimeout(()=>{caption.textContent='당신에게 보낼 답장을 쓰고 있어요'},3500);
    try{await pendingReadings.get(record)}
    finally{clearTimeout(writing)}
  }
  if(!target.isConnected)return;
  for(const button of controls)button.disabled=!record.gpt;
  if(record.gpt){
    target.innerHTML=render(record.gpt);
    if(!box.open)target.parentElement.focus({preventScroll:true});
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      target.animate?.([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:520,easing:'ease-out'});
    return;
  }
  if(record.limited){
    target.innerHTML='<div class="press-wait" role="status">'+window.press.letterLimitTitle+'. '+window.press.letterLimitNote+'<button type="button">읽은 기록 보기</button></div>';
    target.querySelector('button').onclick=historyList;
    return;
  }
  if(record.paused||ipUsage?.paused){mountReadingPause(target);return}
  target.innerHTML='<div class="press-wait" role="status">답신을 불러오지 못했어요. '+
    (canSend?'<button type="button">다시 시도</button>':'질문 원문이 남아 있지 않아 다시 상담하려면 새 편지를 써 주세요.')+'</div>'+render(null);
  if(canSend)target.querySelector('button').onclick=()=>writeReading(record,target,request,render,controls);
}
