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
function dailyReading(){
  return state.log.find(r=>!r.kind && r.day===day() && r.name===state.name && r.date===state.date);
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
function startEdition(letter){
  if(!edition){
    const saved=dailyReading();
    if(saved){entry=saved;show('result');return}
    show('sky');
  }else if(edition===3){

    dealPrint(letter.info,letter.q);
  }
  else if(!state.date)profile(()=>show('sky'));
  else show('sky');
}
function historyList(){
  dialog('<h2>읽은 기록</h2>'+(state.log.map((r,i)=>{
    const label=editions[r.kind||0].name;
    const detail=r.kind===3?r.topic:r.kind===1?r.year+'년':r.kind===2?r.name:r.name+' · '+cards[r.card][0];
    return '<button class="entry" onclick="openRecord('+i+')">'+r.day+'<br>'+label+' · '+esc(detail)+arrow(pref.arrow)+'</button>';
  }).join('')||'<p>아직 펼쳐 본 판본이 없어요.</p>'));
}
function openRecord(i){
  box.close();
  entry=state.log[i];
  selectEdition(entry.kind||0);
  if(entry.spread){
    show('sky',{...entry.spread,birth:entry.date,time:entry.time||''});
  }else if(entry.kind)renderReading(entry); else show('result');
}
function printPage(content){
  stamp++;page='edition';busy=false;
  document.body.className='edition';
  app.innerHTML='<main class="pages" tabindex="-1">'+content+'</main>';
  window.scrollTo(0,0);
  app.firstChild.focus({preventScroll:true});
}
function heading(title,caption){
  return '<div class="edition-label">'+editions[edition].en.toUpperCase()+'　/　'+editions[edition].name+'</div><h2>'+esc(title)+'</h2><p>'+esc(caption)+'</p>';
}
const replies = [
  [/이직|퇴사|옮길/,'이직','새 직장에서 꼭 얻고 싶은 조건을 하나 적어 보세요. 지금의 답답함이 사라져도 그곳이 여전히 끌리는지가 첫 번째 단서예요.'],
  [/연락|재회|다시 만나/,'연락','다시 말을 건네고 싶다면 답을 재촉하지 않는 짧은 안부는 어때요? 상대가 거리를 원했다면 그 마음을 먼저 존중해 주세요.'],
  [/연애|좋아|사랑|썸|고백/,'사랑','상대의 마음을 추측하는 대신 함께하고 싶은 일을 가볍게 제안해 보세요. 만날 시간을 함께 내는지에 마음의 방향이 드러나요.'],
  [/사이|관계|친구|가족|부모|동료|싸웠/,'관계','서운했던 장면 하나만 떠올려 보세요. 상대의 의도보다 그 순간 어떤 말이 필요했는지부터 전해 보는 게 좋아요.'],
  [/시험|합격|공부|진학/,'공부','가장 자주 막히는 문제를 다시 펼쳐 보세요. 새로운 진도를 나가는 일보다 익숙한 실수를 하나 줄이는 데서 자신감이 돌아올 수 있어요.'],
  [/회사|일자리|직장|취업|진로|면접|커리어/,'일과 진로','시간이 빨리 흘렀던 업무와 유독 기운이 빠졌던 업무를 나란히 적어 보세요. 다음 자리를 고를 때 직함보다 선명한 기준이 될 거예요.'],
  [/선택|할까|갈까|고를|결정/,'선택','돌아올 수 있는 선택과 되돌리기 어려운 선택을 나눠 보세요. 가볍게 시험해 볼 수 있는 쪽에 먼저 시간을 내 보세요.'],
  [/./,'일상','지금 바라는 변화가 내일 아침에 찾아온다면 가장 먼저 무엇이 달라질까요? 그 장면에서 오늘 직접 할 수 있는 일 하나를 골라 보세요.']
];
function dealPrint(info,question=''){
  const e=editions[edition], count=e.roles.length;
  const {order:draw,reversed}=window.press.shuffleDeck(printDeck.length),chosen=[];
  printPage(heading('마음이 가는 세 장을.',e.roles.join('　·　'))+
    '<div class="drawGrid">'+draw.map((_,i)=>'<button aria-label="'+(i+1)+'번째 카드" aria-pressed="false"></button>').join('')+
    '</div><p id="drawStatus" aria-live="polite"></p><button id="redo" class="plain">다시 섞기</button><button id="publish" class="inkButton">판본 펼치기</button>');
  const buttons=[...app.querySelectorAll('.drawGrid button')];
  function sync(){
    buttons.forEach((b,i)=>{
      const pos=chosen.indexOf(i);
      b.setAttribute('aria-pressed',pos>=0);
      b.dataset.number=pos<0?'':pos+1;
      b.disabled=pos<0&&chosen.length===count;
    });
    $('drawStatus').textContent=chosen.length+' / '+count+'　'+(e.roles[chosen.length]||'모두 골랐어요. 다시 누르면 선택이 풀려요.');
    $('publish').disabled=chosen.length!==count;
  }
  buttons.forEach((b,i)=>b.onclick=()=>{
    const pos=chosen.indexOf(i);
    if(pos>=0)chosen.splice(pos,1);else if(chosen.length<count)chosen.push(i);
    sync();
  });
  sync();
  $('redo').onclick=()=>dealPrint(info,question);
  $('publish').onclick=()=>{
    if(chosen.length!==count)return;
    $('publish').disabled=true;
    const r={...info,kind:edition,day:day(),name:state.name||'방문자',date:state.date,draw:chosen.map(i=>draw[i]),reversed:chosen.map(i=>reversed[draw[i]]),phase:lunarState(new Date()).index};
    state.log.unshift(r);renderReading(r,question);
  };
}
function renderReading(r,question=''){
  const e=editions[r.kind];
  const title='마음에 보낸 답신';
  const lines=r.draw.map((id,i)=>{
    const card=printDeck[id];
    const reversed=r.reversed?.[i]===true;
    const note=reversed?window.press.cardNote(card[0],true):null;
    const line=note?note.text:card[i+3];
    return '<article><img '+(reversed?'style="rotate:180deg" ':'')+'src="'+asset('deck/'+card[0]+'.webp')+'" alt="'+card[1]+'"><div><small>'+e.roles[i]+'　/　'+card[1]+' · '+window.press.directionLabel(reversed)+'</small><h3>'+(note?note.meaning:card[2])+'</h3><p>'+line+'</p></div></article>';
  }).join('');
  const sky=phases[r.phase]+' 아래서 쓴 편지　·　'+r.topic;
  const intro=(question?'<blockquote>'+esc(question)+'</blockquote>':'')+'<p>'+esc(r.reply)+'</p><p>지금의 달이 건네는 화두는 ‘'+phaseNotes[r.phase]+'’입니다.</p>';
  printPage('<div class="report kind'+r.kind+'">'+heading(title,sky+'　 /　'+r.day)+intro+lines+
    '<p class="fineprint">천체 위치는 근삿값이며 카드 해석은 가볍게 참고해 주세요.</p></div><button class="plain" id="returnEdition">표지로</button><button id="records" class="plain">읽은 기록</button><button class="inkButton" id="printReport">인쇄 · PDF</button>');
  $('returnEdition').onclick=()=>selectEdition(edition);
  $('records').onclick=historyList;
  $('printReport').onclick=()=>window.print();
}
