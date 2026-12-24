import {NatalSeal} from './NatalSeal';
import {NatalAction,buttonProof} from './NatalAction';
import {RegisterParts} from './RegisterParts';
import {NatalDial,signName,ZodiacPortrait,ZodiacSource} from './NatalDial';
import {ReaderPicker,PickerIcon} from './ReaderPicker';
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react';
import {birthDate,clockTime,invalidPart} from './reader-input.mjs';

const designs = [
  ['a','열람증'],
  ['b','탄생 천문판'],
  ['c','밤의 천문대']
] as const;
export type ReaderDesign=typeof designs[number][0];
export const readerDesign=()=>designs.find(([id])=>id===new URLSearchParams(location.search).get('reader'))?.[0];

type ReaderAPI={
  signFor:(d:string)=>{id:number;label:string};
  asset:(s:string)=>string;
  openSky:(name:string,date:string,time:string)=>void;
  readerTime:()=>string;
  profileNotice:()=>string;
};
type Props={api:ReaderAPI;edition?:string;design:ReaderDesign;name:string;date:string;today:string;onBack:()=>void;onHome:()=>void};


// Aries sits at twelve on the printed plate. The calendar index begins at Capricorn.
function Medallion({index,api}:{index:number|null;api:ReaderAPI}){
  return <svg className="reader-mark" viewBox="-50 -50 100 100" aria-hidden="true">
    <defs><ZodiacSource asset={api.asset}/><clipPath id="reader-round"><circle r="41"/></clipPath></defs>
    <circle r="49" fill="none" stroke="currentColor" strokeWidth=".7"/>
    <circle r="45" fill="none" stroke="currentColor" strokeDasharray="1 2"/>
    <g key={index} clipPath="url(#reader-round)">
      {index===null?<image href={api.asset('press/observatory-seal.svg')} x="-36" y="-35" width="72" height="70"/>:
        <ZodiacPortrait index={(index+9)%12}/>}
    </g>
  </svg>;
}

