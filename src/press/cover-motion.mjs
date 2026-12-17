// Both rectangles are viewport positions at rest. Compensate for the native
// scroll until the card catches up to the paper, then move with the paper.
const clamp=x=>Math.min(1,Math.max(0,x));
export function smooth(x){
  const t=clamp(x);
  return t*t*(3-2*t);
}

/** @param {{x:number,y:number,width:number}} from
 * @param {{x:number,y:number,width:number}} to
 * @param {number} distance @param {number} scroll */
export function landCard(from,to,distance,scroll){
  const t=clamp(scroll/distance);
  const glide=smooth(t/.86);
  const join=smooth((t-.39)/.56);
  return {
    x:(to.x-from.x)*glide,
    y:scroll+(to.y-from.y)*smooth(t)+(distance-scroll)*join,
    scale:1+(to.width/from.width-1)*glide,
    title:1-smooth((t-.025)/.235),
    stars:1-smooth(t/.68),
    paper:smooth((t-.69)/.29)
  };
}
