// Upgrade the inline print with just one candidate for the current viewport.
export function coverImage(name,asset){
  const small=asset('press/fast-'+name+'.webp');
  if(!small)return {src:asset('press/'+name+'.webp')};
  const wide=asset('press/fast-'+name+'-wide.webp');
  const hand=name==='palm';
  return {
    src:small,
    srcSet:small+' '+(hand?704:272)+'w, '+wide+' '+(hand?1184:480)+'w',
    sizes:hand?'(max-aspect-ratio: 5/4) 78vw, 60vw':
      '(max-aspect-ratio: 5/4) min(28vw, 15svh), min(16.5vw, 30svh)'
  };
}
