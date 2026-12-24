export const spreadStyles=String.raw`
.sp-page{
  --gold:#e3c18c;--paper:#ffefd2;--line:#d3ac6e87;overflow:auto;color:var(--paper);background:#06141b;
  font:400 clamp(15px,min(1.26vw,2.1vh),23px)/1.55 var(--kr);letter-spacing:-.025em
}
.sp-leaf{position:relative;isolation:isolate;min-height:610px;height:100%;overflow:hidden;
  background:radial-gradient(ellipse at 50% 36%,#0c212a33,#03121855 48%,#06121977),var(--dp-atlas) center/cover}
.sp-leaf:before,.sp-leaf:after{position:absolute;content:"";inset:0;z-index:-1;pointer-events:none}
.sp-leaf:before{background:var(--dp-grain);mix-blend-mode:screen;opacity:.065}
.sp-leaf:after{inset:10px;border:1px solid #f2d7a555}
.sp-page button{color:inherit;padding:0;background:none;border:0;cursor:pointer}
.sp-page button:disabled{cursor:default;opacity:1}
.sp-page button:enabled:hover{color:#fff1c2}
.sp-mast{position:absolute;left:4%;right:4%;top:3%;height:6%;display:grid;grid-template-columns:1fr auto 1fr;align-items:center}
.sp-mast button,.sp-controls button{display:flex;align-items:center;gap:.7em;min-height:44px;justify-self:start}
.sp-mast img{width:12.4em}
.sp-mast button:last-child{justify-self:end}
.sp-mast svg,.sp-controls button:not(:first-child) svg{width:3.1em}
.sp-mast svg{rotate:180deg}
.sp-mast>div{display:flex;align-items:center;gap:1em;color:var(--gold);letter-spacing:.1em;font-size:.9em}
.sp-mast select,.sp-mast span{color:var(--paper);font:inherit;background:transparent;border:none;padding:.48em 0}
.sp-mast select{cursor:pointer}
.sp-mast option{background:#0d2029;color:var(--paper)}
.sp-page{--ease:cubic-bezier(.22,.71,.18,1)}
.sp-leaf{container-type:size}
.sp-mast{z-index:6}
/* The hand stays on the table while the picked backs gather above it. */
.sp-packet{
  --w:min(14.8cqh,9.7cqw);--pitch:min(2.85cqw,4.6cqh);
  position:absolute;left:50%;top:29.6%;width:100%;height:var(--w);translate:-50% -50%;
  z-index:3;pointer-events:none;transition:height .74s var(--ease),top .86s var(--ease)}
.sp-page[data-kind=life] .sp-packet{--pitch:min(4.25cqw,6.4cqh)}
.sp-sun{position:absolute;left:50%;top:50%;height:235%;translate:-50% -50%;color:#f6d297;
  filter:drop-shadow(0 0 9px #edb97857);transition:opacity .72s,scale 1s var(--ease)}
.sp-packet[data-empty=false] .sp-sun{opacity:.38;scale:1.14}
.sp-page[data-expanded=true] .sp-packet{top:43%;--w:min(24cqh,14cqw);--pitch:min(3.05cqw,5.8cqh)}
.sp-page[data-expanded=true][data-kind=life] .sp-packet{--pitch:min(5.1cqw,9cqh)}
.sp-page .sp-slip{
  position:absolute;width:var(--w);aspect-ratio:2/3;top:calc(50% + var(--drop)*var(--w));
  left:calc(50% + var(--lane)*var(--pitch));translate:-50% -50%;pointer-events:none;touch-action:manipulation;
  transition:left .32s var(--ease),top .35s var(--ease),width .75s var(--ease)}
.sp-page[data-expanded=true] .sp-slip{transition-duration:.77s}
/* The printed back lifts on hover, its hit area stays in the original fan. */
.sp-slip:not([data-flying=true])::before{content:"";position:absolute;inset:0;pointer-events:auto}
.sp-slip::before,.sp-slip .sp-back{rotate:var(--angle);transition:rotate .36s var(--ease)}
.sp-slip .sp-tile{filter:drop-shadow(-3px 3px 5px #030507ad);transition:translate .3s var(--ease),filter .34s}
.sp-slip:is(:hover,:focus-visible) .sp-tile{translate:0 -10%;filter:drop-shadow(0 -2px 6px #ffc87977) brightness(1.15)}
.sp-slip[data-flying=true]{z-index:8}
.sp-tag{position:absolute;top:-35%;left:50%;translate:-50% 0;white-space:nowrap;opacity:0;
  color:var(--paper);text-shadow:0 1px 5px #000;transition:opacity .18s}
.sp-slip:is(:hover,:focus-visible) .sp-tag{opacity:1}
.sp-tally{position:absolute;left:50%;top:calc(100% + var(--w)*.71);translate:-50% -50%;
  display:flex;align-items:center;gap:clamp(11px,1.28cqw,26px);transition:top .72s var(--ease)}
.sp-tally:before,.sp-tally:after{content:"";width:3.5em;height:1px;background:linear-gradient(90deg,transparent,var(--line))}
.sp-tally:after{rotate:180deg}
.sp-tally i{width:.4em;height:.4em;rotate:45deg;box-shadow:0 0 0 1px #e2bd8385;transition:background .36s}
.sp-tally i[data-next=true]{background:#e34a28;box-shadow:0 0 10px #ec6028;scale:1.24}
.sp-tally i[data-drawn=true]{background:#ffe6b3;box-shadow:0 0 7px #ffce7780}
.sp-wheel{
  position:absolute;left:50%;top:48%;width:min(74cqh,53cqw);aspect-ratio:1;translate:-50% -50%;
  container-type:inline-size;z-index:3;pointer-events:none;
  background:radial-gradient(ellipse,#0c1b20 0%,#051419a6 54%,transparent 71%)}
.sp-page[data-kind=life] .sp-wheel{aspect-ratio:3/2;width:min(101cqh,56cqw)}
.sp-dial{display:block;width:100%;height:100%;color:#efcc91;overflow:visible}
.sp-rulings{transform-box:fill-box;transform-origin:center}
.sp-thread{filter:drop-shadow(0 0 6px #fabe69)}
.sp-leaf{box-shadow:inset 0 0 0 100vmax #00091200;transition:box-shadow .52s ease}
.sp-page[data-playing=true] .sp-leaf{box-shadow:inset 0 0 0 100vmax #00091269}
.sp-page[data-playing=true] .sp-heading{opacity:.48}
.sp-page[data-playing=true] .sp-wheel{pointer-events:none}
.sp-page[data-playing=true] .sp-slot{pointer-events:none}
.sp-page[data-playing=true] .sp-tile{will-change:transform}
.sp-page .sp-cinema{grid-template-columns:1fr 1fr;justify-content:space-between}
.sp-cinema span{animation:dp-caption-in .42s backwards}
.sp-cinema button{justify-self:end}
.sp-ray{filter:drop-shadow(0 0 7px #ffd683);animation:dp-caption-in .32s backwards}
.sp-link{stroke-dasharray:1;filter:drop-shadow(0 0 7px #ffd888)}

.sp-page .sp-slot{--width:10.4%;position:absolute;left:var(--x);top:var(--y);translate:-50% -50%;width:var(--width);
  aspect-ratio:2/3;color:var(--gold);pointer-events:auto;touch-action:manipulation;overflow:visible}
.sp-page .sp-slot[data-center=true]{--width:17.2%}
.sp-page[data-kind=life] .sp-slot{--width:10.8%}
.sp-page[data-kind=life] .sp-slot[data-center=true]{--width:14.8%}
.sp-slot:enabled:before{position:absolute;content:"";inset:-.5em -.48em}
.sp-label{position:absolute;left:calc(50% + var(--lx)*1cqw);top:calc(50% + var(--ly)*1cqw);translate:-50% -50%;
  white-space:nowrap;font-size:clamp(11px,3.22cqw,21px);line-height:1.3;letter-spacing:-.03em;
  color:#ffe3b3;text-shadow:0 1px 4px #000,0 0 6px #000;background:radial-gradient(ellipse,#07161bf0 20%,#07161b88 54%,transparent 72%);padding:0 .35em}
.sp-page[data-kind=life] .sp-label{font-size:clamp(11px,2.37cqw,21px);top:calc(100% + .85em)}
.sp-page[data-kind=annual] .sp-slot[data-center=true] .sp-label{display:none}
.sp-seat,.sp-tile,.sp-hinge,.sp-face,.sp-back,.sp-flare{
  position:absolute;inset:0;display:grid;place-items:center;width:100%;height:100%;border-radius:5% / 3.5%}
.sp-seat{color:#eac791}
.sp-seat svg{width:54%}
.sp-slot[data-current=true]{z-index:2}
.sp-slot[data-current=true] .sp-label{color:var(--paper)}
.sp-slot[data-current=true] .sp-label:before{content:"";position:absolute;left:-.35em;top:38%;background:#ef502c;width:.43em;height:.43em;border-radius:50%}
.sp-slot:enabled:hover{z-index:4}
.sp-flare{opacity:0;pointer-events:none;box-shadow:0 0 0 1px #ffe2ac,0 0 2.5cqw #ffca77}
.sp-tile{perspective:80cqw;transition:scale .25s,filter .32s;filter:drop-shadow(0 .8cqw 1cqw #000a)}
.sp-hinge{transform-style:preserve-3d}
.sp-back,.sp-face{backface-visibility:hidden;box-shadow:0 0 0 1px #c69e62,0 2px 0 #614126}
.sp-back{background:#160e0b var(--dp-back) center /100% 100%}
.sp-face{transform:rotateY(180deg);object-fit:cover;background:#c9ae7c}
.sp-page[data-open=true] .sp-hinge{transform:rotateY(180deg)}
.sp-page[data-open=true] .sp-slot[data-current=false] .sp-tile{filter:brightness(.85) drop-shadow(0 4px 7px #0007)}
.sp-page .sp-slot:is([data-current=true],:enabled:hover) .sp-tile{scale:1.065;filter:drop-shadow(0 0 1.7cqw #ffce7e77)}
.sp-page[data-open=true] .sp-slot[data-current=true] .sp-face{outline:1px solid #ffe3ad;outline-offset:.5cqw}
.sp-heading,.sp-progress,.sp-synthesis{position:absolute;top:33%;translate:0 -50%;transition:opacity .42s,top .94s var(--ease),left .8s var(--ease),right .8s var(--ease),width .8s var(--ease);text-shadow:0 1px 8px #01080e}
.sp-heading{left:7%;width:20%}
.sp-heading .dp-kicker{justify-content:start;letter-spacing:.2em;font-size:.81em}
.sp-heading .dp-kicker:before{display:none}
.sp-heading .dp-title{transition:font-size .8s var(--ease);display:flex;flex-direction:column;align-items:flex-start;gap:.18em;font-size:min(4.45cqw,7.2cqh);margin:.43em 0 0;letter-spacing:0}
.sp-page[data-kind=life] .dp-title{font-size:min(3.55cqw,6.5cqh)}
.sp-progress,.sp-synthesis{right:5%;width:19%}
.sp-progress>span{display:flex;align-items:baseline;gap:.6em;font:1em var(--en);color:var(--gold);letter-spacing:.13em;font-variant-numeric:lining-nums tabular-nums}
.sp-progress>span:after{content:"";height:1px;align-self:center;width:3.5em;background:linear-gradient(90deg,var(--line),transparent)}
.sp-progress b{font:italic 1.45em var(--en);color:var(--paper)}
.sp-progress strong,.sp-synthesis strong,.sp-core strong{display:block;font-size:clamp(20px,2.08cqw,42px);letter-spacing:-.06em;margin:.48em 0 .28em;line-height:1.4;word-break:keep-all}
.sp-progress p,.sp-synthesis p{word-break:keep-all;text-wrap:pretty;font-size:.97em;line-height:1.85;color:#f5e7cb;max-width:14em}
.sp-progress strong:after{content:"";display:inline-block;width:.22em;aspect-ratio:1;border-radius:50%;background:#dc4425;margin-left:.19em}
.sp-page[data-expanded=true] :is(.sp-heading,.sp-progress,.sp-synthesis){top:47%}
.sp-page[data-expanded=true] .sp-heading{left:4%;width:16%}
.sp-page[data-expanded=true] .dp-title{font-size:min(3.75cqw,6.4cqh)}
.sp-page[data-expanded=true][data-kind=life] .dp-title{font-size:min(3cqw,5.6cqh)}
.sp-page[data-expanded=true] :is(.sp-progress,.sp-synthesis){width:16%;right:3.3%}
.sp-synthesis,.sp-core{animation:dp-caption-in .58s backwards}
.sp-core{margin-top:2em}
.sp-page[data-playing=true] .sp-core{opacity:0;animation:none}
.sp-core small,.sp-synthesis small,.sp-core span{color:var(--gold)}
.sp-core strong,.sp-synthesis strong{font-size:1.35em}
.sp-hand{position:absolute;inset:54% 0 6%;transition:visibility .65s;user-select:none}
.sp-hand .dp-a .dp-surface{--u:min(.634cqw,2.46cqh);--mid:42%;--edge:4cqw;--card:11.5;
  font-size:clamp(14px,1.27cqw,24px);background:none}
.sp-hand .dp-a .dp-surface:before,.sp-hand .dp-a .dp-surface:after{display:none}
.sp-hand .dp-a .dp-strip{width:95%}
.sp-hand .dp-strip .dp-card{opacity:var(--fade);padding:0}
.sp-hand .dp-a .dp-navigation{top:58%;left:3.5%;right:3.5%}
.sp-hand .dp-navigation button{padding:.4em;min-width:44px}
.sp-hand .dp-navigation svg{width:3.25em}
.sp-page[data-full=true] .sp-hand .dp-card{
  animation:sp-withdraw .62s calc(var(--order)*28ms) cubic-bezier(.46,0,.33,1) both}
@keyframes sp-withdraw{to{transform:translate(-50%,95%) rotate(calc(var(--side)*12deg)) scale(.76);opacity:0}}
.sp-page[data-full=true] .sp-hand .dp-navigation{opacity:0}
.sp-page[data-expanded=true] .sp-hand{visibility:hidden}
.sp-controls{position:absolute;left:4%;right:4%;bottom:3%;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;color:#f2dfbd}
.sp-controls button{letter-spacing:-.03em;min-height:44px}
.sp-controls button:first-child svg{width:1.84em;color:var(--gold)}
.sp-controls button:last-child{justify-self:end}
.sp-controls>span{font-size:.86em;color:#efdbb8;letter-spacing:.015em}
.sp-controls[inert]{visibility:hidden}
.sp-finish{animation:dp-caption-in .54s .33s backwards}
.sp-finish .constellation-action{white-space:nowrap;grid-column:2;justify-self:center!important;font-size:1.13em;gap:.6em;color:var(--paper);border-block:1px solid var(--line);padding:.6em .7em}
.sp-finish i{display:inline-block;width:.38em;aspect-ratio:1;border-radius:50%;background:#e54726;margin-left:-.25em}
.sp-finish i{position:relative;overflow:hidden}
.sp-finish i:after{content:"";position:absolute;inset:0;background:#07141b;translate:-110% 0;border-radius:50%;transition:translate .46s var(--ease)}
.sp-finish button:is(:hover,:focus-visible) i:after{translate:-35% -12%}
.sp-finish svg{transition:translate .3s}
.sp-finish button:nth-child(2):hover svg{translate:.22em}
.sp-page[data-open=true] .sp-finish .constellation-action svg{rotate:90deg;width:1.8em}
.sp-page[data-open=true] .sp-finish .constellation-action:hover svg{translate:0 .18em}
@media(max-aspect-ratio:6/5),(max-width:760px){
  .sp-page{font-size:clamp(14px,min(3.85vw,2.05vh),20px)}
  .sp-leaf{min-height:560px;background-size:cover,auto 100%}
  .sp-mast{left:5%;right:5%;top:1.7%;height:7%}
  .sp-mast img{width:min(31vw,10em)}
  .sp-mast svg{width:2em}
  .sp-mast button{gap:.45em}
  .sp-mast>div{letter-spacing:0;font-size:.93em}
  .sp-page[data-kind=annual] .sp-mast>div{font-size:0}
  .sp-mast select,.sp-mast span{font-size:clamp(13px,3.5vw,17px)}
  .sp-heading,.sp-page[data-expanded=true] .sp-heading{left:0;top:12.9%;width:100%;text-align:center}
  .sp-heading .dp-kicker,.sp-core{display:none}
  .sp-page .sp-heading .dp-title,.sp-page[data-kind=life] .sp-heading .dp-title{flex-direction:row;justify-content:center;align-items:baseline;gap:.28em;font-size:min(7.2vw,4.25cqh);margin:0}
  .sp-page .sp-packet{top:33.5%;--w:min(15.3cqh,22cqw);--pitch:min(5.25cqw,3.9cqh)}
  .sp-page[data-kind=life] .sp-packet{--pitch:min(8cqw,6.2cqh)}
  .sp-page[data-expanded=true] .sp-packet{top:40%;--w:min(21cqh,29cqw);--pitch:min(4.15cqw,3.9cqh)}
  .sp-page[data-expanded=true][data-kind=life] .sp-packet{--pitch:min(8cqw,6cqh)}
  .sp-sun{height:min(235%,55cqw)}
  .sp-tally{gap:min(3.3cqw,20px);top:calc(100% + var(--w)*.87)}
  .sp-tally:before,.sp-tally:after{width:1.9em}
  .sp-page[data-expanded=true] .sp-tally{top:calc(100% + var(--w)*.77)}
  .sp-tag{top:-38%;font-size:.9em}
  .sp-page[data-kind=life] .sp-wheel{aspect-ratio:10/9}
  .sp-page[data-kind=life] .sp-dial circle{transform-box:fill-box;transform-origin:center;scale:1 .741}
  .sp-page[data-kind=life] .sp-label{font-size:clamp(11px,3.4cqw,16px);top:calc(100% + .92em)}
  .sp-page[data-kind=life] .sp-slot{--width:11.7%}
  .sp-page[data-kind=life] .sp-slot[data-center=true]{--width:15.2%}
  .sp-page[data-expanded=true] .sp-wheel{width:min(91vw,51cqh);top:42%}
  .sp-page[data-expanded=true][data-kind=life] .sp-wheel{width:min(94vw,55cqh);top:41%}
  .sp-progress,.sp-page[data-expanded=true] :is(.sp-progress,.sp-synthesis){
    width:94%;left:3%;top:60.1%;display:flex;align-items:baseline;justify-content:center;gap:.55em;flex-wrap:wrap;text-align:center}
  .sp-progress>span{font-size:.93em;gap:.38em;letter-spacing:.04em}
  .sp-progress>span:after{display:none}
  .sp-progress b{font-size:1.3em}
  .sp-progress strong{font-size:1.17em;margin:0;order:-1}
  .sp-progress p,.sp-synthesis p{max-width:none;width:100%;font-size:.91em;line-height:1.55}
  .sp-page[data-expanded=true] :is(.sp-progress,.sp-synthesis){top:76%;width:88%;left:6%;gap:.33em}
  .sp-page[data-expanded=true][data-kind=life] :is(.sp-progress,.sp-synthesis){top:73.5%}
  .sp-synthesis strong{margin:0;font-size:1.12em}
  .sp-hand{inset:64% 0 9%}
  .sp-hand .dp-a .dp-surface{--u:min(2.38cqw,2.63cqh);--card:12.2;--mid:41%}
  .sp-hand .dp-a .dp-navigation{left:26%;right:26%;top:91%}
  .sp-hand .dp-navigation svg{width:2.7em}
  .sp-controls{bottom:2.1%;left:6%;right:6%;font-size:.94em;display:flex;justify-content:space-between}
  .sp-controls:not(.sp-cinema)>span{display:none}
  .sp-cinema span{font-size:.83em}
  .sp-finish{position:absolute;bottom:2%;display:flex;justify-content:space-between}
  .sp-finish .constellation-action{font-size:1.08em;padding:.4em;gap:.52em}
  .sp-page .sp-finish .constellation-action{position:absolute;left:50%;translate:-50% 0;bottom:90%}
  .sp-page[data-expanded=true] .sp-progress,.sp-page[data-expanded=true][data-kind=life] .sp-progress{top:73%}
  .sp-page[data-open=true] .sp-synthesis small{display:none}
}
@media(max-height:710px) and (max-aspect-ratio:6/5){
  .sp-page[data-expanded=true] .sp-leaf{min-height:560px}
  .sp-page[data-expanded=true] .sp-progress,.sp-page[data-expanded=true][data-kind=life] .sp-progress{top:70%}
  .sp-controls{bottom:1.55%}
  .sp-progress{gap:.15em}
  .sp-hand .dp-a .dp-navigation{top:90%}
  .sp-page[data-expanded=true] .sp-wheel{top:39%;width:44cqh}
  .sp-page[data-expanded=true] .sp-synthesis,.sp-page[data-expanded=true][data-kind=life] .sp-synthesis{top:71%}
  .sp-page[data-expanded=true][data-kind=life] .sp-wheel{width:min(91vw,50cqh);top:38%}
  .sp-page .sp-finish .constellation-action{bottom:95%}
}
.sp-page[data-committed=true] .sp-leaf{min-height:320px}
.sp-page .sp-finish[data-report=true]{
  display:flex;justify-content:center;bottom:max(4%,calc(14px + env(safe-area-inset-bottom)))
}
.sp-page .sp-finish[data-report=true] .constellation-action{
  position:relative;inset:auto;translate:none;min-height:52px;width:min(100%,270px);justify-content:center;
  background:linear-gradient(#fff0ce,#ecc895);color:#311e12;border:1px solid #ffedc6;
  box-shadow:inset 0 0 0 3px #fae2b9,inset 0 0 0 4px #98683991,0 4px 16px #020b11a6;
  font:700 17px/1.4 var(--kr);letter-spacing:.02em
}
.sp-page .sp-finish[data-report=true] button svg{color:inherit}
.sp-finish[data-report=true] button:enabled:hover{filter:brightness(1.07)}
.sp-finish[data-report=true] button:active{scale:.98}
.sp-finish[data-report=true] button:focus-visible{outline:2px solid #ffedc6;outline-offset:4px}
@media screen and (max-height:580px) and (min-aspect-ratio:6/5){
  .sp-page[data-committed=true] .sp-heading{display:none}
  .sp-page[data-committed=true] .sp-mast{top:2%;height:44px}
  .sp-page[data-committed=true] .sp-wheel{left:27%;top:55%;width:min(42cqw,65cqh)}
  .sp-page[data-committed=true][data-kind=life] .sp-wheel{top:59%;width:min(45cqw,68cqh)}
  .sp-page[data-committed=true][data-expanded=true] .sp-synthesis{left:52%;width:42%;top:43%;text-align:center}
  .sp-page .sp-finish[data-report=true]{left:52%;right:6%;bottom:18%}
}
@media print{
  body.sky:has(.rp){background:#fff;color:#20180e;overflow:visible}
  .sp-page[data-open=true]{position:static;overflow:visible;background:white;color:#20180e;display:block;height:auto;animation:none}
  .sp-page[data-open=true] .sp-leaf{box-shadow:none;color:#ffefd2;print-color-adjust:exact;height:270mm;min-height:0;break-after:page;container-type:size}
  .sp-leaf .sp-hand,.sp-leaf .sp-controls,.sp-leaf .sp-mast button:last-child{display:none}
  .sp-page[data-open=true] .sp-heading{top:15%;width:100%;left:0}
  .sp-page[data-open=true] .sp-heading .dp-title{flex-direction:row;align-items:baseline;justify-content:center;margin:0;font-size:9mm}
  .sp-page[data-open=true] .sp-wheel,.sp-page[data-open=true][data-kind=life] .sp-wheel{width:88%;top:51%}
  .sp-page[data-open=true][data-kind=life] .sp-wheel{aspect-ratio:3/2}
  .sp-page[data-kind=life] .sp-dial circle{scale:none}
  .sp-page[data-open=true] .sp-synthesis,.sp-page[data-open=true][data-kind=life] .sp-synthesis{top:90%;text-align:center;left:10%;width:80%}
  .sp-synthesis p{max-width:none}
  .sp-mast{font-size:11pt}
  .sp-page .sp-leaf *{animation:none!important;transition:none!important}
  .sp-heading .dp-kicker,.sp-core{display:none}
}
`;
