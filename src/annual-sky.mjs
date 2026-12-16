// Coordinates are apparent geocentric ecliptic longitudes of date, in degrees.
export const skyVersion = 'AE-2.1.19/annual-2027-v1';
export const signs = 'ARIES TAURUS GEMINI CANCER LEO VIRGO LIBRA SCORPIO SAGITTARIUS CAPRICORN AQUARIUS PISCES'.split(' ');
const signed = x => ((x + 540) % 360) - 180;
export function natalLongitude(chart, table, reportedSign) {
  if (chart.unknown || !chart.birthLocalTime || table.version !== skyVersion) return null;
  const {longitude, index, source} = chart.natalSun;
  if (!['jpl-elements','jpl-de440s'].includes(source) || !Number.isFinite(longitude)
      || longitude < 0 || longitude >= 360 || Math.floor(longitude / 30) !== index || signs[index] !== reportedSign) return null;
  const fraction = (chart.observedFrom.getTime()/1000 - table.sunStart) / table.sunStep;
  const i = Math.floor(fraction);
  if (!Number.isFinite(fraction) || i < 0 || i+1 >= table.sun.length) return null;
  const exact = (table.sun[i] + signed(table.sun[i+1]-table.sun[i])*(fraction-i) + 360)%360;
  const withinSign = exact % 30;
  if (!Number.isFinite(exact) || Math.floor(exact/30)!==index || withinSign<.02 || withinSign>29.98
      || Math.abs(signed(exact-longitude))>.15) return null;
  return exact;
}

// Preserve each directional passage and every in-window exact crossing.
// Only a closed window with one well-conditioned crossing is used in prose.
export function windows(series, start, step, natal, angle) {
  const found = [];
  for (const side of angle===0 || angle===180 ? [1] : [-1,1]) {
    const offsets=series.map(x=>signed(x-natal-side*angle));
    let window = Math.abs(offsets[0])<=3 ? {enter:null, peaks:[], speeds:[], exit:null} : null;
    for(let i=1;i<offsets.length;i++){
      const a=offsets[i-1], b=offsets[i], diff=b-a;
      if (!Number.isFinite(diff) || Math.abs(diff)>180 || diff===0) continue;
      const at = v => start+(i-1+(v-a)/diff)*step;
      const speed=Math.abs(diff)*86400/step;
      if (!window && Math.abs(a)>3 && Math.abs(b)<=3){
        window={enter:at(Math.sign(a)*3),peaks:[],speeds:[speed],exit:null};
      }
      if (!window) continue;
      if ((a<0 && b>=0)||(a>0 && b<=0)){
        window.peaks.push(at(0));window.speeds.push(speed);
      }
      if(Math.abs(a)<=3 && Math.abs(b)>3){
        window.exit=at(Math.sign(b)*3);window.speeds.push(speed);found.push(window);window=null;
      }
    }
    if(window)found.push(window);
  }
  return found.sort((a,b)=>(a.enter??start)-(b.enter??start));
}
export function supportedEvent(chart,table,reportedSign) {
  if(table.version!==skyVersion || table.start!==1798729200 || table.step!==21600 || table.sunStep!==345600
    || table.sunStart!==-2209334400 || !Array.isArray(table.sun) || table.sun.length!==11690 || ![table.jupiter,table.saturn].every(s=>Array.isArray(s)&&s.length===1461&&s.every(x=>Number.isFinite(x)&&x>=0&&x<360))) return null;
  const natal=natalLongitude(chart,table,reportedSign);
  if(natal===null)return null;
  const event=singlePassage(table,natal);
  if(!event)return null;
  // Withhold a narrative if a small longitude shift changes the event or its timing materially.
  for(const uncertainty of [-.02,.02]){
    const nearby=singlePassage(table,natal+uncertainty);
    if(!nearby || nearby.body!==event.body ||
      [Math.abs(nearby.enter-event.enter),Math.abs(nearby.exit-event.exit),Math.abs(nearby.peaks[0]-event.peaks[0])].some(d=>d>43200)) return null;
  }
  return event;
}
function singlePassage(table,natal) {
  const candidates=[];
  for(const [body,angle] of [['saturn',90],['jupiter',120]]){
    for(const w of windows(table[body],table.start,table.step,natal,angle)){
      candidates.push({...w,body,angle,natal});
    }
  }
  if(candidates.length!==1)return null;
  const event=candidates[0];
  if(event.enter===null || event.exit===null || event.peaks.length!==1 || Math.min(...event.speeds)<.05)return null;
  return event;
}
