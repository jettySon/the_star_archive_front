import {useState,type ReactNode} from 'react';
import {ReadingAdvice,type DetailedReading} from './Reflection';
import {annualDomains} from './almanac.mjs';
import {AlmanacOrbit} from './AlmanacOrbit';
import {directionLabel} from './draw-deck.mjs';
import {PlateArrow} from './ObservatoryMarks';
import {chapters,seasonNotes} from './report.mjs';
import {observation} from './spread-model.mjs';
import {MonthMoon} from './SpreadPlate';
import {almanacStyles} from './almanacStyles';

type Block={advice?:DetailedReading['details'][number];heading?:string;sub?:string;p?:string;accent?:string;note?:string};
type Story={title:string;blocks:Block[]};
type Rows=ReturnType<typeof chapters>;
type Go=(id:string)=>void;

export function Prose({blocks}:{blocks:Block[]}){
  return <div className="al-prose">{blocks.map((b,i)=>b.advice?<ReadingAdvice key={i} section={b.advice}/>:b.heading?<h4 key={i}>{b.heading}</h4>
    :b.sub?<strong key={i}>{b.sub}</strong>:b.note?<small key={i}>{b.note}</small>
    :<p className={b.accent?'rp-lead':undefined} key={i}>{b.accent||b.p}</p>)}</div>
}

function Essay({id,cap,story,children}:{id:string;cap:string;story:Story;children?:ReactNode}){
  return <section className="rp-block al-story" tabIndex={-1} id={id}>
    <div className="al-rail"><div className="rp-cap">{cap}</div><h3>{story.title}<i/></h3>{children}</div>
    <Prose blocks={story.blocks}/>
  </section>
}

const ticks=Array.from({length:101},(_,i)=>'M'+(i*4)+' 18v-'+(i%25===0?16:i%10===0?11:i%5===0?8:4)).join('');
function Gauge({score}:{score:number}){
  return <svg className="al-meter" viewBox="-10 0 420 32" aria-hidden="true" fill="none">
    <path d={ticks} stroke="#86603a" strokeWidth=".78"/>
    <path d="M0 18H400M0 22H400" stroke="#86603a" strokeWidth=".8"/>
    <path d={'M0 20H'+score*4} stroke="var(--red)" strokeWidth="4.4"/>
    <g transform={'translate('+score*4+' 20)'}>
      <circle r="9.2" fill="var(--sheet)" stroke="var(--red)"/>
      <path d="M0-8 1-2 5-5 2-1 8 0 2 1 5 5 1 2 0 8-1 2-5 5-2 1-8 0-2-1-5-5-1-2Z" fill="var(--red)"/>
    </g>
  </svg>
}

export function almanacIndex(rows:Rows){
  const items:[string,string][]=[['rp-map','분야별 점수']];

  items.push(['rp-fields','분야별 해석'],['rp-orbit','열두 달의 궤도'],['rp-season','월별 달력']);
  for(const row of rows.slice(1))items.push(['rp-card-'+row.i,row.label]);
  items.push(['rp-cross','기회와 휴식']);
  return items;
}

