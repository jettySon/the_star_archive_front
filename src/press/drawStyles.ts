// Loaded only in the draw proof. Container units also keep the miniature plates live.
export const drawStyles = String.raw`
body.draw-proof > :is(header,#app){display:none}
body.draw-proof{margin:0;background:#0a0e10}
.dp-proof{
  --kr:PressKR,AppleMyungjo,serif; --en:"Bodoni 72",Baskerville,"Times New Roman",serif;
  --sans:"Apple SD Gothic Neo","Noto Sans KR",sans-serif;
  position:fixed;inset:0;display:grid;grid-template-rows:minmax(0,1fr) auto;
  font:400 16px/1.5 var(--kr);color:#f8ebd3;font-synthesis:none
}
.dp-proof button{font:inherit;opacity:1}
.dp-proof button:focus-visible,.dp-proof a:focus-visible{outline:2px solid #e6aa5e;outline-offset:3px}
.dp-proof button:disabled{cursor:default}
.dp-switch{display:flex;align-items:stretch;justify-content:center;background:#111516;color:#bfbab1;
  border-top:1px solid #f9ecd324;min-height:50px;gap:clamp(8px,2vw,40px);font:14px var(--sans);padding:0 10px env(safe-area-inset-bottom)}
.dp-switch button{padding:0 12px;border-top:2px solid transparent;min-width:42px}
.dp-switch button[aria-pressed=true],.dp-switch button:hover{color:#fce8bb;border-color:#d4aa6d}
.dp-switch span{font:italic 16px var(--en);margin-left:10px}
.dp-sheet{background:#f0e6d5;color:#201a17;overflow:auto;padding:5vw 3vw;display:flex;flex-direction:column;justify-content:safe center}
.dp-label{letter-spacing:.22em;font:13px var(--en);color:#95381f}
.dp-caption{font:700 clamp(32px,3.6vw,90px) var(--kr);letter-spacing:-.07em;margin:1.5vw 0 3vw;display:flex;align-items:baseline}
.dp-caption i,.dp-title i,.dp-action i{display:inline-block;width:.16em;height:.16em;border-radius:50%;background:#c83b1a;margin-left:.075em}
.dp-caption span{margin-left:1.6em;font:15px var(--sans);letter-spacing:0;color:#695f51}
.dp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1.7vw}
.dp-sample{position:relative;min-width:0}
.dp-sample>div:first-child{aspect-ratio:16/10;overflow:hidden;box-shadow:0 9px 18px #301c061c}
.dp-sample>button{font:700 clamp(17px,1.45vw,35px) var(--kr);display:flex;align-items:center;width:100%;margin-top:1.35em;letter-spacing:-.05em}
.dp-sample>button:after{content:"";position:absolute;inset:0}
.dp-sample>button:hover{color:#a8391a}
.dp-sample b{font:italic 1.3em var(--en);color:#a8391a;margin-right:.56em}
.dp-sample>button svg{width:2.6em;margin-left:auto}
.dp-note{font:clamp(13px,1vw,18px)/1.6 var(--sans);margin:.6em 0;color:#655948}
@media(max-width:940px){
  .dp-sheet{padding:35px 6vw}.dp-grid{grid-template-columns:1fr;gap:26px}
  .dp-caption{display:block;margin:15px 0 27px}.dp-caption span{display:block;margin:.6em 0}
  .dp-sample>button{margin-top:15px}
}
@media(max-width:750px){.dp-switch span{display:none}.dp-switch{gap:6vw}}
.dp-stage{position:relative;container-type:size;width:100%;height:100%;overflow:clip;isolation:isolate}
.dp-surface{
  --u:min(1cqw,1.95cqh);--gold:#dfbc86;--card:10.4;--lift:3.3;
  position:absolute;inset:0;overflow:clip;isolation:isolate;user-select:none;-webkit-user-select:none;
  background-color:#041417;color:#fff0d5;font-size:calc(var(--u)*1.15)
}
.dp-surface:before,.dp-surface:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:-1}
.dp-surface:after{background:var(--dp-grain);opacity:.09;mix-blend-mode:screen}
.dp-b .dp-surface{--card:11.1;--gold:#e6b979}
.dp-b .dp-surface:before{
  background:radial-gradient(ellipse at 64% 45%,#feb76c45,transparent 45%),
    linear-gradient(90deg,#0e0807aa,#14232135 32%,#14070320 78%,#1a05064a),
    var(--dp-desk) center/100% 100%;filter:sepia(.54) saturate(1.4)
}
.dp-c .dp-surface{--card:12.35;--lift:2.2;--gold:#f2c5a6;background:#100808}
.dp-c .dp-surface:before{background:radial-gradient(ellipse 58% 58% at 50% 50%,#ff8f46,#b12d11 31%,#651509 52%,#2b0d0b 71%,transparent 94%)}
.dp-c .dp-surface:after{opacity:.15}
.dp-vault{position:absolute;inset:0;pointer-events:none}
.dp-vault svg{position:absolute;width:110%;top:51%;left:50%;transform:translate(-50%,-50%);color:#ef9561;opacity:.45}
.dp-eclipse{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);width:calc(36 * var(--u));aspect-ratio:1;
  background:#160505;box-shadow:0 0 3px #fff5cf,0 0 1.2em #ffbd6d,0 0 4em #ff4f0d;border-radius:50%;overflow:hidden}
.dp-eclipse img{width:119%;margin:-9.5%;opacity:.36;filter:sepia(1) brightness(.84);mix-blend-mode:luminosity}
.dp-mast{display:flex;position:absolute;top:4.6%;left:3.5%;right:3.5%;align-items:center;justify-content:space-between;z-index:2}
.dp-mast img{width:calc(15.5 * var(--u))}
.dp-mast a{display:flex;align-items:center;gap:.8em;color:inherit;text-decoration:none;font-weight:700;font-size:.93em;padding:.4em 0}
.dp-mast a:hover,.dp-action button:hover,.dp-count button:hover{color:#ffc479}
.dp-mast svg,.dp-count svg,.dp-action svg{width:3.2em;transition:transform .3s}
.dp-mast svg,.dp-count button:first-child svg{transform:rotate(180deg)}
.dp-copy{position:absolute;left:50%;top:8%;transform:translateX(-50%);text-align:center;z-index:1;pointer-events:none}
.dp-kicker{display:flex;align-items:center;justify-content:center;gap:1.2em;letter-spacing:.35em;color:var(--gold);font:normal .83em var(--en)}
.dp-kicker:before,.dp-kicker:after{content:"";height:1px;width:3em;background:currentColor;opacity:.7}
.dp-title{display:flex;align-items:baseline;gap:.27em;font-size:calc(4.15 * var(--u));margin-top:.38em}
.dp-title span{display:flex;align-items:baseline}
.dp-title img{display:block;height:1em;width:auto;filter:brightness(0) invert(95%) sepia(14%) saturate(385%) drop-shadow(0 .03em .06em #0008)}
.dp-title i{background:#ed4c24}
.dp-b .dp-copy{left:20%;top:25%;transform:none;text-align:left}
.dp-b .dp-kicker{justify-content:flex-start}
.dp-b .dp-kicker:before{display:none}
.dp-b .dp-title{display:grid;gap:.16em;font-size:calc(5.1 * var(--u))}
.dp-b .dp-title span{margin-left:.08em}
.dp-b .dp-title img{filter:brightness(0) invert(94%) sepia(18%) saturate(343%) drop-shadow(0 .03em .06em #0008)}
.dp-c .dp-copy{top:6%}
.dp-c .dp-title{font-size:calc(3.65 * var(--u))}
.dp-strip{position:absolute;top:54%;left:50%;height:calc(var(--u)*var(--card)*2);width:100%;
  transform:translate(-50%,-50%);touch-action:pan-y;cursor:grab;z-index:2}
.dp-b .dp-strip{left:63%;top:48%;width:57%;transform:translate(-50%,-50%) rotate(-11deg)}
.dp-c .dp-strip{top:51%}
.dp-strip:active,.dp-strip:active button{cursor:grabbing}
.dp-strip .dp-card{
  position:absolute;top:50%;left:50%;height:100%;width:auto;aspect-ratio:1/2;
  z-index:calc(var(--layer));border-radius:3%;opacity:var(--fade,1);
  transform:translate(-50%,-50%) translate(calc(var(--x)*var(--u)),calc(var(--y)*var(--u))) rotate(var(--tilt))
    perspective(calc(61*var(--u))) rotateY(var(--turn)) scale(var(--scale));
  transition:transform .48s cubic-bezier(.21,.72,.19,1),opacity .36s;
}
.dp-strip[data-drag=true] .dp-card{transition:none}
.dp-print{
  display:block;position:absolute;inset:0;border-radius:4% / 2%;pointer-events:none;
  background:#100e0f var(--dp-back) center/100% 100% no-repeat;
  box-shadow:0 0 0 .045em #cfa563,0 .09em #8f6841,0 .18em #372419,0 .55em .8em #0009,0 1.1em 1.8em #0007;
  filter:brightness(var(--brightness));transition:transform .4s cubic-bezier(.21,.72,.19,1),box-shadow .38s,filter .32s;
}
.dp-c .dp-print{box-shadow:0 0 0 .05em #cf9b59,.14em 0 #543520,0 1.6em 2em #000a;
  -webkit-box-reflect:below .7em linear-gradient(transparent 77%,#0004)}
.dp-surface[data-picked=true] .dp-card:not([aria-pressed=true]) .dp-print{filter:brightness(.56)}
.dp-surface .dp-card[aria-pressed=true]{z-index:60}
.dp-surface .dp-card[aria-pressed=true] .dp-print{
  transform:translateY(calc(-1 * var(--lift)*var(--u))) scale(1.075);
  box-shadow:0 0 0 .07em #ffe5ab,0 0 1.25em #ffc97655,0 2em 2.4em #000c;filter:brightness(1.14)
}
@media(hover:hover){
  .dp-stage:not(.dp-a) .dp-strip:not(:active) .dp-card[aria-pressed=false]:hover .dp-print{transform:translateY(-6%);filter:brightness(1.24)}
}
.dp-surface[data-open=true] .dp-strip{pointer-events:none}
.dp-surface[data-open=true] .dp-card[aria-pressed=false]{opacity:calc(.26 * var(--fade,1))}
.dp-face{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;align-items:center;background:#efddbf;color:#20130d;
  font:700 1.16em var(--kr);border:.27em double #684320;border-radius:inherit;padding:1.6em .3em;text-align:center;animation:dp-unveil .5s both}
.dp-face small{font:.52em var(--en);letter-spacing:.14em}
.dp-face img{width:36%;height:auto}
.dp-face span{display:block;line-height:1.44;letter-spacing:-.04em}
.dp-face span:before,.dp-face span:after{content:"";display:block;height:1px;width:2em;
  background:linear-gradient(90deg,transparent,#93633c,transparent);margin:.8em auto}
.dp-print:has(.dp-face){background:#e7d1ae var(--dp-grain)}
.dp-print .dp-face{background:radial-gradient(ellipse,#f2e4c9,#d4bb90);padding:1.45em .3em 1em}
.dp-a .dp-surface[data-picked=true] .dp-card[aria-pressed=true] .dp-print{pointer-events:auto}
.dp-a .dp-surface[data-open=true] .dp-card[aria-pressed=true] .dp-print{pointer-events:none;filter:none}

@keyframes dp-unveil{from{opacity:0;transform:rotateY(-90deg)}}
.dp-surface[data-mix=true] .dp-card{animation:dp-gather .58s cubic-bezier(.4,0,.3,1) both;animation-delay:calc(6ms * var(--order))}
@keyframes dp-gather{49%,55%{transform:translate(-50%,-50%) rotate(calc((var(--order) - 3)*1deg)) scale(.93)}}
.dp-tools{position:absolute;bottom:5.8%;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;z-index:4;white-space:nowrap}
.dp-count{display:flex;gap:1em;align-items:center;color:var(--gold);font:1.08em var(--en);letter-spacing:.14em}
.dp-count button{padding:.5em;display:flex;align-items:center}
.dp-count button:hover svg{translate:.25em}
.dp-count button:first-child:hover svg{translate:-.25em}
.dp-count span{text-align:center;min-width:5.4em;font-variant-numeric:tabular-nums}
.dp-count em{margin:0 .35em;font:italic .9em var(--en);opacity:.65}
.dp-help{font:.94em/1.65 var(--kr);letter-spacing:-.03em;margin-top:.3em}
.dp-action{display:flex;justify-content:center;align-items:center;position:absolute;top:50%;left:calc(50% + 17 * var(--u));transform:translateY(-50%);font-size:.98em}
.dp-action button{display:flex;align-items:center;gap:.65em;padding:.75em 0;font-weight:700}
.dp-action button>svg:first-child{width:1.65em;color:var(--gold)}
.dp-action .constellation-action{letter-spacing:-.035em;gap:.5em;border-block:1px solid #e7b470a6}
.dp-action i{width:.55em;height:.55em;background:#ef5022;position:relative;overflow:hidden}
.dp-action i:before{content:"";position:absolute;inset:0;background:#190f0d;border-radius:50%;transform:translate(-101%);transition:transform .45s}
.dp-action button:hover i:before{transform:translate(-35%)}
.dp-b .dp-tools{left:20%;bottom:25%;transform:none;align-items:flex-start}
.dp-b .dp-count{margin-left:-.48em}
.dp-b .dp-action{left:0;top:calc(100% + 1.3em);transform:none}
.dp-b .dp-help{text-shadow:0 1px 4px black}
.dp-c .dp-tools{bottom:4.1%}
.dp-c .dp-action{left:calc(50% + 32cqw)}
.dp-switch{position:relative;z-index:6}
.dp-sample>button:after{z-index:1}
.dp-b .dp-surface{--lift:5}
.dp-b .dp-action{padding-left:.3em}
.dp-b .dp-surface:before{background-size:cover,cover,104% 100%}
.dp-b .dp-mast{text-shadow:0 2px 4px #000}
@container (aspect-ratio > 1.8){
  .dp-c .dp-eclipse{width:calc(32 * var(--u))}
}
@container (aspect-ratio < 6/5){
  .dp-surface{--u:min(1.82cqw,1.35cqh);font-size:clamp(13px,calc(1.75*var(--u)),19px)}
  .dp-mast{left:6%;right:6%;top:3%}
  .dp-mast img{width:calc(21 * var(--u))}
  .dp-copy,.dp-b .dp-copy,.dp-c .dp-copy{left:50%;top:12%;transform:translateX(-50%);text-align:center}
  .dp-title,.dp-c .dp-title,.dp-b .dp-title{display:flex;font-size:calc(5.3 * var(--u));margin-top:.5em}
  .dp-b .dp-kicker{justify-content:center}
  .dp-b .dp-kicker:before{display:block}
  .dp-b .dp-surface:before{background-size:cover,cover,130% 100%}
  .dp-b .dp-surface{--lift:3}
  .dp-strip,.dp-b .dp-strip,.dp-c .dp-strip{top:51%;left:50%;width:100%}
  .dp-c .dp-surface{--card:14;--lift:1.7}
  .dp-vault svg{width:195%}
  .dp-tools,.dp-b .dp-tools,.dp-c .dp-tools{left:50%;bottom:5%;transform:translateX(-50%);align-items:center}
  .dp-b .dp-count{margin:0}
  .dp-action,.dp-b .dp-action{position:static;margin-top:.7em;transform:none}
  .dp-count button{min-height:44px}
  .dp-action button{min-height:44px}
}
@container (aspect-ratio < 3/4){
  .dp-surface{--u:min(2.28cqw,1.18cqh)}
  .dp-b .dp-surface{--card:13.3;--lift:2.9}
  .dp-c .dp-surface{--card:15.5}
  .dp-b .dp-strip{top:48%;transform:translate(-50%,-50%) rotate(-7deg)}
  .dp-c .dp-strip{top:49%}
  .dp-b .dp-surface:before{background-size:cover,cover,145% 100%;background-position:center,center,86% center}
}
@container (height < 610px) and (aspect-ratio < 6/5){
  .dp-surface{--u:1.11cqh}
  .dp-tools,.dp-b .dp-tools,.dp-c .dp-tools{bottom:3%}
  .dp-action,.dp-b .dp-action{margin-top:0}
}
/* The scale of the fan and its guide use the same 71-unit radius. */
.dp-edition{display:block;z-index:10;background:#021115}
.dp-a .dp-surface{
  --u:min(.98cqw,1.73cqh);--card:10.15;--mid:52.4%;--lift:3.15;
  --rim:calc((76 + var(--card) * 1.13)*var(--u));--gold:#e7c48e;--edge:4cqw;
  background:#021216;font-size:calc(var(--u)*1.25)
}
.dp-a .dp-surface:before{
  background:linear-gradient(180deg,#0311191a,#03131b00 53%,#03131955 75%,#020c10b3 100%),
    var(--dp-atlas) center bottom / max(100cqw,165cqh) 100% no-repeat;
  mask-image:linear-gradient(transparent 39%,#000 57%)
}
.dp-a .dp-surface:after{opacity:.06}
.dp-map{position:absolute;inset:4% 0 0;z-index:-1;pointer-events:none;
  background:var(--dp-atlas) center top/100% min(51cqw,82cqh) no-repeat;
  mask-image:linear-gradient(transparent,black 5%,black 27%,transparent 50%)}
.dp-frame{position:absolute;inset:.59em;pointer-events:none;z-index:5;border:1px solid #ebcb9259}
.dp-a .dp-mast{left:var(--edge);right:var(--edge);top:3.5%}
.dp-a .dp-mast img{display:block;width:calc(16 * var(--u))}
.dp-a .dp-mast button{display:flex;align-items:center;gap:.75em;min-height:44px;font-size:.94em}
.dp-a .dp-mast button:hover{color:var(--gold)}
.dp-a .dp-copy{top:6.1%}
.dp-a .dp-kicker{gap:1.1em;font-size:.75em;letter-spacing:.22em}
.dp-a .dp-kicker:before{background:linear-gradient(90deg,transparent,currentColor)}
.dp-a .dp-kicker:after{background:linear-gradient(-90deg,transparent,currentColor)}
.dp-a .dp-title{font-size:calc(4.42 * var(--u));gap:.34em}
.dp-a .dp-title img{filter:brightness(0) invert(92%) sepia(18%) saturate(310%) drop-shadow(0 2px 6px #0007)}
.dp-a .dp-title i{background:#de401d}
.dp-dial{position:absolute;left:50%;translate:-50%;top:calc(var(--mid) + 71*var(--u) - 1.02*var(--rim));width:calc(2 * var(--rim));
  pointer-events:none;overflow:visible;color:#e3be83;mask-image:linear-gradient(90deg,transparent 22%,#0008 34%,black 48% 52%,#0008 66%,transparent 78%)}
.dp-north{transform-origin:0 -998px;transform:scale(.74);filter:drop-shadow(0 0 5px #ffbc5580)}
.dp-a .dp-strip{top:var(--mid);width:90%}
.dp-a .dp-print:after{content:"";position:absolute;inset:0;border-radius:inherit;
  background:linear-gradient(121deg,#f9dbad17,transparent 32%,transparent 69%,#0004);
  box-shadow:inset 0 0 0 .06em #fee5bc5c;transition:opacity .42s}
.dp-a .dp-strip .dp-card:not([aria-pressed=true]) .dp-print{
  box-shadow:0 0 0 .05em #a68352,0 .085em #e0c299,0 .2em #382315,0 .24em #937244,0 .36em #18110d,
   -.16em .45em .55em #000c,0 1.2em 1.7em #000a
}
.dp-a .dp-card[aria-pressed=true]{z-index:120}
.dp-a .dp-card[aria-pressed=true] .dp-print:after{opacity:.3}
.dp-a .dp-surface[data-picked=true] .dp-dial{opacity:.42}
.dp-a .dp-surface[data-picked=true] .dp-north{opacity:0}
.dp-a .dp-dial,.dp-a .dp-north{transition:opacity .42s}
.dp-a .dp-card:focus-visible{outline:none}
.dp-a .dp-card:focus-visible .dp-print{outline:1px solid #ffe5ac;outline-offset:.27em}
.dp-a .dp-surface[data-picked=true] .dp-card[aria-pressed=false] .dp-print{filter:brightness(calc(var(--brightness) * .56))}
.dp-a .dp-surface[data-open=true] .dp-card[aria-pressed=false] .dp-print{filter:brightness(.22)}
.dp-a .dp-strip[data-drag=true] .dp-print{transition:none}
.dp-a .dp-strip .dp-card{transition:transform .5s cubic-bezier(.21,.72,.19,1),opacity .36s}
.dp-a .dp-strip[data-drag=true] .dp-card{cursor:grabbing;transition:none}
.dp-a .dp-surface[data-picked=true] .dp-strip .dp-card:not([aria-pressed=true]) .dp-print{transform:translateY(2%) scale(.97)}
@media(hover:hover) and (prefers-reduced-motion:no-preference){
  .dp-a .dp-surface[data-picked=false][data-mix=false][data-drag=false] .dp-card:hover .dp-print{transform:perspective(45em) translateY(-6%) rotateX(var(--pitch,0deg)) rotateY(var(--yaw,0deg));filter:brightness(1.16);transition:transform .18s ease-out,filter .24s}
  .dp-a .dp-surface[data-picked=false][data-drag=false] .dp-card:hover .dp-print:after{background:radial-gradient(ellipse at var(--shine,50%) 20%,#ffe5b32b,transparent 62%)}
  .dp-a .dp-surface[data-picked=false][data-mix=false][data-drag=false] .dp-card:has(+ .dp-card:hover) .dp-print{transform:translateX(-7%) rotate(-1.6deg)}
  .dp-a .dp-surface[data-picked=false][data-mix=false][data-drag=false] .dp-card:hover + .dp-card .dp-print{transform:translateX(7%) rotate(1.6deg)}
  .dp-a .dp-surface[data-picked=true] .dp-strip .dp-card[aria-pressed=false]:hover .dp-print{filter:brightness(.8)}
}
.dp-a .dp-navigation{
  position:absolute;left:calc(var(--edge) - 1em);right:calc(var(--edge) - 1em);top:calc(var(--mid) + 6 * var(--u));translate:0 -50%;
  display:flex;justify-content:space-between;z-index:3;pointer-events:none;color:var(--gold)
}
.dp-navigation button{pointer-events:auto;padding:1em;line-height:0;transition:color .3s;min-height:44px}
.dp-navigation svg{width:3.45em;filter:drop-shadow(0 1px 3px #000);transition:translate .32s}
.dp-navigation button:first-child svg{rotate:180deg}
.dp-navigation button:hover{color:#fff3d7}
.dp-navigation button:hover svg{translate:.32em}
.dp-navigation button:first-child:hover svg{translate:-.32em}
.dp-a .dp-tools{display:grid;grid-template-columns:1fr auto 1fr;grid-template-rows:auto auto;
  left:var(--edge);right:var(--edge);bottom:4.7%;transform:none;align-items:center;text-align:center;
  font-family:"Noto Serif KR","Source Han Serif K",AppleMyungjo,PressKR,serif;font-weight:500}
.dp-a .dp-count{grid-column:2;grid-row:1;font-size:1.02em;justify-content:center;letter-spacing:.14em}
.dp-a .dp-count em{opacity:.65;margin:0 .5em}
.dp-a .dp-count span{font-variant-numeric:lining-nums tabular-nums}
.dp-a .dp-help{grid-column:2;grid-row:2;line-height:1.55;font-size:.91em;color:#f7e9d1;margin-top:.42em;letter-spacing:-.035em}
.dp-a .dp-shuffle{grid-column:1;grid-row:1/3;display:flex;gap:.65em;align-items:center;min-height:44px;
  justify-self:start;font-size:.95em;letter-spacing:-.03em;transition:color .25s}
.dp-a .dp-shuffle svg{width:1.85em;color:var(--gold);transition:rotate .3s}
.dp-a .dp-shuffle:hover svg{rotate:-9deg}
.dp-a .dp-shuffle:hover{color:#ffd792}
.dp-a .dp-tools button:disabled,.dp-navigation button:disabled{opacity:.28;pointer-events:none}
.dp-a .dp-action{grid-column:3;grid-row:1/3;position:static;transform:none;font-size:1.14em;margin:0;justify-self:end;min-height:3.1em}
.dp-a .dp-action .constellation-action{color:#fff2d3;gap:.52em;padding:.82em .3em .82em .6em;
  font-weight:500;border-color:transparent;min-height:44px}
.dp-a .dp-action .constellation-action i{margin-left:-.24em;width:.44em;height:.44em}
.dp-a .dp-action .constellation-action svg{width:3.35em;margin-left:.5em}
.dp-a .dp-action button:hover{color:var(--gold)}
.dp-a .dp-action button:hover svg{transform:translateX(.27em)}
.dp-a .dp-action button:focus-visible{outline:1px solid #e1bc85}

.dp-a .dp-surface[data-deal=true] .dp-card{animation:dp-deal .79s cubic-bezier(.18,.76,.18,1) both;
  animation-delay:calc(var(--order)*29ms)}
@keyframes dp-deal{
  from{transform:translate(-50%,-34%) rotate(calc(var(--slot)*.55deg)) scale(.84);opacity:0}
  21%{opacity:1}
}
.dp-a .dp-surface[data-mix=true] .dp-card{
  animation:dp-riffle 1.17s cubic-bezier(.25,.73,.27,1) both;
  animation-delay:calc(var(--beat) * 15ms)
}
@keyframes dp-riffle{
  23%{transform:translate(calc(-50% + var(--pile)*62%),-50%) rotate(calc(var(--pile)*10deg)) scale(.91)}
  42%{transform:translate(calc(-50% + var(--pile)*51%),-56%) rotate(calc(var(--pile)*-8deg)) scale(.9)}
  58%{transform:translate(calc(-50% + var(--pile)*18%),-45%) rotate(calc(var(--pile)*3deg)) scale(.94)}
  71%{transform:translate(-50%,-49%) rotate(calc(var(--slot)*.39deg)) scale(.93)}
}
@container (aspect-ratio < 1.52){
  .dp-a .dp-surface{--u:min(1.13cqw,1.52cqh)}
  .dp-a .dp-navigation{top:calc(var(--mid) - 7 * var(--u))}
  .dp-map{inset:6% 0 0}
}
@container (aspect-ratio < 1.2){
  .dp-a .dp-surface{--u:min(2.28cqw,1.28cqh);--card:13.45;--mid:51%;--edge:6cqw;font-size:clamp(14px,calc(var(--u)*1.72),19px)}
  .dp-a .dp-mast{top:3%}
  .dp-a .dp-mast img{width:calc(20 * var(--u))}
  .dp-a .dp-copy{top:11%}
  .dp-a .dp-title{font-size:min(8.2cqw,calc(5.2 * var(--u)))}
  .dp-a .dp-map{inset:9% 0 0;background-size:100% auto;mask-image:linear-gradient(transparent,#000 8%,#000 16%,transparent 40cqw)}
  .dp-a .dp-surface:before{background-size:cover,148cqh 86%;mask-image:linear-gradient(transparent 51%,black 74%)}
  .dp-a .dp-surface{background:#04141c}
  .dp-a .dp-navigation{top:77%;left:14%;right:14%}
  .dp-a .dp-tools{bottom:5%;grid-template-columns:1fr 1fr;grid-template-rows:auto auto;row-gap:1.2em}
  .dp-a .dp-count{position:absolute;left:50%;top:auto;bottom:18cqh;translate:-50% 50%;grid-area:auto}
  .dp-a .dp-help{grid-column:1/3;grid-row:1}
  .dp-a .dp-shuffle{grid-column:1;grid-row:2}
  .dp-a .dp-action{grid-column:2;grid-row:2;font-size:1em}
  .dp-a .dp-action .constellation-action{padding:.72em .25em;gap:.49em}
  .dp-a .dp-action .constellation-action svg{width:2.1em;margin-left:.12em}
}
@container (aspect-ratio < .75){
  .dp-a .dp-surface{--card:14.4;--u:min(2.28cqw,1.15cqh)}
  .dp-a .dp-map{inset:19% 0 0;background-size:108% auto;mask-image:linear-gradient(transparent,black 5cqw,black 18cqw,transparent 35cqw)}
  .dp-a .dp-tools{row-gap:2.4em}
  .dp-a .dp-copy{top:11.8%}
  .dp-a .dp-kicker{font-size:.73em}
  .dp-a .dp-title{margin-top:.34em;font-size:calc(var(--u)*4.95)}
  .dp-a .dp-surface:before{background-size:cover,120cqh 77%}
  .dp-a .dp-navigation{top:75%}
  .dp-a .dp-count{bottom:20cqh}
}
@container (height < 700px) and (aspect-ratio < 1.2){
  .dp-a .dp-tools{row-gap:.96em;bottom:4%}
  .dp-a .dp-count{bottom:21cqh}
  .dp-a .dp-navigation{top:75%}
  .dp-a .dp-surface{--card:13.15;--mid:50%}
  .dp-a .dp-copy{top:11%}
}
@container (height < 610px) and (aspect-ratio >= 1.2){
  .dp-edition .dp-surface{font-size:clamp(12px,2.5cqh,15px)}
  .dp-edition .dp-mast{top:1.5%}
  .dp-edition .dp-mast img{width:min(20cqw,150px)}
  .dp-edition .dp-title{margin-top:.18em}
  .dp-edition .dp-copy{top:4.5%}
  .dp-edition .dp-tools{bottom:3.5%}
  .dp-edition .dp-action .constellation-action{padding:.5em .3em}
  .dp-edition .dp-frame{inset:5px}
}
/* The dial follows the same unwrapped position as the stack. */
.dp-graduations{transform-origin:0 0;transform:rotate(var(--degrees));transition:transform .5s cubic-bezier(.21,.72,.19,1)}
.dp-a :is([data-drag=true],[data-mix=true]) .dp-graduations{transition:none}
.dp-glint{position:absolute;top:calc(var(--mid) + 71*var(--u) - .998*var(--rim));left:50%;width:3.5em;height:.25em;
  pointer-events:none;opacity:0;translate:-50% -50%;background:radial-gradient(ellipse,#fff3cd,transparent 70%);animation:dp-spark .54s ease-out}
@keyframes dp-spark{0%,100%{opacity:0;scale:.2}34%{opacity:1;scale:1;filter:drop-shadow(0 0 .35em #ffe8a0)}}
.dp-a .dp-surface[data-picked=true] .dp-glint{display:none}
.dp-a .dp-surface[data-drag=false] .dp-card[aria-pressed=true]{transition-duration:.62s;transition-delay:.08s}
.dp-a [data-open=false] .dp-card[aria-pressed=true] .dp-print{
  animation:dp-extract .73s cubic-bezier(.22,.66,.17,1) both}
@keyframes dp-extract{
  0%{transform:perspective(50em) translateY(-4%) rotateX(0) scale(1);filter:brightness(1)}
  31%{transform:perspective(50em) translateY(-17%) rotateX(11deg) scale(1.01)}
  70%{transform:perspective(50em) translateY(calc(-1.08 * var(--lift)*var(--u))) rotateX(-4deg) scale(1.095)}
  100%{transform:perspective(50em) translateY(calc(-1 * var(--lift)*var(--u))) rotateX(0) scale(1.075)}
}
.dp-a .dp-action .constellation-action{position:relative;border-color:transparent;animation:dp-caption-in .44s .16s backwards}
.dp-a .dp-action .constellation-action:before,.dp-a .dp-action .constellation-action:after{
  position:absolute;content:"";left:0;right:0;height:1px;top:0;background:var(--gold);transform-origin:left;
  animation:dp-rule .63s .09s cubic-bezier(.19,.6,.22,1) backwards}
.dp-a .dp-action .constellation-action:after{top:auto;bottom:0;transform-origin:right}
@keyframes dp-rule{from{scale:0 1}}
@keyframes dp-caption-in{from{opacity:0;translate:0 .5em}}
.dp-a .dp-help:empty{margin:0}
.dp-a .dp-tools:has(.dp-help:empty) .dp-count{grid-row:1/3}
.dp-a .dp-surface[data-open=true] .dp-strip{visibility:hidden;transition:visibility 0s 1.08s}
.dp-a .dp-surface[data-open=true] .dp-card[aria-pressed=true]{visibility:hidden}
.dp-a .dp-surface[data-open=true] .dp-strip .dp-card[aria-pressed=false]{
  transform:translate(-50%,-50%) translate(calc((var(--x) + var(--side)*16)*var(--u)),calc((var(--y) + 18)*var(--u)))
    rotate(calc(var(--tilt) + var(--side)*23deg)) scale(.68);
  opacity:0;transition:transform .86s cubic-bezier(.45,0,.23,1),opacity .55s ease-in;
  transition-delay:calc(var(--order)*35ms)}
.dp-a .dp-surface[data-open=true] :is(.dp-navigation,.dp-tools,.dp-copy,.dp-dial){
  transition:opacity .42s,visibility .42s;visibility:hidden;opacity:0;pointer-events:none}
.dp-a .dp-map,.dp-a .dp-copy,.dp-a .dp-tools,.dp-a .dp-navigation{transition:opacity .5s}
.dp-a .dp-surface[data-open=true] .dp-map{opacity:.52;transition:opacity 1.3s}
.dp-a .dp-surface[data-open=true] .dp-mast{z-index:6}
.dp-reveal{
  --height:min(60cqh,33cqw);--axis:48%;--orbit-size:min(42cqw,calc(var(--height)*1.46));
  position:absolute;inset:0;z-index:4;pointer-events:none;
  background:radial-gradient(ellipse 47% 63% at 50% var(--axis),#e0ae7333 0%,#02101400 72%);
  font-family:var(--kr)
}
.dp-turn,.dp-orb{
  position:absolute;left:50%;top:var(--axis);translate:-50% -50%;
  height:var(--height);aspect-ratio:2/3;perspective:calc(var(--height)*2.7)}
.dp-orb{height:var(--orbit-size);aspect-ratio:1;animation:dp-rose-in 1.68s .27s cubic-bezier(.19,.72,.24,1) backwards}
.dp-rose{display:block;height:100%;color:#d6b67b;opacity:.68;filter:drop-shadow(0 0 5px #ecc97b25)}
@keyframes dp-rose-in{from{opacity:0;transform:scale(.68) rotate(-43deg)}}
.dp-hinge{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateY(180deg);
  animation:dp-turn-over 1.18s .55s cubic-bezier(.53,.02,.18,1) backwards}
@keyframes dp-turn-over{
  0%{transform:rotateY(0) rotateX(0)}
  19%{transform:rotateY(-10deg) rotateX(4deg)}
  78%{transform:rotateY(184deg) rotateX(-3deg)}
  100%{transform:rotateY(180deg) rotateX(0)}
}
.dp-verso,.dp-recto{
  position:absolute;inset:0;backface-visibility:hidden;border-radius:4.5% / 3%;overflow:hidden;
  box-shadow:0 0 0 1px #dbbc87,0 2px #947045,0 4px #352219,0 1.4em 2.5em #000b,0 0 2em #ffd68a2b}
.dp-verso{inset:0 12.5%;background:#100e0f var(--dp-back) center/100% 100%;transform:translateZ(1px)}
.dp-recto{display:grid;place-items:center;transform:rotateY(180deg) translateZ(1px);background:#e6c896;color:#211810}
.dp-proof img[data-reversed=true]{rotate:180deg}
.dp-recto img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.dp-recto:after{
  content:"";position:absolute;inset:0;
  background:linear-gradient(108deg,transparent 36%,#ffedc560 51%,transparent 66%) 0/350% 100%;
  opacity:0;animation:dp-reflect .86s 1s ease-out}
@keyframes dp-reflect{0%{background-position:100%;opacity:0}35%{opacity:.72}100%{background-position:0%;opacity:0}}
.dp-reveal-name,.dp-reveal-text{
  position:absolute;top:var(--axis);translate:0 -50%;text-shadow:0 2px 10px #031318;
  animation:dp-caption-in .68s 1.49s cubic-bezier(.17,.72,.29,1) backwards}
.dp-reveal-name{left:5%;width:23%;outline:0}
.dp-reveal-name small{display:block;font:.89em var(--en);text-transform:uppercase;color:var(--gold);letter-spacing:.15em}
.dp-reveal-name strong{display:block;font:700 min(4.4cqw,calc(23cqw / var(--letters)))/1.3 var(--kr);
  letter-spacing:-.075em;margin:.36em 0 .32em;white-space:nowrap}
.dp-reveal-name i{display:inline-block;width:.16em;aspect-ratio:1;border-radius:50%;background:#de401d;margin-left:.13em}
.dp-reveal-name span{color:#f0d7b4;font-size:1.12em;letter-spacing:-.035em}
.dp-reveal-text{right:5%;width:23%;animation-delay:1.81s}
.dp-reveal-text>div{display:flex;align-items:baseline;justify-content:space-between;gap:.56em;padding-bottom:.72em;border-bottom:1px solid #d2aa6a80}
.dp-reveal-text span{white-space:nowrap;color:var(--gold);font-size:.84em}
.dp-reveal-text b{word-break:keep-all;text-align:right;text-wrap:balance;font-size:1.13em;letter-spacing:-.04em}
.dp-reveal-text p{font-size:1.05em;letter-spacing:-.035em;line-height:1.9;text-wrap:pretty;margin:1em 0 0}
.dp-reveal .dp-return{position:absolute;bottom:4.7%;left:var(--edge);display:flex;align-items:center;color:var(--gold);
  min-height:44px;gap:.8em;pointer-events:auto;animation:dp-caption-in .6s 1.84s backwards,dp-wait 1.84s}
@keyframes dp-wait{from,to{visibility:hidden}}
.dp-reveal .dp-return.constellation-action{left:auto;right:var(--edge);gap:.7em}
.dp-return.constellation-action svg{rotate:none}
.dp-return svg{width:3.3em;rotate:180deg}
.dp-return:hover{color:#fff3d5}
@container (aspect-ratio < 1.2){
  .dp-reveal{--height:min(39cqh,66cqw);--axis:33%;--orbit-size:min(96cqw,48cqh)}
  .dp-reveal-name,.dp-reveal-text{width:82%;left:9%;right:auto;text-align:center;translate:none}
  .dp-reveal-name{top:58%}
  .dp-reveal-name strong{font-size:clamp(24px,4.2cqh,48px);line-height:1.1;margin:.22em 0}
  .dp-reveal-name small{font-size:.77em}
  .dp-reveal-name span{font-size:.95em}
  .dp-reveal-text{top:72%;font-size:min(1em,2.05cqh)}
  .dp-reveal-text>div{justify-content:center;gap:1em;border:0;padding:0}
  .dp-reveal-text p{line-height:1.64;text-wrap:balance;margin:.55em 0 0}
  .dp-reveal .dp-return{bottom:2.3%;font-size:.9em}
}
@container (height < 705px) and (aspect-ratio < 1.2){
  .dp-reveal{--height:34cqh;--axis:30%;--orbit-size:40cqh}
  .dp-reveal-name{top:51%}
  .dp-reveal-name small{font-size:11px}
  .dp-reveal-text{top:67%;width:88%;left:6%;font-size:13px}
  .dp-reveal-text p{margin-top:.28em;line-height:1.5}
  .dp-reveal .dp-return{bottom:1.7%}
}
@container (aspect-ratio >= 1.2) and (width < 920px){
  .dp-reveal-text>div{display:grid;gap:.25em}
  .dp-reveal-text b{text-align:left}
  .dp-reveal-text p{margin-top:.65em;line-height:1.65}
}

@media(prefers-reduced-motion:reduce){
  .dp-proof *,.dp-proof *:before,.dp-proof *:after{transition:none!important;animation:none!important}
}
`;
