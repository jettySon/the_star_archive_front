import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {setTimeout as delay} from 'node:timers/promises';
import {buildPress} from '../scripts/build-press.mjs';

const {JSDOM}=createRequire(import.meta.url)(process.env.JSDOM_MODULE??'jsdom');
const networks=new WeakMap();
const page=await buildPress({offline:false,gpt:true});

async function open(t,edition='daily',search='',setup=()=>{},source=page){
  const calls=[], errors=[];
  const dom=new JSDOM(source,{url:'http://127.0.0.1:4173/'+search+'#'+edition,runScripts:'dangerously',pretendToBeVisual:true,
    beforeParse(w){
      setup(w);
      const network=networks.get(w)??{day:new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'}),
        daily:false,life:false,annual:[],remaining:3};
      networks.set(w,network);
      w.addEventListener('error',e=>errors.push(e.message));
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=w.HTMLElement.prototype.scrollTo=()=>{};
      w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});
      w.ResizeObserver=class {observe(){} disconnect(){}};
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
      w.HTMLDialogElement.prototype.close=function(){this.open=false};
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({
        measureText:()=>({width:10}),createRadialGradient:()=>({addColorStop(){}}),
        createLinearGradient:()=>({addColorStop(){}}),
      },{get:(obj,key)=>obj[key]??(()=>{})});
      w.fetch=async (path,opts)=>{
        const request=JSON.parse(opts.body);
        if(path==='./guest/press/usage')return {ok:true,json:async()=>({usage:structuredClone(network)})};
        calls.push([path,request]);
        assert.deepEqual(Object.keys(opts.headers),['Content-Type']);
        if(request.spread==='DAILY')network.daily=true;
        if(request.spread==='ALMANAC')network.annual.push(request.chart.year);
        if(request.spread==='FORTUNA')network.life=true;
        if(request.spread==='ORACLE')network.remaining--;
        const reflection={scores:{work:60,relationships:85,money:48},pair:'태어날 때와 지금의 조합',connection:'내 카드와 하늘의 연결',sky:['계산한 하늘'],passage:'카드 해설 <br>',question:'어떤 일이 떠오르나요?',title:'새 제목',work:'업무 장면',
          relationships:'관계 해설',money:'재물 해설',action:'실천 문장',reason:'해석의 근거'};
        const section=key=>({score:70,basis:'하늘 근거 '+key,title:'제목 '+key,reading:'본문 '+key,action:'실천 '+key});
        if(request.spread!=='DAILY'){
          reflection.details=request.cards.map(c=>section(c.id));
          if(request.spread==='ORACLE')Object.assign(reflection,{
            action:'사정을 이해해도 받아들이기까지는 시간이 걸릴 듯해요.',
            outlook:'처음에는 망설이다가 함께할 방법을 물어볼 수 있어요.'
          });
          reflection.letter='맺음말 원고';
          if(request.pairs)reflection.fields=Object.fromEntries(['work','love','people','money','rest']
            .map((key,i)=>[key,section(key+' '+request.pairs[i].join('/'))]));
          else if(request.spread==='FORTUNA')Object.assign(reflection,{intersectionPair:'재물운 × 인간관계운',intersection:'교차점 원고'});
        }
        return {ok:true,json:async()=>({reflection,usage:structuredClone(network)})};
      };
    }});
  const w=dom.window,doc=w.document;
  t.after(()=>{w.close();assert.deepEqual(errors,[])});
  const find=selector=>doc.querySelector(selector);
  async function wait(selector){
    for(let i=0;i<100&&!find(selector)&&!errors.length;i++)await delay(10);
    assert.ok(find(selector),selector+' '+errors.join(', '));
    return find(selector);
  }
  async function fill(selector,text){
    const el=await wait(selector);
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,text);
    el.dispatchEvent(new w.Event('input',{bubbles:true}));
    await delay(0);
  }
  await wait('#admit');
  await delay(30);
  return {w,doc,calls,find,wait,fill};
}

async function reachDeck(t,edition){
  const app=await open(t,edition);
  const {find,wait,fill}=app;
  find('#admit').click();
  await wait('.reader[open]');
  await fill('#reader-who','가상 독자');
  await fill('#reader-birth','19970412');
  if(edition==='daily')find('.reader-unsure input').click();
  else await fill('#reader-clock','1540');
  find('.reader-entry').requestSubmit();
  const button=await wait('.obs-next');
  assert.match(button.textContent,/카드/);
  button.click();
  await wait('.dp-card[tabindex="0"]');
  assert.equal(app.w.localStorage.length,0);
  return app;
}

const profileKey='star-archive.press.profile.v1';
const reader={name:'가상 독자',date:'1997-04-12',readerTime:'15:40'};
const savedProfile=w=>JSON.parse(w.localStorage.getItem(profileKey));
const restoreTab=w=>next=>{
  networks.set(next,networks.get(w));
  for(const [key,value] of Object.entries(w.localStorage))next.localStorage.setItem(key,value);
};
const withProfile=profile=>w=>w.localStorage.setItem(profileKey,JSON.stringify(profile));

test('a first-frame click survives application startup and never opens the wrong edition',async t=>{
  const source=page.replace('<div id="press-root">',`<script>
    const stage=document.getElementById('first-cover');
    window.firstCard=stage.querySelector('.arc-card');
    if(!stage.hidden)window.firstCard.click();
  </script><div id="press-root">`);
  const daily=await open(t,'daily','',undefined,source);
  await daily.wait('.reader[open]');
  assert.equal(daily.find('.arc-card'),daily.w.firstCard);
  assert.equal(daily.find('#first-cover'),null);
  assert.equal(daily.calls.length,0);
  const annual=await open(t,'annual','',undefined,source);
  assert.ok(annual.find('#cover[data-edition="1"]'));
  assert.equal(annual.find('.reader[open]'),null);
  assert.equal(annual.calls.length,0);
});

test('logo buttons on covers, the directory and the birth form all open the daily cover',async t=>{
  const {find,wait,w}=await open(t,'annual');
  const logo='button[aria-label="별도서관 홈"]';
  async function homeFrom(where){
    (await wait(where+' '+logo)).click();
    await wait('body.home #cover[data-edition="0"]');
    assert.equal(w.location.hash,'#daily');
    assert.equal(find('dialog[open]'),null);
  }
  await homeFrom('.masthead');
  find('#next').click();
  await wait('#cover[data-edition="1"]');
  find('#contents').click();
  await homeFrom('#directory[open]');
  find('#next').click();
  await wait('#cover[data-edition="1"]');
  find('#admit').click();
  await homeFrom('.reader[open]');
});

