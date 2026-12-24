// This script precedes the application bundle. The same artwork and button stay
// in use when React takes over, including a click made during the download.
const stage=document.getElementById('first-cover')!;
const art=stage.querySelector<HTMLElement>('.arcana-art')!;
const card=art.querySelector<HTMLButtonElement>('.arc-card')!;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const early=!location.search&&(!location.hash||location.hash==='#daily')&&stage.hasAttribute('data-print');
let intent:'open'|'next'|'previous'|undefined;
let start:{x:number;y:number;id:number;onCard:boolean}|undefined;

export function move(root:HTMLElement,event:PointerEvent){
  if(event.pointerType!=='mouse'||reduced.matches)return;
  root.style.setProperty('--tilt',(event.clientX/innerWidth-.5)*2.5+'deg');
  root.style.setProperty('--drift',(event.clientX/innerWidth-.5)*12+'px');
  root.style.setProperty('--rise',(event.clientY/innerHeight-.5)*8+'px');
}
export function reset(root:HTMLElement){
  for(const key of ['--tilt','--drift','--rise'])root.style.removeProperty(key);
}
function choose(action:typeof intent){
  if(intent)return;
  intent=action;
  stage.dataset.action=action;
}
function release(event:PointerEvent){
  if(start?.id!==event.pointerId)return;
  const {x,y,onCard}=start;
  start=undefined;
  const dx=event.clientX-x;
  if(Math.abs(dx)>Math.max(40,Math.abs(event.clientY-y)*1.5))return dx<0?'next':'previous';
  if(onCard&&card.contains(document.elementFromPoint(event.clientX,event.clientY)))return 'open';
}
function key(event:KeyboardEvent){
  if(event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.key==='ArrowRight')choose('next');
  if(event.key==='ArrowLeft')choose('previous');
}
const arrived=performance.now();
if(early){
  stage.hidden=false;
  const print=new Image();
  print.src=stage.dataset.print!;
  art.style.setProperty('--arrival','0ms');
  stage.onpointermove=event=>move(stage,event);
  stage.onpointerleave=()=>reset(stage);
  stage.onclick=event=>{if(card.contains(event.target as Node))choose('open')};
  stage.onpointerdown=event=>{
    if(event.isPrimary&&event.button===0)start={x:event.clientX,y:event.clientY,id:event.pointerId,onCard:card.contains(event.target as Node)};
  };
  stage.onpointerup=event=>{
    const action=release(event);
    if(action)choose(action);
  };
  stage.onpointercancel=()=>{start=undefined};
  document.addEventListener('keydown',key);
}
export function attach(host:HTMLElement,caption:string){
  const focused=document.activeElement===card;
  if(early&&stage.isConnected){
    const cover=host.closest<HTMLElement>('#cover')!;
    for(const key of ['--tilt','--drift','--rise'])cover.style.setProperty(key,stage.style.getPropertyValue(key));
    // Preserve the initial timeline even on browsers where moving a node
    // restarts its CSS animation.
    art.style.setProperty('--arrival',Math.min(0,arrived-performance.now())+'ms');
    host.closest('main')!.classList.add('continuing');
  }
  if(!stage.isConnected&&art.parentNode!==host)art.style.removeProperty('--arrival');
  card.setAttribute('aria-label',caption+' · 카드');
  if(art.parentNode!==host)host.append(art);
  if(focused)card.focus({preventScroll:true});
  return art;
}
export function takeIntent(){
  document.removeEventListener('keydown',key);
  stage.remove();
  // Reparenting between pointerdown and pointerup can cancel the native click.
  if(start&&!intent){
    const controller=new AbortController();
    const finish=(event:PointerEvent)=>{
      if(event.pointerId!==start?.id)return;
      controller.abort();
      const action=release(event);
      if(event.type==='pointercancel'||!action||!card.isConnected)return;
      if(action!=='open'){document.getElementById(action)?.click();return}
      let clicked=false;
      const native=()=>{clicked=true};
      card.addEventListener('click',native,{once:true});
      requestAnimationFrame(()=>{
        card.removeEventListener('click',native);
        if(!clicked&&card.isConnected)card.click();
      });
    };
    window.addEventListener('pointerup',finish,{signal:controller.signal});
    window.addEventListener('pointercancel',finish,{signal:controller.signal});
  }
  const action=intent;
  intent=undefined;
  return action;
}
