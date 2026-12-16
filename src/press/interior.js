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
const defaults={logo:0,arrow:0,nav:0,type:0,button:0}
let pref={...defaults}
function branding(i){return logo(i)+'<span aria-label="천체활판"><span class="wm">'+letters[2]+'</span><small>CELESTIAL PRESS</small></span>'}
const labels=['오늘의 운세','하늘 지도','타로','기록']
function menu(n,live){return labels.map((l,i)=>'<button '+(live?'onclick="'+["show(\'home\')","show(\'sky\')","show(\'tarot\')","historyList()"][i]+'"':'tabindex="-1"')+'>'+(n===1?'<small>0'+(i+1)+'</small>':n===2?'':icon(i+1))+l+'</button>').join('')}
function dress(){
document.body.dataset.type=pref.type
$('brand').innerHTML=branding(pref.logo)
$('links').innerHTML=menu(pref.nav,true)
$('links').className='nav'+pref.nav
$('user').innerHTML=icon(5)+'내 프로필'
}
let state={name:'',date:'',log:[]},page='home',selected=1,mode=0,entry
function esc(s){let e=document.createElement('span');e.textContent=s;return e.innerHTML}
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})
const zodiac=['염소','물병','물고기','양','황소','쌍둥이','게','사자','처녀','천칭','전갈','사수']
function sign(d){let [,m,n]=d.split('-').map(Number);return (m-1+(n>=[20,19,21,20,21,21,23,23,23,23,22,22][m-1]))%12}
const cards=[
['태양','환하게 드러나는 마음','오늘은 반가운 마음을 숨기지 않아도 좋겠어요. 눈이 마주쳤을 때 먼저 건넨 인사가 긴 대화의 시작이 될 수 있어요.','햇살처럼 분명한 말 한마디를 건네 보세요.'],
['별','다시 반짝이는 일','한동안 서랍에 넣어 둔 계획이 다시 눈에 들어올 거예요. 별빛이 물결 위에서 길을 만들듯, 작은 약속 하나가 다음 걸음을 밝혀 줄지도 몰라요.','예전에 좋아했던 일에 오늘 저녁을 조금 내어 주세요.'],
['달','조금 더 기다려도 좋은 밤','짧은 답장 하나가 유난히 마음에 걸릴 수 있어요. 달빛 아래 그림자가 길어지듯, 빈칸에 마음이 앞서 이야기를 채우기 쉬운 날이에요.','내일 아침에도 같은 마음이라면 그때 물어보세요.']]
function dialog(content){box.innerHTML='<button class="close" aria-label="닫기" onclick="box.close()">' +svg(32,32,path("M6 6L26 26M26 6L6 26"))+'</button>'+content;box.showModal()}
function profile(next=page){
 if(busy)return;
 dialog('<div class="registry"><img src="'+asset('press/orbit.webp')+'" alt=""><div><small>CELESTIAL PRESS</small><h2 id="person-title">나의 하늘</h2></div></div><form id="person"><label>이름<input id="nickname" required maxlength="12" placeholder="별명도 좋아요"></label><label>생년월일<input id="birth" type="date" required min="1900-01-01" max="'+day()+'"></label><p>생일로 별자리를 추정해요. 탭을 닫거나 새로고침하면 프로필과 기록이 사라져요.</p><button class="register">저장하고 계속하기 <img src="'+asset('arrow.svg')+'" alt=""></button></form>'+(state.date||state.log.length?'<button class="entry" onclick="clearData()">프로필과 기록 지우기</button>':''));
 $('nickname').value=state.name;
 $('birth').value=state.date;
 $('person').onsubmit=e=>{
   e.preventDefault();
   const name=$('nickname').value.trim();
   if(!name){$('nickname').value='';$('nickname').focus();return}
   state.name=name;
   state.date=$('birth').value;
   box.close();
   if(typeof next==='function')next();
   else show(['result','edition'].includes(next)?'home':next);
 };
}
function clearData(){if(confirm('저장된 프로필과 모든 판본을 지울까요?')){state={name:'',date:'',log:[]};box.close();show('home')}}
const letters=[null,null,'<img src="'+asset('wordmark.svg')+'" alt="천체활판" style="width:100%">', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 350.59999999999997 83.3" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true"><path d="M35.20 6.20 L10.70 74.60 L0.40 74.60 L0.00 76.00 L58.10 76.00 L65.10 56.40 L63.70 56.40 Q62.80 57.90 60.95 60.95 Q59.10 64.00 56.45 67.05 Q53.80 70.10 50.40 72.35 Q47.00 74.60 43.10 74.60 L19.70 74.60 L44.20 6.20 L54.70 6.20 L55.10 4.80 L24.10 4.80 L23.70 6.20 ZM82.60 22.90 L83.00 24.20 Q83.90 23.90 86.25 22.85 Q88.60 21.80 91.05 19.80 Q93.50 17.80 95.40 14.75 Q97.30 11.70 97.30 7.40 Q97.30 4.20 95.50 2.10 Q93.70 0.00 90.70 0.00 Q88.10 0.00 86.75 1.45 Q85.40 2.90 85.40 5.30 Q85.40 6.80 86.40 8.10 Q87.40 9.40 89.30 9.40 Q89.90 9.40 90.30 9.35 Q90.70 9.30 91.10 9.20 Q91.50 9.00 91.75 8.90 Q92.00 8.80 92.20 8.70 Q92.70 10.00 92.70 12.10 Q92.70 14.40 91.50 16.25 Q90.30 18.10 88.65 19.45 Q87.00 20.80 85.30 21.65 Q83.60 22.50 82.60 22.90 ZM103.10 60.20 Q103.10 55.90 104.15 50.10 Q105.20 44.30 107.20 38.15 Q109.20 32.00 112.20 26.05 Q115.20 20.10 119.10 15.40 Q123.00 10.70 127.75 7.80 Q132.50 4.90 138.10 4.90 Q146.20 4.90 149.90 9.20 Q153.60 13.50 153.60 21.30 Q153.60 25.10 152.65 30.65 Q151.70 36.20 149.85 42.30 Q148.00 48.40 145.10 54.40 Q142.20 60.40 138.35 65.20 Q134.50 70.00 129.65 73.00 Q124.80 76.00 118.90 76.00 Q114.20 76.00 111.15 74.70 Q108.10 73.40 106.30 71.25 Q104.50 69.10 103.80 66.20 Q103.10 63.30 103.10 60.20 ZM95.50 48.70 Q95.50 55.70 97.20 61.05 Q98.90 66.40 101.90 70.00 Q104.90 73.60 109.10 75.45 Q113.30 77.30 118.30 77.30 Q123.90 77.30 129.25 75.50 Q134.60 73.70 139.40 70.50 Q144.20 67.30 148.30 63.00 Q152.40 58.70 155.35 53.75 Q158.30 48.80 159.95 43.35 Q161.60 37.90 161.60 32.50 Q161.60 27.50 160.40 22.35 Q159.20 17.20 156.45 13.00 Q153.70 8.80 149.25 6.15 Q144.80 3.50 138.30 3.50 Q133.30 3.50 128.20 5.25 Q123.10 7.00 118.35 10.10 Q113.60 13.20 109.40 17.45 Q105.20 21.70 102.15 26.75 Q99.10 31.80 97.30 37.40 Q95.50 43.00 95.50 48.70 ZM173.60 45.20 L162.80 76.00 L169.80 76.00 L177.00 55.60 Q178.40 51.70 180.60 47.80 Q182.80 43.90 185.25 40.85 Q187.70 37.80 190.20 35.85 Q192.70 33.90 194.60 33.90 Q195.80 33.90 196.60 34.50 Q197.40 35.10 197.40 36.10 Q197.40 37.10 196.95 37.70 Q196.50 38.30 196.00 38.80 Q195.50 39.30 195.05 39.85 Q194.60 40.40 194.60 41.50 Q194.60 42.90 195.50 43.60 Q196.40 44.30 197.80 44.30 Q198.60 44.30 199.50 44.10 Q200.40 43.90 201.25 43.35 Q202.10 42.80 202.65 41.75 Q203.20 40.70 203.20 39.10 Q203.30 36.70 201.35 34.60 Q199.40 32.50 195.70 32.50 Q193.10 32.50 190.80 33.85 Q188.50 35.20 186.60 37.15 Q184.70 39.10 183.20 41.20 Q181.70 43.30 180.70 44.80 L180.50 44.60 Q181.60 41.60 182.55 38.40 Q183.50 35.20 184.00 33.10 L168.60 33.10 L168.20 34.50 L176.90 34.50 Q176.10 37.20 175.30 39.90 Q174.50 42.60 173.60 45.20 ZM233.50 46.20 L228.20 60.90 Q227.70 62.30 225.90 64.80 Q224.10 67.30 221.60 69.80 Q219.10 72.30 216.10 74.10 Q213.10 75.90 210.20 75.90 Q207.30 75.90 206.05 73.90 Q204.80 71.90 204.80 68.70 Q204.80 65.90 205.70 62.20 Q206.60 58.50 208.25 54.55 Q209.90 50.60 212.20 46.75 Q214.50 42.90 217.25 39.90 Q220.00 36.90 223.15 35.05 Q226.30 33.20 229.60 33.20 Q231.40 33.20 232.50 33.85 Q233.60 34.50 234.25 35.40 Q234.90 36.30 235.15 37.35 Q235.40 38.40 235.40 39.30 Q235.40 40.30 235.05 41.65 Q234.70 43.00 233.50 46.20 ZM234.30 63.40 L245.20 33.10 L238.20 33.10 L236.50 38.00 L236.30 38.00 Q236.30 35.20 234.20 33.50 Q232.10 31.80 229.10 31.80 Q226.50 31.80 223.15 33.10 Q219.80 34.40 216.35 36.70 Q212.90 39.00 209.55 42.10 Q206.20 45.20 203.65 48.85 Q201.10 52.50 199.50 56.50 Q197.90 60.50 197.90 64.50 Q197.90 67.80 198.75 70.20 Q199.60 72.60 201.10 74.15 Q202.60 75.70 204.55 76.45 Q206.50 77.20 208.60 77.20 Q211.90 77.20 214.60 76.05 Q217.30 74.90 219.55 73.15 Q221.80 71.40 223.60 69.35 Q225.40 67.30 226.80 65.60 L227.00 65.60 Q226.50 67.00 226.20 68.75 Q225.90 70.50 225.90 71.20 Q225.90 77.20 232.50 77.20 Q235.30 77.20 237.40 76.05 Q239.50 74.90 241.10 73.35 Q242.70 71.80 243.70 70.10 Q244.70 68.40 245.20 67.30 L243.90 66.60 Q243.60 67.20 242.85 68.65 Q242.10 70.10 240.95 71.55 Q239.80 73.00 238.20 74.15 Q236.60 75.30 234.60 75.30 Q232.10 75.30 232.10 72.70 Q232.10 70.80 232.75 68.40 Q233.40 66.00 234.30 63.40 ZM281.10 66.20 L279.70 65.40 Q278.80 66.90 277.40 68.75 Q276.00 70.60 274.10 72.20 Q272.20 73.80 269.85 74.85 Q267.50 75.90 264.70 75.90 Q259.60 75.90 257.15 72.90 Q254.70 69.90 254.70 65.60 Q254.70 62.70 255.35 59.20 Q256.00 55.70 257.30 52.10 Q258.60 48.50 260.40 45.10 Q262.20 41.70 264.55 39.05 Q266.90 36.40 269.70 34.80 Q272.50 33.20 275.70 33.20 Q277.70 33.20 278.85 33.80 Q280.00 34.40 280.00 36.00 Q280.00 37.20 279.60 37.95 Q279.20 38.70 278.65 39.30 Q278.10 39.90 277.70 40.65 Q277.30 41.40 277.30 42.60 Q277.30 43.60 278.00 44.35 Q278.70 45.10 280.50 45.10 Q282.30 45.10 283.95 44.10 Q285.60 43.10 285.60 39.80 Q285.60 37.50 284.75 35.95 Q283.90 34.40 282.60 33.50 Q281.30 32.60 279.65 32.20 Q278.00 31.80 276.30 31.80 Q270.80 31.80 265.65 34.65 Q260.50 37.50 256.50 41.95 Q252.50 46.40 250.10 51.75 Q247.70 57.10 247.70 62.20 Q247.70 65.30 248.75 68.00 Q249.80 70.70 251.75 72.75 Q253.70 74.80 256.60 76.00 Q259.50 77.20 263.20 77.20 Q266.70 77.20 269.50 76.20 Q272.30 75.20 274.45 73.60 Q276.60 72.00 278.25 70.05 Q279.90 68.10 281.10 66.20 ZM315.30 0.00 L299.40 0.00 L299.00 1.40 L307.90 1.40 L285.60 63.80 Q285.00 65.50 284.40 67.55 Q283.80 69.60 283.80 71.30 Q283.80 74.50 285.75 75.85 Q287.70 77.20 291.00 77.20 Q294.00 77.20 296.20 76.00 Q298.40 74.80 299.90 73.15 Q301.40 71.50 302.25 69.85 Q303.10 68.20 303.50 67.40 L302.30 66.90 Q301.90 67.80 301.00 69.30 Q300.10 70.80 298.80 72.25 Q297.50 73.70 295.95 74.80 Q294.40 75.90 292.80 75.90 Q291.40 75.90 290.70 75.05 Q290.00 74.20 290.00 73.00 Q290.00 71.60 290.50 70.05 Q291.00 68.50 291.50 67.00 ZM338.40 38.00 Q338.40 40.60 336.95 43.00 Q335.50 45.40 333.05 47.20 Q330.60 49.00 327.40 50.10 Q324.20 51.20 320.60 51.20 Q317.80 51.20 315.50 50.80 Q316.40 48.20 318.10 45.15 Q319.80 42.10 322.10 39.45 Q324.40 36.80 327.25 35.00 Q330.10 33.20 333.20 33.20 Q336.00 33.20 337.20 34.60 Q338.40 36.00 338.40 38.00 ZM338.60 66.20 L337.40 65.50 Q336.60 66.50 335.35 68.25 Q334.10 70.00 332.25 71.70 Q330.40 73.40 327.95 74.65 Q325.50 75.90 322.30 75.90 Q318.00 75.90 315.20 73.25 Q312.40 70.60 312.40 65.20 Q312.40 61.70 313.15 58.55 Q313.90 55.40 315.00 52.20 Q316.20 52.40 317.80 52.50 Q319.40 52.60 321.10 52.60 Q322.10 52.60 324.25 52.35 Q326.40 52.10 329.00 51.55 Q331.60 51.00 334.35 50.00 Q337.10 49.00 339.40 47.55 Q341.70 46.10 343.15 44.05 Q344.60 42.00 344.60 39.30 Q344.60 37.30 343.60 35.90 Q342.60 34.50 341.00 33.60 Q339.40 32.70 337.40 32.25 Q335.40 31.80 333.40 31.80 Q328.20 31.80 323.20 34.70 Q318.20 37.60 314.25 42.05 Q310.30 46.50 307.85 51.85 Q305.40 57.20 305.40 62.20 Q305.40 64.70 306.25 67.35 Q307.10 70.00 308.95 72.20 Q310.80 74.40 313.75 75.80 Q316.70 77.20 321.00 77.20 Q325.30 77.20 328.35 75.75 Q331.40 74.30 333.50 72.45 Q335.60 70.60 336.80 68.75 Q338.00 66.90 338.60 66.20 Z"/></svg>']
const phases=['삭','초승달','상현달','차오르는 달','보름달','기우는 달','하현달','그믐달']
const phaseNotes=['새로 시작하기','첫 단서 찾기','작은 결심 굳히기','마지막 빈칸 채우기','마음 드러내기','고마움 전하기','오래된 일 덜어내기','쉬어 가기']
const influences=['약속','변화','공감','용기','안정','대화','보살핌','표현','정돈','균형','몰입','탐색']
const idx=(n,k)=>(n%k+k)%k
const days=d=>(Date.parse(d+'T03:00:00Z')-Date.parse('2000-01-06T18:14:00Z'))/86400000
const phase=d=>lunarState(new Date(d+'T03:00:00Z')).index
const moon=x=>'<i class="disc" style="background-position:'+(([155,327,502,676,850,1027,1201,1376][x]-66)/1404*100)+'% 37.1%" aria-hidden="true"></i>'
const cycle=x=>'<div class="cycle" aria-hidden="true">'+phases.map((_,i)=>'<span class="'+(i===x?'now':'')+'">'+moon(i)+'</span>').join('')+'</div>'
const reduce=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const actions=['마음에 담아 뒀던 고마움을 한 사람에게 전해 보세요.','일정표에 나만의 약속을 먼저 하나 적어 보세요.','오늘은 모든 답을 정해 두지 않아도 괜찮아요.']
let inspect=0,order=[],stamp=0,busy=false
function shuffle(){
 order=[0,1,2]
 for(let j=2;j>0;j--){const k=Math.floor(Math.random()*(j+1));[order[j],order[k]]=[order[k],order[j]]}
}

function atlas(){
 return `<main class="atlas"><div class="wheel" id="wheel"></div><div id="ring" class="ring">${svg(500,500,Array.from({length:120},(_,i)=>'<path stroke-width="'+(i%10?'.7':'1.8')+'" transform="rotate('+i*3+' 250 250)" d="M250 6v'+(i%10?5:12)+'"/>').join('')+circ(250,250,245)+circ(250,250,220))}</div>
 <div class="sky-notes"><div class="sky-date">천문관　 ✦　 ${day().replaceAll('-',' . ')}</div>
 <div class="rail">${cycle(phase(day()))}</div><div class="switch"><button onclick="toggleSky(1)">태어난 날</button><button onclick="toggleSky(2)">오늘</button></div>
 <section class="core"><div class="planet" id="orb"></div><h2 id="title" aria-live="polite">두 순간의 하늘</h2><p id="info">태어난 날의 별과 오늘의 하늘을 포개어 보세요.</p><button class="sky-ticket" onclick="${state.date?"show('tarot')":"profile('sky')"}">${state.date?'카드 고르기':'나의 하늘 열기'} <img src="${asset('arrow.svg')}" alt=""></button></section>
 <div class="bodies">${['태양','달','토성'].map((x,i)=>'<button onclick="look('+i+')">'+icon([1,8,2][i])+x+'</button>').join('')}</div>
 <small class="guide">상징 천문도 · 달 위상은 한국 정오 기준 근삿값</small></div></main>`
}
function look(i){inspect=i;toggleSky(mode||2)}
function toggleSky(i){
 if(i===1&&!state.date)return profile('sky')
 mode=i
 const d=i===1?state.date:day(),s=sign(d),m=phase(d),age=idx(days(d),29.53058885)
 const angle=[(s-sign(day()))*30,age/29.53*360,days(d)/10759*360][inspect]
 document.querySelector('.sky-date').textContent='천문관　 ✦　 '+d.replaceAll('-',' . ')
 document.querySelector('.rail').innerHTML=cycle(m)
 $('wheel').style.rotate=angle*.2+'deg';$('ring').style.rotate=-angle+'deg'
 $('title').textContent=[zodiac[s]+'자리',phases[m],'토성의 고리'][inspect]
 $('info').textContent=d.replaceAll('-','.')+'　/　'+['태양 · '+influences[s],phaseNotes[m],'경계와 책임'][inspect]
 $('orb').className='planet orb'+inspect
 $('orb').innerHTML=inspect===1?moon(m):''
 document.querySelectorAll('.switch button,.bodies button').forEach((b,j)=>{const on=j<2?j===i-1:j-2===inspect;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})
}
function oracle(){
 return `<main class="oracle"><div class="mast" aria-label="L’Oracle">${letters[3]}</div><div class="fan" aria-hidden="true">${[0,1,2].map(i=>'<i class="card" style="--pos:'+i*50+'%;--i:'+(i-1)+'"></i>').join('')}<div class="fingers"></div></div><section class="choice"><h2>마음이 가는 <br>한 장을.</h2><button class="plate p1" onclick="show('pick')">${face(1,'오늘의 카드 뽑기')}</button><div class="row"><button class="prev" aria-label="하늘 지도" onclick="show('sky')">${arrow(pref.arrow)}</button>Ⅰ　/　Ⅲ<button aria-label="카드 선택" onclick="show('pick')">${arrow(pref.arrow)}</button></div></section></main>`
}
function table(){
 return `<main class="pick"><div class="chapter">Ⅱ　 /　 Ⅲ　　THE DRAW</div><h2>마음이 머무는 곳에.</h2><div class="deck">${[0,1,2].map(i=>`<button class="fold" style="--i:${i-1};--delay:${i*85}ms" aria-pressed="false" aria-label="${i+1}번째 카드" onclick="mark(${i})"><span class="turn"><span class="backprint"></span><span class="card"></span></span></button>`).join('')}</div>
 <div aria-live="polite" id="hint">세 장 중 마음이 가는 카드를 골라 주세요.</div>
 <div class="controls"><button id="mix" onclick="mix()">${icon(7)} 다시 섞기</button><button class="plate p1" id="read" disabled onclick="read()">${face(1,'한 장 열기')}</button></div></main>`
}
function mark(i){
 if(busy)return
 selected=i
 document.querySelectorAll('.fold').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 $('read').disabled=false
 $('hint').textContent=['첫','두','세'][i]+' 번째 카드를 골랐어요. 열기 전까지 바꿀 수 있어요.'
}
function mix(){
 if(busy)return
 shuffle();selected=-1
 const deck=document.querySelector('.deck')
 deck.classList.remove('mixing');void deck.offsetWidth;deck.classList.add('mixing')
 document.querySelectorAll('.fold').forEach(b=>b.setAttribute('aria-pressed',false))
 $('read').disabled=true;$('hint').textContent='카드를 다시 섞었어요. 한 장을 골라 주세요.'
}
function read(){
 if(busy||selected<0)return
 if(!state.date)return profile('reveal')
 const c=order[selected],b=document.querySelectorAll('.fold')[selected],token=stamp
 busy=true;$('read').disabled=true;$('mix').disabled=true
 b.querySelector('.card').style.setProperty('--pos',c*50+'%');b.classList.add('revealed')
 b.setAttribute('aria-label',cards[c][0]);$('hint').textContent='오늘의 카드 · '+cards[c][0]
 $('read').innerHTML=face(1,'인쇄 중')
 const date=day()
 entry={name:state.name,date:state.date,card:c,day:date,id:date.replaceAll('-','')+'–'+String(state.log.length+1).padStart(3,'0')}
 state.log.unshift(entry)
 setTimeout(()=>{if(stamp===token&&page==='pick')show('result')},reduce()?60:1650)
}
function poster(r){
 const c=cards[r.card],m=phase(r.day),birth=sign(r.date),now=sign(r.day),name=esc(r.name)
 const note=['태양은 말로 꺼냈을 때 비로소 전해지는 온기를 뜻해요.','별은 아직 멀어 보이는 꿈에도 방향이 있다는 신호예요.','달은 아직 보이지 않는 부분을 상상으로 채우기 쉬운 때를 가리켜요.'][r.card]
 const link=['빈 하늘에 첫 점을 찍듯 작은 시작을 골라 보세요.','아직 여린 빛처럼, 가벼운 한마디부터 시작해도 좋아요.','빛과 그늘이 반씩 나뉜 날엔, 둘 중 한 가지에만 힘을 실어 보세요.','거의 찬 달 아래에서는 한 가지를 마무리하는 데 마음을 쏟아 보세요.','환한 달빛처럼 감추지 않고 마음을 전하기 좋은 날이에요.','조금씩 가벼워지는 달처럼, 묵혀 둔 인사를 먼저 건네 보세요.','반쯤 비워진 달처럼, 내 몫이 아닌 걱정은 내려두세요.','가느다란 달이 쉬어 가듯, 오늘은 천천히 가도 괜찮아요.'][m]
 return `<main class="folio"><section class="print"><div class="imprint"><span>CELESTIAL PRESS　/　${r.day}</span>${icon(9)}<span>№ ${esc(r.id||r.day.replaceAll('-',''))}</span></div>
 <div class="spread"><figure><div class="orbitArt">${icon(9)}<div class="card" role="img" aria-label="${c[0]} 카드" style="--pos:${r.card*50}%"></div><div class="wax" aria-hidden="true"></div></div><figcaption>${['XIX　THE SUN','XVII　THE STAR','XVIII　THE MOON'][r.card]}</figcaption></figure>
 <article><div class="owner">${name} 님의 오늘　 /　 ${c[0]}</div><h2>${c[1]}</h2><p class="intro">${c[2]}</p><div class="astro"><span>${icon(2)}탄생 · ${zodiac[birth]}자리</span><span>${moon(m)}${phases[m]}</span></div><p>${note} ${link}</p><p class="closing">오늘의 화두는 ‘${influences[now]}’. ${c[3]}</p></article></div>
 <div class="imprint"><span>Ⅲ　 /　 Ⅲ　　오늘의 판본</span><span>SEOUL　·　별자리와 달 위상은 간이 계산</span></div></section>
 <div class="tools"><button onclick="historyList()">${icon(4)} 읽은 기록</button><button onclick="window.print()">인쇄 · PDF</button><button class="plate p4" onclick="savePoster(this)">${face(4,'이미지 저장')}</button></div></main>`
}
function show(p){
 if(p==='reveal'){read();return}
 page=p;stamp++;busy=false;document.body.className=p==='pick'?'tarot':p;window.scrollTo(0,0)
 if(p==='home'){refreshCover();return}
 syncLinks(0);
 if(p==='pick'){shuffle();selected=-1}
 app.innerHTML=({sky:atlas,tarot:oracle,pick:table,result:()=>poster(entry)})[p]()
 if(p==='sky'){mode=0;inspect=0;if(state.date) $('info').textContent=zodiac[sign(state.date)]+'자리　·　'+zodiac[sign(day())]+'자리'}
}


async function savePoster(btn){
 const r=entry, c=cards[r.card], m=phase(r.day),w=1080,h=1440
 const original=btn.innerHTML;btn.disabled=true;btn.textContent='판본 준비 중'
 try{
 const img=async key=>{const a=new Image();a.src=getComputedStyle(document.documentElement).getPropertyValue('--'+key).trim().replace(/^url\(["']?|["']?\)$/g,'');await a.decode();return a}
 const [art,sheet,faceArt]=await Promise.all(['art','sheet','cards'].map(img))
 await document.fonts.ready
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const g=canvas.getContext('2d')
 g.fillStyle='#faecd3';g.fillRect(0,0,w,h);g.globalAlpha=.38;g.drawImage(art,0,0,490,610,0,0,w,h);g.globalAlpha=1
 const ink='#241911',rust='#a8270d'
 function txt(s,x,y,size,color=ink,font='PressKR, AppleMyungjo, serif',width=930){g.fillStyle=color;g.font='600 '+size+'px '+font;g.textAlign='center';g.fillText(s,x,y,width)}
 g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(30,30,1020,1380);g.strokeRect(37,37,1006,1366)
 for(const y of [125,1318]){g.beginPath();g.moveTo(69,y);g.lineTo(1011,y);g.stroke()}
 txt('천체활판     /     C E L E S T I A L   P R E S S',540,93,29)
 txt(r.name+' 님의 오늘     ·     '+r.day,540,196,30,rust)
 txt(c[1],540,303,75)
 g.g.translate(540,680);g.strokeStyle=rust
 for(let i=0;i<3;i++){g.beginPath();g.ellipse(0,0,405,166,(i-1)*.48,0,Math.PI*2);g.stroke()}
 g.rotate(-.065);g.shadowColor='#32190066';g.shadowBlur=22;g.shadowOffsetY=12
 const third=faceArt.width/3
 g.drawImage(faceArt,third*r.card,0,third,faceArt.height,-155,-310,310,620);g.restore()
 g.drawImage(sheet,596,688,126,126,646,891,147,147)
 txt(zodiac[sign(r.date)]+'자리    /    '+c[0]+'    /    '+phases[m],540,1096,34,rust)
 txt(c[2].split('. ')[0]+'.',540,1182,38);txt(c[3],540,1252,32)
 txt('№  '+(r.id||r.day)+'     ·     SEOUL',540,1373,26,ink,'Georgia, serif')
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error()
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='celestial-'+r.day+'.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000)
 }catch{dialog('<h2>판본 저장</h2><p>이 환경에서는 이미지 저장이 어려워요. 인쇄 메뉴에서 PDF 저장을 선택해 주세요.</p>')}
 finally{btn.innerHTML=original;btn.disabled=false}
}