test('selecting the daily directory entry once returns to its cover without starting a reading',async t=>{
  const {find,wait,w,calls}=await open(t,'annual');
  find('#contents').click();
  const menu=await wait('#directory[open] .sections');
  const daily=menu.querySelector('button:first-child');
  assert.match(daily.textContent,/오늘의 운세/);
  daily.focus();
  assert.match(menu.querySelector('[aria-current="page"]').textContent,/신년 운세/);
  daily.click();
  await wait('body.home #cover[data-edition="0"] #admit:focus');
  assert.equal(w.location.hash,'#daily');
  assert.equal(find('dialog[open]'),null);
  assert.equal(calls.length,0);
});

test('the directory observatory button opens the sky without starting a reading',async t=>{
  const {find,wait,calls}=await open(t);
  find('#contents').click();
  const button=await wait('#directory[open] #observatory');
  assert.equal(button.textContent.trim(),'천문관');
  button.click();
  await wait('.sky-room');
  assert.equal(find('#directory').open,false);
  assert.equal(calls.length,0);
});

test('home on a pending report leaves the spread and keeps the saved draw',async t=>{
  const {find,wait,w}=await reachDeck(t,'annual');
  w.fetch=()=>new Promise(()=>{});
  find('.sp-controls button:last-child').click();
  (await wait('.sp-finish .constellation-action')).click();
  (await wait('.reading-night [aria-label="별도서관 홈"]')).click();
  await wait('body.home #cover[data-edition="0"]');
  assert.equal(find('.sp-page'),null);
  assert.deepEqual(savedProfile(w),reader);
  find('#personal').click();
  (await wait('#profile-history')).click();
  assert.match((await wait('.entry')).textContent,/신년 운세/);
});

test('a returning reader skips input, can edit the saved profile and erase it',async t=>{
  const app=await open(t,'annual','',withProfile(reader));
  app.find('#admit').click();
  await app.wait('.obs-next');
  assert.equal(app.find('.reader[open]'),null);
  assert.equal(app.w.press.readerTime(),reader.readerTime);
  app.find('.obs-top [aria-label="별도서관 홈"]').click();
  await app.wait('body.home');
  assert.equal(app.find('#personal span').textContent,reader.name);
  assert.ok(app.find('#personal .reader-portrait'));
  app.find('#personal').click();
  assert.match(app.find('.profile-heading').textContent,/가상 독자.*양자리/s);
  assert.match(app.find('.profile-facts').textContent,/1997년 4월 12일.*오후 3시 40분/s);
  assert.equal(app.find('.profile-settings').open,false);
  assert.equal(app.find('#person'),null);
  app.find('#edit-profile').click();
  assert.equal((await app.wait('#nickname')).value,reader.name);
  assert.equal(app.find('#birth').value,reader.date);
  assert.equal(app.find('#birth-time').value,reader.readerTime);
  app.find('#nickname').value='저장하지 않음';
  app.find('#cancel-edit').click();
  assert.deepEqual(savedProfile(app.w),reader);
  assert.equal(app.doc.activeElement.id,'edit-profile');
  app.find('#edit-profile').click();
  app.find('#nickname').value='가상 별명';
  app.find('#birth-time').value='00:00';
  app.find('#person').requestSubmit();
  const updated=savedProfile(app.w);
  assert.deepEqual(updated,{...reader,name:'가상 별명',readerTime:'00:00'});
  assert.match(app.find('.profile-facts').textContent,/오전 12시 00분/);
  assert.match(app.find('.profile-status').textContent,/저장했어요/);
  await delay(10);
  assert.equal(app.find('#personal span').textContent,updated.name);

  const again=await open(t,'daily','',withProfile(updated));
  again.find('#personal').click();
  again.find('#edit-profile').click();
  assert.equal((await again.wait('#birth-time')).value,'00:00');
  again.find('#time-unknown').click();
  assert.ok(again.find('#birth-time').disabled);
  again.find('#person').requestSubmit();
  assert.equal(savedProfile(again.w).readerTime,'');
  assert.match(again.find('.profile-facts').textContent,/모름/);
  again.find('.profile-settings summary').click();
  again.w.confirm=()=>false;
  again.find('#clear-profile').click();
  assert.equal(savedProfile(again.w).name,updated.name);
  again.w.confirm=()=>true;
  again.find('#clear-profile').click();
  assert.equal(again.w.localStorage.length,0);
  assert.equal(again.w.press.snapshot().birth,'');
  assert.equal(again.w.press.readerTime(),'');
  await again.wait('#personal img');
  assert.ok(!again.find('#personal .reader-portrait'));
  again.find('#admit').click();
  assert.equal((await again.wait('#reader-who')).value,'');
});

test('invalid and unavailable storage leave manual entry and reading usable',async t=>{
  const invalid=await open(t,'daily','',withProfile({...reader,date:'1997-02-30'}));
  invalid.find('#admit').click();
  assert.equal((await invalid.wait('#reader-who')).value,'');
  const blocked=await open(t,'daily','',w=>{
    Object.defineProperty(w,'localStorage',{get(){throw new Error('disabled')}});
  });
  blocked.find('#personal').click();
  assert.match((await blocked.wait('#person p')).textContent,/이 탭에서만/);
  blocked.find('#nickname').value=reader.name;
  blocked.find('#birth').value=reader.date;
  blocked.find('#person').requestSubmit();
  assert.match(blocked.find('.profile-status').textContent,/이 탭에서만/);
  blocked.find('#modal .close').click();
  await delay(0);
  blocked.find('#admit').click();
  await blocked.wait('.obs-next');
});

test('daily loading shows the orbit, retries the same draw and never revives cleared history',async t=>{
  const {find,w,wait}=await reachDeck(t,'daily');
  const original=w.fetch;
  let finish;
  w.fetch=()=>new Promise(resolve=>{finish=()=>resolve({ok:false})});
  find('.dp-card[tabindex="0"]').click();
  (await wait('.dp-action button')).click();
  (await wait('.dp-return')).click();
  await wait('.day-pending .press-orbit');
  const card=find('.press-orbit .day-face').src;
  const orientation=find('.day-face').dataset.reversed;
  assert.equal(find('.daily-prose'),null);
  assert.equal(find('.day-end'),null);
  finish();
  const retry=await wait('.press-wait button');
  let complete;
  w.fetch=(...args)=>new Promise(resolve=>{complete=()=>resolve(original(...args))});
  retry.click();
  await wait('.day-pending .press-orbit');
  assert.equal(find('.day-face').src,card);
  assert.equal(find('.day-face').dataset.reversed,orientation);
  find('.day-head [aria-label="별도서관 홈"]').click();
  await wait('body.home');
  find('#personal').click();
  w.confirm=()=>true;
  (await wait('.profile-settings summary')).click();
  find('#clear-profile').click();
  complete();
  await delay(20);
  assert.equal(w.localStorage.length,0);
});

