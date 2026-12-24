import {lunarState} from './sky';
import {issueNumber} from './daily.mjs';

export type PrintFormat='4:5'|'9:16';

function vector(root:HTMLElement,key:string,width:number,height:number){
  const svg=root.querySelector(key)!.cloneNode(true) as SVGSVGElement;
  svg.setAttribute('width',String(width));
  svg.setAttribute('height',String(height));
  const image=new Image();
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
  return image;
}

// Reuse the face, dial and lettering mounted in the report. No reader data goes into the file.
export async function dailyPrint(root:HTMLElement,labels:{
  date:string;title:string;card:string;advice:string;question:string;phase:string;
  longitude:number;at:number;ink:string;color:string;
},format:PrintFormat){
  const story=format==='9:16';
  const face=root.querySelector<HTMLImageElement>('.day-face')!;
  const cloud=new Image();
  cloud.src=window.press.originalAsset('press/cloud.webp');
  const dial=vector(root,'.day-dial',1180,960);
  const mark=vector(root,'.day-mark',921,264);
  const moon=new Image();
  moon.src=window.press.asset('lunar.webp');
  await Promise.all([face.decode(),cloud.decode(),moon.decode(),dial.decode(),mark.decode(),document.fonts.ready]);
  const page=document.createElement('canvas');
  page.width=1080;page.height=story?1920:1350;
  const ctx=page.getContext('2d')!;
  const h=page.height,ink='#261c15',accent=labels.ink;
  ctx.fillStyle='#f9f1df';ctx.fillRect(0,0,1080,h);
  // Keep small lettering readable even with pale yellow or ochre inks.
  const typeInk=accent==='#d19634'||accent==='#b0772d'?'#70421d':accent;
  ctx.strokeStyle=accent;ctx.lineWidth=2;
  for(const inset of [26,34])ctx.strokeRect(inset,inset,1080-inset*2,h-inset*2);
  const top=story?180:50, end=h-(story?215:75);
  for(const y of [top+108,end-46]){
    ctx.beginPath();ctx.moveTo(70,y);ctx.lineTo(1010,y);ctx.stroke();
  }
  ctx.textAlign='center';ctx.textBaseline='middle';
  function line(text:string,x:number,y:number,font:string,color=ink,max=935){
    ctx.fillStyle=color;ctx.font=font;ctx.fillText(text,x,y,max);
  }
  function paragraph(text:string,y:number,size:number,maxLines:number,color=ink){
    let lines:string[];
    do{
      ctx.font='700 '+size+'px PressKR,serif';
      lines=[''];
      for(const token of text.split(/(?<=\s)/)){
        const i=lines.length-1;
        if(lines[i]&&ctx.measureText(lines[i]+token).width>934)lines.push(token);
        else lines[i]+=token;
      }
      if(lines.length<=maxLines||size<=14)break;
      size-=2;
    }while(true);
    lines.forEach((s,i)=>line(s.trim(),540,y+(i-(lines.length-1)/2)*size*1.32,ctx.font,color));
  }
  ctx.drawImage(mark,380,top+2,320,92);
  line(labels.date.replaceAll('-',' . '),198,top+57,'700 27px Georgia,serif',typeInk);
  line(labels.phase,891,top+57,'700 25px PressKR,serif',typeInk);
  paragraph(labels.title,top+(story?248:201),story?72:60,2);
  const reverse=face.dataset.reversed==='true';
  ctx.save();
  ctx.translate(540,story?883:615);
  const scale=story?1.56:1.20;
  ctx.scale(scale,scale);
  ctx.drawImage(dial,-295,-240,590,480);
  ctx.save();
  ctx.translate(-89,123);ctx.rotate(-Math.PI/20);
  ctx.drawImage(cloud,-224,-20,448,448*cloud.naturalHeight/cloud.naturalWidth);ctx.restore();
  ctx.save();
  ctx.shadowColor='#32190070';ctx.shadowBlur=19;ctx.shadowOffsetY=10;
  ctx.rotate((reverse?187:-7)*Math.PI/180);
  const w=374*face.naturalWidth/face.naturalHeight;
  ctx.drawImage(face,-w/2,-187,w,374);ctx.restore();
  const a=labels.longitude*Math.PI/180;
  ctx.translate(208*Math.cos(a),-208*Math.sin(a));
  ctx.beginPath();ctx.arc(0,0,25,0,Math.PI*2);
  ctx.fillStyle='#f3dfbc';ctx.fill();ctx.lineWidth=1.6;ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,21,0,Math.PI*2);ctx.clip();
  ctx.filter='sepia(55%)';ctx.drawImage(moon,-24.6,-24.6,49.2,49.2);ctx.filter='none';
  ctx.beginPath();
  const {light,angle}=lunarState(new Date(labels.at));
  const side=angle<=180?-1:1;
  for(let i=0;i<=60;i++){
    const y=i/30-1;
    ctx.lineTo(21*side*(2*light-1)*Math.sqrt(1-y*y),21*y);
  }
  ctx.lineTo(21*side,21);ctx.lineTo(21*side,-21);
  ctx.fillStyle='#251c13ed';ctx.fill();ctx.restore();
  line(labels.card,540,story?1313:939,'700 30px PressKR,serif',typeInk);
  paragraph(labels.advice,story?1434:1039,story?40:35,3);
  paragraph(labels.question,story?1578:1163,story?33:29,3,typeInk);
  line('M Y   S T A R   A R C H I V E',540,end,'bold 21px Georgia,serif');
  line('Nº '+issueNumber(labels.date),161,end,'italic 23px Georgia,serif',typeInk);
  ctx.fillStyle=accent;ctx.beginPath();ctx.arc(826,end,11,0,2*Math.PI);ctx.fill();
  line(labels.color,928,end,'700 22px PressKR,serif',typeInk,158);
  return page.toDataURL('image/png');
}
