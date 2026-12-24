import {DailyEdition,dailySample,type DailyProps} from './DailyEdition';
import {ReportCoverProof} from './ReportCoverProof';
import deck from '../../assets/cards.json';
import {sampleSpread} from './report.mjs';
import {SpreadEdition,type SpreadRecord} from './SpreadEdition';
import {Observatory} from './Observatory';
import {DrawEdition,DrawProof} from './DrawProof';
import {buttonProof} from './NatalAction';
import {ReaderProof,readerDesign} from './ReaderProof';
import {portraitBox,signName} from './NatalDial';
import {birthDate,clockTime} from './reader-input.mjs';
import {BookmarkButton} from './Bookmark';
import {AtlasOrbit,FortunaBook,FortuneSky} from './FortuneSky';
import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {createRoot} from 'react-dom/client';
import {ReportNav,LibraryTools,MenuIcon,ProfileIcon} from './ReportNav';
import {directionLabel} from './draw-deck.mjs';
import {savedReading,letterLimit,letterLimitTitle,letterLimitNote} from './allowance.mjs';
import {loadHistory,saveReading,validReflection,clearHistory} from './history.mjs';
import type {DetailedReading} from './Reflection';
import {readingChart,chartPhase} from './reading-chart.mjs';
import {questionPolicy} from '../question-policy.mjs';
import {coverImage} from './cover-images.mjs';

declare const firstCover:typeof import('./first-cover');

type Cover={index:number;name:string;birth:string;year:string;date:string;shadow:string;moon:string;paused:boolean;
  letters:string[];title:string;deck:string;caption:string;postmark:string;remaining:number;limit:number;annualYears:number[];savedYears:number[]};
