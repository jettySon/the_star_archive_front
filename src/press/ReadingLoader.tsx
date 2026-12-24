import {directionLabel} from './draw-deck.mjs';
import {PlateArrow} from './ObservatoryMarks';

const sparkle='M0 -16 Q1.4 -1.5 11 0 Q1.4 1.5 0 16 Q-1.4 1.5 -11 0 Q-1.4 -1.5 0 -16';

function StarDial(){
  return <svg viewBox="-220 -220 440 440" aria-hidden="true" fill="none" stroke="currentColor">
    <defs>
      <linearGradient id="star-trail">
        <stop stopColor="#ffcb6b" stopOpacity="0"/>
        <stop offset="1" stopColor="#fff3bd"/>
      </linearGradient>
      <radialGradient id="star-halo">
        <stop stopColor="#fff7c5"/>
        <stop offset=".19" stopColor="#ffcd70" stopOpacity=".55"/>
        <stop offset="1" stopColor="#ef9f44" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <circle r="195" opacity=".52"/>
    <circle r="182" opacity=".8" strokeWidth=".7"/>
    <circle r="178" strokeWidth="5" pathLength="180" strokeDasharray=".09 .91" opacity=".65"/>
    <circle r="160" strokeDasharray="1 5" opacity=".76"/>
    <g className="reading-hours">
      {Array.from({length:24},(_,i)=><g key={i} transform={'rotate('+i*15+')'}>
        <path d="M0 -181V-170"/>
        {i%3===0?<path transform="translate(0 -150) scale(.68)" d={sparkle} fill="currentColor"/>:
          <circle cy="-165" r="1.6" fill="currentColor" stroke="none"/>}
      </g>)}
    </g>
    {[0,90,180,270].map(a=><g key={a} transform={'rotate('+a+') translate(0 -195)'}>
      <path d="M0 -11L5 0L0 11L-5 0Z" fill="#081523"/>
      <path d="M0 -6L2 0L0 6L-2 0Z" fill="currentColor" stroke="none"/>
    </g>)}
    <g className="reading-star">
      <path d="M-195 0A195 195 0 0 1 0 -195" stroke="url(#star-trail)" strokeWidth="2"/>
      <circle cy="-195" r="31" fill="url(#star-halo)" stroke="none"/>
      <path transform="translate(0 -195) scale(1.35)" d={sparkle} fill="#fffce2" stroke="none"/>
    </g>
  </svg>;
}

type Props={
  asset:(key:string)=>string; art:string; name:string; reversed:boolean;
  historyList?:()=>void; preview?:()=>void; home:()=>void; returnToSpread?:()=>void;
};

export function ReadingLoader({asset,art,name,reversed,home,historyList,preview,returnToSpread}:Props){
  return <div className="reading-night">
    <img className="reading-vault" src={asset('press/night-vault.webp')} alt=""/>
    <img className="reading-shore" src={asset('press/night-shore.webp')} alt=""/>
    <div className="day-head">
      <button onClick={home} aria-label="별도서관 홈">
        <img src={asset('press/observatory-wide-light.svg')} alt="My Star Archive"/>
      </button>
      {preview&&<button className="day-date" onClick={preview}>전환 미리보기</button>}
      {historyList&&<button data-action="records" aria-label="읽은 기록" aria-haspopup="dialog" aria-controls="modal"
        onClick={historyList}><span>읽은 기록</span></button>}
      <button onClick={returnToSpread??home}>{returnToSpread?'카드 배열':preview?'운세 보기':'처음으로'} <PlateArrow/></button>
    </div>
    <div className="press-wait" role="status" aria-live="polite">
      <div className="press-orbit">
        <StarDial/>
        <span className="reading-card"><img className="day-face" data-reversed={reversed} alt={name+' 카드 · '+directionLabel(reversed)} src={art}/></span>
      </div>
      <strong>운세를 해석하고 있어요</strong>
    </div>
  </div>;
}
