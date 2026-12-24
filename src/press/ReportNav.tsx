import type {ReactNode} from 'react';

type Props={
  title:string;
  asset:(key:string)=>string;
  home:()=>void;
  children:ReactNode;
  className?:string;
  chapter?:string;
  replay?:()=>void;
};

export function ReportNav({title,asset,home,children,className='',chapter,replay}:Props){
  const api=typeof window==='undefined'?undefined:window.press;
  const archive=api?.fromArchive();
  const backLabel=archive?'읽은 기록':'처음으로';
  return <div className={'report-nav '+className} role="navigation" aria-label={title}>
    <div>
      <button className="rp-home" aria-label="별도서관 홈" onClick={home}>
        <img className="rp-brand" src={asset('press/observatory-wide.svg')} alt="My Star Archive"/>
        {chapter!==undefined&&<img className="night-logo" src={asset('press/observatory-wide-light.svg')} alt=""/>}
      </button>
      <button data-action="back" onClick={api?.backFromReading} aria-label={backLabel} title={backLabel}
        aria-haspopup={archive?'dialog':undefined} aria-controls={archive?'modal':undefined}>
        <span>{backLabel}</span>
      </button>
    </div>
    <strong>{chapter||title}</strong>
    <div>
      {replay&&<button className="day-replay" onClick={replay}>다시 보기</button>}
      {!replay&&!archive&&
        <button data-action="records" aria-label="읽은 기록" aria-haspopup="dialog" aria-controls="modal"
          onClick={api?.historyList}><span>읽은 기록</span></button>}
      {children}
    </div>
  </div>;
}

export function MenuIcon(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
    <path d="M3 6H21M3 12H21M3 18H16"/><path d="M5 5L19 19M19 5L5 19"/>
  </svg>;
}

export function ProfileIcon(){
  return <svg className="profile-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="7.5" r="4"/>
    <path d="M4 20a8.25 7 0 0 1 16 0"/>
  </svg>;
}

export function LibraryTools({openDirectory}:{openDirectory:()=>void}){
  return <>
    <button id="user" aria-label="내 프로필" aria-haspopup="dialog" aria-controls="modal" onClick={window.press.profile}>
      <ProfileIcon/>
      <svg className="profile-cameo" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 36Q7 29 14 26V23Q8 19 10 11Q12 2 22 5Q29 6 29 13L33 18L29 19L28 24L22 25Q21 31 30 36ZM11 16Q21 14 22 6"/>
        <path fill="currentColor" d="M32 0Q32 6 38 6Q32 6 32 12Q32 6 26 6Q32 6 32 0Z"/>
      </svg><span>내 프로필</span>
    </button>
    <button aria-label="목차" aria-haspopup="dialog" aria-controls="directory" onClick={openDirectory}>
      <MenuIcon/><span>목차</span>
    </button>
  </>;
}
