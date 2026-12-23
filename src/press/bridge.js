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
  document.title='별도서관 · '+editions[edition].name;
  show('home');
}
function snapshot(){
  const saved=profileReading(), e=editions[edition], now=lunarState(new Date());
  const year=selectedYear(), current=Number(day().slice(0,4));
  const annualYears=edition===1?[current,current+1].filter(y=>profileReading(1,y)||usedOnIP(1,y)):[];
  const remaining=lettersRemaining();
  const personal=edition===2 && state.date;
  return {
    savedYears:annualYears.filter(y=>profileReading(1,y)),index:edition, name:state.name, birth:state.date, year:String(year),annualYears,remaining,limit:window.press.letterLimit,
    date:day(), shadow:terminator(now), moon:phases[now.index]+' · '+(now.light*100).toFixed(1)+'%',
    letters:!edition&&saved?['again','card']:e.letters,
    title:!edition&&saved?'오늘이 남긴 한 장.':e.title.join(' ')+'.',
    deck:!edition&&saved?state.name+' 님이 뽑은 카드, '+window.press.deck[saved.card].name_ko+'.':
      personal?state.name+' 님의 '+zodiac[sign(state.date)]+'자리.':e.deck,
    caption:edition===3?(remaining?'편지 봉인하기':'읽은 기록 보기'):
      saved?['오늘 다시 읽기',year+'년 다시 읽기','종합운세 다시 읽기'][edition]:usedOnIP()?'이용 안내 보기':e.name+' 열기',
    postmark:!edition&&saved?'열람 · '+saved.day.slice(5).replace('-','.'):''
  };
}
$('user').innerHTML=icon(5)+'내 프로필';
$('links').className='nav0';
window.press={snapshot,refreshUsage,editions,bookmarkIcon,asset,selectEdition,enter:startEdition,historyList,readLetter,restoreProfile,profileNotice,requestReading,
  spreadRecord:at=>state.log.find(r=>r.spread?.at===at),
  signFor(date){const id=sign(date);return {id,label:zodiac[id]+'자리'}},
  readerTime:()=>state.readerTime||'',
  openSky(name,date,time){
    state.name=name;
    state.date=date;
    state.readerTime=time;
    pendingProfile=true;
    if(profileReading()||(edition===3&&!lettersRemaining()))saveProfile();
    startEdition();
  },
  previewDaily(sample){
    entry={...sample,example:true,day:day(),at:Date.now()};
    show('result');
  },
  previewHistory(sample,annual,life){
    if(profileMode!=='preview')return;
    const {name,date,time,card}=sample;
    const example=(hours,fields)=>{
      const at=Date.now()-hours*3600000;
      const day=new Date(at).toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
      const record={name,date,time,at,day,example:true,...fields};
      if(record.spread)record.spread={...record.spread,at,example:true};
      if(record.draw)record.phase=lunarState(new Date(at)).index;
      return record;
    };
    state.log=[
      example(0,{card,reversed:false}),
      example(1,{kind:3,draw:[18,6,19],reversed:[false,false,false]}),
      example(24,{kind:1,year:annual.year,spread:annual}),
      example(48,{card:10,reversed:true}),
      example(72,{kind:2,year:life.year,spread:life}),
      example(73,{kind:3,draw:[3,11,20],reversed:[false,false,true]})
    ];
    historyList();
  },
  saveDaily(card,reversed){
    syncReadings();
    entry=profileReading(0);
    if(!entry&&usedOnIP(0)){showUsageLimit();return}
    if(!entry){
      entry={name:state.name,date:state.date,time:state.readerTime||'',card,reversed,day:day(),at:Date.now()};
      recordReading(entry);
    }
    show('result');
  },
  profile:()=>profile('home'),sky:(index=0)=>{selectEdition(index);show('sky')},
  chooseYear(year){
    annualChoice=year;
    refreshCover();
  },
  saveSpread(record){
    if(profileMode==="preview")return true;
    if(!state.date||![1,2].includes(edition))return false;
    syncReadings();
    if(edition===1)annualChoice=record.year;
    const saved=profileReading(edition,record.year);
    if(saved){openRecord(saved);return false}
    if(usedOnIP(edition,record.year)){showUsageLimit();return false}
    recordReading({name:state.name,date:state.date,time:state.readerTime,kind:edition,
      day:day(),year:record.year,spread:record});
    return true;
  },
  sync:()=>selectEdition(editionFromLocation())};