test('a fast reading waits for the drawn card to land and starts only one reveal',async t=>{
  const {w,doc,find,wait,calls}=await reachDeck(t,'daily');
  find('.dp-card[tabindex="0"]').click();
  (await wait('.dp-action button')).click();
  const read=await wait('.dp-return');
  const face=find('.dp-turn img');
  w.matchMedia=()=>({matches:false});
  const transitions=[];
  let land;
  doc.startViewTransition=update=>{
    const entry=!!find('[data-reading-entry]');
    transitions.push(entry?'entry':'reveal');
    return {finished:Promise.resolve().then(update).then(()=>entry?new Promise(resolve=>{land=resolve}):undefined)};
  };
  read.click();
  read.click();
  const loading=await wait('.reading-card img');
  assert.equal(loading.src,face.src);
  assert.equal(loading.dataset.reversed,face.dataset.reversed);
  assert.equal(calls.length,1);
  assert.deepEqual(transitions,['entry']);
  land();
  assert.equal((await wait('.daily-prose .day-face')).src,face.src);
  assert.deepEqual(transitions,['entry','reveal']);
  assert.equal(find('[data-reading-entry],[data-reading-reveal]'),null);
});

test('daily draw preview preserves the card through both screens without saving or sending',async t=>{
  const {w,find,wait,calls}=await open(t,'','?view=cards&spread=daily',withProfile(reader));
  (await wait('.dp-card[tabindex="0"]')).click();
  (await wait('.dp-action button')).click();
  const read=await wait('.dp-return');
  const face=find('.dp-turn img');
  w.document.startViewTransition=()=>assert.fail('reduced motion must skip the transition');
  read.click();
  const loading=await wait('.reading-card img');
  assert.equal(loading.src,face.src);
  assert.equal(loading.dataset.reversed,face.dataset.reversed);
  find('.reading-night button.day-date').click();
  assert.equal((await wait('.daily-prose .day-face')).src,face.src);
  assert.equal(w.localStorage.length,1);
  assert.deepEqual(savedProfile(w),reader);
  assert.equal(calls.length,0);
});

test('the loading demo never uses a real profile or requests a reading',async t=>{
  const {w,wait,calls,find}=await open(t,'','?view=loading',withProfile(reader));
  await wait('.day-pending .press-orbit');
  assert.match(find('.day-date').textContent,/미리보기/);
  assert.equal(find('.press-wait').textContent,'운세를 해석하고 있어요');
  const face=find('.day-face').src;
  let starts=0;
  w.document.startViewTransition=update=>{
    starts++;
    return {finished:Promise.resolve().then(update)};
  };
  find('.reading-night button.day-date').click();
  assert.equal((await wait('.daily-prose .day-face')).src,face);
  assert.equal(starts,0,'reduced motion');
  find('.day-head .day-replay').click();
  const preview=await wait('.reading-night button.day-date');
  w.matchMedia=()=>({matches:false});
  preview.click();
  assert.equal((await wait('.daily-prose .day-face')).src,face);
  assert.equal(starts,1);
  assert.equal(find('[data-reading-reveal]'),null);
  assert.equal(w.press.snapshot().birth,'');
  assert.equal(w.localStorage.length,1);
  assert.equal(calls.length,0);
});