type Props={
  pairs:number[][];generated:DetailedReading;
  year:number;rows:Rows;readings:ReturnType<typeof observation>[];go:Go;
  face:(i:number)=>ReactNode;evidence:(i:number)=>ReactNode;
};
export function Almanac({year,rows,readings,go,face,evidence,pairs,generated}:Props){
  const [selected,select]=useState<number|null>(null);
  const fields=annualDomains.map(({id,label},index)=>{
    const field=generated.fields![id];
    const pair=pairs[index].map(i=>rows[i]);
    const cards=pair.map(row=>row.label+' · '+row.name+' '+directionLabel(row.reversed));
    return {id,label,score:field.score!,when:pair.map(r=>r.label).join(' · '),title:field.title,summary:field.title,blocks:[
      {sub:cards.join('　/　')},{p:field.reading},{advice:field}
    ]};
  }).sort((a,b)=>b.score-a.score);
  const months=generated.details.slice(1).map(m=>({score:m.score!,caption:m.title,summary:m.reading}));
  const scores=months.map(m=>m.score);
  const high=rows[1+scores.indexOf(Math.max(...scores))],low=rows[1+scores.lastIndexOf(Math.min(...scores))];
  const quarters=seasonNotes(rows);
  return <>
    <style>{almanacStyles}</style>
    <section className="al-scores rp-block" id="rp-map" tabIndex={-1}>
      <div className="al-rail">
        <div className="rp-cap">At a glance　/　{year}</div>
        <h3>한눈에 보는 <br/>올해의 운세<i/></h3>
        <p>올해의 카드와 열두 달의 카드를 다섯 가지 주제로 나누어 읽었어요.</p>
        <small>눈금을 누르면 분야별 해석으로 이어져요.</small>
        <details className="rp-source"><summary>점수 읽는 법</summary>
          <div><p>월별·분야별 운세를 100점 만점으로 표시해요. 점수가 높을수록 그달이나 해당 분야의 일이 순조롭게 풀릴 운이에요.</p>
          <p>상징을 읽기 위한 참고값으로, 확률이나 건강 상태를 뜻하지 않아요.</p></div>
        </details>
        <button className="al-jump" onClick={()=>go('rp-orbit')}>열두 달의 궤도 <PlateArrow/></button>
      </div>
      <div className="al-scale">
        <div className="al-grid" aria-hidden="true"><span>분야</span><span className="al-ruler">{[0,25,50,75,100].map(n=><span key={n}>{n}</span>)}</span><span>점수</span></div>
        {fields.map(f=><button key={f.id} className="al-grid" onClick={()=>go('rp-field-'+f.id)}>
          <span className="al-name">{f.label}<small>{f.when}</small></span>
          <Gauge score={f.score}/><span className="al-value"><em>{f.score}</em>점</span>
          <span className="al-hint">{f.summary}</span>
        </button>)}
      </div>
    </section>
    <div className="rp-divider" id="rp-fields" tabIndex={-1}><span>Five aspects</span>분야별 해석</div>
    {fields.map(f=><Essay key={f.id} id={'rp-field-'+f.id} cap={f.label+'　/　'+f.score+'점'} story={f}>
      <small>눈여겨볼 시기　{f.when}</small>
      <button className="al-jump" onClick={()=>go('rp-map')}>분야별 점수 <PlateArrow/></button>
    </Essay>)}
    <AlmanacOrbit selected={selected} select={select} cards={rows} months={months} go={go}/>
    <section className="rp-block rp-map al-calendar" id="rp-season" tabIndex={-1}>
      <div className="rp-cap">The lunar calendar　/　{year}</div>
      <h3>열두 달을 한눈에<i/></h3>
      <p>매달 15일 정오의 달이에요. 월을 누르면 그달의 카드 해석으로 이어져요.</p>
      <div className="al-quarters">
        {quarters.map(({group},q)=><div key={q}>
          <h4><em>0{q+1}</em>{(q*3+1)+'월 — '+(q*3+3)+'월'}</h4>
          {group.map(({i,label,name,reversed})=>{
            const moon=readings[i].moon!;
            return <button key={i} onClick={()=>go('rp-card-'+i)} aria-label={label+' 해석으로 이동'}>
              <MonthMoon light={moon.light!} waxing={!!moon.waxing}/>
              <span>{label}　{name}{reversed?' · 역방향':''}<small>{generated.details[i].title}</small></span>
              <em>{months[i-1].score}</em>
            </button>
          })}
        </div>)}
      </div>
    </section>
    <div className="rp-divider"><span>Month by month</span>월별 운세</div>
    {rows.slice(1).map(({i,label,name,title,reversed})=>{
      const sky=readings[i],detail=generated.details[i];
      return <article key={i} className="rp-entry rp-block al-month" tabIndex={-1} id={'rp-card-'+i}>
        <div className="rp-art">{face(i)}<small>{title}</small></div>
        <div className="rp-copy">
          <div className="rp-cap">{year}　/　{months[i-1].score}점</div>
          <h3>{label}<span>{name} · {directionLabel(reversed)}</span></h3>
          <h4>{detail.title}</h4>
          <p className="rp-practice">{sky.sky}</p>
          <p>{detail.reading}</p><ReadingAdvice section={detail}/>
          {evidence(i)}
          <button className="al-jump" onClick={()=>{select(i-1);go('rp-orbit')}}>열두 달의 궤도 <PlateArrow/></button>
        </div>
      </article>
    })}
      <Essay id="rp-cross" cap="Turning points" story={{title:'기회와 휴식',blocks:[high,low].flatMap(row=>[
        {heading:row.label+' · '+generated.details[row.i].title},
        {p:generated.details[row.i].reading},
        {advice:generated.details[row.i]}
      ])}}/>
  </>;
}
