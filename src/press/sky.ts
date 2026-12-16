import {currentPlanets,ephemerisAt} from '../ephemeris.mjs';
export function lunarState(instant:Date){
  const {sun,moon}=ephemerisAt(instant);
  const angle=(moon.longitude-sun.longitude+360)%360;
  return {angle,index:Math.round(angle/45)%8,light:moon.illuminated,
    longitude:sun.longitude,planets:()=>currentPlanets(instant,sun)};
}
