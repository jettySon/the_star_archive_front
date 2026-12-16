import { currentPlanets, ephemerisAt } from './ephemeris.mjs';
import { zodiac } from './reading.mjs';

const bodies = [['태양','☉'],['달','☾'],['수성','☿'],['금성','♀'],['화성','♂'],['목성','♃'],['토성','♄'],['천왕성','♅'],['해왕성','♆']];
function sample(time) {
  const { sun, moon } = ephemerisAt(time);
  return [sun, moon, ...currentPlanets(time, sun, true)];
}

export function observations(from, until, unknown) {
  const samples = [sample(from)];
  if (unknown) {
    for (let t = +from + 3600000; t < +until; t += 3600000) samples.push(sample(new Date(t)));
    samples.push(sample(until));
  }
  return bodies.map(([name,symbol], i) => {
    const values = samples.map(sample => sample[i]?.longitude);
    const missing = values.some(value => !Number.isFinite(value));
    const longitude = values[0];
    const signs = [...new Set(values.map(value => zodiac[Math.floor(value / 30)]))];
    // A conservative margin around hourly samples covers a possible turnaround.
    const boundary = values.some(value => Math.min(value % 30, 30 - value % 30) < .15);
    const uncertain = unknown && (i === 1 || signs.length > 1 || boundary);
    const sign = missing ? '표 범위 밖' : unknown && i === 1 ? '시각 미상' : uncertain ? '궁 경계 미확정' : signs[0];
    const angle = missing || uncertain ? '위치 미확정' : unknown ? '하루 중 같은 궁' : '약 ' + (Math.floor(longitude * 10) / 10).toFixed(1) + '°';
    return { name, symbol, sign, angle, used: i < 2 && !missing && !uncertain, longitude: unknown || missing ? null : longitude };
  });
}

export function layoutMarkers(rows) {
  const ordered = rows.filter(row => row.longitude !== null).sort((a,b) => a.longitude-b.longitude);
  if (!ordered.length) return [];
  // Start after the largest gap so clusters across zero stay together.
  const gaps = ordered.map((row,i) => (ordered[(i+1)%ordered.length].longitude-row.longitude+360)%360);
  const split = gaps.indexOf(Math.max(...gaps))+1;
  const sequence = [...ordered.slice(split), ...ordered.slice(0,split)];
  let previous = -Infinity;
  return sequence.map(row => {
    const angle = (row.longitude-sequence[0].longitude+360)%360;
    const marker = Math.max(angle,previous+18);
    previous = marker;
    const rad = Math.PI/180;
    const point = (degree,r) => [r*Math.sin(degree*rad),-r*Math.cos(degree*rad)];
    const [x,y] = point(marker+sequence[0].longitude,99);
    const [anchorX,anchorY] = point(row.longitude,117);
    return {row,x,y,anchorX,anchorY};
  });
}
