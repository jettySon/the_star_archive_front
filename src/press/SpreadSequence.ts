import {arcPoint,cue} from './spread-motion.mjs';

type Source={x:number;y:number;width:number;angle:number};
function centre(el:HTMLElement){
  const b=el.getBoundingClientRect();
  return {x:b.left+b.width/2,y:b.top+b.height/2,width:b.width};
}

export function capturePacket(packet:HTMLElement):Source[]{
  return Array.from(packet.querySelectorAll<HTMLElement>('.sp-slip'),el=>({
    ...centre(el),angle:parseFloat(getComputedStyle(el.querySelector('.sp-back')!).rotate)||0
  }));
}

const settle='cubic-bezier(.22,.72,.18,1)';
const turn='cubic-bezier(.44,.02,.16,1)';

export function unfold(ring:HTMLElement,packet:Source[],done:()=>void){
  const slots=Array.from(ring.querySelectorAll<HTMLElement>('.sp-slot'));
  const points=slots.map(centre);
  const sun=points[0];
  const animations:Animation[]=[];
  function play(el:Element,keyframes:Keyframe[],duration:number,delay=0,easing='linear'){
    const animation=el.animate(keyframes,{duration,delay,easing,fill:'both'});
    animations.push(animation);
    return animation;
  }
  const annual=slots.length===13;
  const {light}=cue(0,slots.length);
  const dial=ring.querySelector('.sp-dial')!;
  play(dial,[{opacity:0,transform:'scale(.66)'},{opacity:1,transform:'scale(1)'}],1050,45,settle);
  dial.querySelectorAll('.sp-rulings').forEach(el=>{
    play(el,[{transform:'rotate(-38deg)',opacity:0},{transform:'rotate(0)',opacity:1}],1180,25,settle);
  });
  dial.querySelectorAll('.sp-link').forEach((el,i)=>{
    play(el,[{strokeDashoffset:'1'},{strokeDashoffset:'0'}],365,light+13*i,settle);
  });
  dial.querySelectorAll('.sp-thread').forEach(el=>{
    play(el,[
      {strokeDashoffset:'1',opacity:0},{strokeDashoffset:'.8',opacity:1,offset:.22},
      {strokeDashoffset:'0',opacity:.94,offset:.74},{strokeDashoffset:'0',opacity:0}
    ],820,light-60);
  });
  let last:Animation|undefined;
  slots.forEach((slot,i)=>{
    const {launch,land,flip}=cue(i,slots.length);
    const target=points[i],from=packet[i];
    const dx=target.x-sun.x,dy=target.y-sun.y;
    const tile=slot.querySelector('.sp-tile')!;
    const position=(x:number,y:number,w:number,angle:number,pitch=0)=>
      'translate3d('+(x-target.x)+'px,'+(y-target.y)+'px,0) perspective(750px) rotate('+angle+'deg) rotateX('+pitch+'deg) scale('+w/target.width+')';
    const at=(t:number,w:number,angle:number,pitch:number)=>{
      const point=arcPoint(dx,dy,t,annual?1:-1);
      return position(sun.x+point.x,sun.y+point.y,w,angle,pitch);
    };
    const stacked=position(sun.x+(i%3-1)*1.25,sun.y-i*.42,sun.width*(i?.87:1),i?(i%5-2)*1.45:0);
    const frames:Keyframe[]=[
      {offset:0,transform:position(from.x,from.y,from.width,from.angle),easing:'cubic-bezier(.48,0,.18,1)'},
      {offset:425/land,transform:stacked},
      {offset:launch/land,transform:stacked,easing:'ease-in-out'}
    ];
    if(i===0){
      frames.push({offset:.73,transform:position(sun.x,sun.y-sun.width*.15,sun.width*1.17,-3,10),easing:settle});
    }else{
      // Sample one smooth curve instead of easing each straight segment separately.
      for(let k=1;k<26;k++){
        const time=k/26,t=1-Math.pow(1-time,3)*(1+2.7*time);
        const lift=Math.sin(Math.PI*t);
        frames.push({offset:(launch+time*(land-launch))/land,
          transform:at(t,sun.width*.87*(1-t)+target.width*t+target.width*.21*lift,
            (i%5-2)*1.45*(1-t)+lift*(annual?15:-15),14*lift)});
      }
    }
    frames.push({offset:1,transform:at(1,target.width,0,0)});
    play(tile,frames,land);
    // Keep the Sun on top once the stack closes. The outer cards peel out from underneath.
    if(i===0)play(slot,[{zIndex:0},{zIndex:0,offset:.91},{zIndex:30,offset:.92},{zIndex:30}],launch);
    else play(slot,[{zIndex:i},{zIndex:i,offset:launch/land-.001},{zIndex:16+i,offset:launch/land},{zIndex:16+i}],land);
    play(slot.querySelector('.sp-seat')!,[
      {opacity:0,scale:.45},{opacity:1,scale:1,offset:.4},{opacity:1,scale:1,offset:.8},{opacity:0,scale:.78}
    ],land-400,300);
    play(slot.querySelector('.sp-label')!,[{opacity:0},{opacity:1}],340,land-80);
    play(slot.querySelector('.sp-flare')!,[{opacity:0},{opacity:.82,offset:.23},{opacity:0}],460,land-75);
    last=play(slot.querySelector('.sp-hinge')!,[
      {transform:'rotateY(0deg)'},{transform:'rotateY(-9deg) scale(1.04)',offset:.14,easing:turn},
      {transform:'rotateY(184deg) scale(1.025)',offset:.82,easing:settle},{transform:'rotateY(180deg)'}
    ],715,flip);
  });
  let live=true;
  last!.finished.then(()=>{if(live)done()},()=>{});
  return ()=>{
    live=false;
    animations.forEach(a=>a.cancel());
  };
}
