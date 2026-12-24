import {Euler} from 'three/src/math/Euler.js';
import {Quaternion} from 'three/src/math/Quaternion.js';
import {Vector3} from 'three/src/math/Vector3.js';
import {brightStars,constellationGroups} from '../stars.mjs';
import {clearView,coast,observationProgress,turn} from './observatory-motion.mjs';
import {latin,sectors} from './observatory-data.mjs';

const rad=Math.PI/180,tau=2*Math.PI;
function direction(lon,lat=0){
  const a=lon*rad,h=lat*rad;
  return new Vector3(Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h));
}
// The sphere's local axes are ecliptic. Catalog stars start in J2000 equatorial coordinates.
const obliquity=new Quaternion().setFromAxisAngle(new Vector3(0,0,1),-23.4393*rad);
const stars=new Map(brightStars.map(s=>[s.id,direction(s.raHours*15,s.decDegrees).applyQuaternion(obliquity)]));
const guides=constellationGroups.flatMap(c=>c.segments);
const dimensions={sun:28,moon:24,saturn:23,jupiter:16,mars:11,venus:10,mercury:7};
const parchment='#ffe6ae',gold='#d6ad69',ink='#061b22';
const polar=(a,r)=>[Math.sin(a*rad)*r,-Math.cos(a*rad)*r];

// Stable decorative stipple, distinct from the bright stars in the catalog.
function skyGrain(){
  let seed=6209;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  return Array.from({length:1650},()=>({v:direction(random()*360,Math.asin(random()*2-1)/rad),r:.27+random()**5*1.08}));
}
const dust=skyGrain();
const axes=Array.from({length:12},(_,i)=>Array.from({length:121},(_,j)=>direction(i*15,j*3)));
const parallels=[-60,-30,0,30,60].map(lat=>Array.from({length:121},(_,i)=>direction(i*3,lat)));
const equator=Array.from({length:181},(_,i)=>direction(i*2).applyQuaternion(obliquity));
const belt=Array.from({length:360},(_,i)=>direction(i));

