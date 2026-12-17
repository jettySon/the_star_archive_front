import {useEffect,useRef,useState} from 'react';
import {chapters,reportTheme,highlights,seasonNotes,moonReading} from './report.mjs';
import {roles,planets,observation} from './spread-model.mjs';
import {directionLabel} from './draw-deck.mjs';
import {MonthMoon} from './SpreadPlate';
import {BodyIcon,PlateArrow} from './ObservatoryMarks';
import {reportStyles} from './reportStyles';
import {NightCover,Orbit} from './NightCover';
import {savePlate} from './savePlate';

type Props={
  kind:keyof typeof roles; reader?:string; year:number;
  asset:(key:string)=>string; onReturn:(slot:number)=>void;
  ordered:{id:string;name_ko:string}[]; reversed:boolean[]; images:string[];
  readings:ReturnType<typeof observation>[];
};
const two=(n:number)=>('0'+n).slice(-2);
export function goToReading(id:string,instant=false){
  const element=document.getElementById(id);
  element?.focus({preventScroll:true});
  element?.scrollIntoView({behavior:instant||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}

function ChapterBar({items,onReturn,asset,edition,subject}:{
  subject:string;
  items:[string,string][];onReturn:Props['onReturn'];asset:Props['asset'];edition:string
}){
  const [current,setCurrent]=useState(0);
  const settledCard=useRef(0);
  const bar=useRef<HTMLDivElement>(null),menu=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    const el=bar.current!,book=el.closest('.rp')!,page=el.closest('.sp-page')!;
    const sections=items.map(([id])=>document.getElementById(id)!);
    let timer:number;
    function update(){
      const y=book.getBoundingClientRect().top,range=book.clientHeight-page.clientHeight;
      const end=-y>=range-2;
      el.style.setProperty('--progress',Math.min(1,Math.max(0,-y/range))*100+'%');
      let i=sections.length-1;
      while(!end&&i>0&&sections[i].getBoundingClientRect().top>el.offsetHeight+50)i--;
      setCurrent(i);
      // Ignore transient chapters crossed while scrolling to an anchor or focusing the bar.
      clearTimeout(timer);
      timer=window.setTimeout(()=>{
        if(!items[i][0].startsWith('rp-card-')&&i!==0)return;
        settledCard.current=Number(items[i][0].slice('rp-card-'.length))||0;
      },160);
    }
    const observer=new ResizeObserver(update);
    observer.observe(book);observer.observe(page);
    page.addEventListener('scroll',update,{passive:true});
    return ()=>{clearTimeout(timer);page.removeEventListener('scroll',update);observer.disconnect()};
  },[items]);
  function close(){if(menu.current)menu.current.open=false}
  return <div className="rp-bar" ref={bar} data-night="true">
    <div>
      <img className="night-logo" src={asset('press/observatory-wide-light.svg')} alt="My Star Archive"/>
      <img className="rp-brand" src={asset('press/observatory-wide.svg')} alt="My Star Archive"/>
      <div className="night-subject">{current?items[current][1]:subject}</div>
      <button className="rp-return" onClick={()=>{close();onReturn(settledCard.current)}}><svg width="14" height="24" viewBox="0 0 14 24" fill="none" stroke="currentColor" aria-hidden><path d="M7 23V2M1 10Q6 7 7 1Q8 7 13 10"/></svg>카드 배열</button>
      <details ref={menu}
        onToggle={e=>{
          if(e.currentTarget.open&&bar.current&&bar.current.getBoundingClientRect().top>2)
            bar.current.scrollIntoView({behavior:'instant'});
        }}
        onKeyDown={e=>{if(e.key==='Escape'){close();menu.current?.querySelector('summary')?.focus()}}}
        onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close()}}>
        <summary>목차 <svg width="19" height="14" viewBox="0 0 19 14" stroke="currentColor" aria-hidden><path d="M0 2H19M0 7H19M0 12H14"/></svg></summary>
        <div className="rp-index">
          <div className="rp-cap">{edition}</div>
          {items.map(([id,label],i)=><button key={id} aria-current={current===i?'location':undefined}
            onClick={()=>{close();goToReading(id)}}><em aria-hidden>{two(i+1)}</em>{label}</button>)}
        </div>
      </details>
    </div>
  </div>;
}