declare global {
  interface Window {
    press:{snapshot:()=>Cover;refreshUsage:()=>Promise<void>;restoreProfile:()=>void;profileNotice:()=>string;previewDaily:(sample:typeof dailySample&{previewLoading?:boolean})=>void;
      previewHistory:(sample:typeof dailySample,annual:SpreadRecord,life:SpreadRecord)=>void;
      mountReadingPause:(host:HTMLDivElement|null)=>void;showReadingPause:()=>void;
      spreadRecord:(at:number)=>{gpt?:DetailedReading;limited?:boolean;paused?:boolean}|undefined;requestReading:(record:object,request:object)=>Promise<void>;
      signFor:(d:string)=>{id:number;label:string};
      openSky:(name:string,date:string,time:string)=>void;readerTime:()=>string;editions:{name:string;en:string;art?:string;plate:string;title:string[];letters:string[];roles?:string[]}[];
      asset:(path:string)=>string;originalAsset:(path:string)=>string;bookmarkIcon:(index:number)=>string;
      selectEdition:(index:number)=>void;enter:()=>boolean;prepareEntry:()=>void;readLetter:(question:string,picks:number[],reversed:boolean[],at:number)=>void;
      profile:()=>void;backFromReading:()=>void;fromArchive:()=>boolean;returnToCover:()=>void;historyList:()=>void;sync:()=>void;sky:(index?:number)=>void;saveDaily:(card:number,reversed:boolean)=>void;saveSpread:(record:SpreadRecord)=>boolean;chooseYear:(year:number)=>void};
  }
}
// The original poster and letter run in the classic script on the same page.
const api=Object.assign(window.press,{directionLabel,savedReading,letterLimit,letterLimitTitle,letterLimitNote,loadHistory,saveReading,validReflection,clearHistory,deck,readingChart,chartPhase,birthDate,clockTime,portraitBox,signName});
const {asset,editions}=api;
const contactEmail='sonlain302@gmail.com';
const brands=[
  {key:'brand',name:'천체활판',en:'Celestial Press',domain:'celestialpress.kr',
    line:'오늘의 하늘을 한 장에 찍다.',note:'판화와 활판으로 만든 운세를 한 호씩 발행한다는 뜻이에요. 달과 펜촉 옆에 제목과 같은 획으로 이름을 새겼어요.'},
  {key:'bookmark',name:'별갈피',en:'Byeolgalpi',domain:'byeolgalpi.kr',
    line:'별과 카드로 마음의 갈피를 찾다.',note:'갈피를 잡고 싶은 날의 질문과 다시 펼쳐 보는 책갈피를 함께 담았어요. 별의 궤도가 검은 책갈피를 감싸요.'},
  {key:'one-card',name:'별 한 장',en:'A Star in Hand',domain:'byeolhanjang.kr',
    line:'오늘의 별을 한 장 뽑아 보세요.',note:'하늘을 읽고 카드를 고르는 첫 순간에서 따온 이름이에요. 달과 별을 담은 카드 두 장을 살짝 포개 놓았어요.'},
  {key:'library',name:'별도서관',en:'My Star Archive',domain:'mystararchive.com',
    line:'태어난 날부터 오늘까지, 나의 하늘을 읽다.',note:'날마다 읽은 운세가 나만의 기록으로 쌓여요. 펼친 책의 펜촉 위로 초승달과 붉은 별이 떠올라요.'},
];
const params=new URLSearchParams(location.search);
const bindingProof=['ink','tag','woven','loan'].includes(params.get('binding')??'');
const selectedBrand=brands.find(b=>b.key===params.get('logo'))??brands.find(b=>b.key==='library')!;
const englishMarks=[
  {id:'a',title:'Ex Libris',note:'책 위에 떠오른 별을 타원형 장서표에 새겼어요. 소장용 포스터와 카드에 잘 어울려요.'},
  {id:'b',title:'Celestial Monogram',note:'M·S·A를 포개고 두 별을 세로로 이었어요. 작은 아이콘에서는 M과 별만 남겼어요.'},
  {id:'c',title:'The Observatory',note:'펼친 책 위에 천문대의 돔을 얹었어요. 한 줄로 읽히는 이름과 둥근 실루엣이 특징이에요.'},
  {id:'d',title:'Editorial',note:'기울인 My와 두 별이 제호 위에 놓여요. 네 안 중 영문 이름이 가장 크게 읽혀요.'},
];
const refinedMarks=[
  {id:'e',title:'Celestial Editorial',note:'별을 품은 A와 길게 뻗은 R로 고전 천문도감의 제호를 그렸어요.'},
  {id:'f',title:'The Astral Library',note:'책장이 천문대의 아치로 이어지고, 열린 돔 사이로 붉은 별이 보여요.'},
  {id:'g',title:"The Astronomer’s Seal",note:'토성의 고리와 눈금을 장서인에 담았어요. 카드 뒷면과 소장용 포스터에 어울려요.'},
];
const signatureMarks=[
  {id:'f21',title:'Refined Classic',note:'둥근 세리프와 가는 돔 골조'},
  {id:'f22',title:'Celestial Luxury',note:'초승달 모양의 돔과 길게 흐르는 R'},
  {id:'f23',title:'Editorial Signature',note:'작게 새긴 MY와 여백이 넓은 제호'},
];
function SignatureProof(){
  const [dark,setDark]=useState(false);
  return <main className="brand-proof signature-proof" data-dark={dark}>
    <div className="proof-top">
      <span><a href={location.pathname} aria-label="별도서관 홈">MY STAR ARCHIVE</a>　/　F–2</span>
      <button aria-pressed={dark} onClick={()=>setDark(!dark)}>{dark?'밝은 표지':'어두운 표지'}</button>
    </div>
    <div className="signature-list">{signatureMarks.map(({id,title,note},i)=>{
      const href='?mark='+id+(dark?'#oracle':'#daily');
      const src=asset('press/msa-'+id+(dark?'-light':'')+'.svg');
      return <div className="signature-row" key={id}>
        <div className="signature-info">
          <small>F–2.{i+1}</small><h2>{title}</h2><p>{note}</p>
          <a href={href}>표지에서 보기　↗</a>
        </div>
        <a className="signature-sample" href={href} aria-label={title+' 표지 미리보기'}><img src={src} alt="My Star Archive"/></a>
        <div className="signature-sizes">
          <small>DESKTOP · 260 PX</small><img width="260" src={src} alt="데스크톱"/>
          <small>MOBILE · 154 PX</small><img width="154" src={src} alt="모바일"/>
        </div>
        <div className="signature-mono">{[false,true].map(reverse=>
          <div key={String(reverse)}><img src={src} alt={reverse?'흰색 로고':'검정 로고'}/></div>)}</div>
      </div>;
    })}</div>
    <aside>
      <div className="signature-icons">FAVICON
        <img width="16" height="16" src={asset('press/msa-f2-icon.svg')} alt="16픽셀 아이콘"/>16 px
        <img width="32" height="32" src={asset('press/msa-f2-symbol.svg')} alt="32픽셀 아이콘"/>32 px
      </div>
      <a href="?view=atelier">이전 시안 E — G　↗</a>
    </aside>
  </main>;
}
const mark=[...englishMarks,...refinedMarks,...signatureMarks].find(item=>item.id===params.get('mark'));
function EnglishLogo({id}:{id:string}){
  return <span data-series={id.startsWith("f2")?"signature":undefined} className="signature archive-logo english-logo" role="img" aria-label="My Star Archive">
    <img src={asset('press/msa-'+id+'.svg')} alt=""/>
    <img src={asset('press/msa-'+id+'-light.svg')} alt=""/>
  </span>;
}
function EnglishProof(){
  const refined=params.get('view')==='atelier';
  const options=refined?refinedMarks:englishMarks;
  const [dark,setDark]=useState(false);
  return <main className="brand-proof english-proof" data-refined={refined} data-dark={dark}>
    <div className="proof-top">
      <span><a href={location.pathname} aria-label="별도서관 홈">MY STAR ARCHIVE</a>　/　{refined?'E — G':'A — D'}</span>
      <button aria-pressed={dark} onClick={()=>setDark(!dark)}>{dark?'밝은 표지':'어두운 표지'}</button>
    </div>
    <section aria-label="영문 로고 비교">{options.map(({id,title,note})=>{
      const href='?mark='+id+(dark?'#oracle':'#daily');
      return <article key={id}>
        <div className="proof-index"><span>{id.toUpperCase()}　/　{title}</span>
          <img src={asset('press/msa-'+id+'-icon.svg')} width="30" height="30" alt="아이콘"/>
        </div>
        <a className="identity" href={href} aria-label={title+' 표지 미리보기'}><EnglishLogo id={id}/></a>
        <p>{note}</p>
        <a href={href}>실제 표지에서 보기　↗</a>
      </article>;
    })}</section>
    <aside><a href={refined?'?view=english':'?view=atelier'}>{refined?'A — D　초기 시안':'E — G　새 시안'}　↗</a></aside>
  </main>;
}

