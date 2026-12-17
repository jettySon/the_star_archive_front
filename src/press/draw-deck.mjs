const REVERSED_PROBABILITY=0.30;

// Direction belongs to the physical card, not its current position in the fan.
export function shuffleDeck(size,random=Math.random){
  const order=Array.from({length:size},(_,i)=>i);
  for(let i=size-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  return {order,reversed:order.map(()=>random()<REVERSED_PROBABILITY)};
}

export function shuffleRemaining(deck,picks,random=Math.random){
  const next=shuffleDeck(deck.order.length,random);
  for(const id of picks)if(id!==null)next.reversed[id]=deck.reversed[id];
  return next;
}

// History stores only dealt directions, in role order. Earlier editions were all upright.
export function dealtDirections(picks,deck,record){
  return picks.map((id,i)=>record ? record.reversed?.[i]===true : id!==null&&deck.reversed[id]);
}

export const directionLabel=reversed=>reversed?'역방향':'정방향';
