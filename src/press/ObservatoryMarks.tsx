import type {names} from './observatory-data.mjs';

// Use closed outlines so the hairlines and stems scale together on both dials.
const orb='M0-9.8C13.1-9.8 13.1 9.8 0 9.8S-13.1-9.8 0-9.8ZM-.65-8.2C-9.2-8.2-7.7 8.2.65 8.2S7.7-8.2-.65-8.2Z';
const foot='M18.45 22H21.55L21.3 29 27.7 28.3V31.7L21.3 31 22 37H18L18.7 31 12.3 31.7V28.3L18.7 29Z';
const marks={
  sun:<>
    <path transform="translate(20 20) scale(1.37)" d={orb}/>
    <circle cx="20" cy="20" r="3.35"/>
    <path d="M20 1L21 9H19ZM20 39L19 31H21ZM1 20L9 19V21ZM39 20L31 21V19Z"/>
  </>,
  moon:<>
    <path d="M27 3.2C2 1-2.5 36.8 22 36.8Q28 36.8 33.7 31C13.5 36 8.4 9 27 3.2ZM19 6C9 13 10 29 26 34Q22 35 19 34C6 31 5 12 19 6Z"/>
  </>,
  mercury:<>
    <path d="M10 1Q20 16 30 1C29 14.5 11 14.5 10 1Z"/>
    <path d={orb} transform="translate(20 17) scale(.83 .78)"/>
    <path d={foot} transform="translate(0 2) scale(1 .98)"/>
  </>,
  venus:<>
    <path d={orb} transform="translate(20 13) scale(1.08)"/>
    <path d={foot}/>
  </>,
  mars:<>
    <path d={orb} transform="translate(15 24) scale(1.15)"/>
    <path d="M21.6 15.5L30.5 7 23.5 6 36.7 3 34 16.5 32.6 9.1 24 18Z"/>
  </>,
  jupiter:<path d="M5 13C5 3 20 1 20 10C20 15 13 21 7.4 25H24V6L28 3 27.6 25 35 24V28L27.6 27.1V34L31 36H20L24 34V27.1H3V25.5C10 20.6 16 15 16 9.8C16 4.8 8 5.9 8.4 13.8Z"/>,
  saturn:<path d="M10 3L14 1 13.5 8 21 7V10.5L13.5 10V20C19 10 30 11 30 19C30 24 22 29 22 33Q22 37 31.5 32C28 39 18 40 18 34C18 29 26 23 26 18.5C26 12 15 16 13.5 25.5L10 28V10L4 10.5V7L10 8Z"/>
};
export function BodyIcon({id}:{id:keyof typeof names}){
  return <svg viewBox="0 0 40 40" aria-hidden="true" fill="currentColor" fillRule="evenodd">{marks[id]}</svg>;
}

export function PlateArrow(){
  return <svg viewBox="0 0 64 16" fill="currentColor" aria-hidden="true">
    <path d="M0 8L8 6 13 7.4H51L46 2 64 8 46 14 51 8.6H13L8 10Z"/>
    <path d="M40 5H42V11H40ZM44 6H45V10H44Z"/>
  </svg>;
}

export function RotationArc(){
  return <svg viewBox="0 0 40 12" fill="currentColor" aria-hidden="true">
    <path d="M0 9Q18 8 38 3Q21 9 0 10Z"/>
    <path d="M29 1L40 2.5 31 9 35 3.8Z"/>
  </svg>;
}

export function Meridian(){
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <circle cx="16" cy="16" r="11"/>
    <path d="M16 0L18 14 31 16 18 18 16 32 14 18 1 16 14 14Z" stroke="none" fill="currentColor"/>
  </svg>;
}

export function Folio(){
  return <svg viewBox="0 0 32 28" stroke="currentColor" strokeWidth="1.55" fill="none" aria-hidden="true">
    <path d="M16 7Q11 3 4 3V20Q11 20 16 24Q21 20 28 20V3Q21 3 16 7V24M1 7V23Q9 22 16 25Q23 22 31 23V7"/>
    <path d="M7 8L13 10M7 12L13 14M19 10L25 8M19 14L25 12" strokeWidth="1"/>
  </svg>;
}