test('daily cover, unknown time, keyboard wrap, selection, reveal, saved poster and GPT note',async t=>{
  const {w,calls,find,wait}=await reachDeck(t,'daily');
  const center='.dp-card[tabindex="0"]';
  find(center).dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));
  await wait('.dp-card[aria-label="78번 카드"][tabindex="0"]');
  find(center).click();await wait('.dp-action button');
  find(center).click();await delay(5);
  assert.equal(find('.dp-action button'),null);
  find(center).click();(await wait('.dp-action button')).click();
  const card=await wait('.dp-reveal img');
  (await wait('.dp-return')).click();
  assert.equal((await wait('.day-plate .day-face')).src,card.src);
  const note=await wait('.daily-prose');
  assert.equal(find('.day-paper').dataset.revealed,'true');
  assert.equal(find('.day-head [data-action=back]').textContent,'처음으로');
  assert.equal(find('.day-head [data-action=back]').getAttribute('aria-label'),'처음으로');
  for(const bar of ['.masthead .utilities','.day-head>div:last-child']){
    const tools=[...find(bar).querySelectorAll('button')];
    assert.deepEqual(tools.map(b=>b.getAttribute('aria-label').split(' · ')[0]),['읽은 기록','내 프로필','목차']);
    assert.deepEqual(tools.map(b=>b.getAttribute('aria-controls')),['modal','modal','directory']);
  }
  assert.equal(find('.day-head [data-action=records]').getAttribute('aria-label'),'읽은 기록');
  assert.equal(note.querySelector('h2').textContent,'새 제목');
  const meters=[...note.querySelectorAll('[role="meter"]')];
  assert.equal(meters.length,3);
  assert.match(note.querySelector('.day-fields details').textContent,/순조롭게 풀릴 운.*성공 확률을 뜻하지는 않아요/);
  for(const meter of meters){
    assert.equal(meter.getAttribute('aria-valuenow'),meter.querySelector('text').textContent);
    assert.equal(meter.getAttribute('aria-label'),meter.nextElementSibling.textContent);
  }
  assert.ok(note.querySelector('.day-marker .day-moon'));
  assert.deepEqual([...note.querySelectorAll('h3')].map(n=>n.textContent),
    ['직장·학업운','연애·인간관계운','재물운','나의 하늘과 카드','오늘의 조언']);
  assert.match(note.textContent,/업무 장면.*관계 해설.*재물 해설.*실천 문장.*해석의 근거/s);
  assert.doesNotMatch(note.textContent,/오늘의 대화|오늘 해 볼 일/);
  assert.doesNotMatch(note.textContent,/오늘의 화두|별도서관의 한마디/);
  assert.match(note.textContent,/카드 해설 <br>/);
  assert.equal(note.querySelector('br'),null);
  assert.equal(calls.length,1);
  assert.deepEqual(Object.keys(calls[0][1]).sort(),['cards','chart','spread']);
  assert.equal(calls[0][1].chart.natal[1],null);
  assert.ok(calls[0][1].chart.now.every(Number.isInteger));
  assert.match(note.textContent,/내 카드와 하늘의 연결/);
  assert.equal(calls[0][1].cards.length,1);
  assert.ok(card.src.endsWith(calls[0][1].cards[0].id+'.webp'));
  assert.equal(calls[0][1].cards[0].reversed,card.dataset.reversed==='true');
  find('.day-head [aria-label="별도서관 홈"]').click();await wait('#postmark');
  find('#admit').click();
  assert.equal((await wait('.day-plate .day-face')).src,card.src);
  assert.equal((await wait('.daily-prose')).textContent,note.textContent);
  assert.equal(find('.day-paper').dataset.revealed,'false');
  assert.equal(calls.length,1);
  assert.equal(w.localStorage.length,2);
  assert.deepEqual(savedProfile(w),{...reader,readerTime:''});
  const restored=await open(t,'daily','',restoreTab(w));
  assert.ok(restored.find('#postmark'));
  restored.find('#admit').click();
  assert.equal((await restored.wait('.daily-prose')).textContent,note.textContent);
  assert.equal(restored.calls.length,0);
  restored.find('.day-head [aria-label="별도서관 홈"]').click();
  await restored.wait('body.home');
  restored.find('#personal').click();
  restored.w.confirm=()=>true;
  (await restored.wait('.profile-settings summary')).click();
  restored.find('#clear-profile').click();
  assert.equal(restored.w.localStorage.length,0);
  const sameIP=await open(t,'daily','',next=>networks.set(next,networks.get(w)));
  assert.match(sameIP.find('#admit').textContent,/이용 안내 보기/);
  sameIP.find('#admit').click();
  assert.match((await sameIP.wait('#modal p')).textContent,/자정이 지나면 새 카드/);
  assert.doesNotMatch(sameIP.find('#modal').textContent,/IP|소진/);
  assert.equal(sameIP.find('.reader[open]'),null);
  assert.equal(sameIP.calls.length,0);
  const again=await open(t,'daily','',withProfile(savedProfile(w)));
  assert.equal(again.find('#postmark'),null);
  again.find('#admit').click();
  (await again.wait('.obs-top button:last-child')).click();
  assert.equal((await again.wait('.reader-unsure input')).checked,true);
  assert.equal(again.find('#reader-who').value,reader.name);
});
for(const [kind,count,spread] of [['annual',13,'ALMANAC'],['life',7,'FORTUNA']]){
  test(kind+' deals distinct cards and reopens the printed report from history',async t=>{
    const {w,calls,find,wait,doc}=await reachDeck(t,kind);
    find('.dp-card[tabindex="0"]').click();
    (await wait('.sp-slip')).click();
    await delay(10);
    assert.equal(find('.sp-slip'),null);
    find('.sp-controls button:last-child').click();
    (await wait('.sp-finish .constellation-action')).click();
    await wait('.rp .press-reflection');
    assert.equal(find('.rp-bar [data-action=back]').textContent,'처음으로');
    assert.equal(find('.rp-bar [data-action=records]').getAttribute('aria-label'),'읽은 기록');
    find('.rp-bar [data-action=records]').click();
    await wait('#modal[open] .archive-row');
    find('#modal .close').click();
    assert.deepEqual(savedProfile(w),reader);
    assert.equal(doc.querySelectorAll('[id^="rp-card-"]').length,count);
    assert.equal(calls.length,1);
    const [path,data]=calls[0];
    assert.equal(path,'./guest/press/reflection');
    assert.equal(data.spread,spread);
    assert.ok(data.chart.natal.every(Number.isInteger));
    assert.equal(!!data.chart.year,kind==='annual');
    assert.match(find('.chart-note').textContent,/내 카드와 하늘의 연결/);
    assert.match(find('.chart-pair').textContent,/지금의 조합/);
    assert.match(find('#rp-card-1 .rp-source').textContent,/하늘 근거/);
    assert.equal(new Set(data.cards.map(c=>c.id)).size,count);
    assert.doesNotMatch(JSON.stringify(data),/가상|1997|15:40/);
    for(const [i,card] of data.cards.entries()){
      const text=find('#rp-card-'+i).textContent;
      for(const word of ['제목','본문','실천'])assert.ok(text.includes(word+' '+card.id));
    }
    assert.match(find('#rp-letter').textContent,/맺음말 원고/);
    assert.doesNotMatch(find('.rp-sheet').textContent,/확인할 단서|해 볼 일/);
    if(kind==='annual'){
      for(const [i,id] of ['work','love','people','money','rest'].entries()){
        const field=find('#rp-field-'+id).textContent;
        for(const word of ['본문','실천'])assert.ok(field.includes(word+' '+id+' '+data.pairs[i].join('/')));
        assert.ok(field.includes(data.pairs[i].join('월 · ')+'월'));
      }
      assert.match(find('.al-detail').textContent,/본문/);
      assert.match(find('.al-scores details').textContent,/순조롭게 풀릴 운/);
    }else{
      assert.match(find('#rp-cross').textContent,/재물운 × 인간관계운.*교차점 원고/);
      assert.deepEqual([...doc.querySelectorAll('.rp-keys button b')].map(b=>b.textContent),['재물운','인간관계운']);
      assert.deepEqual([...doc.querySelectorAll('#rp-cross img')].map(img=>img.src),
        [2,4].map(i=>find('#rp-card-'+i+' img').src));
    }
    const image=find('.rp-dock img').src;
    find('.rp-bar [aria-label="별도서관 홈"]').click();
    await wait('body.home #cover[data-edition="0"]');
    assert.equal(find('.sp-page'),null);
    find('#past').click();
    (await wait('.entry')).click();
    assert.equal((await wait('.rp-dock img')).src,image);
    assert.equal(find('.rp-bar [data-action=back]').textContent,'읽은 기록');
    assert.equal(find('.rp-bar [data-action=records]'),null);
    await wait('.rp .chart-note');
    assert.equal(calls.length,1);
    const repeat=await open(t,kind,'',restoreTab(w));
    const other=await open(t,kind,'',next=>networks.set(next,networks.get(w)));
    other.find('#admit').click();
    assert.match((await other.wait('#modal p')).textContent,/읽은 기록/);
    assert.doesNotMatch(other.find('#modal').textContent+other.find('#cover').textContent,/IP|소진/);
    assert.match(repeat.find('#admit').textContent,/다시 읽기/);
    repeat.find('#admit').click();
    assert.equal((await repeat.wait('.rp-dock img')).src,image);
    assert.equal(repeat.doc.querySelectorAll('.sp-finish button').length,1);
    assert.match(repeat.find('.sp-finish button').textContent,/리포트 읽기/);
    assert.equal(repeat.find('.sp-mast [data-previous]').textContent.trim(),'처음으로');
    assert.equal(repeat.find('.rp-save [data-action=print]').textContent,'인쇄 · PDF');
    if(kind==='life')assert.equal((await repeat.wait('#rp-cross h4')).textContent,'재물운 × 인간관계운');
    assert.equal(repeat.calls.length,0);
    if(kind==='annual'){
      repeat.find('.rp-home').click();
      await repeat.wait('body.home');
      repeat.find('#next').click();
      const select=await repeat.wait('.annual-choice');
      select.value=[...select.options].find(o=>!o.selected).value;
      select.dispatchEvent(new repeat.w.Event('change',{bubbles:true}));
      await delay(10);
      assert.doesNotMatch(repeat.find('#admit').textContent,/다시 읽기/);
      repeat.find('#admit').click();
      (await repeat.wait('.obs-next')).click();
      assert.equal((await repeat.wait('.sp-mast select')).value,select.value);
      assert.equal(repeat.doc.querySelectorAll('.sp-mast option:disabled').length,1);
    }
    const restored=await open(t,'daily','',restoreTab(w));
    restored.find('#past').click();
    (await restored.wait('.entry')).click();
    assert.equal((await restored.wait('.rp-dock img')).src,image);
    assert.equal((await restored.wait('.rp .press-reflection')).textContent,find('.press-reflection').textContent);
    assert.equal(restored.calls.length,0);
  });
}
test('a failed reading shows no canned prose and can be retried with the same cards',async t=>{
  const {w,find,wait,calls}=await reachDeck(t,'life');
  const original=w.fetch;
  let first;
  w.fetch=async (path,opts)=>{
    first=opts.body;
    await delay(40);
    return {ok:true,json:async()=>({reflection:null})};
  };
  find('.sp-controls button:last-child').click();
  (await wait('.sp-finish .constellation-action')).click();
  const center=await wait('.press-wait .press-orbit .day-face');
  const retry=await wait('.press-wait button');
  assert.equal(find('#rp-card-1 .rp-copy p'),null);
  assert.equal(find('.press-reflection'),null);
  w.fetch=original;
  retry.click();
  await wait('.press-reflection');
  assert.equal(JSON.stringify(calls[0][1]),first);
  assert.equal(center.src,find('.rp-dock img').src);
  assert.equal(center.dataset.reversed,find('.rp-dock img').dataset.reversed);
  assert.match(find('#rp-card-1').textContent,/본문/);
  assert.equal(find('.press-wait'),null);
});
test('the letter sends the question with its three positions and only reopens the answer',async t=>{
  const {w,find,fill,wait,doc,calls}=await open(t,'oracle');
  assert.match(find('#letterNote').textContent,/개인정보는 빼 주세요/);
  assert.doesNotMatch(find('#letterNote').textContent,/외부|90일|암호화/);
  const prompt='새로운 취미를 시작할까요?';
  await fill('#question',prompt);
  assert.equal(find('#letterPolicy').open,false);
  find('#policyOpen').click();
  const policy=await wait('#letterPolicy[open]');
  assert.match(policy.textContent,/질문과 카드, 천체 위치를 외부 운세 해석 서비스로 보내요/);
  assert.match(policy.textContent,/암호화.*90일.*관리자 화면에는 질문과 답변을 표시하지 않아요/);
  policy.querySelector('button').click();
  assert.equal(find('#question').value,prompt);
  assert.equal(calls.length,0);
  find('#questionForm').requestSubmit();
  await wait('.reader[open]');
  assert.doesNotMatch(find('.reader-intro').textContent,/관리자가 열람/);
  await fill('#reader-who','가상 독자');
  await fill('#reader-birth','19970412');
  await fill('#reader-clock','1540');
  find('.reader-entry').requestSubmit();
  const next=await wait('.obs-next');
  assert.match(next.textContent,/3장/);
  next.click();
  const center='.dp-card[tabindex="0"]';
  await wait('[data-kind="oracle"] [aria-label="78장 타로 덱"]');
  assert.ok(!find('.sp-finish'));
  find(center).click();
  (await wait('[aria-label="지금의 상황 카드 취소"]')).click();
  await wait('[aria-label="78장 타로 덱"]');
  for(let i=0;i<3;i++){
    find(center).click();
    await wait('.sp-slip[data-slot="'+i+'"]');
  }
  const finish='.sp-finish .constellation-action';
  await wait(finish);
  find('[aria-label="놓치고 있는 점 카드 취소"]').click();
  await wait('.sp-controls:not(.sp-finish)');
  assert.equal(find(finish),null);
  find('.sp-controls button:first-child').click();
  await delay(0);
  find('.sp-controls button:last-child').click();
  (await wait(finish)).click();
  const reveal=await wait('.or-reveal[data-playing="false"]');
  const faces=Array.from(reveal.querySelectorAll('.sp-face'));
  assert.equal(faces.length,3);
  assert.equal(calls.length,0);
  assert.equal(new Set(faces.map(img=>img.src)).size,3);
  reveal.querySelectorAll('.or-row button')[1].click();
  await delay(0);
  assert.match(reveal.querySelector('.or-note').textContent,/놓치고 있는 점/);
  const send=w.fetch;
  let deliver;
  const pending=new Promise(resolve=>{deliver=resolve});
  w.fetch=async(...args)=>{await pending;return send(...args)};
  reveal.querySelector('.constellation-action').click();
  const loader=await wait('.letter-night');
  assert.equal(loader.querySelector('[role=status] strong').textContent,'세 장의 카드를 읽고 있어요');
  assert.equal(loader.querySelectorAll('.letter-mail img').length,2);
  assert.deepEqual([...loader.querySelectorAll('.letter-face')].map(img=>img.src),faces.map(img=>img.src));
  assert.equal(find('.report blockquote'),null);
  assert.ok(find('#printReport').disabled);
  deliver();
  await wait('.report .reading-credit');
  w.fetch=send;
  assert.equal(find('.letter-night'),null);
  assert.equal(find('.letter-nav strong').textContent,'고민 상담');
  assert.equal(find('.letter-nav [data-action=back]').textContent,'처음으로');
  assert.equal(find('.letter-nav [data-action=records]').getAttribute('aria-label'),'읽은 기록');
  assert.equal(find('#printReport').disabled,false);
  assert.equal(find('.report blockquote').textContent,prompt);
  assert.equal(find('.report .letter-question'),null);
  assert.equal(find('.report .daily-evidence').open,false);
  assert.equal(find('.letter-ending h2').textContent,'고민에 대한 답');
  assert.match(find('.letter-ending h2+p').textContent,/받아들이기까지/);
  assert.match(find('.letter-ending p+p').textContent,/함께할 방법/);
  assert.equal(doc.querySelectorAll('.letter-ending p').length,2);
  assert.equal(w.localStorage.length,2);
  assert.deepEqual(savedProfile(w),reader);
  const rows=Array.from(doc.querySelectorAll('.report article'));
  assert.equal(rows.length,3);
  assert.equal(calls.length,1);
  const body=calls[0][1];
  assert.deepEqual(Object.keys(body).sort(),['cards','chart','question','spread']);
  assert.equal(body.question,prompt);
  assert.ok(!JSON.stringify(w.localStorage).includes(prompt));
  const restored=await open(t,'daily','',restoreTab(w));
  restored.find('#past').click();
  (await restored.wait('.entry')).click();
  assert.equal((await restored.wait('.report .letter-lead')).textContent,find('.letter-lead').textContent);
  assert.equal(restored.find('.letter-ending').textContent,find('.letter-ending').textContent);
  assert.equal(restored.find('blockquote'),null);
  (await restored.wait('.letter-nav .rp-home')).click();
  await restored.wait('body.home #cover[data-edition="0"]');
  assert.equal(restored.find('.report'),null);
  assert.equal(restored.calls.length,0);
  assert.equal(body.chart.natal.length,7);
  assert.ok(body.chart.natal.every(Number.isInteger));
  assert.doesNotMatch(JSON.stringify(body),/가상|1997-|15:40/);
  assert.match(find('.chart-note').textContent,/내 카드와 하늘의 연결/);
  assert.equal(body.spread,'ORACLE');
  assert.match(find('#letter-copy>.daily-evidence').textContent,/하늘 근거/);
  assert.equal(new Set(body.cards.map(c=>c.id)).size,3);
  rows.forEach((row,i)=>{
    const c=body.cards[i];
    assert.equal(faces[i].src,row.querySelector('img').src);
    assert.equal(faces[i].dataset.reversed,String(c.reversed));
    assert.ok(row.querySelector('img').src.endsWith('/'+c.id+'.webp'));
    assert.ok(row.textContent.includes(c.reversed?'역방향':'정방향'));
    row.querySelector('button').click();
    const chapter=find('#letter-part-'+i);
    assert.equal(doc.activeElement,chapter);
    assert.ok(chapter.textContent.includes('본문 '+c.id));
    assert.ok(chapter.textContent.includes('실천 '+c.id));
  });
  find('.letter-nav [data-action=records]').click();
  (await wait('.entry')).click();
  await wait('.report .reading-credit');
  assert.equal(find('.report blockquote'),null);
  assert.ok(!find('.report').textContent.includes(prompt));
  assert.equal(calls.length,1);
  find('#returnEdition').click();
  assert.equal(doc.body.className,'home');
});

