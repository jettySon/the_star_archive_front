import {Euler} from 'three/src/math/Euler.js';
import {Quaternion} from 'three/src/math/Quaternion.js';
import {Vector3} from 'three/src/math/Vector3.js';

const rad=Math.PI/180;
export function turn(from,x,y){
  return new Quaternion().setFromEuler(new Euler(y,x,0)).multiply(from).normalize();
}

// Project both observations with the same rotation. Never move a body off its orbit.
export function clearView(from,targets){
  const points=targets.map(()=>new Vector3());
  function overlap(view){
    let loss=0;
    for(const [i,{point,size}] of targets.entries()){
      const {x,y}=points[i].copy(point).applyQuaternion(view);
      loss+=Math.max(0,56+size+5-Math.hypot(x,y))**2;
      for(let j=0;j<i;j++){
        const gap=Math.hypot(x-points[j].x,y-points[j].y);
        loss+=Math.max(0,size+targets[j].size+4-gap)**2;
      }
    }
    return loss;
  }
  let best=from,score=overlap(from);
  if(!score)return best;
  // Prefer the smallest tilt, even if the projected discs cannot be fully separated.
  for(let deg=3;deg<=36;deg+=3){
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      const view=turn(from,Math.cos(a)*deg*rad,Math.sin(a)*deg*rad);
      const loss=overlap(view);
      if(!loss)return view;
      if(loss+deg*.35<score){best=view;score=loss+deg*.35}
    }
  }
  return best;
}

// Cubic ease-out travels v * duration / 3 at the given initial speed (rad/ms).
export function coast(from,drag,releaseTime){
  const {vx,vy,time}=drag;
  const speed=Math.hypot(vx,vy);
  if(releaseTime-time>70||speed<.00016)return null;
  const duration=Math.min(430,180+speed*90000);
  const distance=Math.min(14*rad,speed*duration/3);
  return {from,to:turn(from,vx*distance/speed,vy*distance/speed),start:releaseTime,duration};
}

export function observationProgress(elapsed,delayed){
  const t=(elapsed-(delayed?340:0))/580;
  return Math.min(1,Math.max(0,t));
}
