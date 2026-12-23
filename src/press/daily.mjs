import {planets} from './spread-model.mjs';

/** @type {readonly {key:'work'|'relationships'|'money',label:string,planet:string}[]} */
export const dailyFields=[
  {key:'work',label:'직장·학업운',planet:planets[3]},
  {key:'relationships',label:'연애·인간관계운',planet:planets[1]},
  {key:'money',label:'재물운',planet:planets[2]}
];

export const issueNumber=day=>day.replaceAll('-','');
