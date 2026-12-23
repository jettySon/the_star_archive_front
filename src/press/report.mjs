import {drawNotes} from './draw-notes.mjs';
import {roles} from './spread-model.mjs';

export function reportTheme(id,reversed,annual){
  return {title:[drawNotes[id].title,annual?'올해의 카드':'중심 카드']};
}

/**
 * @param {'annual'|'life'} kind
 * @param {{id:string,name_ko:string}[]} ordered
 * @param {boolean[]} reversed
 */
export function chapters(kind,ordered,reversed){
  return ordered.map(({id,name_ko},i)=>({
    id,name:name_ko,label:roles[kind][i],i,reversed:reversed[i],title:drawNotes[id].title
  }));
}

// Pick one card in each part of the year. These are editorial markers, not event probabilities.
/** @param {ReturnType<typeof chapters>} rows */
export function highlights(rows){
  return [1,5,9].map(start=>rows.slice(start,start+4).reduce((best,row)=>{
    const weight=c=>['MA01','SW04','MA19'].includes(c.id)?3:c.id.startsWith('MA')?2:c.reversed?1:0;
    return weight(row)>weight(best)?row:best;
  }));
}
export function sampleSpread(deck,annual,year){
  const ids=annual?['MA17','MA09','CU02','MA01','PE03','PE07','SW04','MA14','PE08','MA19','PE04','CU03','MA21']:
    ['MA14','MA06','PE02','PE08','CU03','SW04','MA09'];
  return {picks:ids.map(id=>deck.findIndex(c=>c.id===id)),reversed:ids.map((_,i)=>annual?i===10:i===2),year,at:Date.now()};
}

/** @param {ReturnType<typeof chapters>} rows */
export function seasonNotes(rows){
  return Array.from({length:4},(_,i)=>({group:rows.slice(1+3*i,4+3*i)}));
}
