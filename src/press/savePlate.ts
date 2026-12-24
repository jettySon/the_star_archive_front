// Portrait print of the night cover. Use the same engravings, rays and orientation
// as the live cover. Personal profile information stays out of the exported file.
export async function savePlate(plate:HTMLElement,edition:string,title:string[],card:string){
  const vault=new Image();
  vault.src=window.press.originalAsset('press/night-vault.webp');
  const shore=new Image();
  shore.src=window.press.originalAsset('press/night-shore.webp');
  const face=plate.querySelector<HTMLImageElement>('.night-face')!;
  const svg=plate.querySelector<SVGSVGElement>('.night-rays')!.cloneNode(true) as SVGSVGElement;
  svg.setAttribute('width','1400');svg.setAttribute('height','1400');
  const rays=new Image();
  rays.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await Promise.all([vault.decode(),shore.decode(),face.decode(),rays.decode(),document.fonts.ready]);
  const canvas=document.createElement('canvas');
  canvas.width=1500;canvas.height=2100;
  const ctx=canvas.getContext('2d')!;
  const night='#040e18',paper='#fff2d9',gold='#efc789';
  ctx.fillStyle=night;ctx.fillRect(0,0,1500,2100);
  // Keep the animals at the edges when adapting the panorama to portrait paper.
  ctx.globalAlpha=.82;
  const w=vault.naturalWidth/2,h=vault.naturalHeight;
  const width=1120,height=width*h/w;
  ctx.drawImage(vault,0,0,w,h,-205,0,width,height);
  ctx.drawImage(vault,w,0,w,h,585,0,width,height);
  ctx.globalAlpha=1;
  function fade(y:number,end:number,down:boolean){
    const ink=ctx.createLinearGradient(0,y,0,end);
    ink.addColorStop(down?1:0,night);ink.addColorStop(down?0:1,'#040e1800');
    ctx.fillStyle=ink;ctx.fillRect(0,y,1500,end-y);
  }
  fade(740,Math.ceil(height)+2,true);
  ctx.drawImage(shore,-240,1440,1980,660);fade(1440,1650,false);
  ctx.drawImage(rays,110,-5,1280,1280);
  ctx.save();ctx.translate(750,635);
  if(face.dataset.reversed==='true')ctx.rotate(Math.PI);
  ctx.beginPath();ctx.roundRect(-282,-423,564,846,26);ctx.clip();
  ctx.filter='contrast(1.12) saturate(1.05)';
  ctx.drawImage(face,-282,-423,564,846);ctx.restore();
  ctx.textAlign='center';
  ctx.fillStyle=gold;ctx.letterSpacing='7px';ctx.font='34px Georgia,serif';
  ctx.fillText('MY STAR ARCHIVE',750,110);
  ctx.font='32px Georgia,serif';ctx.fillText(edition,750,1195);
  ctx.fillStyle=paper;ctx.letterSpacing='-6px';
  const size=Math.min(137,Math.floor(1230/Math.max(...title.map(t=>t.length))));
  ctx.font=size+'px PressKR,serif';
  title.forEach((text,i)=>ctx.fillText(text,750,1380+i*158));
  ctx.fillStyle='#d8472b';ctx.beginPath();
  ctx.arc(774+ctx.measureText(title[1]).width/2,1530,11,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=paper;ctx.font='42px PressKR,serif';ctx.letterSpacing='2px';ctx.fillText(card,750,1660);
  return canvas.toDataURL('image/png');
}
