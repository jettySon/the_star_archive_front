export const reportStyles=String.raw`
.rp{
  --red:#a12e1a;--ink:#271e16;--soft:#635241;--sheet:#f6edda;--rule:#5c381a60;--bar:70px;
  position:relative;color:var(--ink);background:radial-gradient(ellipse at 40% 0%,#fffcf570,transparent 60%),var(--sheet);
  font:400 17px/1.88 var(--kr);letter-spacing:-.036em;word-break:keep-all;overflow-wrap:anywhere;text-wrap:pretty;isolation:isolate
}
.rp:before{content:"";position:absolute;inset:0;pointer-events:none;z-index:-1;background:var(--dp-grain);opacity:.13;mix-blend-mode:multiply}
.rp [tabindex="-1"]{scroll-margin-top:var(--bar);outline:none}
.rp :is(h2,h3,h4,p){margin:0;padding:0;font:inherit;letter-spacing:inherit;color:inherit}
.rp :is(h2,h3,h4){line-height:1.32;letter-spacing:-.068em;text-wrap:balance;-webkit-text-stroke:.014em}
.rp h2{font-size:clamp(44px,5.13vw,82px);line-height:1.22;letter-spacing:-.083em}
.rp h3{font-size:clamp(30px,3vw,46px)}
.rp h4{font-size:clamp(22px,2vw,30px);margin:0 0 .65em}
.rp p+p{margin-top:.8em}
.rp small,.rp-source,.rp-bar{font:400 14px/1.7 var(--sans);color:var(--soft);letter-spacing:-.023em}
.rp em{font:italic 1.2em var(--en);letter-spacing:.01em;color:var(--red)}
.rp :is(h2,h3) i{display:inline-block;background:var(--red);width:.15em;aspect-ratio:1;border-radius:50%;margin-left:.08em}
.rp-cap,.rp-divider span{font:400 14px/1.5 var(--en),var(--kr);letter-spacing:.17em;color:var(--red);text-transform:uppercase}
.rp .rp-cap+h3{margin-top:14px}
.rp-copy .rp-cap{text-wrap:balance}
.rp summary{list-style:none;cursor:pointer}
.rp summary::-webkit-details-marker{display:none}
.sp-page .rp button:enabled:hover,.rp summary:hover{color:var(--red)}
.sp-page .rp :is(summary,button):focus-visible{outline:2px solid var(--red);outline-offset:3px}
.rp-bar{margin-bottom:calc(-1 * var(--bar));position:sticky;top:0;z-index:5;height:var(--bar);font:400 clamp(15px,1.13vw,21px) var(--kr);color:var(--ink);background:var(--sheet);border-block:1px solid var(--rule)}
.rp-bar:after{content:"";height:2px;width:var(--progress,0);position:absolute;background:var(--red);bottom:-1px}
.rp-bar>div{width:94%;height:100%;display:grid;align-items:center;grid-template-columns:1fr auto auto;column-gap:1.7em;margin:auto;position:relative}
.rp-bar img{width:clamp(165px,15vw,300px);display:block}
.rp-bar details{justify-self:end}
.rp-bar summary,.rp .rp-return{display:flex;align-items:center;gap:12px;min-height:44px;font:inherit;letter-spacing:.035em;justify-self:start}
.rp-index{position:absolute;right:0;top:100%;width:min(520px,100%);background:#f9f0dc;padding:24px 28px;max-height:calc(95svh - var(--bar));overflow:auto;
  border:1px solid var(--rule);box-shadow:0 14px 44px #3e231429;display:grid;grid-template-columns:1fr 1fr;column-gap:24px}
.rp-index .rp-cap{grid-column:1/-1;margin:0 0 12px}
.sp-page .rp-index button{font:400 16px var(--kr);text-align:left;display:flex;align-items:center;gap:.85em;border-top:1px solid #77573935;min-height:45px}
.rp-index [aria-current]{color:var(--red);text-decoration:underline;text-underline-offset:5px}
.rp-sheet{width:min(86%,1160px);margin:auto}
.rp-byline{margin:18px 0 20px;font-size:15px}
.rp-face{display:block;width:100%;height:auto;aspect-ratio:2/3;object-fit:cover;box-shadow:0 1px 2px #27180577,1px 6px 13px #381c102e;border-radius:4.5% / 3%}
.rp-block{position:relative;padding:clamp(60px,6.4vw,100px) 6%;border-top:1px solid var(--rule)}
.rp-letter:before{content:"";position:absolute;inset:4px 0 auto;border-top:1px solid var(--rule)}
.rp-seasons,.rp-cross{display:grid;grid-template-columns:33% 1fr;gap:6%}
.rp-source{margin-top:1.4em}
.rp-source summary{display:inline-flex;align-items:center;gap:.7em;padding:.35em 0;color:var(--red)}
.rp-source summary:before{content:"+";font:21px/1 var(--en)}
.rp-source[open] summary:before{content:"−"}
.rp-source>div{border-left:1px solid var(--rule);padding-left:1em;margin-top:.6em}
.rp-source p+p{margin-top:.2em}
.rp-map{text-align:center;padding-inline:0}
.rp-map>p{font:15px/1.65 var(--sans);color:var(--soft);margin-top:18px}
.rp-track{display:grid;grid-template-columns:repeat(7,1fr);margin:50px auto 0}
.rp[data-annual=true] .rp-track{grid-template-columns:repeat(12,1fr)}
.rp-track button{position:relative;display:grid;justify-items:center;align-content:start;gap:2px;font-size:16px}
.rp-track span{width:100%;display:grid;place-items:center;margin-bottom:10px}
.rp-track span:before{content:"";position:absolute;width:100%;border-top:1px solid var(--rule);z-index:-1}
.rp-track svg{display:block;width:56px;color:var(--red);padding:9px;background:var(--sheet);border-radius:50%;border:1px solid var(--rule);transition:translate .32s}
.rp[data-annual=true] .rp-track svg{color:#ebcd91;background:#1f2020;padding:1px;outline:1px solid #9e7546;outline-offset:3px;width:42px}
.rp-track button:hover svg{translate:0 -5px}
.rp-track small{font-size:13px}
.rp-notable{display:grid;grid-template-columns:repeat(4,1fr);text-align:left;align-items:center;margin:4em 0 0}
.rp-notable h4{margin:0}
.rp .rp-notable button{display:grid;grid-template-columns:auto 1fr;align-items:center;text-align:left;border-left:1px solid var(--rule);font-size:18px;padding:0 5%;column-gap:12px}
.rp-notable em{font-size:35px;grid-row:span 2}
.rp-seasons h4 em{display:inline-block;min-width:5em;font-size:.89em}
.rp-seasons p+p,.rp-cross p+p{margin-top:.28em}
.rp-seasons h4+p,.rp-cross>div+div h4+p{color:var(--red);font-size:15px}
.rp-seasons>div>div+div,.rp-cross>div>div+div{margin-top:2em;padding-top:2em;border-top:1px dotted var(--rule)}
.rp-divider{border-top:3px double var(--rule);display:flex;flex-direction:column;align-items:center;gap:9px;font-size:36px;letter-spacing:-.075em;padding:50px 0}
.rp-entry{display:grid;grid-template-columns:30% 1fr;gap:9%;align-items:center}
.rp-art{text-align:center;justify-self:center;width:min(100%,224px)}
.rp-art small{display:block;margin-top:18px;font:italic 19px var(--en);letter-spacing:.01em}
.rp-copy .rp-cap{letter-spacing:.07em}
.rp-copy h3{display:flex;align-items:baseline;gap:.6em;flex-wrap:wrap;line-height:1.2;margin-bottom:.73em}
.rp-copy h3 span{font:400 17px var(--kr);letter-spacing:-.04em;-webkit-text-stroke:0;color:var(--soft)}
.rp-copy h4{font-size:23px;margin-bottom:.48em}
.rp .rp-practice{color:#843421}
.rp .rp-core{
  display:grid;grid-template-columns:38% minmax(0,1fr);grid-template-rows:auto 1fr;
  column-gap:8%;border:0;align-items:start;padding:clamp(100px,13vh,160px) 3% clamp(78px,9vh,125px)
}
.rp-plate{margin:0;grid-row:1/3;align-self:start;text-align:center;padding-top:clamp(36px,4vw,64px)}
.rp-dock{position:relative;width:min(55%,220px,25vh);aspect-ratio:2/3;margin:auto}
.rp-dial{position:absolute;top:50%;left:50%;translate:-50% -50%;width:214%;color:#95642d;opacity:calc(.78 * var(--landing-ink,1))}
.rp-plate figcaption{margin-top:clamp(55px,5vw,74px);font:italic 20px/1.2 var(--en);letter-spacing:.03em;color:#75522e}
.rp-core .rp-cap{font-size:15px;letter-spacing:.22em}
.rp-core .rp-cap+h3{font-size:clamp(36px,3.6vw,54px);margin:11px 0 10px;letter-spacing:-.048em}
.rp-credit{display:flex;align-items:baseline;font-size:16px;letter-spacing:.025em;color:var(--soft)}
.rp-credit span+span:before{content:"·";margin:0 .9em}
.rp-essay{margin-top:30px;line-height:1.86;letter-spacing:-.024em}
.rp .rp-lead{font-size:clamp(21px,1.7vw,26px);line-height:1.6;letter-spacing:-.038em;color:#832d1c;text-wrap:balance}
.rp-keys{display:flex;align-items:stretch;gap:1em;border-block:1px solid var(--rule);margin-top:1.75em}
.rp .rp-keys button{flex:1;position:relative;display:flex;flex-direction:column;gap:.28em;text-align:left;font:400 16px/1.5 var(--kr);padding:1em 0}
.rp-keys b{font:400 14px var(--sans);color:var(--red)}
.rp-keys svg{width:30px;position:absolute;right:5px;top:1.3em;color:#95642d;transition:translate .25s}
.rp-keys button:is(:hover,:focus-visible) svg{translate:4px}
.rp-core .rp-source{margin-top:1.05em}
@media screen and (min-width:761px) and (max-width:1080px){
  .rp .rp-core{grid-template-columns:34% minmax(0,1fr);padding-inline:0;column-gap:6%}
  .rp-keys{gap:8px}
  .rp .rp-keys button{font-size:14px}
}
@media screen and (prefers-reduced-motion:no-preference){
  @supports (animation-timeline:view()){
    .rp-art{animation:rp-rise linear both;animation-timeline:view();animation-range:entry 0% entry 60%}
    @keyframes rp-rise{from{transform:translateY(12px);opacity:.55}to{transform:none;opacity:1}}
  }
}
.rp-cross{align-items:center}
.rp-cross h3+h4{margin-top:1.3em}
.rp[data-annual=false] .rp-cross{grid-template-columns:1.4fr 1fr;gap:10%}
.rp-pair{display:flex;justify-content:center}
.rp-pair img{width:49%;transform:rotate(-12deg)}
.rp-pair img+img{margin-left:-12%;transform:translateY(5%) rotate(10deg)}
.rp-letter{text-align:center}
.rp-letter p{max-width:32em;margin:1.6em auto}
.rp-letter img{width:135px;mix-blend-mode:multiply}
.rp-tokens{margin:3em auto;max-width:700px;display:grid;grid-template-columns:repeat(3,1fr);padding:24px 0;border-block:1px solid var(--rule)}
.rp-tokens div+div{border-left:1px solid var(--rule)}
.rp-tokens small{display:block;margin-bottom:.65em}
.rp-tokens span{width:.85em;aspect-ratio:1;display:inline-block;border-radius:50%;margin-right:.55em}
.rp-save{display:flex;gap:2em;justify-content:center;margin:1em 0 2em}
.rp .rp-save button{border-block:1px solid var(--rule);padding:.62em 1.35em}
.rp-status{font:14px/1.65 var(--sans)}
.rp-download{display:block;width:min(80%,295px);margin:24px auto}
.rp-download img{width:100%;mix-blend-mode:normal;box-shadow:0 4px 18px #2318092e}
.rp-letter>small{display:block;font-size:13px}
@media(max-width:1080px){
  .rp-sheet{width:90%}
  .rp-block{padding-inline:3%}
  .rp-map{padding-inline:0}
  .rp[data-annual=true] .rp-track{grid-template-columns:repeat(6,1fr);row-gap:30px}
  .rp-notable{grid-template-columns:repeat(3,1fr)}
  .rp-notable h4{grid-column:1/-1;text-align:center;margin-bottom:30px}
  .rp-notable button:first-of-type{border:none}
}
@media(max-width:760px){
  .rp{--bar:56px;font-size:16px;line-height:1.82}
  .rp-sheet{width:88%}
  .rp-bar>div{width:91%;column-gap:1.1em}
  .rp-bar img{width:clamp(118px,33vw,168px)}
  .rp .rp-core{grid-template-columns:33% minmax(0,1fr);column-gap:8%;grid-template-rows:auto auto;padding:clamp(76px,12vh,114px) 0 54px}
  .rp-plate{padding:0;grid-row:1;align-self:center}
  .rp-dock{width:min(62%,122px)}
  .rp-plate figcaption{display:none}
  .rp-intro{align-self:center}
  .rp-core .rp-cap{font-size:12px;letter-spacing:.1em}
  .rp-core .rp-cap+h3{font-size:clamp(25px,6.95vw,36px);margin:9px 0;line-height:1.25;text-wrap:pretty}
  .rp-credit{font-size:14px;letter-spacing:-.02em;flex-direction:column;line-height:1.6}
  .rp-credit span+span:before{display:none}
  .rp-essay{grid-column:1/-1;margin-top:42px}
  .rp .rp-lead{font-size:clamp(19px,4.95vw,23px)}
  .rp-keys{gap:10px}
  .rp .rp-keys button{font-size:14px}
  .rp-keys svg{width:24px}
  .rp-keys span{overflow-wrap:anywhere}
  .rp-keys button{min-width:0}
  .rp-keys b{font-size:13px}
  .rp-bar summary,.rp .rp-return{font-size:14px;gap:6px}
  .rp-index{padding:14px;column-gap:9px}
  .sp-page .rp-index button{font-size:14px;gap:.5em}
  .rp h2{font-size:clamp(32px,10.7vw,56px)}
  .rp-entry,.rp-seasons,.rp-cross,.rp[data-annual=false] .rp-cross{display:block}
  .rp-block{padding:48px 0}
  .rp-seasons>div+div,.rp-cross>div+div{margin-top:30px}
  .rp-track,.rp[data-annual=true] .rp-track{grid-template-columns:repeat(4,1fr);row-gap:24px;margin:32px 0 0}
  .rp[data-annual=false] .rp-track button{font-size:14px}
  .rp[data-annual=false] .rp-track button:first-child{grid-column:1/-1}
  .rp[data-annual=false] .rp-track{grid-template-columns:repeat(3,1fr)}
  .rp-map>p{font-size:14px}
  .rp-notable{display:block;margin:38px 0 0}
  .rp-notable h4{margin-bottom:14px}
  .rp .rp-notable button{width:100%;border:0;border-top:1px solid var(--rule);grid-template-columns:auto 1fr auto;padding:12px 0;font-size:16px}
  .rp-notable em{font-size:26px;grid-row:auto}
  .rp-notable small{font-size:12px}
  .rp-divider{font-size:30px;padding:35px 0}
  .rp-entry{display:grid;grid-template-columns:31% 1fr;gap:0 6%;align-items:center}
  .rp-copy{display:contents}
  .rp-art{grid-row:1/4;align-self:center}
  .rp-art small{display:none}
  .rp-copy p,.rp-copy details{grid-column:1/-1}
  .rp-copy h3{display:block;margin:.32em 0 .48em;font-size:29px}
  .rp-copy h3 span{display:block;font-size:14px;margin-top:10px}
  .rp-copy h4{font-size:19px;margin:0;align-self:start}
  .rp-copy .rp-cap{font-size:12px;letter-spacing:0;align-self:end}
  .rp-copy h4+p{margin-top:24px}
  .rp .rp-pair{max-width:280px;margin:40px auto 16px}
  .rp-tokens{font-size:14px}
  .rp-save{gap:14px;font-size:15px}
  .rp .rp-save button{padding:.65em .5em}
}
@media(max-width:390px){
  .rp-bar img{width:32vw}
  .rp-bar summary,.rp .rp-return{font-size:13px}
  .rp-index{width:100%}
  .sp-page .rp-index button{font-size:13px}
  .rp-notable small{max-width:8em;text-align:right}
}
@media print{
  .rp{--bar:0px;--sheet:white;background:white;font-size:11pt}
  .rp:before,.rp-bar,.rp-save,.rp-status,.rp-download{display:none}
  .rp-sheet{width:100%}
  .rp h2{font-size:30pt}
  .rp h3{font-size:20pt}
  .rp h4{font-size:15pt}
  .rp-block{padding:9mm 2mm;break-inside:avoid}
  .rp .rp-core{padding:15mm 2mm;grid-template-columns:32% 1fr}
  .rp-core .rp-cap+h3{font-size:22pt}
  .rp-essay .rp-lead{font-size:14pt}
  .rp-art{width:38mm}
  .rp-entry{display:grid;grid-template-columns:24% 1fr;gap:5%}
  .rp-source summary{display:none}
  .rp-source::details-content{display:block;content-visibility:visible}
  .rp-divider{break-after:avoid}
  .rp-track{row-gap:18px}
  .rp-letter{break-inside:avoid}
}
`;
