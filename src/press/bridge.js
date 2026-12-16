function terminator({angle,light}) {
  const sign = angle <= 180 ? 1 : -1;
  const edge = [];
  for(let i=0;i<=40;i++){
    const y = i / 20 - 1;
    const x = sign*(2*light-1)*Math.sqrt(1-y*y);
    edge.push((50+x*50).toFixed(2)+'% '+(50+50*y).toFixed(2)+'%');
  }
  const outer = sign===1 ? '100%' : '0%';
  return 'polygon('+outer+' 0%,'+edge.join(',')+','+outer+' 100%)';
}

// The existing reading pages return here after closing a report or editing the profile.
function refreshCover(){ window.dispatchEvent(new Event('press:home')); }
function selectEdition(n){
  edition=idx(n,4);
  if(location.hash || edition)history.replaceState(null,'','#'+editionIds[edition]);
  app.replaceChildren();
  syncLinks(edition);
  document.title='천체활판 · '+editions[edition].name;
  show('home');
}
function snapshot(){
  const saved=edition===0&&dailyReading(), e=editions[edition], now=lunarState(new Date());
  const personal=edition===2 && state.date;
  return {
    index:edition, name:state.name, birth:state.date, year:String(recommendedYear()),
    date:day(), shadow:terminator(now), moon:phases[now.index]+' · '+(now.light*100).toFixed(1)+'%',
    letters:saved?['titles/read','titles/page']:e.letters,
    title:saved?'오늘이 남긴 한 장.':e.title.join(' ')+'.',
    deck:saved?state.name+' 님이 뽑은 카드, '+cards[saved.card][0]+'.':
      personal?state.name+' 님의 '+zodiac[sign(state.date)]+'자리.':e.deck,
    caption:edition===3?'편지 봉인하기':saved?'오늘 다시 읽기':e.name+' 열기',
    postmark:saved?'열람 · '+saved.day.slice(5).replace('-','.'):''
  };
}
function enter(question){
  if(edition===3){
    const [,topic,reply]=replies.find(([pattern])=>pattern.test(question.replace(/\s/g,'')));
    startEdition({info:{topic,reply},q:question});
  }else startEdition();
}
$('user').innerHTML=icon(5)+'내 프로필';
$('links').className='nav0';
window.press={snapshot,editions,bookmarkIcon,asset,selectEdition,enter,historyList,
  profile:()=>profile('home'),sky:()=>{selectEdition(0);show('sky')},
  sync:()=>selectEdition(editionFromLocation())};