test('a long letter stays folded after retrying with the same cards',async t=>{
  const {find,wait,fill,w,calls}=await open(t,'oracle','',withProfile(reader));
  const question='새로운 취미를 시작할까요? '.repeat(12).slice(0,160);
  await fill('#question',question);
  find('#questionForm').requestSubmit();
  (await wait('.obs-next')).click();
  (await wait('.sp-controls button:last-child')).click();
  (await wait('.sp-finish .constellation-action')).click();
  const send=w.fetch;
  let first;
  w.fetch=async(path,opts)=>{first=opts.body;return {ok:false}};
  (await wait('.or-reveal .constellation-action')).click();
  const retry=await wait('#letter-copy .press-wait button');
  assert.equal(find('.letter-night'),null);
  assert.ok(find('#printReport').disabled);
  w.fetch=send;
  retry.click();
  await wait('.letter-lead');
  assert.equal(first,JSON.stringify(calls[0][1]));
  const prompt=find('.letter-question');
  assert.equal(prompt.open,false);
  prompt.querySelector('summary').click();
  assert.equal(prompt.open,true);
  assert.equal(prompt.querySelector('blockquote').textContent,question.trim());
  assert.ok(!JSON.stringify(w.localStorage).includes(question.trim()));
});

test('three successful letters per IP survive a refresh, failure and profile switching',async t=>{
  const {find,wait,fill,w,calls}=await open(t,'oracle','',withProfile(reader));
  const original=w.fetch;
  for(let i=0;i<4;i++){
    assert.equal(w.press.snapshot().remaining,Math.min(3,4-i));
    await fill('#question','새로운 취미를 시작할까요?');
    find('#questionForm').requestSubmit();
    (await wait('.obs-next')).click();
    (await wait('.sp-controls button:last-child')).click();
    (await wait('.sp-finish .constellation-action')).click();
    if(!i)w.fetch=async()=>({ok:false});
    (await wait('.or-reveal .constellation-action')).click();
    await wait(i?'.report .reading-credit':'#letter-copy .press-wait button');
    w.fetch=original;
    find('#returnEdition').click();
    await delay(10);
  }
  assert.equal(calls.length,3);
  const again=await open(t,'oracle','',restoreTab(w));
  assert.match(again.find('.letter-limit').textContent,/3회/);
  assert.equal(again.find('#question'),null);
  again.find('#admit').click();
  await again.wait('.entry');
  assert.equal(again.find('.obs-next'),null);
  again.find('.entry').click();
  await again.wait('.report .reading-credit');
  assert.equal(again.calls.length,0);
  again.find('#returnEdition').click();
  await delay(10);
  for(const [name,remaining] of [['다른 독자',0],[reader.name,0]]){
    again.find('#personal').click();
    again.find('#edit-profile').click();
    (await again.wait('#nickname')).value=name;
    again.find('#person').requestSubmit();
    again.find('#modal .close').click();
    await delay(10);
    assert.equal(again.w.press.snapshot().remaining,remaining);
  }
  const empty=await open(t,'oracle','',next=>networks.set(next,networks.get(w)));
  assert.match(empty.find('.letter-limit').textContent,/지난 답신.*읽은 기록/);
  assert.doesNotMatch(empty.find('#questionForm').textContent,/IP|소진/);
  assert.equal(empty.find('#question'),null);
  networks.get(empty.w).remaining=3;
  empty.w.dispatchEvent(new empty.w.Event('focus'));
  await empty.wait('#question');
  assert.equal(empty.w.press.snapshot().remaining,3);
});

