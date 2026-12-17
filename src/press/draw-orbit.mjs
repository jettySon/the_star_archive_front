// The unit is shared with the responsive dial. Only the outermost spare slot is transparent.
export function orbitPose(offset){
  const d=Math.abs(offset);
  const a=offset*(.153-.0098*d);
  return {
    x:71*Math.sin(a),y:71*(1-Math.cos(a)),
    tilt:a*180/Math.PI,turn:-Math.sign(offset)*Math.min(28,8*d),
    scale:1.13-.1*(1-Math.exp(-2*d))-.068*d,
    light:1.13-.14*(1-Math.exp(-2*d))-.105*d,
    opacity:Math.min(1,Math.max(0,6-d)),layer:Math.round(100-10*d)
  };
}

export const orbitPitch=orbitPose(1).x;

// Velocity is measured in slots/ms. Keep a continuous coordinate through 78 → 01.
export function releaseTarget(position,velocity,reduced=false){
  const coast=reduced?0:Math.max(-4,Math.min(4,velocity*185));
  return Math.round(position+coast);
}

export function glidePosition(start,end,t){
  return end+(start-end)*(1-t)**3;
}

// Every tenth half-degree mark is long. A resting card always lands on one.
export const dialStep=5;
export function dialTravel(previous,next,size=78){
  const delta=next-previous;
  return delta>size/2?delta-size:delta< -size/2?delta+size:delta;
}

// Damp the outer cards more, without letting one overtake its neighbour.
export function trailOffset(slot,velocity,reduced=false){
  if(reduced)return 0;
  return Math.min(1,Math.abs(slot)/4)*.34*Math.tanh(velocity*72);
}

// Keep the same drag pitch at the centre, with a flatter, wider arc under multi-card plates.
export function spreadPose(offset){
  const d=Math.abs(offset),x=orbitPitch*1.063*offset/(1+.063*d);
  return {
    x,y:.0026*x*x,tilt:x*.49,turn:-Math.sign(offset)*Math.min(21,6*d),
    scale:1.13-.068*(1-Math.exp(-2*d))-.042*d,
    light:1.12-.095*(1-Math.exp(-2*d))-.064*d,
    opacity:Math.min(1,Math.max(0,9-d)),layer:Math.round(100-10*d)
  };
}