export function ReadingReport({kind,reader,year,asset,ordered,reversed,images,readings,onReturn}:Props){
  const annual=kind==='annual',rows=chapters(kind,ordered,reversed);
  const core=rows[0],theme=reportTheme(core.id,core.reversed,annual);
  const edition=annual?'THE ALMANAC  /  '+year:'FORTUNA  /  VII';
  const pair=rows[3].reversed?[rows[3],rows[5]]:[rows[2],rows[3]];
  const [a,b]=pair;
  const selected=annual?highlights(rows):pair;
  const items:[string,string][]=[['rp-start','표지'],['rp-card-0',annual?'한 해의 흐름':'전체 흐름'],['rp-map',annual?'열두 달의 하늘':'나의 천체 지도']];
  if(annual)items.push(['rp-season','분기별 운세']);
  for(const row of rows.slice(1)){
    if(!annual&&row.i===6)items.push(['rp-cross','운명의 교차점']);
    items.push(['rp-card-'+row.i,row.label]);
  }
  if(annual)items.push(['rp-cross','기회와 주의할 시기']);
  items.push(['rp-letter','행운과 편지']);
  const plate=useRef<HTMLDivElement>(null);
  const [message,setMessage]=useState('');
  const [preview,setPreview]=useState('');
  const filename='My-Star-Archive-'+(annual?'Almanac-'+year:'Fortuna')+'.png';
  async function download(){
    try{
      const png=await savePlate(plate.current!,edition,theme.title,core.name+'  ·  '+directionLabel(core.reversed));
      setPreview(png);
      const link=document.createElement('a');
      link.download=filename;link.href=png;link.click();
      setMessage('표지가 준비됐어요. 다운로드가 시작되지 않으면 이미지를 눌러 저장하세요.');
    }catch{setMessage('이미지를 저장하지 못했어요. 다시 시도해 주세요.')}
  }
  const face=(i:number)=><img className="rp-face" src={images[i]} data-reversed={reversed[i]} alt={rows[i].name+' 카드, '+directionLabel(reversed[i])}/>;
  function evidence(i:number){
    const r=readings[i];
    return <details className="rp-source">
      <summary>천체와 카드의 상징</summary>
      <div>
        <p>관측 시점　{r.when}　·　{r.sky}</p>
        {r.natal&&<p>태어난 날　{r.natal}</p>}
        {r.alignment&&<p>{r.alignment}</p>}
        <p>카드 도상　{rows[i].motif}　·　{rows[i].meaning}</p>
      </div>
    </details>;
  }
  const opportunity=rows.slice(1).find(row=>row.id==='MA19'&&!row.reversed)??rows.slice(1).find(r=>!r.reversed)??rows[1];
  const pause=rows.slice(1).find(row=>row.i!==opportunity.i&&row.reversed)??rows.slice(1).find(row=>row.i!==opportunity.i)!;
  const [early,middle,late]=selected;
  const reflection=core.reversed?readings[0].prompt:core.id==='MA17'
    ? '별 카드 속 인물은 두 물병을 천천히 기울여요. 멈춰 있던 일에 다시 시간을 내 준다면, 어떤 순간을 가장 먼저 되찾고 싶나요?'
    : core.reading;
  const passage=annual
    ? (selected.map(r=>r.id).join()==='MA01,SW04,MA19'&&selected.every(r=>!r.reversed)
      ? early.label+'에는 손에 익은 도구로 작게 시작해 보세요. '+middle.label+'에 숨을 고르고 나면, '+late.label+'에는 그동안 쌓은 결과를 누구에게 보여 주고 싶은지 더 분명해질 거예요.'
      : early.label+'의 ‘'+early.meaning+'’에서 출발해 '+middle.label+'의 ‘'+middle.meaning+'’을 거쳐 '+late.label+'의 ‘'+late.meaning+'’까지, 세 달의 카드를 이어서 읽어 보세요.')
    : a.i===2?'재물운과 직업·학업운을 함께 살펴보세요. 일에 들이는 시간과 그 대가로 얻는 여유가 서로 어울리나요?'
      :'직업·학업운과 건강운을 함께 살펴보세요. 하루 일과가 끝난 뒤에 쉴 힘이 얼마나 남아 있나요?';
  return <div className="rp" data-annual={annual} aria-label={annual?'신년운세 리포트':'종합운세 리포트'} role="region">
    <style>{reportStyles}</style>
    <ChapterBar items={items} asset={asset} onReturn={onReturn} edition={edition}
      subject={annual?year+' 신년운세':'종합운세'}/>
    <NightCover plate={plate} asset={asset} title={theme.title} image={images[0]} name={core.name}
      reversed={core.reversed} annual={annual} year={year} read={()=>goToReading('rp-card-0')}/>
    <div className="rp-sheet">
      <section className="rp-core rp-block" id="rp-card-0" tabIndex={-1} aria-labelledby="rp-opening">
        <figure className="rp-plate">
          <div className="rp-dock">
            <svg className="rp-dial" viewBox="-300 -300 600 600" aria-hidden="true">
              <Orbit annual={annual}/>
              <circle r="203" stroke="currentColor" strokeDasharray="1 6" fill="none"/>
              <path d="M-280 0H280M0 -278V278" stroke="currentColor" strokeWidth=".7"/>
              <path d="M-273 0l-8 4-8-4 8-4zM273 0l8 4 8-4-8-4z" fill="currentColor"/>
            </svg>
            {face(0)}
          </div>
          <figcaption>{core.title}</figcaption>
        </figure>
        <div className="rp-intro">
          <div className="rp-cap">I　/　{annual?'The Year':'The Reading'}</div>
          <h3 id="rp-opening">{core.meaning}<i/></h3>
          <div className="rp-credit">
            <span>{annual?'올해의 카드':'중심 카드'}</span>
            <span>{core.name} · {directionLabel(core.reversed)}</span>
          </div>
        </div>
        <div className="rp-essay">
          <p className="rp-lead">{theme.lead}</p>
          <p>{reflection}</p>
          <p>{passage}</p>
          <div className="rp-keys" role="navigation" aria-label={annual?'세 달의 해석':'함께 읽을 분야'}>
            {selected.map(row=><button key={row.i} onClick={()=>goToReading('rp-card-'+row.i)}>
              <b>{row.label}</b><span>{row.meaning}</span><PlateArrow/>
            </button>)}
          </div>
          {evidence(0)}
        </div>
      </section>
      <section className="rp-map rp-block" id="rp-map" tabIndex={-1}>
        <div className="rp-cap">II　/　{annual?'Lunar calendar':'Celestial chart'}</div>
        <h3>{annual?'열두 달의 하늘':'나의 천체 지도'}</h3>
        <p>{annual?'매달 15일 정오의 달이에요. 궁금한 달을 누르면 그달의 카드로 이어져요.':'카드를 펼친 순간의 하늘이에요. 천체를 누르면 해당 분야의 해석으로 이어져요.'}</p>
        <div className="rp-track">
          {rows.slice(annual?1:0).map(({i,label,name})=>{
            const moon=readings[i].moon;
            return <button key={i} onClick={()=>goToReading('rp-card-'+i)} aria-label={label+' 해석으로 이동'}>
              <span>{annual&&moon?<MonthMoon light={moon.light!} waxing={!!moon.waxing}/>:<BodyIcon id={planets[i]}/>}</span>
              {label}<small>{annual?name:readings[i].sky.split(' · ')[0]}</small>
            </button>;
          })}
        </div>
        {annual&&<div className="rp-notable">
          <h4>눈여겨볼 세 달</h4>
          {selected.map(row=><button key={row.i} onClick={()=>goToReading('rp-card-'+row.i)}>
            <em>{two(row.i)}</em>{row.meaning}<small>{row.name} · {directionLabel(row.reversed)}</small>
          </button>)}
        </div>}
      </section>
      {annual&&<section className="rp-block rp-seasons" id="rp-season" tabIndex={-1}>
        <div><div className="rp-cap">III　/　Seasons</div><h3>계절마다 달라지는<br/>관심사</h3></div>
        <div>{seasonNotes(rows).map(({key,text,group},i)=>{
          return <div key={key.id}><h4><em>{1+i*3} — {3+i*3}월</em>{['일과 공부','생활과 재물','사람과 관계','휴식과 회복'][i]}</h4>
            <p>{group.map(r=>r.meaning).join('　·　')}</p>
            <p>{text}</p>
          </div>;
        })}</div>
      </section>}
      <div className="rp-divider"><span>{annual?'IV　/　Month by month':'III　/　Five aspects'}</span>{annual?'월별 운세':'분야별 운세'}</div>
      {rows.slice(1).map(({i,label,name,title,meaning,reading,action,reversed:reverse})=>{
        const info=readings[i];
        return <div key={i}>
          {!annual&&i===6&&<section className="rp-cross rp-block" id="rp-cross" tabIndex={-1}>
            <div><div className="rp-cap">IV　/　Intersection</div><h3>운명의 교차점</h3>
              <h4>{a.label} × {b.label}</h4>
              <p>{a.name}의 ‘{a.meaning}’과 {b.name}의 ‘{b.meaning}’이 만나는 곳은 {a.i===2?'시간의 가치예요. 가장 많은 시간을 들인 일과 가장 큰 보람을 느낀 일이 같았는지 비교해 보세요.':'하루의 끝이에요. 내일로 넘겨도 좋을 일을 정해 두면 저녁을 온전히 쉴 수 있어요.'}</p></div>
            <div className="rp-pair">{face(a.i)}{face(b.i)}</div>
          </section>}
          <article className="rp-entry rp-block" tabIndex={-1} id={'rp-card-'+i}>
            <div className="rp-art">{face(i)}<small>{title}</small></div>
            <div className="rp-copy">
              <div className="rp-cap">{annual?year+'　/　'+two(i):'NO. '+two(i)}　·　{info.sky}</div>
              <h3>{label}<span>{name} · {directionLabel(reverse)}</span></h3>
              <h4>{meaning}</h4>
              <p>{reading}</p>
              <p className="rp-practice">{annual?moonReading(info.sky)||info.prompt:action}</p>
              {evidence(i)}
            </div>
          </article>
        </div>;
      })}
      {annual&&<section className="rp-block rp-cross" id="rp-cross" tabIndex={-1}>
        <div><div className="rp-cap">V　/　Turning points</div><h3>힘을 실을 때와<br/>쉬어 갈 때</h3></div>
        <div>{[opportunity,pause].map((r,i)=><div key={r.i}><h4>{r.label}　{!i?'기회를 살피는 달':'한 번 더 살필 달'}</h4>
          <p>{r.name}　·　{r.meaning}</p><p>{i?'이 시기에 마음이 급해진다면 다시 조정할 수 있는 일부터 정하세요. 특히 다른 사람과 함께 정한 기한은 미리 확인해 두는 편이 좋아요.':'준비해 둔 것을 밖으로 꺼내 볼 차례예요. 완성된 모습을 기다리다가 시기를 놓치기 쉬우니, 한 사람에게 먼저 보여 줄 날짜를 잡아 보세요.'}</p></div>)}</div>
      </section>}
      <section className="rp-letter rp-block" id="rp-letter" tabIndex={-1}>
        <div className="rp-cap">Postscript　/　{annual?year:'Fortuna'}</div>
        <h3>{reader?reader+' 님에게':'당신에게'} 남기는 편지<i/></h3>
        <p>{annual?'열두 장을 모두 읽고 나면 유난히 기억에 남는 달이 있을 거예요. 그달의 달력 한쪽에 지금 떠오르는 생각을 적어 두세요. 그때의 내가 이 글을 어떻게 읽을지 궁금해지도록요.':'지금 고른 일곱 장을 전부 기억할 필요는 없어요. 마지막 카드인 '+rows[6].name+'의 ‘'+rows[6].meaning+'’만 잠시 마음에 두세요. 결정을 앞둔 날, 그 말이 처음과는 다르게 읽힐지도 몰라요.'}</p>
        <img src={asset('press/quill.webp')} alt=""/>
        <div className="rp-tokens">
          <div><small>행운의 색</small><span style={{background:theme.ink}}/>{theme.color}</div>
          <div><small>카드의 수</small>{two(theme.number)}</div>
          <div><small>행운의 물건</small>{theme.object}</div>
        </div>
        <div className="rp-save"><button onClick={()=>window.print()}>전체 인쇄 · PDF</button><button onClick={download}>표지 이미지 저장</button></div>
        <div className="rp-status" role="status">{message}</div>
        {preview&&<a href={preview} download={filename} className="rp-download">
          <img src={preview} alt="만든 표지 PNG 다시 저장"/>
        </a>}
        <small>천체 위치는 한국 시간 기준 지구 중심 황경의 근삿값입니다. 카드와 천체의 상징은 자신을 돌아보기 위한 해석입니다.</small>
      </section>
    </div>
  </div>;
}
