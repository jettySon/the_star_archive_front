// The cover stays mounted, including the original hand-lettered daily edition.
const editions = [
  {name:'오늘의 운세',en:'Daily Horoscope',plate:'nib',title:['아직 읽지 않은','오늘'],letters:['unread','today'],deck:'태어난 날의 별과 오늘 뽑은 한 장의 타로.'},
  {name:'신년 운세',en:'Annual Edition',plate:'ticket',art:'annual',letters:['titles/annual','titles/months'],deck:'세 장의 카드로 짚어 보는 열두 달의 흐름.',title:['아직 펼치지 않은','열두 달'],roles:['올해의 주제','열리는 기회','실천할 일']},
  {name:'종합 운세',en:'Life Portrait',plate:'instrument',art:'life',title:['별이 기억하는','당신'],letters:['titles/life','titles/you'],deck:'태어난 날의 하늘에 새겨진 기질과 재능.',roles:['기질','숨은 재능','관계','일과 성장','풍요']},
  {name:'고민 상담',en:'The Oracle',plate:'letter',art:'letter',title:['별에게 부치는','편지'],letters:['titles/oracle','titles/mail'],deck:'질문 하나에 세 장의 카드로 보내는 답장.',roles:['지금의 상황','놓치고 있는 점','생각해 볼 선택']}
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
    document.querySelector('.switch button')?.focus({preventScroll:true});
  }else if(edition===3){

    dealPrint(letter.info,letter.q);
  }
  else if(!state.date)profile(prepareReading);
  else prepareReading();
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
  if(entry.kind)renderReading(entry); else show('result');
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
function prepareReading(){
  const year=Number(day().slice(0,4));
  const annual=edition===1;
  const values=[year,year+1];
  const recommended=recommendedYear();
  const previous=()=>state.log.find(r=>r.kind===edition && r.date===state.date && r.name===state.name && (!annual||r.year===Number($('annualYear').value)));
  printPage('<div class="preface"><img src="'+asset(editions[edition].art+'.webp')+'" alt=""><section>'+
    heading(annual?'어느 해를 펼칠까요?':state.name+' 님의 탄생 기록',annual?'세 장의 카드로 한 해의 주제와 기회, 실천할 일을 읽어요.':'태어난 날의 하늘과 다섯 장의 카드로 기질과 재능, 관계와 일, 풍요를 살펴봐요.')+
    (annual?'<select id="annualYear" aria-label="운세 연도">'+values.map(y=>'<option '+(y===recommended?'selected':'')+' value="'+y+'">'+y+'년</option>').join('')+'</select>':'')+
    '<p>'+state.date+'　·　'+zodiac[sign(state.date)]+'자리　·　'+phases[phase(state.date)]+'</p>'+
    '<button class="inkButton" id="begin"></button><button class="plain" id="editBirth">프로필 수정</button></section></div>');
  const refresh=()=>$('begin').textContent=previous()?'저장한 판본 읽기':'카드 고르기';
  if(annual)$('annualYear').onchange=refresh;
  refresh();
  $('editBirth').onclick=()=>profile(prepareReading);
  $('begin').onclick=()=>{const old=previous();if(old)renderReading(old);else dealPrint(annual?{year:Number($('annualYear').value)}:{})};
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
  const draw=printDeck.map((_,i)=>i),chosen=[];
  for(let i=draw.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[draw[i],draw[j]]=[draw[j],draw[i]];
  }
  printPage(heading('마음이 가는 '+(count===3?'세':'다섯')+' 장을.',e.roles.join('　·　'))+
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
    const r={...info,kind:edition,day:day(),name:state.name||'방문자',date:state.date,draw:chosen.map(i=>draw[i]),phase:lunarState(new Date()).index};
    state.log.unshift(r);renderReading(r,question);
  };
}
const themes=['낯선 곳으로 가는 첫걸음','답을 찾아가는 고요한 시간','서로 다른 두 가지의 조화','오래 품은 바람의 회복','스스로 정한 경계 너머','선명하게 말하는 힘','기쁨을 나누는 사람들','정성껏 가꾼 일상의 결실'];
const talents=['처음 만난 환경에서도 길을 내는','남들이 지나친 단서에서 답을 찾는','서로 다른 의견을 조율하는','긴 기다림에도 가능성을 알아보는','익숙한 규칙을 새롭게 바라보는','복잡한 생각을 또렷한 말로 옮기는','혼자였던 사람들을 한자리에 모으는','작은 수고를 쌓아 결실을 맺는'];
const lifeLines=[
  t=>t+' 성향이 있어요. 가장 편안할 때 그 모습이 자연스럽게 드러나요.',
  t=>t+' 재능을 살려 보세요. 남들이 자꾸 부탁해 오는 일에 그 재능이 숨어 있을지 몰라요.',
  t=>t+' 모습에 사람들이 끌려요. 가까운 사람에게는 나도 어떤 도움이 필요한지 알려 주세요.',
  t=>t+' 능력이 돋보이는 일을 눈여겨보세요. 최근에 몰입했던 경험이 좋은 이정표가 돼요.',
  t=>t+' 힘은 생활을 넉넉하게 해 주는 자산이에요. 그 일을 꾸준히 할 시간을 남겨 두세요.'
];
function annualCalendar(r){
  const natal=lunarState(new Date(r.date+'T03:00:00Z')).longitude;
  const advice=['한동안 미뤄 둔 대화에 먼저 말을 건네 보세요.','좋아하는 일에 시간을 조금 더 내 보세요.','결심을 작게 시험해 볼 때예요.','익숙한 울타리 밖에서 배울 기회를 찾아보세요.','지금까지 이어 온 약속을 다시 살펴보세요.'];
  return '<h3>열두 달의 천문 달력</h3><p>매월 15일 서울 정오에 태어난 날의 태양과 황경이 가장 가까운 행성을 골랐어요.</p><div class="months">'+Array.from({length:12},(_,m)=>{
    const sky=lunarState(new Date(Date.UTC(r.year,m,15,3)));
    const delta=p=>Math.abs(idx(p.longitude-natal+180,360)-180);
    const planets=sky.planets();
    const closest=planets.slice().sort((a,b)=>delta(a)-delta(b))[0];
    return '<section><b>'+(m+1)+'월</b>　'+(closest?closest.body+' · '+delta(closest).toFixed(1)+'°':'')+'<p>'+phases[sky.index]+'의 화두는 ‘'+phaseNotes[sky.index]+'’. '+(closest?advice[planets.indexOf(closest)]:'')+'</p></section>';
  }).join('')+'</div>';
}
function renderReading(r,question=''){
  const e=editions[r.kind],letter=r.kind===3;
  const title=letter?'마음에 보낸 답신':r.kind===1?r.year+'년의 운세':r.name+' 님의 별자리 도감';
  const lines=r.draw.map((id,i)=>{
    const card=printDeck[id];
    const line=letter?card[i+3]:r.kind===2?lifeLines[i](talents[id]):[
      '올해를 관통하는 주제는 ‘'+themes[id]+'’입니다. '+card[3],
      '기회는 ‘'+themes[id]+'’의 모습으로 찾아와요. '+card[4],
      card[5]
    ][i];
    return '<article><img src="'+asset('deck/'+card[0]+'.webp')+'" alt="'+card[1]+'"><div><small>'+e.roles[i]+'　/　'+card[1]+'</small><h3>'+card[2]+'</h3><p>'+line+'</p></div></article>';
  }).join('');
  const sky=letter?phases[r.phase]+' 아래서 쓴 편지　·　'+r.topic:zodiac[sign(r.date)]+'자리　·　태어난 날의 '+phases[phase(r.date)];
  const intro=letter?(question?'<blockquote>'+esc(question)+'</blockquote>':'')+'<p>'+esc(r.reply)+'</p><p>지금의 달이 건네는 화두는 ‘'+phaseNotes[r.phase]+'’입니다.</p>':
    '<p>'+esc(r.name)+' 님의 별자리에서 읽은 ‘'+influences[sign(r.date)]+'’과 탄생일의 달이 상징하는 ‘'+phaseNotes[phase(r.date)]+'’을 함께 떠올려 보세요.</p>';
  printPage('<div class="report kind'+r.kind+'">'+heading(title,sky+'　 /　'+r.day)+intro+lines+(r.kind===1?annualCalendar(r):'')+
    '<p class="fineprint">천체 위치는 근삿값이며 카드 해석은 가볍게 참고해 주세요.</p></div><button class="plain" id="returnEdition">표지로</button><button id="records" class="plain">읽은 기록</button><button class="inkButton" id="printReport">인쇄 · PDF</button>');
  $('returnEdition').onclick=()=>selectEdition(edition);
  $('records').onclick=historyList;
  $('printReport').onclick=()=>window.print();
}
