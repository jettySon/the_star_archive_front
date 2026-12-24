import {BodyIcon,Folio,Meridian,PlateArrow,RotationArc} from './ObservatoryMarks';
import {type CSSProperties,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {birthSky,skyAt,names,latin} from './observatory-data.mjs';
import {mountGlobe} from './celestial-globe.mjs';

type Props={count?:number;asset:(s:string)=>string;date:string;time:string;home:()=>void;back:()=>void;cards:()=>void};
type BodyId=keyof typeof names;
type Mode='birth'|'both'|'today';
const modes=[['birth','태어난 날'],['both','포개어 보기'],['today','오늘']] as const;
const bodyIds=Object.keys(names) as BodyId[];
const symbols:Record<BodyId,string>={
  sun:'태양은 자아와 의지를 상징해요.',
  moon:'달은 감정과 습관을 상징해요.',
  mercury:'수성은 생각과 소통을 상징해요.',
  venus:'금성은 사랑과 취향을 상징해요.',
  mars:'화성은 열정과 행동력을 상징해요.',
  jupiter:'목성은 성장과 기회를 상징해요.',
  saturn:'토성은 책임과 인내를 상징해요.'
};
const stamp=(date:string)=>date.replaceAll('-',' . ');
export function Observatory({asset,date,time,home,back,cards,count=1}:Props){
  const [now,setNow]=useState(()=>new Date());
  const today=useMemo(()=>skyAt(now),[now]);
  const birth=useMemo(()=>birthSky(date,time),[date,time]);
  const [mode,changeMode]=useState<Mode>(date?'both':'today');
  const [picked,pick]=useState<BodyId>('moon');
  const [rotated,setRotated]=useState(false);
  const guide=useRef<HTMLDialogElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const engine=useRef<ReturnType<typeof mountGlobe>|null>(null);
  const todayDate=now.toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
  const clock=now.toLocaleTimeString('en-GB',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'});
  const available=mode==='birth'?birth:today;
  const id=available.some(b=>b.id===picked)?picked:'sun';
  const series=useMemo(()=>[
    ...(mode==='today'?[]:[{bodies:birth,natal:true,radius:mode==='both'?172:251}]),
    ...(mode==='birth'?[]:[{bodies:today,natal:false,radius:251}])
  ],[mode,birth,today]);
  useEffect(()=>{
    const title=document.title;
    document.title='오늘의 하늘 · My Star Archive';
    const interval=setInterval(()=>setNow(new Date()),60000);
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!guide.current?.open)back()};
    window.addEventListener('keydown',key);
    return ()=>{clearInterval(interval);document.title=title;window.removeEventListener('keydown',key)};
  },[back]);
  useLayoutEffect(()=>{
    const el=canvas.current!;
    el.focus({preventScroll:true});
    engine.current=mountGlobe(el,asset,pick,()=>setRotated(true));
    return ()=>engine.current?.dispose();
  },[asset]);
  useLayoutEffect(()=>engine.current?.update({series,id,origin:today[0].longitude}),[series,id,today]);

  return <main className="sky-room" aria-label="천문관">
    <div className="obs-top">
      <button aria-label="별도서관 홈" onClick={home}><img src={asset('press/observatory-wide-light.svg')} alt="My Star Archive"/></button>
      <time dateTime={todayDate}>{stamp(todayDate)}　·　{clock} KST</time>
      <button onClick={back}><PlateArrow/>나의 하늘</button>
    </div>
    <div className="obs-sphere">
      <canvas tabIndex={0} ref={canvas} aria-label="천구 회전. 드래그하거나 방향키로 돌리고 Home 키로 원위치로 돌아오세요."/>
      <span className="obs-drag" aria-hidden="true" data-rotated={rotated}>
        <RotationArc/>드래그로 회전<RotationArc/>
      </span>
      <button type="button" className="obs-reset" onClick={()=>engine.current?.reset()} aria-label="천구 원위치">
        <Meridian/>
        원위치
      </button>
    </div>
    <section className="obs-title">
      <div lang="en">THE OBSERVATORY</div>
      <h1 className="plate-title" aria-label="오늘의 하늘.">
        <img src={asset('titles/today-of.svg')} alt=""/>
        <span><img src={asset('titles/observed-sky.svg')} alt=""/><i/></span>
      </h1>
    </section>
    <section className="obs-reading" aria-live="polite" aria-atomic="true">
      <h2><BodyIcon id={id}/>{names[id]}<em lang="la">{latin[id]}</em></h2>
      <div className="obs-measures">{series.map(({bodies,natal})=>{
        const b=bodies.find(body=>body.id===id);
        return <div className="obs-value" data-birth={natal} key={id+String(natal)}>
          <small>{natal?'태어난 날':'오늘'}<time dateTime={natal?date:todayDate}>{stamp(natal?date:todayDate)}</time></small>
          <p>{!b?(id==='moon'?<>시각 미상 <small>달 생략</small></>:'자료 없음'):
            b.illuminated!==undefined?<>{b.phase} <span>{(b.illuminated*100).toFixed(1)}%</span></>:
            <>{b.sign} {b.unknown?<small>정오 기준</small>:<span>{b.longitude.toFixed(1)}°</span>}</>}</p>
        </div>
      })}</div>
      {mode==='birth'&&!time&&<small>출생 시각 미상 · 달 생략</small>}
      <p className="obs-symbol" key={id}>{symbols[id]}</p>
    </section>
    <div className="obs-picker" role="group" aria-label="관측할 천체">
      <span aria-hidden="true" className="obs-index" style={{'--position':(bodyIds.indexOf(id)+.5)/bodyIds.length} as CSSProperties}/>
      {bodyIds.map(key=><button key={key} aria-label={names[key]} aria-pressed={key===id}
        disabled={!available.some(b=>b.id===key)} onClick={()=>engine.current?.inspect(key)}>
        <BodyIcon id={key}/>{names[key]}</button>)}
    </div>
    <div className="obs-bottom">
      <button className="obs-help" onClick={()=>guide.current?.showModal()}><Folio/>관측 안내</button>
      <div className="obs-modes" role="group" aria-label="관측 시점">
        {modes.map(([key,label])=><button key={key} aria-pressed={key===mode}
          onClick={()=>{
            if(!date&&key!=='today'){back();return}
            if(key==='birth'&&!time&&picked==='moon')pick('sun');
            changeMode(key);
          }}>{label}</button>)}
      </div>
      <button className="obs-next constellation-action constellation-action--primary" onClick={date?cards:back}>
        {date?(count===1?'카드 한 장 고르기':'카드 '+count+'장 고르기'):'탄생 정보 입력'}<PlateArrow/>
      </button>
    </div>
    <dialog ref={guide} className="obs-guide" aria-label="관측 안내">
      <button onClick={()=>guide.current?.close()} className="press-close" aria-label="관측 안내 닫기"><i aria-hidden="true"/></button>
      <h2>관측 안내</h2>
      <div className="guide-scroll">
        <section>
          <h3>천구를 돌려 보는 법</h3>
          <p>천구를 드래그하거나 방향키로 돌려 보세요. 천체나 목록의 이름을 눌러 관측값을 확인하세요. 위치가 겹치면 같은 이름을 다시 눌러 보세요. 처음 각도로 돌아가려면 ‘원위치’ 또는 Home 키를 누르세요.</p>
        </section>
        <section>
          <h3>두 시점 포개어 보기</h3>
          <dl>
            <div><dt>태어난 날</dt><dd>안쪽 붉은 점선에 선택한 천체가 보여요.</dd></div>
            <div><dt>오늘</dt><dd>바깥 금빛 실선에 오늘의 천체들이 보여요.</dd></div>
          </dl>
          <p>두 위치를 비교할 수 있도록 크기와 거리를 조정했어요.</p>
        </section>
        <section>
          <h3>관측값 읽는 법</h3>
          <p>달의 밝기(%)는 지구에서 보이는 달의 면적 중 햇빛을 받는 비율이에요. 각도(°)는 춘분점부터 잰 황경이고, 별자리 이름은 황도를 30°씩 나눈 구간을 뜻해요.</p>
          <p>출생 시각을 모르면 한국 시간 정오를 기준으로 계산하고 태어난 날의 달은 표시하지 않아요.</p>
        </section>
        <details>
          <summary>관측 자료와 해석 기준</summary>
          <p>태양과 행성의 위치는 JPL 궤도 요소로 계산한 근삿값이에요. 달은 NASA SVS 표 또는 보조 계산값을 사용해요.</p>
          <p>별자리 선은 대표 별을 이은 안내선이고, 판화는 각 날짜의 태양이 속한 궁을 나타내요. 천체별 상징은 점성술에 따른 해석이에요.</p>
        </details>
      </div>
    </dialog>
  </main>;
}
