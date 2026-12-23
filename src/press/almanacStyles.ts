export const almanacStyles=String.raw`
.al-example{display:block;margin-top:1.4em}
.rp[data-annual=true]{--al-blue:#243949;--al-gold:#906634}
.rp .al-jump{display:flex;align-items:center;justify-content:space-between;color:var(--red);min-height:44px;gap:1.1em;
  margin-top:1.1em;border-bottom:1px solid var(--rule);font:400 16px var(--kr);letter-spacing:-.02em}
.al-jump svg{width:48px;transition:transform .28s}
.al-jump:hover svg{transform:translateX(4px)}
.al-scores,.al-story{display:grid;grid-template-columns:32% minmax(0,1fr);gap:8%;align-items:start;padding-inline:3%}
.al-scores{grid-template-columns:30% minmax(0,1fr);gap:7%;padding-inline:1%}
.al-rail{position:sticky;top:calc(var(--bar) + 44px)}
.al-rail:has(details[open]){position:static}
.al-rail>p{margin-top:1.45em;line-height:1.86}
.al-rail>small{display:block;margin-top:1.2em}
.al-rail ul{margin:2em 0 0;padding:0;list-style:none}
.al-rail li{display:flex;gap:1em;align-items:baseline;padding:.9em 0;border-top:1px solid var(--rule);font:15px/1.7 var(--sans);color:var(--soft)}
.al-rail li em{font:17px var(--kr);white-space:nowrap}
.al-rail .rp-source{margin-top:.55em}
.al-scale{border-bottom:1px solid var(--rule)}
.rp .al-grid{display:grid;width:100%;grid-template-columns:6.6em 1fr 4.3em;align-items:center;gap:9px;text-align:left;
  padding:1.1em 0 1.2em;font:17px/1.5 var(--kr);letter-spacing:-.022em;border-top:1px solid var(--rule)}
.rp .al-scale>div.al-grid{font:14px var(--sans);grid-template-columns:112px 1fr 73px;color:var(--soft);border:0;padding:0 0 .85em}
.al-grid>span:nth-child(3){text-align:right}
.al-ruler{position:relative;display:flex;justify-content:space-between;margin:0 2.38%;font:15px var(--en)}
.al-ruler span{width:0;display:flex;justify-content:center;white-space:nowrap;overflow-wrap:normal}
.al-name{font-size:1.2em;color:var(--al-blue);-webkit-text-stroke:.015em}
.al-name small{display:block;color:var(--red);-webkit-text-stroke:0;font-size:14px}
.al-meter{width:100%;overflow:visible;color:var(--red)}
.al-value{font-size:15px;color:var(--al-blue)}
.al-value em{font:normal 34px/1 var(--en);color:inherit;margin-right:4px}
.al-hint{grid-column:1/-1;text-align:left;font:16px/1.65 var(--sans);color:var(--soft);letter-spacing:-.022em}
.al-grid:hover :is(.al-name,.al-value,.al-hint){color:var(--red)}
.rp .al-story h3{font-size:clamp(28px,2.45vw,40px);line-height:1.43}
.al-prose{text-align:left;letter-spacing:-.022em;line-height:1.95}
.rp .al-prose h4{font-size:clamp(21px,1.65vw,26px);color:#813221;line-height:1.58;letter-spacing:-.045em}
.al-prose *+h4{margin-top:1.9em;padding-top:1.6em;border-top:1px dotted var(--rule)}
.al-prose strong{display:block;color:var(--red);font:500 16px var(--sans);margin:1.7em 0 .7em}
.al-prose small{display:block;margin-top:1.7em}
.rp .al-prose .rp-lead{font-size:clamp(19px,1.55vw,24px);margin-block:1em}
.rp .al-prose>.rp-lead:first-child{margin-top:0}
.rp .al-orbit{padding:clamp(46px,6.5vh,90px) 0;display:grid;grid-template-columns:54% minmax(0,1fr);gap:26px 6%;
  grid-template-rows:auto auto;align-items:start}
.al-title{grid-column:2;align-self:end}
.al-title p,.al-orbit figcaption{font:15px/1.6 var(--sans);color:var(--soft);margin-top:1em}
.al-orbit figure{grid-area:1/1/3/2;align-self:center;margin:0;width:min(100%,77svh);justify-self:center;text-align:center}
.al-orbit figcaption{font-size:14px;margin-top:.45em}
.al-dial{position:relative;aspect-ratio:1;container-type:inline-size;color:var(--al-blue);isolation:isolate}
.al-dial>svg,.al-spark>svg{display:block;width:100%}
.rp .al-dial button{display:flex;position:absolute;translate:-50% -50%;flex-direction:column;align-items:center;justify-content:center;
  font:normal 3.85cqw/1 var(--en);width:12%;aspect-ratio:1;gap:.22em;border-radius:50%}
.al-dial button>span:first-child{font:500 .72em/1 var(--sans);letter-spacing:-.01em}
.al-dial button[aria-pressed=true]{color:var(--red)}
.al-dial button[aria-pressed=true]:before{content:"";position:absolute;width:108%;height:76%;border-radius:50%;background:#a12e1a0c;z-index:-1}
.al-hit{position:absolute;display:block;translate:-50% -50%;width:66%;aspect-ratio:1;border-radius:50%}
.al-dial button:hover .al-hit{background:#a12e1a0a;outline:1px solid #a12e1a70}
.al-inspect{grid-area:2/2;min-width:0}
.al-nav{display:flex;align-items:center;justify-content:space-between;border-block:1px solid var(--rule);padding:.38em 0;font-size:23px}
.al-nav svg{width:43px}
.al-nav button{display:grid;place-items:center;min-height:44px;min-width:44px;color:var(--red)}
.al-nav button:first-child svg{rotate:180deg}
.al-nav em{font-style:normal;font-size:1.33em}
.al-detail{padding:1.25em 0 1em;min-height:13em}
.al-detail small{color:var(--red)}
.al-detail h4{font-size:clamp(23px,1.9vw,30px);margin:.45em 0}
.al-spark{position:relative;display:flex;aspect-ratio:420/98;align-items:stretch}
.al-spark svg{position:absolute;top:0;pointer-events:none}
.al-spark button{display:flex;align-items:flex-end;justify-content:center;flex:1;position:relative;min-height:55px;font:italic 16px var(--en);color:var(--soft);border-bottom:1px solid transparent;padding-bottom:3px}
.al-spark button[aria-pressed=true]{color:var(--red);border-color:currentColor}
.rp .al-calendar{padding-inline:2%}
.al-quarters{margin:54px 0 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:52px 7%;text-align:left}
.al-quarters h4{font-size:clamp(20px,1.7vw,25px);line-height:1.55;letter-spacing:-.05em}
.al-quarters h4 em{font-size:.94em;margin-right:1em}
.al-quarters p{font:15px/1.7 var(--sans);color:var(--soft);margin-bottom:1em}
.rp .al-quarters button{display:grid;align-items:center;gap:1em;grid-template-columns:40px 1fr auto;width:100%;border-top:1px solid var(--rule);padding:1em 0;text-align:left;font:17px/1.6 var(--kr);letter-spacing:-.035em}
.al-quarters button svg{width:100%;background:#192630;color:#ebcd91;border-radius:50%;outline:1px solid #9e7546;outline-offset:2px}
.al-quarters button small{display:block;margin-top:.4em}
.al-quarters button em{color:var(--al-blue);font-style:normal;font-size:1.35em}
.al-month .rp-copy .rp-practice{font:15px/1.65 var(--sans)}
.al-month .rp-source{margin-top:1.3em}
.rp-letter .al-prose,.al-bookmark{max-width:34em;margin:2.3em auto}
.rp-letter .al-prose p,.al-bookmark p{margin:1em 0;max-width:none}
.rp-letter .al-prose .rp-lead{text-align:center;margin:1.5em auto}
.al-bookmark p{text-align:left}
@media(prefers-reduced-motion:no-preference){
  .al-halo{animation:al-halo .45s ease-out}
  @keyframes al-halo{from{r:24px;opacity:0}}
}
@media screen and (min-width:1081px) and (max-height:850px){
  .rp .al-scores{padding-block:clamp(36px,6vh,50px)}
  .rp .al-grid{padding-block:clamp(6px,1.4vh,12px);gap:5px 9px}
  .al-detail{min-height:11em}
}
@media screen and (max-width:1080px){
  .al-scores,.al-story{padding-inline:0;gap:5%}
  .rp .al-orbit{grid-template-columns:51% minmax(0,1fr);column-gap:4%}
  .al-grid .al-hint{font-size:15px}
  .al-detail{min-height:14em}
  .al-quarters{column-gap:4%}
}
@media screen and (max-width:800px){
  .al-scores,.al-story,.rp .al-orbit,.al-quarters{display:block}
  .al-rail{position:static;margin-bottom:2.25em}
  .al-rail br{display:none}
  .al-rail:has(.rp-source){margin-bottom:1em}
  .al-rail .rp-source:not([open]){display:inline-block;margin-right:1em}
  .al-scores .al-jump{display:inline-flex;font-size:14px;gap:8px;margin-top:.5em}
  .al-scores .al-jump svg{width:33px}
  .al-rail>p{margin-top:.95em}
  .rp .al-grid,.rp .al-scale>div.al-grid{grid-template-columns:83px minmax(0,1fr) 53px;gap:6px}
  .rp .al-grid{font-size:15px}
  .al-name{font-size:17px}
  .al-name small,.al-ruler{font-size:13px}
  .al-value em{font-size:26px}
  .al-value{font-size:13px}
  .al-meter{transform:scaleY(1.25)}
  .al-meter circle{r:11px;stroke-width:1.6px}
  .al-title{text-align:center}
  .al-title p{margin-top:.65em;font-size:14px}
  .al-orbit figure{width:min(108%,540px);margin:1.2em 0;position:relative;left:50%;transform:translateX(-50%);justify-self:auto}
  .rp .al-dial button{font-size:max(13px,3.85cqw);gap:.12em}
  .al-dial button>span:first-child{font-size:max(10px,3cqw)}
  .al-orbit figcaption{font-size:13px}
  .al-inspect{max-width:510px;margin:auto}
  .al-nav{font-size:20px;padding:.12em 0}
  .al-detail{min-height:12em}
  .al-quarters{margin-top:2em}
  .al-quarters>div+div{margin-top:2em}
  .rp .al-quarters button{grid-template-columns:32px 1fr auto;padding:.8em 0;gap:.8em}
  .al-month .rp-copy .al-jump{grid-column:1/-1;justify-self:start}
  .al-rail ul{margin-top:1em}
}
@media screen and (max-width:380px){
  .rp .al-grid,.rp .al-scale>div.al-grid{grid-template-columns:72px minmax(0,1fr) 48px}
  .al-name{font-size:16px}
  .al-value em{font-size:23px}
  .rp .al-dial button{font-size:12px;gap:.08em}
  .al-dial button>span:first-child{font-size:10px}
  .al-orbit figcaption{text-wrap:balance;font-size:12px}
}
@media print{
  .al-rail{position:static}
  .al-orbit .al-spark,.al-nav button,.rp .al-jump,.al-example+.rp-keys,.al-title p,.al-scores .al-rail>small{display:none}
  .al-quarters>div,.al-grid,.al-prose p{break-inside:avoid}
  .al-dial button{font-size:12pt!important}
  .al-orbit figure{width:100%}
  .al-story{break-inside:auto}
  .al-scores,.al-orbit{print-color-adjust:exact}
  .al-calendar{break-inside:auto}
}
`;