export function ReaderProof({api,edition='오늘의 운세',design,name,date,today,onBack,onHome}:Props){
  const compare=!!readerDesign()&&!buttonProof();
  const [picker,setPicker]=useState<'birth'|'clock'>();
  const [layout,setLayout]=useState(design);
  const [who,setWho]=useState(name);
  const [birth,setBirth]=useState(date);
  const [clock,setClock]=useState(api.readerTime());
  const [unknown,setUnknown]=useState(!!date&&!clock);
  const [issue,setIssue]=useState('');
  const [editing,setEditing]=useState<'birth'|'clock'>();
  const dialog=useRef<HTMLDialogElement>(null);
  const accept=useCallback((value:string)=>{
    if(picker==='birth')setBirth(value);
    else setClock(value);
    setIssue('');
    setPicker(undefined);
  },[picker]);
  const valid=birthDate(birth,today);
  const sign=valid?api.signFor(valid):null;
  const time=unknown?'':clockTime(clock);
  const printed=who.trim();

  const night=layout==='c',card=layout==='a',dial=layout==='b';
  const art=(id:string)=>api.asset('press/'+id);
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    el.focus({preventScroll:true});
    return ()=>{
      el.close();
      if(document.body.classList.contains('home'))document.getElementById('admit')?.focus({preventScroll:true});
    };
  },[]);
  useEffect(()=>{
    if(!compare)return;
    const url=new URL(location.href);
    url.searchParams.set('reader',layout);
    history.replaceState(history.state,'',url);
  },[compare,layout]);
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const invalid=!printed?'who':!valid?'birth':!unknown&&!time?'clock':'';
    if(invalid){
      setIssue(invalid);
      const part=invalid==='who'?0:invalidPart(invalid,invalid==='birth'?birth:clock,today);
      const input=e.currentTarget.querySelector<HTMLInputElement>('#reader-'+invalid+(part?'-'+part:''));
      input?.focus();
      input?.select();
      return;
    }
    const el=dialog.current!;
    if(el.dataset.opening)return;
    const finish=()=>{
      if(!el.open)return;
      el.close();
      onBack();
      api.openSky(printed,valid,time);
    };
    const disc=el.querySelector<HTMLElement>('.reader-dial');
    if(!disc||matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
    // Centre on the actual plate, including after scrolling a short mobile viewport.
    const rect=disc.getBoundingClientRect();
    const x=innerWidth/2-rect.left-rect.width/2,y=innerHeight/2-rect.top-rect.height/2;
    el.dataset.opening='true';
    el.querySelector<HTMLElement>('.reader-layout')!.inert=true;
    const zoom=Math.max(3.4,Math.hypot(innerWidth,innerHeight)/rect.width*1.3);
    const flight=disc.animate([
      {transform:'none',opacity:1},
      {transform:'translate('+x+'px,'+y+'px) scale(1.24)',opacity:1,offset:.44},
      {transform:'translate('+x+'px,'+y+'px) scale('+zoom+')',opacity:0}
    ],{duration:1050,easing:'cubic-bezier(.45,.05,.3,1)',fill:'forwards'});
    flight.onfinish=finish;
  }
  const error=issue==='who'?'이름이나 별명을 적어 주세요.':issue==='birth'?
    ['1900년부터 올해까지의 연도를 적어 주세요.','태어난 달을 확인해 주세요.','오늘까지의 날짜 중 유효한 날을 적어 주세요.'][invalidPart('birth',birth,today)]:
    issue==='clock'?'24시간 기준으로 시와 분을 적거나 ‘모름’을 선택해 주세요.':'';
  const guidance=editing==='birth'?'생년월일 8자리를 입력해 주세요.':
    editing==='clock'?'한국 시간으로 시와 분을 입력해 주세요.':
    '생일로 별자리를 추정해요. '+(unknown?'출생 달은 생략해요.':'한국 시간 기준이에요.');
  const badge=<div className="reader-badge" aria-live="polite">
    {!dial&&<Medallion api={api} index={sign?.id??null}/>}
    <div><strong key={printed}>{printed||'열람자'}</strong>
      <span>{sign?sign.label:'탄생 별자리'}{time&&'　·　'+time}</span></div>
  </div>;
  return <dialog ref={dialog} className="reader" data-look={layout} data-live={!compare||undefined} aria-labelledby="reader-title"
    onCancel={e=>{e.preventDefault();onBack()}}>
    <div className="reader-layout">
      <div className="reader-top">
        <button aria-label="별도서관 홈" onClick={onHome} className="reader-back">
          <img alt="My Star Archive" src={art('observatory-wide'+(dial?'':'-light')+'.svg')}/>
        </button>
        {compare?<div className="reader-choices" role="group" aria-label="나의 하늘 시안 비교">
          {designs.map(([id,ko])=><button key={id} aria-pressed={id===layout} onClick={()=>setLayout(id)}>
            <i>{id.toUpperCase()}</i> {ko}</button>)}
        </div>:<button className="press-close" onClick={onBack}>닫기<i aria-hidden="true"/></button>}
      </div>
      <div className="reader-scroll">
        <div className="reader-stage">
          <div className="reader-print">
            {!night&&<div className="reader-picture">
              {dial?<NatalDial asset={api.asset} index={sign?.id??null} time={time}/>:<img className="reader-etching" alt="" src={art('ex-libris.webp')}/>}
              {dial?<div className="natal-inscription" aria-live="polite">
                <NatalSeal index={sign?.id}/>
                <div className="bookplate-copy" data-long={printed.length>6||undefined}>
                  <small lang="en">Ex Libris{sign&&'　·　'+signName(sign.id)}</small>
                  <div><strong>{printed?printed+'의 하늘':'탄생 천문판'}</strong>
                    {sign&&<b key={sign.id}>{sign.label}</b>}
                  </div>
                  {valid&&<time>{valid.replaceAll('-',' . ')}{time&&'　/　'+time}</time>}
                </div>
              </div>:badge}
            </div>}
            <form className="reader-entry" onSubmit={submit} noValidate autoComplete="off">
              {night&&badge}
              <div className="reader-kicker" lang="en">{card?'Library Card':dial?'Tabula Natalis':'Observatorium'}</div>
              {dial?<h1 id="reader-title" aria-label="나의 하늘." className="plate-title">
                <img src={api.asset('titles/my.svg')} alt=""/>
                <span><img src={api.asset('titles/heavens.svg')} alt=""/><i aria-hidden="true"/></span>
              </h1>:<h1 id="reader-title">나의 하늘<span>.</span></h1>}
              <div className="reader-intro">{document.body.dataset.gpt==='enabled'?<>
                출생 정보는 이 기기에 두고, 계산한 천체 위치와 카드를 외부로 보내요.
                {edition!=='고민 상담'&&' 운세 요청과 답변은 최대 90일간 암호화해 보관하며 관리자가 열람할 수 있어요.'}
              </>:card?'태어난 날의 별을 새겨 나만의 열람증을 만들어요.':dial?'당신이 태어난 날의 하늘을 기록합니다.':'태어난 날의 하늘에 오늘의 별을 포개어 보세요.'}</div>
              <div className="reader-lines">
                <label><span>{dial&&<i aria-hidden="true">I</i>}이름</span>
                  <input id="reader-who" aria-describedby="reader-hint" required maxLength={12} placeholder="별명도 좋아요" value={who}
                    onChange={e=>{setWho(e.target.value);setIssue('')}} aria-invalid={issue==='who'}/></label>
                <div className="reader-clock">
                  <label htmlFor="reader-birth"><span>{dial&&<i aria-hidden="true">II</i>}생년월일</span></label>
                  <RegisterParts kind="birth" value={birth} invalid={issue==='birth'} onEditing={setEditing}
                    onChange={v=>{setBirth(v);setIssue('')}}/>
                  <PickerIcon asset={api.asset} kind="birth" onOpen={()=>setPicker('birth')}/>
                </div>
                <div className="reader-clock">
                  <label htmlFor="reader-clock"><span>{dial&&<i aria-hidden="true">III</i>}태어난 시간</span></label>
                  <RegisterParts kind="clock" value={clock} invalid={issue==='clock'} disabled={unknown} onEditing={setEditing}
                    onChange={v=>{setClock(v);setIssue('')}}/>
                  <PickerIcon asset={api.asset} kind="clock" disabled={unknown} onOpen={()=>setPicker('clock')}/>
                  <label className="reader-unsure"><input type="checkbox" checked={unknown}
                    onChange={e=>{setUnknown(e.target.checked);setIssue('')}}/>모름</label>
                </div>
              </div>
              <div className="reader-hint" id="reader-hint" role="status" data-invalid={!!issue}>{error||(dial?guidance:'생일을 기준으로 별자리를 추정해요.')}</div>
              {dial?<NatalAction asset={api.asset}/>:<button type="submit" className="reader-submit">
                <span>{card?'열람증 발급하기':'천문대 들어가기'}</span>
                <img alt="" src={night?art('moon-seal.webp'):api.asset('arrow.svg')}/>
              </button>}
            </form>
          </div>
        </div>
        <div className="reader-base">
          {compare?<button onClick={onBack}><img src={api.asset('arrow.svg')} alt=""/>처음으로</button>:
            <i>{edition}　/　Ⅰ　·　탄생 기록</i>}
          <span>{api.profileNotice()||'운세를 읽으면 이 브라우저에 프로필과 결과가 저장돼요.'}</span>
        </div>
      </div>
    </div>
    {picker&&<ReaderPicker kind={picker} today={today} value={picker==='birth'?valid:time}
      onSelect={accept} onDismiss={()=>setPicker(undefined)}/>}
  </dialog>;
}