const useOfficialLogo=!mark && !params.has('logo') && (!params.has('view')||['observatory','cards','history'].includes(params.get('view')??''));
function Brand({brand=selectedBrand}:{brand?:typeof selectedBrand}){
  if(useOfficialLogo)return <span className="signature observatory archive-logo" role="img" aria-label="My Star Archive">
    <img src={asset('press/observatory-wide.svg')} alt=""/>
    <img src={asset('press/observatory-wide-light.svg')} alt=""/>
  </span>;
  if(mark && !params.has('view'))return <EnglishLogo id={mark.id}/>;
  if(brand.key==='library')return <span className="signature archive-logo" role="img" aria-label="별도서관 · My Star Archive">
    <img src={asset('press/my-star-archive.svg')} alt=""/>
    <img src={asset('press/my-star-archive-light.svg')} alt=""/>
  </span>;
  const original=brand.key==='brand';
  return <span className="signature" data-mark={brand.key}>
    {original?<span className="publisher" aria-hidden="true"/>:
      <img className="emblem" src={asset('press/'+brand.key+'.svg')} alt=""/>}
    <span className="wordmark">
      <img src={asset('titles/'+brand.key+'.svg')} alt={brand.name}/>
      {original?<img src={asset('press/name.svg')} alt={brand.en}/>:
        <svg viewBox="0 0 200 18" role="img" aria-label={brand.en}>
          <text x="2" y="15" textLength="196" lengthAdjust="spacing">{brand.en.toUpperCase()}</text>
        </svg>}
    </span>
  </span>;
}

function BrandProof(){
  const [dark,setDark]=useState(false);
  const [status,setStatus]=useState('웹폰트 확인 중');
  useEffect(()=>{
    if(!document.fonts){setStatus('웹폰트 상태 확인 불가');return}
    Promise.all([400,700].map(weight=>document.fonts.load(weight+' 16px PressKR','천체활판 별갈피')))
      .then(fonts=>setStatus(fonts.every(list=>list.length>0)?'나눔명조 웹폰트 적용 · 보통 / 굵게':'대체 글꼴 사용 중'))
      .catch(()=>setStatus('웹폰트를 불러오지 못했어요.'));
  },[]);
  return <main className="brand-proof" data-dark={dark}>
    <div className="proof-top">
      <span><a href={location.pathname} aria-label="별도서관 홈">MY STAR ARCHIVE</a>　 /　 01 — 04</span>
      <button aria-pressed={dark} onClick={()=>setDark(!dark)}>{dark?'밝은 종이':'어두운 종이'}</button>
    </div>
    <section aria-label="서비스 이름과 로고 후보">{brands.map((brand,i)=>
      <article key={brand.key}>
        <div className="proof-index"><span>{'ABCD'[i]}　/　{brand.name}</span><span>{brand.domain}</span></div>
        <a className="identity" href={'?logo='+brand.key+'#daily'} aria-label={brand.name+' 표지 미리보기'}>
          <Brand brand={brand}/>
        </a>
        <h2>{brand.line}</h2>
        <p>{brand.note}</p>
        <a href={'?logo='+brand.key+'#daily'}>실제 표지에서 보기　↗</a>
      </article>
    )}</section>
    <aside><span role="status">{status}</span><span>별도서관　/　mystararchive.com</span></aside>
  </main>;
}

