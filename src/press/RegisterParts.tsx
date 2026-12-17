import {useRef} from 'react';
import {readRegisterPaste,registerParts} from './reader-input.mjs';

type Kind='birth'|'clock';
type Props={kind:Kind;value:string;invalid:boolean;disabled?:boolean;onChange:(value:string)=>void;
  onEditing:(kind?:Kind)=>void};
const layout={
  birth:[['YYYY','년','출생 연도'],['MM','월','출생 월'],['DD','일','출생 일']],
  clock:[['HH','시','태어난 시'],['MM','분','태어난 분']]
};

export function RegisterParts({kind,value,invalid,disabled,onChange,onEditing}:Props){
  const fields=layout[kind],sep=kind==='birth'?'-':':';
  const parts=registerParts(kind,value);
  const refs=useRef<(HTMLInputElement|null)[]>([]);
  function move(i:number){
    const input=refs.current[i];
    input?.focus();
    input?.select();
  }
  function update(i:number,raw:string){
    const count=fields[i][0].length;
    if(raw.length>count){
      const pasted=readRegisterPaste(kind,raw);
      if(pasted){onChange(pasted);return}
    }
    const next=raw.replace(/\D/g,'').slice(0,count);
    const changed=parts.slice();
    changed[i]=next;
    onChange(changed.join(sep));
    if(next.length===count&&i<fields.length-1)move(i+1);
  }
  return <span className="register-parts" role="group" aria-label={kind==='birth'?'생년월일':'태어난 시간'}
    onFocus={()=>onEditing(kind)} onBlur={event=>{
      if(!event.currentTarget.contains(event.relatedTarget))onEditing();
    }}>
    {fields.map(([placeholder,unit,label],i)=>
      <span key={unit} className="register-part">
        <input ref={node=>{refs.current[i]=node}} id={'reader-'+kind+(i?'-'+i:'')}
          inputMode="numeric" autoComplete="off" required={!disabled} disabled={disabled}
          aria-label={label} aria-invalid={invalid} aria-describedby="reader-hint"
          placeholder={disabled?'—':placeholder} size={placeholder.length}
          value={disabled?'':parts[i]} onChange={e=>update(i,e.target.value)}
          onFocus={e=>e.currentTarget.select()}
          onPaste={e=>{
            const whole=readRegisterPaste(kind,e.clipboardData.getData('text'));
            if(whole){e.preventDefault();onChange(whole)}
          }}
          onBlur={e=>{
            const part=e.currentTarget.value;
            if(placeholder.length===2&&part.length===1){
              const next=parts.slice();next[i]='0'+part;onChange(next.join(sep));
            }
          }}
          onKeyDown={e=>{
            const {selectionStart,selectionEnd,value}=e.currentTarget;
            if(i>0&&selectionStart===0&&selectionEnd===0&&
              (e.key==='ArrowLeft'||(e.key==='Backspace'&&!value))){
              e.preventDefault();move(i-1);
            }else if(i<fields.length-1&&selectionStart===value.length&&e.key==='ArrowRight'){
              e.preventDefault();move(i+1);
            }
          }}/>
        <small aria-hidden="true">{unit}</small>
      </span>)}
  </span>;
}
