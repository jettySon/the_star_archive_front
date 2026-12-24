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
  archiveOrigin=undefined;returnPosition=undefined;entry=undefined;
  edition=idx(n,4);
  if(location.hash || edition)history.replaceState(history.state,'','#'+editionIds[edition]);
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
  const paused=pausedForNewReading(saved);
  const personal=edition===2 && state.date;
  return {
    savedYears:annualYears.filter(y=>profileReading(1,y)),index:edition, name:state.name, birth:state.date, year:String(year),annualYears,remaining,limit:window.press.letterLimit,
    date:day(), shadow:terminator(now), moon:phases[now.index]+' · '+(now.light*100).toFixed(1)+'%',
    letters:!edition&&saved?['again','card']:e.letters,
    title:!edition&&saved?'오늘이 남긴 한 장.':e.title.join(' ')+'.',
    deck:!edition&&saved?state.name+' 님이 뽑은 카드, '+window.press.deck[saved.card].name_ko+'.':
      personal?state.name+' 님의 '+zodiac[sign(state.date)]+'자리.':e.deck,
    paused,caption:paused?'이용 안내 보기':edition===3?(remaining?'편지 봉인하기':'읽은 기록 보기'):
      saved?['오늘 다시 읽기',year+'년 다시 읽기','종합운세 다시 읽기'][edition]:usedOnIP()?'이용 안내 보기':e.name+' 열기',
    postmark:!edition&&saved?'열람 · '+saved.day.slice(5).replace('-','.'):''
  };
}
$('user').innerHTML=icon(5)+'내 프로필';
$('links').className='nav0';
window.press={snapshot,refreshUsage,editions,bookmarkIcon,asset,originalAsset:name=>assets[name],selectEdition,backFromReading,fromArchive:()=>!!archiveOrigin,returnToCover:()=>selectEdition(edition),enter:startEdition,historyList,readLetter,restoreProfile,profileNotice,requestReading,mountReadingPause,showReadingPause,
  prepareEntry(){
    if(!asset('press/web-luna-natal.webp'))return;
    const saved=profileReading();
    const images=saved?[dailyArt({card:saved.spread?.picks[0]??saved.card})]:
      usedOnIP()?[]:state.date?[asset('press/nocturne.webp')]:
      [asset('press/natal-zodiac.webp'),asset('press/luna-natal.webp')];
    for(const url of images)new Image().src=url;
  },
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
    entry={name:state.name,date:state.date,time:state.readerTime,kind:edition,
      day:day(),year:record.year,spread:record};
    recordReading(entry);
    return true;
  },
  sync:()=>selectEdition(editionFromLocation())};

function readingDepth(){
  if(page==='home')return 0;
  if(archiveOrigin)return archiveOrigin.depth+1;
  const deck=document.querySelector('[data-deck="active"]');
  return page==='sky'&&deck&&!deck.querySelector('[data-committed="true"]')?2:1;
}

// The URL identifies a cover. Browser entries above it represent dismissible
// screens only. Never serialize a profile, a question or a draw into history.
function installNavigation(){
  const session=performance.timeOrigin;
  let depth=0,travelling=false;
  const mark=()=>({press:session,depth});
  history.replaceState(mark(),'');
  history.scrollRestoration='manual';

  // Only the numeric depth goes into browser history. A new branch discards
  // forward destinations and clearing a profile invalidates the entire trail.
  const trail=[];
  window.addEventListener('press:clear',()=>{trail.length=0;archiveOrigin=undefined});
  const topDialog=()=>Array.from(document.querySelectorAll('dialog[open]')).at(-1);
  function destination(){
    const modal=topDialog();
    if(modal===box){
      if($('archive-list'))return {archive:archivePosition()};
      if($('cancel-edit'))return {control:'#edit-profile'};
      if(box.querySelector('.profile-card,#person'))return {control:page==='home'?'#personal':'#user'};
    }
    if(modal){
      const controls={'directory':'#contents','letterPolicy':'#policyOpen','obs-guide':'.obs-help','day-export':'.day-end [data-action=save]'};
      if(modal.matches('.reader'))return {reader:true};
      if(modal.matches('.natal-picker'))return {control:modal.getAttribute('aria-label').includes('생년')?'.picker-open':'.picker-open[aria-label="태어난 시간 선택"]'};
      return {control:controls[modal.id]||controls[modal.className]};
    }
    if(document.querySelector('.rp-bar details[open]'))return {control:'.rp-bar summary'};
    const report=reportPosition();
    if(report)return {report};
    if(page==='sky')return document.querySelector('[data-deck="active"]')?{control:'.obs-next'}:{sky:edition};
  }
  function forward(target){
    if(!target)return;
    if(target.archive)showArchive(target.archive);
    else if(target.report)restoreReport(target.report);
    else if(target.sky!==undefined)window.press.sky(target.sky);
    else if(target.reader)window.dispatchEvent(new Event('press:reader'));
    else if(target.control)document.querySelector(target.control)?.click();
  }
  function layers(){
    return readingDepth()+document.querySelectorAll('dialog[open],.rp-bar details[open]').length+
      Number(!!document.querySelector('#modal[open] :is(#archive-back,#cancel-edit)'));
  }
  function reconcile(){
    if(travelling)return;
    const count=layers();
    if(count<depth){
      travelling=true;
      history.go(count-depth);
      return;
    }
    if(depth<count)trail.length=depth+1;
    while(depth<count){
      depth++;
      history.pushState(mark(),'');
    }
    if(count)trail[count]=destination();
  }
  // Save the final scroll position before a click can replace the old view.
  document.addEventListener('click',()=>{
    // Restoring an archive clicks its filter before the browser has finished
    // moving. That synthetic click belongs to the destination, not the report.
    if(depth&&!travelling&&depth===layers())trail[depth]=destination();
  },true);
  function back(){
    const dialog=topDialog();
    if(dialog){
      const parent=dialog.querySelector('#archive-back,#cancel-edit');
      if(parent)parent.click();
      else if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close();
      return;
    }
    const menu=document.querySelector('.rp-bar details[open]');
    if(menu){menu.open=false;menu.querySelector('summary').focus();return}
    const previous=document.querySelector('[data-deck="active"] [data-previous]');
    if(page==='sky'&&previous)previous.click();
    else if(page!=='home')backFromReading();
  }
  window.addEventListener('popstate',event=>{
    if(event.state?.press!==session){
      depth=0;travelling=false;
      history.replaceState(mark(),'');
      return;
    }
    const retreat=!travelling&&event.state.depth<depth;
    const advance=!travelling&&event.state.depth>depth;
    if(retreat)trail[depth]=destination();
    depth=event.state.depth;
    travelling=false;
    if(retreat)back();
    if(advance)forward(trail[depth]);
    // The in-page destination can be a different edition from the old entry.
    if(location.hash||edition)history.replaceState(mark(),'','#'+editionIds[edition]);
    setTimeout(reconcile,0);
  });
  // Subdialogs and the classic archive share a native dialog with React views.
  const observer=new MutationObserver(reconcile);
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  observer.observe(document.getElementById('press-root'),{subtree:true,attributes:true,
    attributeFilter:['open','data-deck','data-committed']});
  observer.observe(box,{attributes:true,attributeFilter:['open'],childList:true});
  window.addEventListener('press:render',reconcile);
  window.addEventListener('hashchange',()=>{
    if(location.hash!=='#'+editionIds[edition])window.dispatchEvent(new Event('press:route'));
  });
}
installNavigation();