function upgradePrint(art:HTMLElement){
  for(const [selector,name] of [['.offering','palm'],['.arc-face','crescent']]){
    const image=art.querySelector<HTMLImageElement>(selector)!;
    const {src,srcSet,sizes}=coverImage(name,asset);
    if(srcSet&&sizes){
      // Keep the inline print until the selected candidate is ready.
      if(image.srcset===srcSet)continue;
      image.fetchPriority='low';
      image.sizes=sizes;
      image.srcset=srcSet;
    }else if(image.getAttribute('src')!==src)image.src=src;
  }
}
function Arcana({date,moon,caption,open}:{date:string;moon:string;caption:string;open:()=>void}){
  const host=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const art=firstCover.attach(host.current!,caption);
    // Direct links also mount the hidden cover. Avoid fetching its large images.
    if(!window.IntersectionObserver||!art.querySelector('img[src]'))return upgradePrint(art);
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return;
      observer.disconnect();
      upgradePrint(art);
    });
    observer.observe(art);
    return ()=>observer.disconnect();
  },[caption]);
  return <>
    <div className="issue">
      <b>오늘의 운세</b>
      <time dateTime={date}>{new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'})}</time>
      <span><i className="lunar"><i/></i>{moon}</span>
    </div>
    <div ref={host} style={{display:'contents'}} onClick={ev=>{
      if((ev.target as Element).closest('.arc-card'))open();
    }}/>
  </>;
}
function Almanac({year}:{year:string}){
  return <div className="almanac" role="img" aria-label={year+'년 황도 12궁'}>
    {[...year].map((digit,i)=>i===1&&digit==='0'?
      <div className="zodiac" key={i}>
        <img loading="lazy" src={asset('press/sun-dial.webp')} alt=""/>
        <svg viewBox="0 0 500 500">
          <circle cx="250" cy="250" r="246" fill="none" stroke="currentColor"/>
          <circle cx="250" cy="250" r="240" fill="none" stroke="currentColor" strokeDasharray="1 3.19" />
          {[...'♈♉♊♋♌♍♎♏♐♑♒♓'].map((sign,n)=>
            <g key={sign} transform={`rotate(${n*30} 250 250)`}>
              <text x="250" y="34" textAnchor="middle" fontSize="25" fill="currentColor">{sign+'\uFE0E'}</text>
              <path d="M250 10l3 12-3 12-3-12Z" transform="rotate(15 250 250)" fill="currentColor"/>
            </g>)}
        </svg>
      </div>:<img className="figure" key={i} src={asset('titles/year-'+digit+'.svg')} alt=""/>)}
    <svg className="ecliptic" viewBox="0 0 1200 420" preserveAspectRatio="none">
      <g transform="rotate(-9 600 210)" stroke="#572914" fill="none">
        <ellipse cx="600" cy="210" rx="660" ry="113" />
        <ellipse cx="600" cy="210" rx="660" ry="120" strokeDasharray="1 5"/>
        {[168,845,1060].map(x=><path key={x} fill="#33180f" transform={`translate(${x} ${210-113*Math.sqrt(1-((x-600)/660)**2)})`} d="M0 -22Q2 -1 16 0Q1 1 0 22Q-2 1 -16 0Q-1 -1 0 -22"/>)}
      </g>
    </svg>
  </div>;
}
const chapters=[
  ['건강운','moon','달','나에게 맞는 휴식의 리듬은 뭘까?'],
  ['관계운','mercury','수성','어떤 대화가 서로를 더 가깝게 할까?'],
  ['연애운','venus','금성','어떤 사람과 마음이 잘 통할까?'],
  ['일·학업','saturn','토성','일과 공부에 집중하려면 무엇이 필요할까?'],
  ['재물운','jupiter','목성','어떤 습관이 내 재물운을 키울까?'],
];
function Fortuna({action}:{action:React.ReactNode}){
  const [active,select]=useState<number|null>(null);
  const current=active===null?null:chapters[active];
  return <>
    <div className="fortuna-script" role="img" aria-label="Fortuna"/>
    <AtlasOrbit/>
    <div className="atlas-art" data-active-planet={current?.[1]} aria-hidden="true">
      <FortunaBook planet={current?.[1]} src={asset('press/fortuna-atlas.webp')}/>
      <FortuneSky planet={current?.[1]??'saturn'} asset={asset}/>
    </div>
    <div className="atlas-copy">
      <PlateTitle title={editions[2].title.join(' ')+'.'} letters={editions[2].letters}/>
      <div className="atlas-chapters" role="group" aria-label="종합운세 주제별 미리보기">
        {chapters.map(([label],i)=><button key={label} aria-label={label} aria-pressed={active===i}
          onClick={()=>select(active===i?null:i)}>
          <span>{label}</span>
        </button>)}
      </div>
      <p aria-live="polite" aria-atomic="true">
        {current&&<span key={current[1]}><b>{current[2]}</b>{current[3]}</span>}
      </p>
    </div>
    {action}
  </>;
}
const errors={
  safety:'위급한 상황이라면 가까운 사람이나 긴급 지원에 먼저 도움을 요청해 주세요.',
  professional:'전문적인 판단이 필요한 문제는 해당 분야의 전문가에게 문의해 주세요.',
  private:'개인 정보와 링크는 빼고 적어 주세요.',ok:''
};
function PlateTitle({title,letters}:Pick<Cover,'title'|'letters'>){
  return <h1 className="plate-title" aria-label={title}>
    <img src={asset('titles/'+letters[0]+'.svg')} alt=""/>
    <span data-ending={letters[1]}><img src={asset('titles/'+letters[1]+'.svg')} alt=""/><i aria-hidden="true"/></span>
  </h1>;
}

function LetteringProof(){
  return <main className="type-proof">
    <button className="identity" aria-label="별도서관 홈" onClick={home}><Brand/></button>
    <section>{editions.map((e,i)=>
      <a key={e.plate} href={location.pathname+'#'+['daily','annual','life','oracle'][i]}>
        <small>0{i+1}　{e.name}</small>
        <PlateTitle title={e.title.join(' ')+'.'} letters={e.letters}/>
      </a>)}</section>
  </main>;
}

