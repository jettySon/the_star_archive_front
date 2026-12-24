import {useEffect,useRef,useState} from 'react';
import type {readingChart} from './reading-chart.mjs';
import {ReadingLoader} from './ReadingLoader';
import {ReadingAdvice,ReflectionNote,useReportReading} from './Reflection';
import {annualPairs} from './almanac.mjs';
import {chapters,reportTheme,highlights} from './report.mjs';
import {roles,planets,observation,intersectionSlots} from './spread-model.mjs';
import {directionLabel} from './draw-deck.mjs';
import {Almanac,almanacIndex} from './Almanac';

import {BodyIcon,PlateArrow} from './ObservatoryMarks';
import {reportStyles} from './reportStyles';
import {NightCover,Orbit} from './NightCover';
import {savePlate} from './savePlate';

type Props={
  at:number;unfolding?:boolean;chart?:ReturnType<typeof readingChart>;example?:boolean; preview?:boolean; kind:keyof typeof roles; reader?:string; year:number;
  asset:(key:string)=>string; home:()=>void; onReturn:(slot:number)=>void;
  ordered:{id:string;name_ko:string}[]; reversed:boolean[]; images:string[];
  readings:ReturnType<typeof observation>[];
};
const two=(n:number)=>('0'+n).slice(-2);
export function goToReading(id:string,instant=false){
  const element=document.getElementById(id);
  element?.focus({preventScroll:true});
  element?.scrollIntoView({behavior:instant||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}

function ChapterBar({items,onReturn,home,asset,edition,subject}:{
  subject:string;home:Props['home'];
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
      <button className="rp-home" aria-label="별도서관 홈" onClick={home}>
        <img className="night-logo" src={asset('press/observatory-wide-light.svg')} alt="My Star Archive"/>
        <img className="rp-brand" src={asset('press/observatory-wide.svg')} alt="My Star Archive"/>
      </button>
      <button data-action="back" onClick={window.press.backFromReading}>{window.press.fromArchive()?'목록으로':'뒤로'}</button>
      <div className="night-subject">{current?items[current][1]:subject}</div>
      <button className="rp-return" onClick={()=>{close();onReturn(settledCard.current)}}><svg width="14" height="24" viewBox="0 0 14 24" fill="none" stroke="currentColor" aria-hidden><path d="M7 23V2M1 10Q6 7 7 1Q8 7 13 10"/></svg>카드 배열</button>
      <details ref={menu}
        onToggle={e=>{
          if(e.currentTarget.open&&bar.current&&bar.current.getBoundingClientRect().top>2)
            bar.current.scrollIntoView({behavior:'instant'});
        }}
        onKeyDown={e=>{if(e.key==='Escape'){close();menu.current?.querySelector('summary')?.focus()}}}
        onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close()}}>
        <summary><span>목차</span><span>닫기</span><svg width="19" height="14" viewBox="0 0 19 14" stroke="currentColor" aria-hidden><path d="M0 2H19M0 7H19M0 12H14"/><path d="M3 1L15 13M15 1L3 13"/></svg></summary>
        <div className="rp-index">
          <div className="rp-cap">{edition}</div>
          {items.map(([id,label],i)=><button key={id} aria-current={current===i?'location':undefined}
            onClick={()=>{close();goToReading(id)}}><em aria-hidden>{two(i+1)}</em>{label}</button>)}
        </div>
      </details>
    </div>
  </div>;
}

export function ReadingReport({at,unfolding,chart,example=false,preview:isPreview=false,kind,reader,year,asset,ordered,reversed,images,readings,home,onReturn}:Props){
  const annual=kind==='annual',rows=chapters(kind,ordered,reversed);
  const core=rows[0],theme=reportTheme(core.id,core.reversed,annual);
  const edition=annual?'THE ALMANAC  /  '+year:'FORTUNA  /  VII';
  const pairs=annual?annualPairs(rows):undefined;
  const {reading:generated,status,loading}=useReportReading(example||isPreview||!chart?null:{
    chart,
    spread:annual?'ALMANAC':'FORTUNA',cards:ordered.map(({id},i)=>({id,reversed:reversed[i]})),
    pairs
  },at);
  const items:[string,string][]=[['rp-start','표지'],['rp-card-0',annual?'올해의 카드':'전체 흐름']];
  if(annual)items.push(...almanacIndex(rows));
  else{
    items.push(['rp-map','나의 천체 지도']);
    for(const row of rows.slice(1)){
      if(row.i===6)items.push(['rp-cross','운명의 교차점']);
      items.push(['rp-card-'+row.i,row.label]);
    }
  }
  items.push(['rp-letter','맺음말']);
  const plate=useRef<HTMLDivElement>(null);
  const [message,setMessage]=useState('');
  const [preview,setPreview]=useState('');
  if(unfolding)return null;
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
  const face=(i:number)=><img className="rp-face" loading={i===0?'eager':'lazy'} decoding="async" src={images[i]} data-reversed={reversed[i]} alt={rows[i].name+' 카드, '+directionLabel(reversed[i])}/>;
  function evidence(i:number){
    const r=readings[i];
    return <details className="rp-source">
      <summary>천체와 카드의 상징</summary>
      <div>
        <p>관측 시점　{r.when}　·　{r.sky}</p>
        {r.natal&&<p>태어난 날　{r.natal}</p>}
        {r.alignment&&<p>{r.alignment}</p>}
        {generated?.details[i].basis&&<p>해석에 쓴 조합　{generated.details[i].basis}</p>}

      </div>
    </details>;
  }
  if(loading)return <div id="rp-start" tabIndex={-1}>
    <ReadingLoader asset={asset} art={images[0]} name={core.name} reversed={core.reversed} home={home} returnToSpread={()=>onReturn(0)}/>
  </div>;
  if(!generated)return <div className="rp" data-annual={annual}>
    <style>{reportStyles}</style>
    <div id="rp-start" tabIndex={-1} className="rp-sheet rp-loading">
      <button className="rp-home" aria-label="별도서관 홈" onClick={home}>
        <img src={asset('press/observatory-wide.svg')} alt="My Star Archive"/>
      </button>
      {status}
      <button className="plain" onClick={()=>onReturn(0)}>카드 배열로 돌아가기</button>
      {rows.map(row=><article className="rp-entry rp-block" key={row.id}>
        <div className="rp-art">{face(row.i)}</div>
        <div className="rp-copy"><h3>{row.label}<span>{row.name} · {directionLabel(row.reversed)}</span></h3>
          {evidence(row.i)}
        </div>
      </article>)}
    </div>
  </div>;
  const opening=generated.details[0];
  const selected=annual?highlights(rows):intersectionSlots(rows[3].reversed,generated.intersectionPair).map(i=>rows[i]);
  const [a,b]=selected;
  return <div className="rp" data-annual={annual} aria-label={annual?'신년운세 리포트':'종합운세 리포트'} role="region">
    <style>{reportStyles}</style>
    <ChapterBar home={home} items={items} asset={asset} onReturn={onReturn} edition={edition}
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
          <div className="rp-cap">{annual?'I　/　The Year':'I　/　The Reading'}</div>
          <h3 id="rp-opening">{opening.title}<i/></h3>
          <div className="rp-credit">
            <span>{annual?'올해의 카드':'중심 카드'}</span>
            <span>{core.name} · {directionLabel(core.reversed)}</span>
          </div>
        </div>
        <div className="rp-essay">
          <p className="rp-lead">{opening.reading}</p><ReadingAdvice section={opening}/>
          <section className="chart-note">
            <h4>나의 하늘과 카드</h4><p>{generated.connection}</p>
            <details className="rp-source"><summary>해석에 쓴 천체 위치</summary>
              <div><div className="chart-pair">{generated.pair}</div>{generated.sky.map(line=><p key={line}>{line}</p>)}</div>
            </details>
          </section>
          <div className="rp-keys" role="navigation" aria-label={annual?'세 달의 해석':'함께 읽을 분야'}>
            {selected.map(row=><button key={row.i} onClick={()=>goToReading('rp-card-'+row.i)}>
              <b>{row.label}</b><span>{generated.details[row.i].title}</span><PlateArrow/>
            </button>)}
          </div>
          <ReflectionNote value={generated}/>
          {evidence(0)}
        </div>
      </section>
      {pairs?<Almanac pairs={pairs} generated={generated} year={year} rows={rows} readings={readings} go={goToReading}
        face={face} evidence={evidence}/>:<>
      <section className="rp-map rp-block" id="rp-map" tabIndex={-1}>
        <div className="rp-cap">II　/　Celestial chart</div>
        <h3>나의 천체 지도</h3>
        <p>카드를 펼친 순간의 하늘이에요. 천체를 누르면 해당 분야의 해석으로 이어져요.</p>
        <div className="rp-track">
          {rows.map(({i,label})=><button key={i} onClick={()=>goToReading('rp-card-'+i)} aria-label={label+' 해석으로 이동'}>
            <span><BodyIcon id={planets[i]}/></span>{label}<small>{readings[i].sky.split(' · ')[0]}</small>
          </button>)}
        </div>
      </section>
      <div className="rp-divider"><span>III　/　Five aspects</span>분야별 운세</div>
      {rows.slice(1).map(({i,label,name,title,reversed:reverse})=>{
        const info=readings[i],detail=generated.details[i];
        return <div key={i}>
          {i===6&&<section className="rp-cross rp-block" id="rp-cross" tabIndex={-1}>
            <div><div className="rp-cap">IV　/　Intersection</div><h3>운명의 교차점</h3>
              <h4>{a.label} × {b.label}</h4>
              <p>{generated.intersection}</p></div>
            <div className="rp-pair">{face(a.i)}{face(b.i)}</div>
          </section>}
          <article className="rp-entry rp-block" tabIndex={-1} id={'rp-card-'+i}>
            <div className="rp-art">{face(i)}<small>{title}</small></div>
            <div className="rp-copy">
              <div className="rp-cap">{'NO. '+two(i)}　·　{info.sky}</div>
              <h3>{label}<span>{name} · {directionLabel(reverse)}</span></h3>
              <h4>{detail.title}</h4>
              <p>{detail.reading}</p>
              <ReadingAdvice section={detail}/>
              {evidence(i)}
            </div>
          </article>
        </div>;
      })}
      </>}
      <section className="rp-letter rp-block" id="rp-letter" tabIndex={-1}>
        <div className="rp-cap">Postscript　/　{annual?year:'Fortuna'}</div>
        <h3>{reader?reader+' 님에게':'당신에게'} 남기는 편지<i/></h3>
        <p>{generated.letter}</p>
        <img src={asset('press/quill.webp')} alt=""/>
        <div className="rp-save report-actions" role="group" aria-label="운세 결과 메뉴">
          <button data-action="cover" onClick={window.press.returnToCover}>표지로</button>
          <button data-action="records" onClick={window.press.historyList} aria-haspopup="dialog">읽은 기록</button>
          <button data-action="print" onClick={()=>window.print()}>인쇄 · PDF</button>
          <button data-action="save" onClick={download}>표지 저장</button>
        </div>
        <div className="rp-status" role="status">{message}</div>
        {preview&&<a href={preview} download={filename} className="rp-download">
          <img src={preview} alt="만든 표지 PNG 다시 저장"/>
        </a>}
        <small>별도서관 운세 해석 시스템　·　천체 위치는 한국 시간 기준 지구 중심 황경의 근삿값입니다. 카드와 천체의 상징은 자신을 돌아보기 위한 해석입니다.</small>
      </section>
    </div>
  </div>;
}
