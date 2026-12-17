// Keep the entered calendar date independent of the browser time zone.
export function birthDate(value,today){
  const match=/^(\d{4})[-. ]?(\d{2})[-. ]?(\d{2})$/.exec(value.trim());
  if(!match)return '';
  const date=match.slice(1).join('-');
  if(date<'1900-01-01'||date>today)return '';
  const ms=Date.parse(date+'T00:00:00Z');
  return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===date?date:'';
}

export function clockTime(value){
  const match=/^([01]?\d|2[0-3]):?([0-5]\d)$/.exec(value.trim());
  return match?match[1].padStart(2,'0')+':'+match[2]:'';
}

// The dial starts at Aries, the existing date index at Capricorn.
// Retain full turns so e.g. Pisces → Aries travels one sector.
export function alignSign(previous,index){
  if(index==null)return previous;
  const target=(3-index)*30;
  return target+360*Math.round((previous-target)/360);
}

// Keep intermediate fields (including an empty month) in their original slot.
export function registerParts(kind,value){
  const date=kind==='birth', sep=date?'-':':';
  const fields=date?['','','']:['',''];
  if(!value)return fields;
  const compact=value.trim().replace(/[.\s/-]/g,'-');
  if(compact.includes(sep)){
    const parts=compact.split(sep);
    return fields.map((_,i)=>parts[i]||'');
  }
  const digits=compact.replace(/\D/g,'');
  if(date)return [digits.slice(0,4),digits.slice(4,6),digits.slice(6,8)];
  return [digits.slice(0,-2).padStart(2,'0'),digits.slice(-2)];
}

export function readRegisterPaste(kind,raw){
  const value=raw.trim();
  if(kind==='clock')return clockTime(value);
  const match=/^(\d{4})[-./ ]?(\d{2})[-./ ]?(\d{2})$/.exec(value);
  return match?match.slice(1).join('-'):'';
}

// Called after calendar validation fails, including incomplete or future dates.
export function invalidPart(kind,value,today){
  const [a,b]=registerParts(kind,value);
  if(kind==='clock')return !a||Number(a)>23?0:1;
  if(a.length!==4||a<'1900'||a>today.slice(0,4))return 0;
  if(b.length!==2||b<'01'||b>'12'||a+'-'+b>today.slice(0,7))return 1;
  return 2;
}