// Preview routes bypass saved profiles, so leave the preview URL on the way home.
function home(){
  if(view||readerDesign()||buttonProof()){
    location.assign(location.pathname);
    return;
  }
  api.selectEdition(0);
}

function Press(){
  const [letterHost,setLetterHost]=useState<HTMLElement>();
  const [daily,setDaily]=useState<DailyProps>();
  const [drawing,setDrawing]=useState<boolean|'parked'>(view==='cards');
  const [saved,setSaved]=useState<SpreadRecord>();
  const [observing,setObserving]=useState(false);
  const [cover,setCover]=useState(api.snapshot);
  const [reader,showReader]=useState(()=>cover.index===0?(buttonProof()?'b':readerDesign()):undefined);
  const [preview,setPreview]=useState(cover.index);
  const [question,write]=useState(''),[warning,warn]=useState('');
  const [opening,setOpening]=useState(false);
  const directory=useRef<HTMLDialogElement>(null),timer=useRef<number|undefined>(undefined);
  const policy=useRef<HTMLDialogElement>(null);
  const origin=useRef<{x:number;y:number;id:number}|null>(null);
  const {index,date,year}=cover,e=editions[index];
  const direction=useRef(1);
  useEffect(()=>{
    document.title=selectedBrand.name+' · '+e.name;
  },[e.name]);
  function go(n:number){
    if(timer.current!==undefined)return;
    direction.current=n>index?1:-1;
    api.selectEdition(n);
  }
  // Apply a direct link before the browser paints or starts loading the daily cover.
  useLayoutEffect(()=>{
    const present=(event:Event)=>setDaily((event as CustomEvent<DailyProps>).detail);
    const letter=(event:Event)=>setLetterHost((event as CustomEvent<HTMLElement>).detail);
    const refresh=()=>{
      setLetterHost(undefined);
      setDaily(undefined);
      clearTimeout(timer.current);timer.current=undefined;
      setOpening(false);warn('');setCover(api.snapshot());
    };
    const sync=()=>{showReader(undefined);document.querySelectorAll('dialog[open]').forEach(el=>(el as HTMLDialogElement).close());api.sync()};
    const updateUsage=()=>{if(document.body.classList.contains('home'))setCover(api.snapshot())};
    window.addEventListener('press:usage',updateUsage);
    const checkUsage=()=>{updateUsage();void api.refreshUsage()};
    window.addEventListener('focus',checkUsage);
    const clock=setInterval(checkUsage,60000);
    void api.refreshUsage();
    const sky=(event:Event)=>{
      setDaily(undefined);
      const record=(event as CustomEvent<SpreadRecord>).detail;
      setSaved(record);
      if(record)setDrawing(true);
      setCover(api.snapshot());setObserving(true);
    };
    const leave=()=>{setObserving(false);setDrawing(false)};
    window.addEventListener('press:letter',letter);
    window.addEventListener('press:daily',present);
    window.addEventListener('press:sky',sky);
    window.addEventListener('press:leave-sky',leave);
    window.addEventListener('press:home',refresh);
    const resumeReader=()=>showReader('b');
    window.addEventListener('press:reader',resumeReader);
    window.addEventListener('press:route',sync);
    api.sync();
    const action=firstCover.takeIntent();
    if(action==='open')enter();
    else if(action)go(action==='next'?1:-1);
    if(view==='history')api.previewHistory(dailySample,sampleSpread(deck,true,Number(year)),sampleSpread(deck,false,Number(date.slice(0,4))));
    else if(view==='loading'||(view==='report'&&params.get('spread')==='daily'))api.previewDaily({...dailySample,previewLoading:view==='loading'});
    else if(view==='observatory'||view==='cards'||view==='report'){
      const spread=params.get('spread');
      api.sky(spread==='annual'?1:spread==='life'?2:spread==='oracle'&&view!=='report'?3:0);
      if(view==='report'&&(spread==='annual'||spread==='life')){
        setSaved(spread==='annual'
          ? {...sampleSpread(deck,true,2027),example:true,birth:'1995-04-10',time:'14:20'}
          : sampleSpread(deck,false,Number(api.snapshot().year)));
        setDrawing(true);
      }
    }
    return ()=>{
      window.removeEventListener('press:reader',resumeReader);
      window.removeEventListener('press:letter',letter);
      window.removeEventListener('press:daily',present);
      window.removeEventListener('press:sky',sky);
      window.removeEventListener('press:leave-sky',leave);
      window.removeEventListener('press:usage',updateUsage);
      window.removeEventListener('focus',checkUsage);
      clearInterval(clock);clearTimeout(timer.current);window.removeEventListener('press:home',refresh);window.removeEventListener('press:route',sync)};
  },[]);
  useLayoutEffect(()=>{window.dispatchEvent(new Event('press:render'))},[reader,observing,drawing,daily,saved]);
  useEffect(()=>{if(index!==3)write('');warn('')},[index,cover.name,cover.birth]);
  useEffect(()=>{
    function key(ev:KeyboardEvent){
      if(ev.isComposing||ev.altKey||ev.ctrlKey||ev.metaKey||ev.target instanceof HTMLTextAreaElement||ev.target instanceof HTMLSelectElement||
        !document.body.classList.contains('home')||document.querySelector('dialog[open]'))return;
      if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();go(index+(ev.key==='ArrowLeft'?-1:1))}
    }
    document.addEventListener('keydown',key);
    return ()=>document.removeEventListener('keydown',key);
  },[index]);
  function openDirectory(){setPreview(index);directory.current?.showModal()}
  function enter(){
    if(timer.current!==undefined)return;
    if(api.snapshot().paused){api.showReadingPause();return}
    const text=question.trim();
    if(index===3){
      if(!api.snapshot().remaining){api.historyList();return}
      const message=errors[questionPolicy(text)]||(text.length<2?'질문을 두 글자 이상 적어 주세요.':'');
      if(message){warn(message);document.getElementById('question')?.focus();return}
    }
    const finish=()=>{
      timer.current=undefined;setOpening(false);
      if(document.querySelector('dialog[open]')||!document.body.classList.contains('home'))return;
      const proof=readerDesign();
      if(index===3&&document.body.dataset.gpt!=='enabled'){
        api.sky(3);
        setDrawing(true);
      }else if(!api.enter())showReader(proof??'b');
    };
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();
    else{
      api.prepareEntry();
      setOpening(true);
      timer.current=window.setTimeout(finish,460);
    }
  }
  const ticket=<button id="admit" type={index===3?'submit':'button'} className={index===3?'impression':'impression tearable'} disabled={opening}
    data-plate={e.plate} aria-label={cover.caption} onClick={index===3?undefined:enter}>
    <span className="pass">{cover.caption}</span>
    {index===3?<img className="letter-wax" src={asset('press/moon-seal.webp')} alt=""/>:<span className="detail" aria-hidden="true"/>}
    {cover.postmark&&<span id="postmark" aria-hidden="true">{cover.postmark}</span>}
  </button>;
  return <>
    {letterHost&&createPortal(<ReportNav asset={asset} title={editions[3].name} home={home}>
      <LibraryTools openDirectory={openDirectory}/>
    </ReportNav>,letterHost)}
    {daily&&<DailyEdition key={daily.record.at} {...daily} home={home} openDirectory={openDirectory}/>}
    {observing&&drawing&&<div hidden={drawing==='parked'} data-deck={drawing===true&&cover.birth?'active':'inactive'}>
      {index===3?
      <SpreadEdition kind="oracle" asset={asset} labels={e.roles!} home={home}
        back={()=>cover.birth?setDrawing('parked'):go(3)} backLabel={cover.birth?'천문관':'편지로'}
        readLetter={(picks,directions,at)=>{api.readLetter(question.trim(),picks,directions,at);write('')}}/>:
      index===1||index===2?
      <SpreadEdition key={saved?.at??'new'} asset={asset} kind={index===1?'annual':'life'} year={Number(year)} currentYear={Number(date.slice(0,4))} usedYears={cover.annualYears}
        birth={cover.birth} time={api.readerTime()} home={home} back={()=>setDrawing('parked')}
        reader={cover.name} preview={view==='report'||view==='cards'} saved={saved} save={api.saveSpread}/>:
      <DrawEdition asset={asset} publish={view==='cards'&&params.get('spread')==='daily'
        ?(card,reversed)=>api.previewDaily({...dailySample,card,reversed,previewLoading:true})
        :cover.birth?api.saveDaily:undefined} back={()=>setDrawing('parked')} home={home}/>}
    </div>}
    {observing&&drawing!==true&&<Observatory asset={asset} date={cover.birth} time={api.readerTime()}
      count={index===1?13:index===2?7:index===3?3:1} home={home} back={()=>{go(index);showReader('b')}} cards={()=>setDrawing(true)}/>}
    <div id="cover" data-edition={index} className={'turning'+(opening?' opening':'')+(cover.postmark?' already-read':'')}
      style={{'--turn':direction.current,'--shift':direction.current*32+'px','--shadow':cover.shadow} as CSSProperties}
      onPointerDown={ev=>{
        if(!ev.isPrimary||ev.button!==0||(ev.target as Element).closest('button,form,select'))return;
        origin.current={x:ev.clientX,y:ev.clientY,id:ev.pointerId};
        ev.currentTarget.setPointerCapture?.(ev.pointerId);
      }}
      onPointerUp={ev=>{
        const start=origin.current;origin.current=null;
        if(start?.id!==ev.pointerId)return;
        const dx=ev.clientX-start.x;
        if(Math.abs(dx)>Math.max(40,Math.abs(ev.clientY-start.y)*1.5))go(index+(dx<0?1:-1));
      }}
      onPointerCancel={()=>origin.current=null}
      onPointerMove={ev=>firstCover.move(ev.currentTarget,ev.nativeEvent)}
      onPointerLeave={ev=>firstCover.reset(ev.currentTarget)}>

      <div className="masthead">
        <button className="identity" aria-label="별도서관 홈" onClick={home}><Brand/></button>
        <div className="utilities">
          <button id="past" disabled={opening} onClick={api.historyList} aria-label="읽은 기록" aria-haspopup="dialog" aria-controls="modal"><svg viewBox="0 0 28 32" width="21" height="25" fill="none" stroke="currentColor" aria-hidden="true"><path d="M6 2H24V29L15 23 6 29ZM3 4V27M9 5H21"/><path fill="currentColor" d="M15 8Q15 14 20 14Q15 14 15 20Q15 14 10 14Q15 14 15 8Z"/></svg><span>읽은 기록</span></button>
          <button id="personal" disabled={opening} aria-label={cover.birth?'내 프로필 · '+cover.name:'내 프로필'}
            aria-haspopup="dialog" aria-controls="modal" onClick={api.profile}>
            <ProfileIcon/>
            {cover.birth?<><svg className="reader-portrait" aria-hidden="true" viewBox={portraitBox(api.signFor(cover.birth).id)}>
              <image href={asset('press/fast-portraits.webp')||asset('press/natal-zodiac.webp')} width="1448" height="1086"/>
            </svg><span>{cover.name}</span></>:<img src={asset('press/cameo.webp')} alt=""/>}
          </button>
          <button id="contents" disabled={opening} aria-label="목차" aria-haspopup="dialog" aria-controls="directory"
            onClick={openDirectory}><MenuIcon/><span>목차</span><i/></button>
        </div>
      </div>
      <main className="front-page" key={index}>
        {index===0&&<Arcana date={date} moon={cover.moon} caption={cover.caption} open={enter}/>}
        {index===1&&<Almanac year={year}/>}
        {index===2?<><div className="folio-label">{e.name}</div><Fortuna action={bindingProof
          ? <BookmarkButton caption={cover.caption} open={enter} opening={opening}/>
          : ticket}/></>:
        index!==3?<>{index!==0&&<div className="folio-label">{e.name}<small>{cover.annualYears.length?<select className="annual-choice" aria-label="운세 연도" value={year}
            onChange={event=>api.chooseYear(Number(event.target.value))}>
            {[0,1].map(offset=>Number(date.slice(0,4))+offset).map(y=>
              <option key={y} value={y}>{y}년 · {cover.savedYears.includes(y)?'다시 읽기':cover.annualYears.includes(y)?'열람함':'새로 보기'}</option>)}
          </select>:'THE ALMANAC'}</small></div>}
          <PlateTitle title={cover.title} letters={cover.letters}/>
          {ticket}
          {cover.postmark&&<p className="saved-card">{cover.deck}</p>}
        </>:<form id="questionForm" noValidate className={question.trim().length>=2?'written':''}
          onSubmit={ev=>{ev.preventDefault();enter()}}>
          <div className="folio-label">{e.name}</div>
          <PlateTitle title={cover.title} letters={cover.letters}/>
          {cover.paused?<section className="letter-limit" role="status">
            <strong>고민 상담은 잠시 쉬어 가요.</strong>
            <p>지난 답신은 ‘읽은 기록’에서 다시 읽을 수 있어요.</p>
          </section>:cover.remaining===0?<section className="letter-limit" role="status">
            <strong>{letterLimitTitle}.</strong>
            <p>{letterLimitNote}</p>
          </section>:<>
          <label htmlFor="question">별에게, <small id="letterDate">{date.replaceAll('-',' · ')}</small></label>
          <textarea id="question" maxLength={160} autoComplete="off" required aria-describedby="letterNote warning"
            aria-invalid={!!warning} placeholder="새로운 일을 시작해도 좋을까요?" value={question} readOnly={opening}
            onChange={ev=>{write(ev.target.value);warn('')}}/>
          <div id="letterNote">개인정보는 빼 주세요.
            <button id="policyOpen" type="button" aria-haspopup="dialog" aria-controls="letterPolicy"
              disabled={opening} onClick={()=>policy.current?.showModal()}>보관 정책</button>
            <span>{question.length} / 160</span>
          </div>
          <div className="letter-count">무료 상담 {cover.remaining}회 남음 · 총 {cover.limit}회</div>
          <p role="alert" id="warning">{warning}</p></>}{ticket}
        </form>}
      </main>
      <div className="pager" role="group" aria-label="판본 넘기기">
        <button id="previous" aria-label="이전 판본" title={editions[(index+3)%4].name} onClick={()=>go(index-1)}><img src={asset('arrow.svg')} alt=""/></button>
        <button id="position" aria-label={e.name+' · 판본 목차'} aria-live="polite" onClick={openDirectory}><span>0{index+1}</span><span>/</span><span>04</span></button>
        <button id="next" aria-label="다음 판본" title={editions[(index+1)%4].name} onClick={()=>go(index+1)}><img src={asset('arrow.svg')} alt=""/></button>

      </div>
    </div>
    <div className={opening&&index===0?(cover.postmark?'departing':'turning-leaf'):''}><div className="shadow-disc" aria-hidden="true"/></div>
    {reader&&<ReaderProof api={api} edition={e.name} name={cover.name} date={cover.birth} today={cover.date}
      design={reader} onBack={()=>showReader(undefined)} onHome={()=>{showReader(undefined);home()}}/>}
    {index===3&&<dialog id="letterPolicy" ref={policy} aria-labelledby="policyTitle">
      <div className="row">
        <h2 id="policyTitle">고민 상담 보관 정책</h2>
        <button type="button" className="press-close" aria-label="닫기" onClick={()=>policy.current?.close()}><i aria-hidden="true"/></button>
      </div>
      {document.body.dataset.gpt==='enabled'?<>
        <p>답신을 요청하면 질문과 카드, 천체 위치를 외부 운세 해석 서비스로 보내요.</p>
        <p>같은 카드로 다시 요청할 수 있도록 질문을 포함한 요청 원문과 갱신한 답변을 서버에 암호화해 최대 90일간 보관해요.</p>
        <p>관리자 화면에는 질문과 답변을 표시하지 않아요. 이 브라우저에서 기록을 지워도 서버 보관 기간은 그대로예요.</p>
      </>:<p>이 모드에서는 질문을 외부로 보내거나 저장하지 않아요.</p>}
    </dialog>}
    <dialog id="directory" aria-label="목차" ref={directory}>
      <div className="directory-top">
        <div><button aria-label="별도서관 홈" onClick={()=>{directory.current?.close();home()}}>
          <img src={asset('press/observatory-wide.svg')} alt="My Star Archive"/>
          <span>{selectedBrand.en.toUpperCase()}</span>
        </button><span>　 /　 목차</span></div>
        <button id="shut" className="press-close" onClick={()=>directory.current?.close()}>닫기<i aria-hidden="true"/></button>
      </div>
      <div className="directory-body"><div className="sections">
        {[...editions,{name:'읽은 기록',en:'The Archive'}].map((v,i)=><button key={v.name}
          aria-current={index===i?'page':undefined} className={preview===i?'highlight':''}
          onPointerEnter={ev=>{if(ev.pointerType==='mouse')setPreview(i)}} onFocus={()=>setPreview(i)}
          onClick={()=>{directory.current?.close();if(i===4)api.historyList();else{go(i);requestAnimationFrame(()=>document.getElementById(i===3?'question':'admit')?.focus({preventScroll:true}))}}}>
          <small aria-hidden="true">0{i+1}</small><span>{v.name}</span><em lang="en">{v.en}</em></button>)}
      </div><div id="prints" aria-hidden="true">{[0,1,2,3,4].map(i=><div key={i} className={preview===i?'visible':''}/>)}</div></div>
      <div className="directory-end">
        <button id="observatory" onClick={()=>{directory.current?.close();api.sky()}}>
          <img src={asset('press/observatory-32.svg')} width="32" height="32" alt=""/>천문관
        </button>
        <img loading="lazy" src={asset('press/orbit.webp')} width="52" alt=""/>
        <div className="directory-contact">
          <span>SEOUL · KST</span>
          <a href={'mailto:'+contactEmail} aria-label={'이메일 문의 '+contactEmail}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="5" width="20" height="14" rx="1.5"/><path d="m3 6 9 7 9-7"/>
            </svg>
            {contactEmail}
          </a>
        </div>
      </div>
    </dialog>
  </>;
}
function setIcon(name:string,size?:number){
  const icon=document.createElement('link');
  icon.rel='icon';
  icon.href=asset('press/'+name+'.svg');
  if(size)icon.setAttribute('sizes',size+'x'+size);
  document.head.append(icon);
}
if(useOfficialLogo){
  setIcon('observatory-16',16);
  setIcon('observatory-32',32);
}else if(mark?.id.startsWith('f2')||params.get('view')==='signature'){
  setIcon('msa-f2-icon',16);
  setIcon('msa-f2-symbol',32);
}else{
  setIcon(mark?'msa-'+mark.id+'-icon':'favicon');
}
const view=params.get('view');
if(!view&&!readerDesign()&&!buttonProof())api.restoreProfile();
if(view==='draw'){
  document.body.className='draw-proof';
  document.title='My Star Archive · 오늘의 한 장 · 시안 비교';
}
if(view==='report-covers')document.title='My Star Archive · 신년운세 표지 연구';
if(view==='signature')document.title='My Star Archive · F–2';
if(view==='ink')document.title='별도서관 · 표지 활자 비교';
if(view==='english'||view==='atelier')document.title='My Star Archive · 영문 로고 비교';
if(view==='logos')document.title='별도서관 · 이름과 로고';
createRoot(document.getElementById('press-root')!).render(
  view==='report-covers'?<ReportCoverProof/>:
  view==='draw'?<DrawProof asset={asset}/>:
  view==='signature'?<SignatureProof/>:(view==='english'||view==='atelier')?<EnglishProof/>:view==='logos'?<BrandProof/>:view==='ink'?<LetteringProof/>:<Press/>
);