test('the archive groups days and filters mixed spreads without touching saved data',async t=>{
  const {w,doc,find,wait,calls}=await open(t,'','?view=history',withProfile(reader));
  assert.equal((await wait('#archive-count')).textContent,'6건');
  assert.ok(doc.querySelectorAll('#archive-list h3').length>=4);
  assert.match(find('#archive-list h3').textContent,/오늘/);
  assert.equal(find('.archive-copy span').textContent,'별 · 정방향');
  assert.ok(find('.archive-hand .inverted'));
  for(const [kind,total] of [[0,2],[1,1],[2,1],[3,2]]){
    const filter=find('.archive-filters [data-kind="'+kind+'"]');
    filter.click();
    assert.equal(filter.getAttribute('aria-pressed'),'true');
    assert.equal(doc.querySelectorAll('.archive-row').length,total);
    assert.equal(find('#archive-count').textContent,total+'건');
  }
  assert.doesNotMatch(find('#archive-list').textContent,/가상 독자|1997-/);
  const picked=doc.querySelectorAll('.archive-row')[1];
  const image=picked.querySelector('img').src;
  const thumb=new URL(image).pathname.match(/\/deck\/thumb-([\w-]+\.webp)$/);
  assert.ok(thumb,'archive loads the small card');
  picked.querySelector('strong').click();
  const full=new URL((await wait('.report article img')).src);
  assert.ok(full.pathname.endsWith('/assets/art/'+thumb[1]),'the report opens the same card at full size');
  assert.deepEqual(savedProfile(w),reader);
  assert.equal(w.localStorage.length,1);
  assert.equal(calls.length,0);
});