export function mountGlobe(canvas,asset,select,onFirstRotation){
  const ctx=canvas.getContext('2d');
  let data,frame=0,scale=1,orientation,home,drag,flight,hits=[],hover=null,selectedAt=-Infinity;
  let rimAngle=null;
  const roman=getComputedStyle(canvas).getPropertyValue('--obs-roman').trim()||'serif';
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const images={};
  let disposed=false;
  function request(){
    if(!disposed&&!frame)frame=requestAnimationFrame(paint);
  }
  for(const id of ['earth','moon','saturn','jupiter','mars','natal-zodiac']){
    const img=new Image();
    img.onload=()=>{images[id]=img;request()};
    img.src=asset('press/'+id+'.webp');
  }
  function resize(){
    const size=canvas.clientWidth;
    if(!size)return;
    const pixels=Math.round(size*Math.min(devicePixelRatio||1,2.5));
    canvas.width=canvas.height=pixels;
    scale=pixels/800;
    request();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const stroke=(color,width=1)=>{ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()};
  function line(x,y,u,v,color,w){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);stroke(color,w);
  }
  function circle(x,y,r,fill,border,width){
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(border)stroke(border,width);
  }
  function glint(x,y,r,color){
    ctx.beginPath();ctx.moveTo(x,y-r);
    ctx.quadraticCurveTo(x+r*.12,y-r*.08,x+r*.84,y);
    ctx.quadraticCurveTo(x+r*.12,y+r*.08,x,y+r);
    ctx.quadraticCurveTo(x-r*.12,y+r*.08,x-r*.84,y);
    ctx.quadraticCurveTo(x-r*.12,y-r*.08,x,y-r);
    ctx.fillStyle=color;ctx.fill();
  }
  function glow(x,y,r,color){
    const light=ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);light.addColorStop(1,'transparent');circle(x,y,r,light);
  }
  const projected=new Vector3();
  function project(v,r=1){
    const p=projected.copy(v).applyQuaternion(orientation);
    return {x:p.x*r,y:-p.y*r,z:p.z};
  }
  function arc(points,r,front,color,width){
    ctx.beginPath();
    let connected=false;
    for(const v of points){
      const p=project(v,r);
      if((p.z>=0)!==front){connected=false;continue}
      if(connected)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
      connected=true;
    }
    stroke(color,width);
  }
  function rim(){
    const sheen=ctx.createLinearGradient(-220,-200,180,250);
    ['#ffebbb','#9b6d3e','#ffe6ad','#b28049','#ffde9c'].forEach((c,i)=>sheen.addColorStop(i/4,c));
    circle(0,0,302,null,'#09191c',13);
    for(const [r,w] of [[294,1],[297,.6],[306,1.8],[309,.7],[317,.6]])circle(0,0,r,null,sheen,w);
    for(let i=0;i<360;i++){
      line(...polar(i,305),...polar(i,i%10===0?295:i%5===0?298:301),sheen,i%5?.65:1.3);
      if(i%15===0){
        const [x,y]=polar(i,317);
        circle(x,y,2.4,ink,gold,.85);
      }
    }
    if(rimAngle!==null){
      const [x,y]=[Math.cos(rimAngle)*305,Math.sin(rimAngle)*305];
      const reflection=ctx.createRadialGradient(x,y,0,x,y,115);
      reflection.addColorStop(0,'#ffdf9980');reflection.addColorStop(1,'#ffdf9900');
      circle(0,0,302,null,reflection,10);
      circle(0,0,309,null,reflection,2);
    }
    for(let i=0;i<4;i++){
      const [x,y]=polar(i*90,317);
      circle(x,y,9,ink,gold,1);
      glint(x,y,15,parchment);glint(x,y,10,'#ac391b');
    }
  }
  function zodiacBand(front){
    const color=front?'#f3cb87':'#a68856';
    const track=belt.map(v=>project(v,357));
    // Project the scale's tangent to keep its engraved type upright.
    for(let i=0;i<360;i++){
      const p=track[i],next=track[(i+1)%360];
      if((p.z>=0)!==front)continue;
      const t=Math.atan2(next.y-p.y,next.x-p.x);
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(t);
      const length=Math.hypot(p.x-next.x,p.y-next.y);
      ctx.fillStyle=front?'#10252a':'#0b1e23';
      ctx.fillRect(-.4,-14,length+.85,28);
      for(const y of [-14,-11,9,14])line(-.3,y,length+.6,y,color,Math.abs(y)===14?1.05:.55);
      line(0,14,0,i%5?11:8,color,.85);
      ctx.restore();
    }
    for(let i=0;i<12;i++){
      const p=track[i*30+15],n=track[i*30+16],q=track[i*30];
      if((q.z>=0)===front)glint(q.x,q.y,6,color);
      if((p.z>=0)!==front||Math.hypot(n.x-p.x,n.y-p.y)<2.6)continue;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(n.y-p.y,n.x-p.x)+(n.x<p.x?Math.PI:0));
      ctx.textAlign='center';ctx.fillStyle=color;ctx.font=`14px ${roman}`;
      ctx.fillText(sectors[i].split('').join(' '),0,4,Math.hypot(n.x-p.x,n.y-p.y)*23);
      ctx.restore();
    }
    return track;
  }
  // Two engraved polar caps identify the solar signs of the compared dates.
  // They are ornament, not additional star positions on the equatorial grid.
  const plates=new Map();
  function etching(bodies,side){
    const sprite=images['natal-zodiac'];
    if(!sprite||bodies[0].sign==='경계 미확정')return;
    const sign=Math.floor(bodies[0].longitude/30);
    if(!plates.has(sign)){
      const plate=document.createElement('canvas');
      plate.width=plate.height=352;
      const c=plate.getContext('2d');
      c.filter='grayscale(1) invert(1) contrast(145%) sepia(.78)';
      const scale=sprite.naturalWidth/1448;
      c.drawImage(sprite,(sign%4*362+5)*scale,(Math.floor(sign/4)*362+5)*scale,352*scale,352*scale,0,0,352,352);
      c.filter='none';
      const fade=c.createRadialGradient(176,176,108,176,176,176);
      fade.addColorStop(0,'black');fade.addColorStop(1,'transparent');
      c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(0,0,352,352);
      plates.set(sign,plate);
    }
    const pole=project(new Vector3(0,side,0),196);
    const alpha=Math.min(1,Math.hypot(pole.x,pole.y)/144);
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha=.4*alpha;
    ctx.drawImage(plates.get(sign),pole.x-96,pole.y-96,192,192);
    ctx.restore();
  }
  function globe(){
    const glass=ctx.createRadialGradient(-42,-52,14,0,0,296);
    glass.addColorStop(0,'#041016');glass.addColorStop(.72,'#0a232bd9');
    glass.addColorStop(.94,'#11343bda');glass.addColorStop(1,'#397070ad');
    circle(0,0,295,glass);
    etching(data.series[0].bodies,1);
    if(data.series.length>1)etching(data.series[1].bodies,-1);
    for(const front of [false,true]){
      for(const a of axes)arc(a,294,front,front?'#a3b7ab66':'#9faf9230',.7);
      for(const a of parallels)arc(a,294,front,front?'#b4c8b570':'#9faf922c',.76);
      arc(equator,294,front,front?'#eb995fbb':'#df93575e',1.2);
    }
    for(const s of dust){
      const p=project(s.v,292);
      ctx.fillStyle=p.z>0?'#fceabdba':'#e4e2c553';
      ctx.fillRect(p.x,p.y,s.r*1.5,s.r*1.5);
    }
    const catalog=new Map();
    for(const [id,v] of stars)catalog.set(id,project(v,292));
    for(const [a,b] of guides){
      const p=catalog.get(a),q=catalog.get(b);
      if(p.z>0&&q.z>0)line(p.x,p.y,q.x,q.y,'#ffe1a580',1);
    }
    for(const s of brightStars){
      const p=catalog.get(s.id);
      if(p.z<0)continue;
      const r=6-s.magnitude;
      glow(p.x,p.y,r*2.1,'#ffcb6b66');
      glint(p.x,p.y,r*1.36,parchment);circle(p.x,p.y,1.3,'#fffdec');
    }
  }
  function sprite(id,x,y,r){
    const h=id==='saturn'?r*.6:r;
    if(images[id])ctx.drawImage(images[id],x-r,y-h,2*r,2*h);
    else circle(x,y,r,parchment);
  }
  function drawBody(body,x,y,r){
    if(body.id==='sun'){
      glow(x,y,r*2.6,'#ffac31ae');
      ctx.save();ctx.translate(x,y);
      for(let i=0;i<64;i++){
        line(...polar(i*360/64,r*.86),...polar(i*360/64,r*(i%4?i%2?1.12:1.26:1.6)),parchment,i%2?.65:1.1);
      }
      const light=ctx.createRadialGradient(-r*.2,-r*.3,1,0,0,r);
      light.addColorStop(0,'#fff6c3');light.addColorStop(.78,'#f4b44d');light.addColorStop(1,'#b43e16');
      circle(0,0,r*.82,light,parchment,1);circle(0,0,r*.91,null,gold,.9);
      for(let i=0;i<250;i++){
        const [a,b]=polar(i*137.5,r*Math.sqrt(i/250)*.78);
        circle(a,b,.52,'#9345216b');
      }
      ctx.restore();
    }else if(body.id==='moon'){
      circle(x,y,r,ink);
      ctx.save();ctx.globalAlpha*=.26;sprite('moon',x,y,r);ctx.restore();
      ctx.save();ctx.beginPath();
      const sign=body.waxing?1:-1;
      ctx.arc(x,y,r,-Math.PI/2,Math.PI/2,!body.waxing);
      for(let i=0;i<=64;i++){
        const t=Math.PI*i/64;
        ctx.lineTo(x+sign*(1-2*body.illuminated)*r*Math.sin(t),y+r*Math.cos(t));
      }
      ctx.clip();sprite('moon',x,y,r);ctx.restore();
      circle(x,y,r,null,'#ffe7afaa',.8);
    }else if(images[body.id])sprite(body.id,x,y,r);
    else{
      const g=ctx.createRadialGradient(x-r*.4,y-r*.4,0,x,y,r);
      g.addColorStop(0,parchment);g.addColorStop(.65,body.id==='venus'?'#d99d62':'#a5957f');g.addColorStop(1,'#211513');
      circle(x,y,r,g,parchment,.8);
    }
  }
  const sightRadius=p=>p.r+(p.body.id==='sun'?16:8);
  function reticle(p,color,phase){
    const {x,y}=p;
    const radius=sightRadius(p);
    ctx.save();
    ctx.translate(x,y);
    ctx.globalAlpha*=phase;
    const spread=(1-phase)*12;
    circle(0,0,radius+spread,null,color,1);
    for(let i=0;i<24;i++){
      const angle=i*15;
      const inner=radius+spread+2;
      if(i%6===0){
        const [u,v]=polar(angle,inner);
        glint(u,v,5,color);
      }else{
        line(...polar(angle,inner),...polar(angle,inner+(i%3?2:4)),color,.85);
      }
    }
    ctx.restore();
  }
  function paint(now){
    frame=0;
    if(!data)return;
    if(flight){
      const f=media.matches?1:Math.max(0,Math.min(1,(now-flight.start)/flight.duration));
      orientation.slerpQuaternions(flight.from,flight.to,1-(1-f)**3);
      if(f<1)request();else flight=null;
    }
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    ctx.clearRect(-401,-401,802,802);
    const paired=data.series.length>1;
    const compare=paired&&data.series[0].bodies.some(b=>b.id===data.id);
    const elapsed=media.matches?Infinity:Math.max(0,now-selectedAt);
    const phase=p=>observationProgress(elapsed,compare&&!p.natal);
    const progress=observationProgress(elapsed,compare);
    const dim=1-.32*Math.sin(progress*Math.PI);
    if(progress<1)request();
    zodiacBand(false);
    globe();
    if(dim<1){
      ctx.save();ctx.globalAlpha=1-dim;
      circle(0,0,294,'#011217');
      ctx.restore();
    }
    rim();
    const markers=[];
    for(const series of data.series){
      for(const b of series.bodies){
        if(paired&&series.natal&&b.id!==data.id)continue;
        const p=project(direction(b.longitude,b.latitude),series.radius);
        const emphasis=b.id===data.id?1.2:(b.id==='sun'?0.73:1);
        markers.push({...p,body:b,natal:series.natal,r:dimensions[b.id]*emphasis*(.92+.1*p.z)});
      }
      ctx.setLineDash(series.natal?[3,4]:[]);
      for(const front of [false,true])arc([...belt,belt[0]],series.radius,front,series.natal?'#f58a5b':'#ffe3a1',front?1.18:.72);
      ctx.setLineDash([]);
    }
    const chosen=p=>p.body.id===data.id;
    markers.sort((a,b)=>Number(chosen(a))-Number(chosen(b))||b.r-a.r);
    for(const p of markers.filter(chosen)){
      const reveal=1-(1-Math.min(1,phase(p)*1.55))**2;
      if(p.natal)ctx.setLineDash([4,3]);
      line(0,0,p.x*reveal,p.y*reveal,p.natal?'#f19262':'#ffdfa1',1.35);
      ctx.setLineDash([]);
    }
    glow(0,0,104,'#ffe29550');
    sprite('earth',0,0,51);
    circle(0,0,51,null,parchment,.9);circle(0,0,56,null,'#ffde9788',.8);
    const band=zodiacBand(true);
    hits=markers;
    for(const p of markers){
      const {x,y,body,r,natal}=p;
      const current=chosen(p),color=natal?'#ffa377':parchment;
      ctx.save();
      if(!current&&hover!==body.id)ctx.globalAlpha=dim*(p.z<0?.78:1);
      const reveal=Math.max(0,(phase(p)-.35)/.65);
      if(current&&reveal>0&&reveal<1){
        ctx.save();ctx.globalAlpha=Math.sin(reveal*Math.PI);
        glow(x,y,r+40,natal?'#f3875266':'#ffd88077');ctx.restore();
      }
      if(!current&&markers.some(m=>m!==p&&m.r>r&&Math.hypot(m.x-x,m.y-y)<m.r+r)){
        // Retain the projected position when two apparent discs overlap.
        circle(x,y,3.5,parchment,ink,1.4);
      }else drawBody(body,x,y,r);
      if(current)reticle(p,color,reveal);
      else if(hover===body.id)circle(x,y,r+7,null,parchment,1);
      ctx.restore();
    }
    const placed=[{x:0,y:0,r:56},...markers.map(p=>({...p,r:chosen(p)?sightRadius(p)+5:p.r+5}))];
    ctx.font=`16px ${roman}`;
    for(const p of [...markers].reverse()){
      if(!chosen(p)&&hover!==p.body.id)continue;
      if(chosen(p)&&phase(p)<.6)continue;
      const label=latin[p.body.id].toUpperCase();
      const room=ctx.measureText(label).width/2+3;
      const pad=sightRadius(p)+17;
      const dy=p.y>0?1:-1,dx=p.x>0?1:-1;
      const offsets=[[0,dy*pad],[0,-dy*pad],[dx*(room+pad),0],[-dx*(room+pad),0]];
      for(const i of [1,-1])for(const j of [1,-1]){
        offsets.push([i*(room+pad*.68),j*pad*.76]);
      }
      // Test the whole text rectangle against the foreground zodiac band and sight rings.
      const spot=offsets.map(([u,v])=>({x:p.x+u,y:p.y+v})).find(({x,y})=>{
        if(Math.hypot(Math.abs(x)+room,Math.abs(y)+9)>291)return false;
        const gap=q=>Math.hypot(Math.max(0,Math.abs(q.x-x)-room),Math.max(0,Math.abs(q.y-y)-9));
        return !placed.some(q=>gap(q)<q.r)&&!band.some(q=>q.z>=0&&gap(q)<17);
      });
      if(!spot)continue;
      const {x,y}=spot;
      ctx.save();
      if(chosen(p))ctx.globalAlpha=Math.min(1,(phase(p)-.6)*2.5);
      ctx.textAlign='center';
      ctx.lineWidth=4;ctx.strokeStyle=ink;ctx.strokeText(label,x,y+5);
      ctx.fillStyle=p.natal?'#ffb594':parchment;ctx.fillText(label,x,y+5);
      ctx.restore();
      placed.push({x,y,r:room});
    }
  }
  function hit(e){
    const box=canvas.getBoundingClientRect(),k=800/box.width;
    const x=(e.clientX-box.left)*k-400,y=(e.clientY-box.top)*k-400;
    let winner=null,best=Infinity;
    for(const p of hits){
      const d=Math.hypot(p.x-x,p.y-y);
      if(d<Math.max(p.r+6,14*k)&&d<=best){winner=p.body.id;best=d}
    }
    return winner;
  }
  function rotate(dx,dy){
    flight=null;
    if(onFirstRotation){
      onFirstRotation();
      onFirstRotation=null;
    }
    orientation=turn(orientation,dx,dy);
    request();
  }
  function reset(){
    flight=null;
    if(media.matches)orientation.copy(home);
    else flight={from:orientation.clone(),to:home,start:performance.now(),duration:540};
    request();
  }
  function down(e){
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    flight=null;
    hover=null;
    drag={x:e.clientX,y:e.clientY,time:e.timeStamp,vx:0,vy:0,moved:false};
    canvas.style.cursor='grabbing';
  }
  function move(e){
    if(drag&&canvas.hasPointerCapture(e.pointerId)){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved&&Math.hypot(dx,dy)<4)return;
      const k=4.3/canvas.clientWidth;
      const dt=Math.max(5,e.timeStamp-drag.time);
      const blend=drag.moved?1-Math.exp(-dt/28):1;
      const vx=drag.vx*(1-blend)+dx*k/dt*blend;
      const vy=drag.vy*(1-blend)+dy*k/dt*blend;
      drag={x:e.clientX,y:e.clientY,time:e.timeStamp,vx,vy,moved:true};
      rotate(dx*k,dy*k);
    }else if(!drag){
      if(e.pointerType==='mouse'&&!media.matches){
        const box=canvas.getBoundingClientRect();
        rimAngle=Math.atan2(e.clientY-box.top-box.height/2,e.clientX-box.left-box.width/2);
        request();
      }
      const next=hit(e);
      if(hover!==next){hover=next;canvas.style.cursor=hover?'pointer':'grab';request()}
    }
  }
  function up(e){
    if(!drag||!e.isPrimary)return;
    const target=!drag.moved&&hit(e);
    if(drag.moved&&!media.matches)flight=coast(orientation.clone(),drag,e.timeStamp);
    drag=null;canvas.style.cursor='grab';hover=null;
    if(target)inspect(target);
    request();
  }
  function key(e){
    const delta={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.16],ArrowDown:[0,.16]}[e.key];
    if(delta){e.preventDefault();rotate(...delta)}
    if(e.key==='Home'){e.preventDefault();reset()}
  }
  const events={pointerdown:down,pointermove:move,pointerup:up,keydown:key,
    pointerleave:()=>{rimAngle=null;hover=null;request()},lostpointercapture:()=>{drag=null;canvas.style.cursor='grab'}};
  for(const [name,fn] of Object.entries(events))canvas.addEventListener(name,fn);
  function focusSelection(){
    if(drag)return;
    selectedAt=performance.now();
    const targets=[];
    for(const {bodies,radius} of data.series){
      const body=bodies.find(b=>b.id===data.id);
      if(body)targets.push({point:direction(body.longitude,body.latitude).multiplyScalar(radius),
        size:dimensions[body.id]*1.2+(body.id==='sun'?16:8)});
    }
    const to=clearView(orientation||home,targets);
    const first=!orientation;
    if(first)orientation=turn(to,-5*rad,0);
    flight=null;
    if(media.matches)orientation=to.clone();
    else if(to!==orientation)flight={from:orientation.clone(),to,start:selectedAt,duration:first?2100:510};
    request();
  }
  function inspect(id){
    if(id===data.id)focusSelection();
    else select(id);
  }
  return {reset,inspect,update(next){
    const changed=data?.id!==next.id||data.series.length!==next.series.length||data.series[0].natal!==next.series[0].natal;
    data=next;
    home=new Quaternion().setFromEuler(new Euler(27*rad,-(data.origin+38)*rad,32*rad,'ZXY'));
    if(changed)focusSelection();
    else request();
  },dispose(){
    disposed=true;observer.disconnect();cancelAnimationFrame(frame);
    for(const [name,fn] of Object.entries(events))canvas.removeEventListener(name,fn);
  }};
}
