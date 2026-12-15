// Only coarse topics can cross the browser boundary. Text classification is advisory.
export const concernTopics={everyday:'일상',relationships:'관계',work:'일·공부',choice:'선택'};
export function questionPolicy(value){
  const text=value.normalize('NFKC').replace(/\s+/gu,'');
  if(/자살|자해|죽고싶|죽을까|목숨|극단적선택|해치고싶|폭력|학대/.test(text))return 'safety';
  if(/진단|치료|병원|응급|약물|약을?끊|복용|수술|임신|암검사|소송|법률|고소|합의금|변호사|대출|투자|주식|코인|파산|전재산|보증금|채무/.test(text))return 'professional';
  if(value.length>160||/@|https?:\/\/|\d(?:[- .]?\d){6,}/i.test(value))return 'private';
  return 'ok';
}