test('archive handles empty lists, another tab and navigation back to the reader card',async t=>{
  const {w,find,wait,calls}=await open(t,'life','',withProfile(reader));
  find('#personal').click();
  find('#profile-history').click();
  assert.equal(find('.archive-filters').hidden,true);
  assert.match(find('.archive-empty').textContent,/아직 읽은 기록/);
  find('#archive-back').click();
  assert.equal(find('#modal').getAttribute('aria-labelledby'),'person-title');
  assert.equal(w.document.activeElement.id,'profile-history');
  find('#profile-history').click();
  const at=Date.now(),key='star-archive.press.reading.v1.'+at;
  w.localStorage.setItem(key,JSON.stringify({at,day:w.press.snapshot().date,card:17,reversed:false,
    name:'<i>별</i>',date:reader.date,time:''}));
  w.dispatchEvent(new w.StorageEvent('storage',{key}));
  assert.equal((await wait('.archive-meta span')).textContent,'<i>별</i>');
  assert.equal(find('.archive-meta i'),null);
  find('.archive-filters [data-kind="3"]').click();
  assert.match(find('.archive-empty').textContent,/고민 상담/);
  find('.archive-empty button').click();
  assert.equal(find('#archive-count').textContent,'1건');
  w.localStorage.removeItem(key);
  w.dispatchEvent(new w.StorageEvent('storage',{key}));
  assert.equal(find('.archive-row'),null);
  find('.archive-empty button').click();
  await wait('#cover[data-edition="0"]');
  assert.equal(find('#modal').open,false);
  assert.equal(calls.length,0);
});

test('oracle deep link previews three cards without a question, history or an API request',async t=>{
  const {w,find,wait,calls}=await open(t,'','?view=cards&spread=oracle',withProfile(reader));
  assert.equal(w.press.snapshot().birth,'');
  (await wait('[data-kind="oracle"] .sp-controls button:last-child')).click();
  (await wait('.sp-finish .constellation-action')).click();
  (await wait('.or-reveal .constellation-action')).click();
  await wait('.report article');
  assert.match(find('.report').textContent,/미리보기/);
  assert.deepEqual(savedProfile(w),reader);
  find('#records').click();
  assert.equal(find('.entry'),null);
  assert.equal(calls.length,0);
});

test('a letter can be picked locally without sending a question or entering birth data',async t=>{
  const {doc,find,fill,wait,calls}=await open(t,'oracle');
  doc.body.dataset.gpt='off';
  const question='새로운 공부를 시작할까요?';
  await fill('#question',question);
  find('#questionForm').requestSubmit();
  await wait('[data-kind="oracle"] .dp-card');
  find('.sp-mast button:last-child').click();
  await delay(0);
  assert.equal(find('#question').value,question);
  find('#questionForm').requestSubmit();
  (await wait('.sp-controls button:last-child')).click();
  (await wait('.sp-finish .constellation-action')).click();
  (await wait('.or-reveal .constellation-action')).click();
  await wait('.report article');
  assert.equal(doc.querySelectorAll('.report article').length,3);
  assert.equal(find('.report blockquote').textContent,question);
  assert.equal(calls.length,0);
  find('#returnEdition').click();
  await delay(10);
  assert.match(find('.letter-count').textContent,/2회 남음/);
});

test('the offline file opens its own cover with embedded art and no model requests',async t=>{
  const html=await buildPress();
  const calls=[];
  const dom=new JSDOM(html,{url:'file:///archive/index.html',runScripts:'dangerously',pretendToBeVisual:true,
    beforeParse(w){
      w.scrollTo=()=>{};
      w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});
      w.fetch=async path=>{calls.push(path);throw Error('offline')};
    }});
  t.after(()=>dom.window.close());
  const doc=dom.window.document;
  for(let i=0;i<100&&!doc.querySelector('#admit');i++)await delay(10);
  assert.ok(doc.querySelector('#admit'));
  assert.ok(doc.querySelector('#cover img').src.startsWith('data:'));
  assert.ok(doc.getElementById('press-styles').textContent.includes('url(data:font/woff2;base64,'));
  assert.deepEqual(calls,[]);
});

test('a shared pause protects every edition before entry, keeps the archive open and clears on refresh',async t=>{
  for(const kind of ['daily','annual','life','oracle']){
    const usage={daily:false,life:false,remaining:3,annual:[],paused:true};
    const {w,find,wait,calls}=await open(t,kind,'',w=>networks.set(w,usage));
    assert.equal(find('#question'),null);
    assert.equal(find('#admit').textContent,'이용 안내 보기');
    find('#admit').click();
    const panel=await wait('#modal[open] .reading-pause');
    assert.match(panel.textContent,/잠시 쉬어 갑니다/);
    assert.doesNotMatch(panel.textContent,/크레딧|API|GPT|소진|토큰|다시 시도|충전|무료/);
    panel.querySelector('button').click();
    await wait('#modal[open] .reading-archive');
    find('#modal .close').click();
    assert.equal(calls.length,0);
    usage.paused=false;
    await w.press.refreshUsage();
    await delay(20);
    assert.notEqual(find('#admit').textContent,'이용 안내 보기');
    if(kind==='oracle')assert.ok(find('#question'));
  }
});

test('a pause during a reading keeps the selected cards and replaces generic retries',async t=>{
  for(const kind of ['daily','annual','life','oracle']){
    const app=kind==='oracle'?await open(t,kind,'',withProfile(reader)):await reachDeck(t,kind);
    const {w,find,wait,fill}=app;
    let count=0;
    const original=w.fetch;
    w.fetch=async (path,opts)=>{
      if(path.endsWith('usage'))return original(path,opts);
      count++;
      return {ok:false,status:503,json:async()=>({code:'READING_PAUSED',
        usage:{paused:true,daily:false,annual:[],life:false,remaining:3}})};
    };
    if(kind==='daily'){
      find('.dp-card[tabindex="0"]').click();
      (await wait('.dp-action button')).click();
      (await wait('.dp-return')).click();
    }else{
      if(kind==='oracle'){
        await fill('#question','새로운 취미를 시작할까요?');
        find('#questionForm').requestSubmit();
        (await wait('.obs-next')).click();
        const center='.dp-card[tabindex="0"]';
        for(let i=0;i<3;i++){
          (await wait(center)).click();
          await wait('.sp-slip[data-slot="'+i+'"]');
        }
      }else find('.sp-controls button:last-child').click();
      (await wait('.sp-finish .constellation-action')).click();
    }
    if(kind==='oracle')(await wait('.or-reveal .constellation-action')).click();
    const panel=await wait('.reading-pause');
    assert.equal(count,1);
    assert.doesNotMatch(panel.textContent,/API|크레딧|다시 시도|무료/);
    panel.querySelector('button').click();
    assert.match((await wait('.archive-row')).textContent,/카드만 저장/);
  }
});

