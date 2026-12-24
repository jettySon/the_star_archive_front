const $=id=>document.getElementById(id),app=$('app'),box=$('modal')
const svg=(w,h,s,k='glyph')=>`<svg class="${k}" aria-hidden="true" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`
const path=d=>'<path d="'+d+'"/>',solid=d=>'<path d="'+d+'" stroke="none" fill="currentColor"/>',circ=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`
const star=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/10})">${solid('M0 -10Q1 -1 10 0Q1 1 0 10Q-1 1 -10 0Q-1 -1 0 -10')}</g>`
const rays=(n,r,len)=>Array.from({length:n},(_,i)=>`<path transform="rotate(${360*i/n} 20 20)" stroke-width=".95" d="M20 ${20-r}v-${i%2?len*.56:len}"/>`).join('')
const orbit='<ellipse cx="20" cy="20" rx="19" ry="6" transform="rotate(-24 20 20)"/>'
const symbols=[
rays(32,12,8)+circ(20,20,10)+solid('M24 11A10 10 0 0 1 24 29Q13 20 24 11'),
path('M2 25H38M6 29H34M12 33H28M17 37H23M10 25A10 10 0 1 1 30 25M20 3V11M5 10L11 16M35 10L29 16M2 19L6 20M38 19L34 20M12 6L14 11M28 6L26 11'),
circ(20,20,14)+orbit+'<ellipse cx="20" cy="20" rx="7" ry="14" transform="rotate(19 20 20)"/>'+path('M26 2L14 38')+circ(33,11,2),
path('M12 32L6 34L1 10L10 8M15 30H10V5H24V8M16 8L36 11L32 37L12 34Z')+star(24,22,9),
path('M20 11Q12 5 4 7L2 31Q12 29 20 34Q28 29 38 31L36 7Q28 5 20 11V34M6 11Q13 10 17 14M34 11Q27 10 23 14M6 16L16 19M34 16L24 19M6 21L16 24M34 21L24 24'),
path('M5 36Q7 29 14 26V23Q8 19 10 11Q12 2 22 5Q29 6 29 13L33 18L29 19L28 24L22 25Q21 31 30 36ZM11 16Q21 14 22 6')+star(32,6,6),
circ(20,20,17)+circ(20,20,14)+star(20,20,13)+path('M13 13L27 27M13 27L27 13'),
orbit+'<g transform="rotate(48 20 20)">'+orbit+'</g>'+circ(4,26,2)+circ(36,26,2)+star(20,20,5),
path('M25 3A17 17 0 1 0 37 25A15 15 0 0 1 25 3Z')+star(28,14,7)+star(20,19,3),
star(20,20,20)+path('M10 10L30 30M10 30L30 10')+circ(20,20,8),
path('M1 20Q20 -3 39 20Q20 43 1 20ZM20 1V5M20 35V39M7 6L10 9M30 31L33 34M33 6L30 9M10 31L7 34')+circ(20,20,8)+star(20,20,6),
circ(20,20,16)+path('M20 0V7M20 33V40M0 20H7M33 20H40M10 30L17 17L30 10L23 23Z')+solid('M17 17L30 10L23 23Z')]
const icon=i=>svg(40,40,symbols[i])
const logo=i=>[icon(0),svg(40,40,path('M15 3H3V15M25 3H37V15M3 25V37H15M37 25V37H25')+symbols[9]),icon(2)][i]
const arrow=i=>svg(90,24,star(9,12,8)+path('M16 12H74')+[
circ(31,12,1.5)+circ(53,12,1.5),path('M9 1V23M1 4L17 20M1 20L17 4'),path('M36 2A10 10 0 0 1 36 22Q48 12 36 2Z'),path('M19 12Q33 1 46 12T73 12Q59 1 46 12T19 12'),'<circle cx="41" cy="12" r="10" stroke-dasharray="1 4"/>',orbit.replace('20" cy="20','40" cy="12').replace('-24 20 20','-24 40 12')][i]+path('M70 12L76 8L89 12L76 16Z')+solid('M70 12H89L76 16Z'),'nib')
const moons=()=>'<div class="luna" aria-hidden="true">'+[155,327,502,676,850,1027,1201,1376].map(x=>'<i style="background-position:'+((x-66)/1404*100)+'% 37.1%"></i>').join('')+'</div>'
const styles=['입장권','먹판','천문도','장서표','밀랍 인장','광선']
function face(i,label){
let shape=['M9 1H311Q311 9 319 9V59Q311 59 311 67H9Q9 59 1 59V9Q9 9 9 1Z','M15 1H305L319 15V53L305 67H15L1 53V15Z','M17 1H303Q303 17 319 17V51Q303 51 303 67H17Q17 51 1 51V17Q17 17 17 1Z'][i%3]
if(i===4)shape='M34 6H286A28 28 0 0 1 286 62H34A28 28 0 0 1 34 6'
let deco=[path('M54 4V64M266 4V64').replace('<path','<path stroke-dasharray="1 4"')+star(28,34,12)+star(292,34,12),path('M18 34H54')+star(53,34,5),path('M26 62Q160 -30 294 62M37 62Q160 17 283 62M67 62Q160 37 253 62M119 62Q160 39 201 62').replace('<path','<path opacity=".47"')+star(40,31,12)+star(280,31,12),star(32,34,10)+star(288,34,10),'<g fill="#a5230b" stroke="#84200c">'+circ(55,34,30)+'</g><g color="#ffe7b8">'+circ(55,34,25)+star(55,34,20)+'</g>'+path('M242 34H292')+circ(242,34,2),Array.from({length:9},(_,j)=>path('M15 34L48 '+(13+j*5)+'M305 34L272 '+(13+j*5))).join('')][i]
return svg(320,68,'<path fill="var(--plate)" d="'+shape+'"/><g transform="translate(5 4) scale(.969 .882)" stroke-width=".85">'+path(shape)+'</g><g stroke-width=".95">'+deco+'</g>','frame').replace('<svg ','<svg preserveAspectRatio="none" ')+ '<span>'+label+'</span>'+(i===1?arrow(pref.arrow):'')
}
const pref={arrow:0}
const profileKey='star-archive.press.profile.v1'
const emptyState=()=>({name:'',date:'',readerTime:'',log:[]})
let state=emptyState(),page='home',entry
let historyFailed=false,pendingProfile=false,profileMode='preview'
function esc(s){let e=document.createElement('span');e.textContent=s;return e.innerHTML}
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})
const zodiac=['염소','물병','물고기','양','황소','쌍둥이','게','사자','처녀','천칭','전갈','사수']
function sign(d){let [,m,n]=d.split('-').map(Number);return (m-1+(n>=[20,19,21,20,21,21,23,23,23,23,22,22][m-1]))%12}
function dialog(content,labelledBy){
 if(labelledBy)box.setAttribute('aria-labelledby',labelledBy);
 else box.removeAttribute('aria-labelledby');
 box.innerHTML='<button class="close press-close" aria-label="닫기" onclick="box.close()"><i aria-hidden="true"></i></button>'+content;
 box.scrollTop=0;
 if(!box.open)box.showModal();
 else box.querySelector('.close').focus();
}
function restoreProfile(){
 profileMode='local';
 try{state.log=window.press.loadHistory(day())}catch{historyFailed=true}
 let raw;
 try{raw=localStorage.getItem(profileKey)}catch{profileMode='unavailable';return}
 if(!raw)return;
 try{
   const {name,date,readerTime}=JSON.parse(raw);
   if(typeof name!=='string'||!name.trim()||name.length>12||
      typeof date!=='string'||!date||window.press.birthDate(date,day())!==date||
      typeof readerTime!=='string'||window.press.clockTime(readerTime)!==readerTime)return;
   Object.assign(state,{name:name.trim(),date,readerTime});
 }catch{} // Ignore malformed data and leave manual entry available.
}
function profileNotice(){
 if(profileMode==='preview')return '미리보기에서는 프로필을 저장하지 않아요.';
 if(profileMode==='unavailable')return '브라우저에 저장할 수 없어 이 탭에서만 프로필을 사용해요.';
 return '';
}
function saveProfile(){
 if(profileMode==='preview')return;
 const {name,date,readerTime}=state;
 try{
   localStorage.setItem(profileKey,JSON.stringify({name,date,readerTime}));
   pendingProfile=false;
   profileMode='local';
 }catch{profileMode='unavailable'}
}
// Preserve object identity for pending promises and any mounted report.
function syncReadings(){
 if(profileMode!=='local'||historyFailed)return;
 try{
   const id=r=>r.spread?.at??r.at;
   const existing=new Map(state.log.map(r=>[id(r),r]));
   state.log=window.press.loadHistory(day()).map(r=>{
     const live=existing.get(id(r));
     return live?Object.assign(live,r):r;
   });
 }catch{historyFailed=true}
}
window.addEventListener('storage',event=>{
 if(profileMode!=='local'||(event.key&&!event.key.startsWith('star-archive.press.')))return;
 syncReadings();
 renderArchive(true);
 refreshUsage();
 window.dispatchEvent(new Event('press:usage'));
});
function persistReading(record,update=false){
 if(profileMode==='preview'||!state.log.includes(record))return;
 try{window.press.saveReading(record,update)}catch{historyFailed=true}
}
function recordReading(record){
 state.log.unshift(record);
 if(pendingProfile)saveProfile();
 persistReading(record);
}
function profileSettings(){
 const online=document.body.dataset.gpt==='enabled';
 const hasData=!!(state.date||state.log.length);
 return `<details class="profile-settings">
   <summary>${hasData?'이용 안내 및 데이터 관리':'무료 이용 안내'}</summary>
   <p>오늘의 운세는 하루 한 번, 신년운세는 연도별 한 번, 종합운세는 한 번, 고민 상담은 총 3회까지 무료예요.${online?' 같은 와이파이를 쓰면 무료 이용 횟수가 공유될 수 있어요.':''}</p>
   ${online?'<p>오늘·신년·종합 운세는 요청 원문과 답변을 서버에 암호화해 최대 90일 보관하며, 관리자가 품질 확인을 위해 열람할 수 있어요.</p><p>관리자는 같은 카드로 해석을 다시 요청할 수 있어요. 고민 상담은 질문이 담긴 요청과 갱신한 답변을 암호화해 최대 90일 보관하고 관리자 화면에 내용을 표시하지 않아요. 기록 삭제는 이 브라우저에만 적용돼요.</p>':''}
   ${hasData?`<p>프로필을 수정해도 이전 기록에는 당시 정보가 남아요.</p>
   <button type="button" id="clear-profile" onclick="clearData()">프로필과 기록 지우기</button>`:''}
 </details>`;
}
function profile(next=page,justSaved=false){
 if(!state.date)return editProfile(next);
 const {name,date,readerTime}=state;
 const {id,label}=window.press.signFor(date);
 const [y,m,d]=date.split('-');
 const [h,min]=readerTime.split(':');
 const time=readerTime?(Number(h)<12?'오전 ':'오후 ')+(Number(h)%12||12)+'시 '+min+'분':'모름';
 const notice=profileNotice()||(pendingProfile?'운세를 보면 이 브라우저에 저장돼요.':'');
 const note=notice||(justSaved?'저장했어요.':'이 브라우저에 저장됨');
 const edit=svg(24,24,path('M4 16L16 4L20 8L8 20L3 21ZM13 7L17 11M12 21H21'));
 dialog(`<section class="profile-card">
   <div class="profile-banner">
     <div class="profile-heading">
       <small>${svg(24,24,star(12,12,10))} 나의 열람증</small>
       <h2 id="person-title" data-long="${name.length>6}">${esc(name)}${name.endsWith('님')?'':'<span> 님</span>'}</h2>
       <div class="profile-sign">${label} <i lang="en">${window.press.signName(id)}</i></div>
     </div>
     <div class="profile-emblem" aria-hidden="true">
       ${svg(144,144,'<g transform="translate(12 12) scale(3)">'+rays(72,18,2)+circ(20,20,17.4)+'</g>'+circ(72,72,62)+star(72,8,7)+star(72,136,7)+star(8,72,7)+star(136,72,7),'profile-rays')}
       <svg class="reader-portrait" viewBox="${window.press.portraitBox(id)}"><image href="${asset('press/natal-zodiac.webp')}" width="1448" height="1086"/></svg>
     </div>
   </div>
   <div class="profile-body">
     <div class="profile-status"><span role="status">${notice?'':svg(20,20,circ(10,10,8)+path('M6 10L9 13L14 7'))}${note}</span>
       <button id="edit-profile">${edit}프로필 수정</button>
     </div>
     <dl class="profile-facts">
       <div><dt><img alt="" src="${asset('press/natal-calendar.svg')}">생년월일</dt><dd>${y}년 ${Number(m)}월 ${Number(d)}일</dd></div>
       <div><dt><img alt="" src="${asset('press/natal-watch.svg')}">태어난 시간</dt><dd>${time}${readerTime?'<small>한국 시간</small>':''}</dd></div>
     </dl>
     <button id="profile-history" class="register">${icon(4)}읽은 기록 보기<img alt="" src="${asset('arrow.svg')}"></button>
     ${profileSettings()}
   </div>
 </section>`,'person-title');
 $('edit-profile').onclick=()=>editProfile(next);
 $('profile-history').onclick=historyList;
}
function editProfile(next){
 const editing=!!state.date;
 dialog(`<div class="registry"><img src="${asset('press/orbit.webp')}" alt=""><div><small>MY STAR ARCHIVE</small><h2 id="person-title">${editing?'프로필 수정':'나의 하늘'}</h2></div></div>
   <div class="profile-scroll"><form id="person" autocomplete="off">
     <label>이름<input id="nickname" required maxlength="12" placeholder="별명도 좋아요"></label>
     <label>생년월일<input id="birth" type="date" required min="1900-01-01" max="${day()}"></label>
     <div class="profile-clock"><label for="birth-time">태어난 시간 <small>한국 시간</small></label>
       <label><input type="checkbox" id="time-unknown">모름</label></div>
     <input id="birth-time" type="time">
     <p>${profileNotice()||(editing?'수정해도 이전에 본 운세는 그대로 남아요.':'프로필과 운세 결과는 이 브라우저에 저장해요. 상담 질문은 브라우저 기록에 남지 않아요.')}</p>
     <div class="profile-actions">
       ${editing?'<button type="button" id="cancel-edit">취소</button>':''}
       <button class="register">${profileNotice()?'적용하기':editing?'변경사항 저장':'프로필 저장'}</button>
     </div>
   </form>`+(!editing?profileSettings():'')+'</div>','person-title');
 $('nickname').value=state.name;
 $('birth').value=state.date;
 const clock=$('birth-time'), unknown=$('time-unknown');
 clock.value=state.readerTime;
 unknown.checked=editing&&!state.readerTime;
 clock.disabled=unknown.checked;
 unknown.onchange=()=>{clock.disabled=unknown.checked};
 if(editing){
   $('cancel-edit').onclick=()=>{profile(next);$('edit-profile').focus()};
   $('nickname').focus();
 }
 $('person').onsubmit=e=>{
   e.preventDefault();
   const name=$('nickname').value.trim();
   if(!name){$('nickname').value='';$('nickname').focus();return}
   state.name=name;
   state.date=$('birth').value;
   state.readerTime=unknown.checked?'':clock.value;
   saveProfile();
   if(next==='home'){
     refreshCover();
     profile(next,true);
     return;
   }
   box.close();
   if(typeof next==='function')next();
   else show(['result','edition'].includes(next)?'home':next);
 };
}
function clearData(){
 if(!confirm(profileMode==='preview'?'미리보기의 프로필과 기록을 지울까요?':'이 브라우저의 프로필과 모든 읽은 기록을 지울까요?'))return;
 try{if(profileMode!=='preview'){window.press.clearHistory();localStorage.removeItem(profileKey);historyFailed=false}}
 catch{alert('브라우저에 저장된 프로필과 기록을 모두 지울 수 없어요. 브라우저 설정에서 사이트 데이터를 삭제해 주세요.')}
 state=emptyState();
 window.dispatchEvent(new Event('press:clear'));
 pendingProfile=false;
 entry=undefined;
 box.close();
 box.replaceChildren();
 show('home');
}
const phases=['삭','초승달','상현달','차오르는 달','보름달','기우는 달','하현달','그믐달']
const idx=(n,k)=>(n%k+k)%k
function dailyArt(r){
 const key='art/'+window.press.deck[r.card].id+'.webp'
 return asset(key)||'./assets/'+key
}
function skyConnection(gpt){
 return '<section class="chart-note"><h3>나의 하늘과 카드</h3><p>'+esc(gpt.connection)+
   '</p><details class="daily-evidence"><summary>해석에 쓴 천체 위치</summary><div class="chart-pair">'+esc(gpt.pair)+'</div>'+
   gpt.sky.map(line=>'<p>'+esc(line)+'</p>').join('')+'</details></section>'
}
function show(p,spread){
 if(page==='sky'&&p!=='sky')window.dispatchEvent(new Event('press:leave-sky'));
 page=p;document.body.className=p;window.scrollTo(0,0)
 if(p==='home'){refreshCover();return}
 syncLinks(0);
 if(p==='sky'){
   app.replaceChildren();
   window.dispatchEvent(new CustomEvent('press:sky',{detail:spread}));
   return;
 }
 const r=entry, chart=window.press.readingChart(r.date,r.time,r.at)
 const request={spread:'DAILY',cards:[{id:window.press.deck[r.card].id,reversed:r.reversed===true}],chart}
 const load=!r.example&&document.body.dataset.gpt==='enabled'?()=>requestReading(r,request):undefined
 window.dispatchEvent(new CustomEvent('press:daily',{detail:{
   record:r,chart,load,previewLoading:r.previewLoading,art:dailyArt(r),shadow:terminator(lunarState(new Date(r.at)))
 }}))
}
