// Relative to the width of one card. Keep the exposed edge of each back clickable.
export function packetPosition(index,size){
  const lane=index-(size-1)/2;
  return {lane,drop:lane*lane*.0065,angle:lane*2.35};
}

// A single timeline for the press, the orbit, the ink lines and the face turns.
export function cue(i,count){
  const annual=count===13;
  const launch=i===0?460:880+(i-1)*(annual?124:192);
  const land=launch+(i===0?495:730);
  const light=annual?2810:2440;
  const flip=light+380+i*(annual?61:100);
  return {launch,land,light,flip,finish:flip+715};
}

// The bend is tangential to the radius, so the deal follows the placement order in any aspect ratio.
// Return to a level plane just before the card settles.
export function arcPoint(dx,dy,t,direction=1){
  const bend=direction*Math.sin(Math.PI*t)*.27;
  return {x:t*dx+bend*dy,y:t*dy-bend*dx};
}
