import {useState} from 'react';

const options=[['a','붉은 활판'],['b','승인 인장'],['c','관측 허가증']] as const;
export function buttonProof(){
  const search=new URLSearchParams(location.search);
  return options.find(([id])=>id===search.get('button'))?.[0];
}

export function NatalAction({asset}:{asset:(s:string)=>string}){
  const [proof,setProof]=useState(buttonProof);
  const style=proof??'a';
  return <>
    <div className="natal-action">
      <button type="submit" data-imprint={style} aria-label="나의 하늘 펼치기"
        className="reader-submit constellation-action constellation-action--primary">
        {style==='c'&&<small aria-hidden="true">Nº 01</small>}
        <span>나의 하늘 펼치기</span>
        <img alt="" src={asset('press/natal-arrow.svg')}/>
      </button>
    </div>
    {proof&&<div role="group" aria-label="버튼 시안 비교" className="imprint-options">
      {options.map(([id,label])=><button key={id} type="button" aria-pressed={style===id}
        onClick={()=>{
          setProof(id);
          const url=new URL(location.href);
          url.searchParams.set('button',id);
          history.replaceState(history.state,'',url);
        }}>{id.toUpperCase()}　{label}</button>)}
    </div>}
  </>;
}
