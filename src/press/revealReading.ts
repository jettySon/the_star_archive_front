import {flushSync} from 'react-dom';

let entering:Promise<void>|undefined;

function motionAllowed(){
  return !document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.querySelector('dialog[open]');
}

// Capture both layouts around the same React commit, including the report scroll.
function transition(stage:'entry'|'reveal',commit:()=>void){
  if(!document.startViewTransition){
    flushSync(commit);
    const target=stage==='entry'?'.reading-night, .pages':'.day-paper, .night-cover';
    document.querySelector(target)?.animate?.(
      [{opacity:.35,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:420,easing:'ease-out'});
    return;
  }
  const root=document.documentElement;
  const flag='data-reading-'+stage;
  root.setAttribute(flag,'');
  const clear=()=>root.removeAttribute(flag);
  const effect=document.startViewTransition(()=>flushSync(commit));
  return effect.finished.then(clear,clear);
}

export function enterReading(commit:()=>void){
  if(entering)return;
  if(!motionAllowed()){commit();return}
  entering=transition('entry',commit)?.finally(()=>{entering=undefined});
}

export function revealReading(commit:()=>void){
  const loader=document.querySelector<HTMLElement>('.reading-night');
  // A quick response can arrive before the card has settled. The request itself
  // starts on mount, independent of the animation.
  if(entering){
    entering.then(()=>{if(loader?.isConnected)revealReading(commit)});
    return;
  }
  // The reader may have scrolled back to the spread above the report.
  if(!loader||!motionAllowed()||Math.abs(loader.getBoundingClientRect().top)>32||
    document.documentElement.hasAttribute('data-reading-reveal')){
    commit();
    return;
  }
  transition('reveal',commit);
}