test('a completed reading still opens from its cover while new interpretations are paused',async t=>{
  const {w,find,wait}=await reachDeck(t,'daily');
  find('.dp-card[tabindex="0"]').click();
  (await wait('.dp-action button')).click();
  (await wait('.dp-return')).click();
  await wait('.daily-prose');
  networks.get(w).paused=true;
  const restored=await open(t,'daily','',restoreTab(w));
  restored.find('#admit').click();
  await restored.wait('.daily-prose');
  assert.equal(restored.find('.reading-pause'),null);
  assert.equal(restored.calls.length,0);
});

test('browser back dismisses nested controls before leaving the letter and keeps the draft and picks',async t=>{
  const {w,find,wait,fill,calls}=await open(t,'oracle');
  const draft='가까운 친구에게서 연락이 올까요?';
  await fill('#question',draft);
  find('#admit').click();
  (await wait('.reader[open] .picker-open')).click();
  await wait('.natal-picker[open]');
  w.history.back();
  await wait('.reader[open]:not(:has(.natal-picker))');
  w.history.back();
  await wait('body.home:not(:has(dialog[open]))');
  assert.equal(find('#question').value,draft);
  find('#admit').click();
  await fill('#reader-who',reader.name);
  await fill('#reader-birth','19970412');
  await fill('#reader-clock','1540');
  find('.reader-entry').requestSubmit();
  (await wait('.obs-help')).click();
  await wait('.obs-guide[open]');
  w.history.back();
  await wait('.obs-guide:not([open])');
  find('.obs-next').click();
  (await wait('.dp-card[tabindex="0"]')).click();
  const card=await wait('.sp-slip');
  w.history.back();
  (await wait('.obs-next')).click();
  assert.equal(await wait('[data-deck=active] .sp-slip'),card);
  assert.doesNotMatch(JSON.stringify(w.history.state),/친구|가상|1997|15:40/);
  assert.equal(calls.length,0);
});

test('a report returns to the active archive filter and then to the original cover',async t=>{
  const {w,doc,find,wait,calls}=await open(t,'daily','?view=history');
  const filter='.archive-filters [data-kind="3"]';
  (await wait(filter)).click();
  const row=find('#archive-list [data-at]');
  const selected=row.dataset.at;
  row.click();
  assert.equal((await wait('.letter-nav [data-action=back]')).textContent,'읽은 기록');
  assert.equal(find('.letter-nav [data-action=records]'),null);
  assert.equal(find('#returnEdition').textContent,'처음으로');
  assert.deepEqual(Array.from(doc.querySelectorAll('.report-actions button'),el=>el.dataset.action),['cover','records','print']);
  find('.letter-nav [data-action=back]').click();
  await wait('#modal[open] '+filter+'[aria-pressed=true]');
  assert.equal(doc.activeElement.dataset.at,selected);
  assert.equal(w.location.hash,'#daily');
  await delay(30);
  doc.activeElement.click();
  await wait('.letter-nav button');
  w.history.back();
  await wait('#modal[open] '+filter+'[aria-pressed=true]');
  assert.equal(doc.activeElement.dataset.at,selected);
  w.history.back();
  await wait('body.home #modal:not([open])');
  assert.equal(w.location.hash,'#daily');
  assert.equal(calls.length,0);
});

test('nested archives retain the original report, filter and forward path without another reading',async t=>{
  const {w,find,wait,calls}=await open(t,'daily','?view=history');
  const filter=kind=>'.archive-filters [data-kind="'+kind+'"]';
  const row='#modal[open] #archive-list [data-at]';
  (await wait(filter(3))).click();
  find(row).click();
  const first=(await wait('.letter-heading')).textContent;
  find('#records').click();
  await wait('#modal[open] '+filter(3)+'[aria-pressed=true]');
  find(filter(0)).click();
  find(row).click();
  await wait('.day-paper');
  w.history.back();
  await wait('#modal[open] '+filter(0)+'[aria-pressed=true]');
  w.history.back();
  await wait('body.edition:not(:has(dialog[open])) .letter-heading');
  assert.equal(find('.letter-heading').textContent,first);
  w.history.forward();
  await wait('#modal[open] '+filter(0)+'[aria-pressed=true]');
  w.history.forward();
  await wait('.day-paper');
  assert.equal(find('.day-head [data-action=back]').textContent,'읽은 기록');
  assert.equal(find('.day-head [data-action=back]').getAttribute('aria-label'),'읽은 기록');
  assert.equal(find('.day-head [data-action=records]'),null);
  find('.day-head [data-action=back]').click();
  await wait(row);
  find('#modal .close').click();
  await wait('body.edition:not(:has(dialog[open])) .letter-heading');
  assert.equal(find('.letter-heading').textContent,first);
  await delay(40);
  w.history.forward();
  await wait('#modal[open] '+filter(0)+'[aria-pressed=true]');
  w.history.forward();
  await wait('.day-paper');
  assert.equal(calls.length,0);
});

test('forward reopens the directory and a different action replaces the forward branch',async t=>{
  const {w,find,wait}=await open(t);
  find('#contents').click();
  await wait('#directory[open]');
  w.history.back();
  await wait('#directory:not([open])');
  w.history.forward();
  await wait('#directory[open]');
  w.history.back();
  await wait('#directory:not([open])');
  find('#past').click();
  await wait('#modal[open] #archive-list');
  w.history.back();
  await wait('#modal:not([open])');
  w.history.forward();
  await wait('#modal[open] #archive-list');
  assert.equal(find('#directory[open]'),null);
});

test('a saved report picks up only its newer admin revision and keeps it when offline',async t=>{
  const {w,find,wait}=await reachDeck(t,'daily');
  const send=w.fetch,ticket='T'.repeat(43);
  let refreshed;
  w.fetch=async(path,opts)=>{
    const response=await send(path,opts);
    if(!path.endsWith('/reflection'))return response;
    const body=await response.json();
    refreshed={...body.reflection,title:'새로 갱신한 제목'};
    return {ok:true,json:async()=>({...body,ticket})};
  };
  find('.dp-card[tabindex="0"]').click();
  (await wait('.dp-action button')).click();
  (await wait('.dp-return')).click();
  await wait('.daily-prose');
  const again=await open(t,'daily','',restoreTab(w));
  const original=again.w.fetch;
  let checks=0;
  again.w.fetch=(path,opts)=>{
    if(!path.endsWith('/update'))return original(path,opts);
    checks++;
    assert.deepEqual(JSON.parse(opts.body),{ticket,version:0});
    return {ok:true,json:async()=>({reflection:refreshed,version:1})};
  };
  again.find('#admit').click();
  await again.wait('.daily-prose h2');
  await delay(50);
  assert.equal(again.find('.daily-prose h2').textContent,refreshed.title);
  assert.equal(checks,1);
  assert.equal(again.calls.length,0);
  const last=await open(t,'daily','',restoreTab(again.w));
  last.w.fetch=async()=>{throw Error('offline')};
  last.find('#admit').click();
  assert.equal((await last.wait('.daily-prose h2')).textContent,refreshed.title);
});
