import {useLayoutEffect,useRef} from 'react';
import {createBirthDatePicker} from '../birth-date-picker.mjs';
import {createBirthTimePicker} from '../birth-time-picker.mjs';

type Picker='birth'|'clock';
export function PickerIcon({kind,onOpen,disabled,asset}:{kind:Picker;asset:(path:string)=>string;onOpen:()=>void;disabled?:boolean}){
  return <button className="picker-open" type="button" aria-haspopup="dialog" disabled={disabled}
    aria-label={kind==='birth'?'달력에서 생년월일 선택':'태어난 시간 선택'} onClick={onOpen}>
    <img alt="" src={asset('press/natal-'+(kind==='birth'?'calendar':'watch')+'.svg')}/>
  </button>;
}

type Options={kind:Picker;value:string;today:string;onSelect:(value:string)=>void;onDismiss:()=>void};
export function ReaderPicker({kind,value,today,onSelect,onDismiss}:Options){
  const ref=useRef<HTMLDialogElement>(null);
  const panel=useRef<HTMLDivElement>(null);
  const label=kind==='birth'?'생년월일 선택':'태어난 시간 선택';
  useLayoutEffect(()=>{
    const modal=ref.current!;
    const factory=kind==='birth'?createBirthDatePicker:createBirthTimePicker;
    const picker=factory(panel.current,{min:'1900-01-01',max:today,value},onSelect);
    picker.open();
    modal.showModal();
    picker.focus();
    return ()=>modal.close();
  },[kind,today,value,onSelect]);
  return <dialog className="natal-picker" aria-label={label} ref={ref}
    onCancel={e=>{e.preventDefault();e.stopPropagation();onDismiss()}}>
    <div className="picker-caption">{label}<button type="button" onClick={onDismiss} className="press-close" aria-label="선택창 닫기"><i aria-hidden="true"/></button></div>
    <div ref={panel}/>
  </dialog>;
}
