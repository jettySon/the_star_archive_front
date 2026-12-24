export const dailyStyles=String.raw`
body.result>header{display:none}
body.result{background:#f6eddc}
.day-paper{
  --rust:#9d321d;--line:#6c503954;--ink:#261c15;--wide:min(91%,1330px);
  isolation:isolate;outline:none;padding-top:1px;color:var(--ink);
  background:radial-gradient(ellipse at 54% 15%,#fff9eb88,transparent 73%),#f6eddb;
  font:400 clamp(16px,1.22vw,18px)/1.9 var(--ko);letter-spacing:-.032em;word-break:keep-all;overflow-wrap:anywhere;font-synthesis:none
}
.day-paper:before{content:"";position:absolute;inset:0;pointer-events:none;z-index:-1;background:var(--grain);opacity:.17;mix-blend-mode:multiply}
.day-paper :is(h1,h2,h3,figure,p){margin:0;text-wrap:pretty}
.day-paper :is(h1,h2,h3){font-weight:700;line-height:1.25;letter-spacing:-.068em;color:inherit;text-wrap:balance}
.day-paper button{min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:12px;transition:color .25s,opacity .25s}
.day-paper button:hover{color:var(--rust);opacity:1}
.day-paper button:disabled{opacity:.6;cursor:wait}
.day-paper button svg{width:42px}
.day-paper :is(.day-head,.day-date,.day-fields,.day-end){width:var(--wide);margin-inline:auto}
.day-head,.day-date{display:grid;grid-template-columns:1fr auto 1fr;align-items:center}
.day-head{padding:clamp(10px,1.6vh,24px) 0;border-bottom:3px double}
.day-head>button{width:clamp(182px,17vw,244px)}
.day-head img{display:block;width:100%}
.day-head h1{width:clamp(184px,16vw,265px);line-height:0}
.day-mark{display:block;width:100%}
.day-issue{font:italic 14px Georgia,serif;letter-spacing:.05em;color:#775432;border-right:1px solid var(--line);padding-right:15px;margin-right:6px}
.day-head>div button:first-child svg{display:none}
.day-head>div{display:flex;gap:2.3vw;align-items:center;justify-self:end;font-size:15px}
.day-date{border-bottom:1px solid var(--line);padding:9px 0;font:700 14px/1.6 Georgia,var(--ko);letter-spacing:.035em}
.day-date>span:first-of-type{display:flex;align-items:center;gap:17px;letter-spacing:.22em;color:var(--rust)}
.day-date>span:first-of-type:before,.day-date>span:first-of-type:after{content:"";background:currentColor;width:7px;height:7px;transform:rotate(45deg)}
.day-date>span:last-child{justify-self:end;display:flex;align-items:center;gap:9px}
.day-moon{display:inline-block;border-radius:50%;background:#251c13 var(--luna) center/117%;width:1.55em;aspect-ratio:1;position:relative;overflow:hidden;filter:sepia(.55)}
.day-moon:after{content:"";position:absolute;inset:0;clip-path:var(--shadow);transform:scaleX(-1);background:#251c13ea}
.day-hero{max-width:1330px;width:91%;margin:0 auto;display:grid;grid-template-columns:49% 45%;gap:4%;align-items:center;padding:clamp(23px,3.8vh,64px) 0}
.day-plate{text-align:center}
.day-stage{width:min(100%,max(424px,61vh));aspect-ratio:590/480;margin:auto;display:grid;place-items:center;position:relative;padding:0;isolation:isolate}
.day-stage>*{position:absolute}
.day-dial{width:100%;height:100%;overflow:visible}
.day-cloud{width:76%;bottom:20%;left:-3%;mix-blend-mode:multiply;transform:rotate(-9deg)}
.day-face{height:78%;width:auto;border-radius:4%;transform:rotate(-7deg);box-shadow:0 1px 2px #3b2013b3,4px 9px 14px -6px #3317069e,11px 14px 30px -7px #462a134a}
.day-face[data-reversed=true]{transform:rotate(187deg)}
.day-marker{width:8.1%;aspect-ratio:1;translate:-50% -50%;background:#f6e6c2;border:1px solid #603918;border-radius:50%;display:grid;place-items:center;box-shadow:0 0 0 2px #f7edda,0 0 0 3px #754829,1px 3px 5px #42200e88}
.day-marker .day-moon{width:88%;outline:1px solid #845321}
.day-plate figcaption{display:flex;justify-content:center;align-items:center;gap:16px;line-height:1.4;margin-top:9px;font-size:14px;font-weight:700;letter-spacing:.025em}
.day-plate figcaption i{font:italic 21px/1.15 Georgia,serif;letter-spacing:-.025em}
.day-plate figcaption span{display:inline-flex;align-items:center;gap:16px}
.day-plate figcaption span:before{content:"";width:28px;height:1px;background:#956638}
.day-label,.day-advice h3{color:var(--rust);font:700 clamp(14px,1.15vw,18px)/1.5 var(--ko);letter-spacing:.065em}
.day-label{display:flex;align-items:center;gap:14px}
.day-label em{font:700 .82em var(--ko);border:1px solid #9d321d91;padding:2px 4px;margin-right:9px;vertical-align:1px}
.day-label i{display:block;flex:none;width:44px;height:1px;background:currentColor}
.day-lead h2{font-size:clamp(42px,4.65vw,68px);margin:.36em 0 .39em;line-height:1.22;letter-spacing:-.081em;-webkit-text-stroke:.012em}
.day-lead h2[data-long=true]{font-size:clamp(37px,3.65vw,58px)}
.day-lead h2 span{display:inline-block;max-width:100%}
.day-lead h2 i{display:inline-block;background:#b73012 var(--grain);background-blend-mode:soft-light;width:.16em;height:.16em;border-radius:50%;margin:0 0 .05em .07em}
.day-lead>p{font-size:clamp(17px,1.41vw,22px);line-height:1.83;letter-spacing:-.036em}
.day-unavailable .day-hero{min-height:calc(90svh - 134px)}
.day-unavailable .press-wait[role=status]{border-block:1px solid var(--line);padding-block:clamp(34px,7vh,80px)}
@media(max-width:700px){
 .day-unavailable .day-hero{min-height:0}
 .day-unavailable .press-wait[role=status]{min-height:0;padding:25px 4px}
}
.day-charms{border-top:1px solid var(--line);margin-top:clamp(20px,3.8vh,42px);padding-top:1.2em;display:grid;grid-template-columns:28% 33% 39%;font-size:clamp(16px,1.28vw,20px);line-height:1.5;font-weight:700}
.day-charms>div+div{border-left:1px solid var(--line);padding-left:2vw}
.day-charms small{display:block;font-size:13px;letter-spacing:.04em;color:#72543d;margin-bottom:.38em}
.day-charms i{display:inline-block;width:.83em;height:.83em;border-radius:50%;margin-right:.45em;box-shadow:0 0 0 2px #f6eddb,0 0 0 3px #82644580}
.day-fields{border-top:3px double;padding:clamp(18px,2.1vw,33px) 0 22px;position:relative}
.day-fields:before{content:"";position:absolute;background:var(--ink);width:10px;height:10px;top:-6px;left:50%;transform:translateX(-50%) rotate(45deg);box-shadow:0 0 0 4px #f6eddb}
.day-columns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
.day-columns section{padding-inline:clamp(21px,2.65vw,44px)}
.day-columns section+section{border-left:1px solid var(--line)}
.day-columns h3{font-size:clamp(21px,1.75vw,28px);margin:.58em auto .68em;text-align:center}
.day-meter{width:min(88%,clamp(194px,17.6vw,260px));margin:auto;position:relative;isolation:isolate}
.day-meter>svg:first-child{width:100%;display:block;overflow:visible}
.day-meter>:last-child{position:absolute;top:32%;left:50%;transform:translateX(-50%);width:15.3%;filter:sepia(.24) contrast(1.12);mix-blend-mode:multiply}
.day-meter .day-saturn{width:28%}
.day-meter .day-venus{width:17.4%;top:30%}
/* The pointer rotates about the SVG user origin (0, 0), at the centre of the arc. */
.day-pointer{transform-origin:0 0}
.day-columns section:nth-child(2){--lag:.13s}
.day-columns section:nth-child(3){--lag:.26s}
.day-fields table{border-collapse:collapse;width:100%;margin:1.3em 0;text-align:left;font-variant-numeric:tabular-nums}
.day-fields :is(td,th){padding:.4em 0;border-block:1px solid var(--line)}
.day-fields :is(td,th):not(:first-child){text-align:right}
.day-fields td:last-child{color:var(--rust);font-weight:bold}
.day-paper details{font-size:14px;line-height:1.85;margin:18px auto 0;color:#654736}
.day-paper summary{display:flex;align-items:center;gap:10px;width:fit-content;min-height:44px;cursor:pointer;font-weight:700;list-style:none}
.day-paper summary::-webkit-details-marker{display:none}
.day-paper summary:after{content:"+";font:20px/1 Georgia,serif}
.day-paper details[open] summary:after{content:"−"}
.day-paper details p+p{margin-top:.55em}
.day-fields details{max-width:720px;margin-top:28px}
.day-fields summary,.day-advice summary{margin:auto}
.day-sky{position:relative;isolation:isolate;overflow:hidden;color:#fbefda;background:#08171c;display:grid;align-items:center;min-height:min(47vw,850px);padding:clamp(110px,11vw,230px) 0 clamp(90px,9vw,200px)}
.day-sky:before{content:"";position:absolute;inset:-4% 0;z-index:-1;background:linear-gradient(90deg,#0011220a 18%,#08141bd9 56%,#061418cc),var(--night) center 63%/cover}
.day-sky:after{content:"";position:absolute;inset:auto 0 0;height:8px;border-top:1px solid #d6b77b;border-bottom:3px double #d6b77b;background:#08171c}
.day-ridge{position:absolute;top:-1px;left:0;width:100%;height:clamp(78px,9vw,205px);z-index:-1}
.day-night-moon{position:absolute;top:50%;left:26%;width:min(30%,470px);transform:translate(-50%,-50%);color:#ddbd80;display:grid;place-items:center}
.day-night-moon svg{display:block;width:100%;opacity:.82}
.day-night-moon .day-moon{position:absolute;width:61%;box-shadow:0 0 37px #f9ce842b,inset 0 0 5px #ffefc9;filter:sepia(.48) brightness(1.14)}
.day-night-moon .day-moon:after{background:#111a21eb}
.day-night-moon span{position:absolute;top:105%;font:500 13px Georgia,serif;letter-spacing:.18em}
.day-night-copy{width:min(42%,595px);margin-left:50%}
.day-sky small{font:600 12px Georgia,serif;letter-spacing:.22em;color:#e6be88}
.day-sky h3{font-size:clamp(34px,3.25vw,54px);margin:.35em 0 .6em}
.day-sky p+p{margin-top:.6em}
.day-sky details{color:#edd1a4}
.day-sky table{width:100%;border-collapse:collapse;text-align:left;margin:14px 0;color:#fff1d5;font-size:15px}
.day-sky thead{font-size:13px;color:#eac991}
.day-sky :is(td,th){padding:5px 0;border-block:1px solid #eac9914a}
.day-sky details p{padding-top:8px}
.day-advice{text-align:center;max-width:770px;width:88%;margin:clamp(50px,6vw,90px) auto}
.day-advice img{width:108px;mix-blend-mode:multiply}
.day-advice h3{margin:12px 0 17px}
.day-advice>p{font-size:clamp(24px,2.35vw,38px);letter-spacing:-.06em;line-height:1.62;text-wrap:balance;font-weight:700}
.day-end{display:flex;flex-direction:column-reverse;gap:24px;align-items:center;padding:10px 0 38px}.day-end .report-actions{width:100%}
.day-end span{font-size:14px;text-align:center;color:#68492f}
.day-export a{background:var(--rust);color:#fff4dc;padding:13px 24px;border:1px solid;outline:1px solid var(--rust)}
.day-export{background:#f9f1df;color:var(--ink);padding:0 14px;border:1px solid;box-sizing:border-box;width:min(94vw,clamp(355px,54.4svh + 30px,662px));max-height:96svh}
.day-export::backdrop{background:#110f0cba}
.day-export img{display:block;max-width:100%;max-height:min(68svh,790px,max(160px,96svh - 154px));height:auto;width:auto;object-fit:contain;margin:auto}
.day-export>div,.day-export a{display:flex;justify-content:space-between;align-items:center;padding:10px 4px}
.day-export a{text-decoration:none;font-size:16px;font-weight:700;gap:15px;padding:10px 18px}
.day-export a svg{width:32px}
.day-export .day-formats{gap:8px;padding:12px 52px 11px 0}
.day-export .day-download{justify-content:center;padding:14px 0}
.day-export .day-formats button{padding:0;font-size:clamp(12px,3.4vw,14px);white-space:nowrap}
.day-formats button{flex:1;font-size:14px;border-bottom:1px solid var(--line)}
.day-formats button[aria-pressed=true]{color:var(--rust);border-bottom:2px solid}
.day-paper .day-error{padding:0 5% 24px;text-align:center;color:var(--rust)}
@media(min-width:901px) and (max-width:1080px){
 .day-columns section{padding-inline:18px}
 .day-meter{width:180px}
}
@media(max-width:900px){
 .day-head>div{font-size:14px}
 .day-head>button{width:148px}
 .day-head button svg{display:none}
 .day-lead h2{font-size:39px}
 .day-hero{grid-template-columns:45% 51%}
 .day-charms{font-size:15px}
 .day-charms small{font-size:12px}
 .day-issue{display:none}
 .day-columns{display:block}
 .day-columns section{display:grid;grid-template-columns:32% 1fr;gap:0 5%;padding:25px 0;align-items:center}
 .day-meter{grid-row:1/3;width:94%}
 .day-columns h3{text-align:left;margin:0 0 10px}
 .day-columns p{grid-column:2}
 .day-columns section+section{border:0;border-top:1px solid var(--line)}
 .day-fields{padding:8px 0 14px}
 .day-fields details{margin:0 auto}
 .day-night-copy{margin-left:44%;width:51%}.day-night-moon{left:22%;width:34%}
 .day-plate figcaption{flex-wrap:wrap;gap:8px}
 .day-plate figcaption span{gap:8px}
 .day-plate figcaption span:before{width:18px}
}
@media(max-width:700px){
 .day-paper{--wide:89%}
 .day-head{grid-template-columns:1fr auto 1fr;padding:7px 0}
 .day-head>button{width:43px;justify-content:start;overflow:hidden}
 .day-head img{width:230px;max-width:none;flex:none}
 .day-head h1{width:clamp(120px,37vw,165px)}
 .day-head>div{gap:0;font-size:13px}
 .day-head>div button:first-child span{display:none}
 .day-head>div button:first-child svg{display:block;width:18px}
 .day-head>div button:first-child{width:44px}
 .day-head>div button:only-child{width:auto}
 .day-head>div button:only-child svg{display:none}
 .day-head>div{white-space:nowrap}
 .day-date{font-size:12px;letter-spacing:0}
 .day-date>span:first-of-type{letter-spacing:.01em;gap:6px}
 .day-date>span:first-of-type:before,.day-date>span:first-of-type:after{display:none}
 .day-date>span:last-child{gap:4px}
 .day-hero{display:block;width:var(--wide);max-width:510px;padding:19px 0 30px}
 .day-stage{width:min(93%,38vh,340px)}
 .day-plate figcaption{margin-top:10px;font-size:12px}
 .day-plate figcaption i{font-size:17px}
 .day-lead{margin-top:25px}
 .day-label{font-size:13px;justify-content:center;gap:9px;text-align:center;text-wrap:balance}
 .day-label i{width:24px}
 .day-lead h2,.day-lead h2[data-long=true]{font-size:clamp(30px,9.3vw,42px);text-align:center;margin:.34em auto .53em}
 .day-lead h2[data-long=true]{font-size:29px}
 .day-lead>p{font-size:16px}
 .day-charms{font-size:14px;margin-top:19px;padding-top:14px}
 .day-charms>div+div{padding-left:3.2vw}
 .day-charms small{letter-spacing:0}
 .day-fields{max-width:510px}
 .day-fields table{font-size:clamp(12px,3.4vw,14px)}
 .day-columns section{display:block}
 .day-meter{width:184px}
 .day-columns h3{text-align:center;margin:10px 0 13px}
 .day-sky{padding:clamp(50px,12vw,76px) 5.5% 72px}
 .day-sky:before{background:linear-gradient(transparent 44vw,#071415 96vw),var(--night) center top/auto 100vw no-repeat}
 .day-night-moon{position:relative;top:auto;left:auto;transform:none;width:min(54%,245px);margin:26px auto 64px}
 .day-night-moon span{font-size:11px}
 .day-night-copy{width:100%;margin:0}
 .day-sky h3{font-size:30px}
 .day-advice img{width:80px}
 .day-end{justify-content:center;flex-wrap:wrap;gap:18px;font-size:15px}
 .day-end span{width:100%;text-align:center}
}
@media(max-width:399px){.day-date time span{display:none}}
@media(max-width:360px){.day-label{font-size:12px;gap:6px;letter-spacing:0}.day-label i{width:16px}.day-date{font-size:11px}}
@media(prefers-reduced-motion:no-preference){
 .day-paper:not([data-revealed=true]) .day-face{animation:day-settle .84s cubic-bezier(.2,.67,.18,1)}
 .day-sweep .day-fill{animation:day-fill 1.08s cubic-bezier(.2,.7,.25,1) var(--lag,0s) both}
 .day-sweep .day-pointer{animation:day-move 1.08s cubic-bezier(.2,.7,.25,1) var(--lag,0s) both}
 @supports (animation-timeline:view()){
   .day-orbits,.day-night-moon svg{animation:day-spin linear both;animation-timeline:view();animation-range:entry 0% exit 100%}
   .day-orbits{transform-origin:center;transform-box:fill-box}
   .day-sky:before{animation:day-slide linear both;animation-timeline:view()}
 }
 @keyframes day-spin{from{rotate:-7deg}to{rotate:9deg}}
 @keyframes day-slide{from{translate:0 -3%}to{translate:0 3%}}
 @keyframes day-move{from{transform:rotate(-90deg)}to{transform:rotate(var(--needle))}}
 @keyframes day-settle{from{translate:0 -15px;opacity:.25}}
 @keyframes day-fill{from{stroke-dasharray:0 100}to{stroke-dasharray:var(--amount) 100}}
}
@media(prefers-reduced-motion:reduce){.day-paper{animation:none}}
@media print{
 .day-paper{font-size:11pt;--wide:100%;background:white}
 .day-head>div,.day-end,.day-export,.day-fields details:not([open]){display:none}
 .day-head{grid-template-columns:1fr auto 1fr}
 .day-head h1{display:block}
 .day-hero{display:grid;grid-template-columns:41% 55%;width:100%;max-width:none;padding:20px 0}
 .day-lead h2,.day-lead h2[data-long=true]{font-size:23pt}
 .day-lead>p{font-size:12pt}
 .day-fields{max-width:none}
 .day-columns{display:block}
 .day-columns section{padding:12px 0;break-inside:avoid}
 .day-meter{width:140px;float:left;margin:0 20px 0 0}
 .day-columns section{display:flow-root}
 .day-sky{break-before:page;padding:40px;min-height:0;background:#112123}
 .day-night-copy{margin:0;width:auto;color:#241a12}.day-sky{background:white}.day-sky :is(small,details,table,thead){color:#49321f}
 .day-night-moon,.day-ridge,.day-sky:before,.day-sky:after{display:none}
 .day-advice,.day-hero{break-inside:avoid}
 .day-paper *{animation:none!important}
}
`
