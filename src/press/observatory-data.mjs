import {currentPlanets,ephemerisAt} from '../ephemeris.mjs';
import {zodiac} from '../reading.mjs';

export const names={sun:'태양',moon:'달',mercury:'수성',venus:'금성',mars:'화성',jupiter:'목성',saturn:'토성'};
export const latin={sun:'Sol',moon:'Luna',mercury:'Mercurius',venus:'Venus',mars:'Mars',jupiter:'Jupiter',saturn:'Saturnus'};
export const sectors='ARIES TAURUS GEMINI CANCER LEO VIRGO LIBRA SCORPIO SAGITTARIUS CAPRICORN AQUARIUS PISCES'.split(' ');
export const lunarPhases=['삭','초승달','상현달','차오르는 달','보름달','기우는 달','하현달','그믐달'];

export function skyAt(instant,unknown=false){
  const {sun,moon}=ephemerisAt(instant);
  const angle=(moon.longitude-sun.longitude+360)%360;
  /** @type {{id:string,longitude:number,latitude:number,phase?:string,illuminated?:number,waxing?:boolean}[]} */
  const bodies=[{...sun,id:'sun'}];
  if(!unknown)bodies.push({...moon,id:'moon',phase:lunarPhases[Math.round(angle/45)%8],waxing:angle<180});
  bodies.push(...currentPlanets(instant,sun));
  const last=unknown?ephemerisAt(new Date(+instant+43200000-1)).sun:sun;
  const first=unknown?ephemerisAt(new Date(+instant-43200000)).sun:sun;
  return bodies.map(body=>({
    ...body,
    sign:body.id==='sun'&&Math.floor(first.longitude/30)!==Math.floor(last.longitude/30)?
      '경계 미확정':zodiac[Math.floor(body.longitude/30)],
    unknown
  }));
}

export function birthSky(date,time){
  return date?skyAt(new Date(date+'T'+(time||'12:00')+':00+09:00'),!time):[];
}
