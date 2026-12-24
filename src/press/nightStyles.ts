export const nightStyles=String.raw`
.rp-bar .night-logo,.rp-bar[data-night=true] .rp-brand{display:none}
.rp-bar[data-night=true] .night-logo{display:block}
.rp-bar[data-night=true]{
  color:#fff0d3;border-color:transparent;background:linear-gradient(#020912d9,#030d18a6 40%,transparent) rgb(4 13 22 / var(--shade,0))
}
.rp-bar[data-night=true]:after{display:none}
.night-subject{display:flex;position:absolute;left:50%;translate:-50% 0;align-items:center;gap:1.1em;letter-spacing:.06em;font:400 1.05em var(--kr)}
.night-subject:before,.night-subject:after{content:"";height:1px;width:3em;background:linear-gradient(90deg,transparent,#b28c58)}
.night-subject:after{rotate:180deg}
.rp-bar[data-night=true] :is(.rp-return,summary,[data-action=back]){text-shadow:0 1px 5px #000}
.rp-bar[data-night=true] :is(.rp-return svg,summary svg){color:#eac385}
.sp-page .rp-bar[data-night=true] :is(.rp-return,summary,[data-action=back]):hover{color:#ffd78d}
.rp-index{color:var(--ink)}
.rp .night-cover{
  --nx:0;--ny:0;--appear:1;--brass:#e3b675;
  position:relative;z-index:1;container-type:size;scroll-margin-top:0;height:100dvh;min-height:530px;
  color:#fff2d9;isolation:isolate;--wash:clamp(52px,10cqh,106px)
}
.sp-page[data-travel] .night-cover{background:#040e18}
/* Extend the original lake into the paper and feather only the reflection. */
.night-landscape{position:absolute;inset:0 0 calc(-1 * var(--wash));
  mask-image:linear-gradient(black calc(100% - var(--wash) - 4cqh),
    rgb(0 0 0 / var(--water,1)) calc(100% - var(--wash)),
    rgb(0 0 0 / calc(.42 * var(--water,1))) calc(100% - var(--wash)*.65),
    transparent 100%);overflow:hidden;pointer-events:none;
  translate:0 var(--rise,0);opacity:var(--sky,1);background:#040e18}
.night-atlas,.night-west,.night-east{position:absolute;inset:0}
.night-atlas{opacity:calc(.76 * var(--stars,1));transform:translateY(var(--rise-sky,0));mask-image:linear-gradient(black 45%,#000b 61%,transparent 72%);transition:translate 1.1s ease-out;translate:calc(var(--nx)*-9px) calc(var(--ny)*-5px);inset:-3px -5px var(--wash)}
.night-west,.night-east{width:51%;overflow:hidden;mask-image:linear-gradient(90deg,black 87%,transparent)}
.night-east{left:auto;mask-image:linear-gradient(270deg,black 87%,transparent)}
.night-atlas img{position:absolute;top:0;width:196.1%;height:auto;max-width:none;max-height:74cqh;object-fit:cover;object-position:50% 82%}
.night-east img{right:0}
.night-shore{position:absolute;bottom:var(--wash);transform-origin:top;transform:scaleY(calc(1 + .135 * var(--wake,0)));left:50%;translate:-50% 0;width:100%;height:46cqh;object-fit:cover;object-position:50% 76%;mask-image:linear-gradient(transparent,#000 38%)}
.night-landscape:after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 31%,transparent 28%,#00040c25 100%),var(--dp-grain);mix-blend-mode:screen;opacity:.044}
.night-reflection{position:absolute;bottom:var(--wash);height:15%;width:100%;background:repeating-linear-gradient(180deg,transparent 0 5px,#f0c36d2b 6px,transparent 7px 11px);
  mask-image:radial-gradient(ellipse 3% 61% at 24% 35%,black,transparent),radial-gradient(ellipse 3% 57% at 76% 38%,black,transparent);
  animation:night-water 5s ease-in-out infinite alternate}
@keyframes night-water{from{background-position:0 0;opacity:.12}to{background-position:0 8px;opacity:.86}}
.night-seat{position:absolute;left:50%;top:33.5%;width:min(26.8cqh,20cqw);aspect-ratio:2/3;translate:-50% -50%;pointer-events:none}
.night-rays{position:absolute;left:50%;top:50%;translate:-50% -50%;width:208%;opacity:calc(var(--appear) * var(--stars,1));color:#e5c48a}
.night-flight{position:absolute;inset:0;perspective:125cqh}
.night-gilt{position:absolute;inset:0;transition:transform .6s ease-out}
.night-face,.rp-dock img{
  position:relative;width:100%;height:100%;display:block;object-fit:cover;border-radius:5% / 3.33%;
  filter:contrast(1.12) saturate(1.05);box-shadow:0 0 0 1px #9f7547,0 2px 0 #553613,0 4px 4px #35190440,0 12px 28px #381c1030}
.night-gilt:after{content:"";position:absolute;inset:0;border-radius:5% / 3.33%;
  box-shadow:inset 0 0 0 1px #ffe8ac99,inset 0 2px 2px #fff0c56b,0 10px 25px #02050de6,0 0 60px #edb45530;
  background:linear-gradient(118deg,transparent 29%,#ffefba1c 43%,transparent 58%) calc(50% + var(--nx)*80%) 0/220% 100%;
  opacity:calc(1 - var(--landing-ink,0))}
.night-cover[data-pointer]:not([data-landing]) .night-gilt{transform:rotateY(calc(var(--nx)*6deg)) rotateX(calc(var(--ny)*-5deg))}
.night-cover[data-landed] .night-seat,.rp-core[data-landing] .rp-dock img{visibility:hidden}
.night-cover[data-landing] .night-flight{will-change:transform}
.night-cover[data-landing] .night-down{opacity:var(--hint);transition:none}
.night-cover[data-landing] .night-down:focus-visible{opacity:1}
.night-cover[data-landing]:has(.night-down:focus-visible) .night-down svg{filter:drop-shadow(0 1px 3px #020912)}
.night-title{pointer-events:none;translate:0 calc(var(--rise,0px)*.65 + var(--lift,0px));position:absolute;top:59%;left:2%;width:96%;text-align:center;opacity:calc(var(--appear) * var(--title,1));text-shadow:0 2px 10px #030b14,0 1px 8px #030b14}
.night-imprint{color:var(--brass);text-transform:uppercase;font:400 clamp(13px,1.73cqh,23px)/1.4 var(--en);letter-spacing:.31em;padding-left:.31em}
.night-imprint .night-kind{display:none}
.night-imprint span:first-child{margin:0 1.5em;color:#ddb579}
.rp .night-title h2{
  font:400 min(8.4cqh,calc(66cqw / var(--line)))/1.19 var(--kr);letter-spacing:-.048em;
  -webkit-text-stroke:.018em;margin:1.55cqh 0 1.85cqh;color:#fff4dc;word-spacing:.04em
}
.night-title h2 span{white-space:nowrap}
.sp-page[data-open=true]{background:#040e18;overflow-anchor:none}
.rp-bar[data-night=true] .rp-index{background:#09141f;color:#ffebc8;border-color:#ae885655;box-shadow:0 20px 38px #0005}
.rp-bar[data-night=true] .rp-index :is(.rp-cap,em,[aria-current]),.sp-page .rp-bar[data-night=true] .rp-index button:hover{color:#e5bc7f}
.rp-bar[data-night=true] .rp-index button{border-color:#c89c6140}
.rp-bar[data-night=true] .rp-index button:focus-visible{outline-color:#e5bc7f}
.rp .night-title h2 i{background:#d8472b;box-shadow:0 0 7px #e1471b1c}
.night-key{font:400 clamp(15px,1.92cqh,26px)/1.45 var(--kr);letter-spacing:.115em;display:flex;align-items:center;justify-content:center;gap:1.24em}
.night-key b{height:3px;width:3px;display:block;border-radius:50%;background:var(--brass)}
.sp-page .rp .night-down{position:absolute;bottom:1.6%;left:50%;translate:-50%;width:76px;height:max(54px,9.8cqh);display:grid;place-items:center;color:var(--brass)}
.night-down svg{width:auto;height:68%;transition:translate .44s}
.sp-page .rp .night-down:hover{color:#ffeecc}
.night-down:is(:hover,:focus-visible) svg{translate:0 5px}
.sp-page .rp .night-down:focus-visible,.sp-page .rp-bar[data-night=true] :is(summary,.rp-return):focus-visible{outline-color:#e5bc7f}
.sp-page[data-travel] .sp-slot[data-center=true] .sp-tile{opacity:0}
.sp-page[data-travel] .sp-leaf{opacity:var(--surround)}
.sp-page[data-travel] .rp-bar[data-night=true]:not(:focus-within){opacity:var(--visibility,0);pointer-events:none}
.rp-bar :is(.rp-return,summary,[data-action=back]){scroll-margin-block-end:calc(100dvh - var(--bar))}
.sp-page[data-travel] .rp-bar[data-night=true]:not(:focus-within),.sp-page[data-travel] .night-seat{transition:none}
.sp-page[data-travel] .night-down{opacity:0}
.sp-page:not([data-travel]) .night-cover:not([data-landing]) .night-down{transition:opacity .5s}
.sp-page:not([data-travel]) .rp-bar[data-night=true]{transition:opacity .34s}
.sp-page[data-travel] .night-face{box-shadow:0 1px 2px #090909}
@container (aspect-ratio < 7/5){
  .night-atlas img{height:67cqh;width:auto;max-height:none}
  .night-west img{left:calc((100cqw - 154cqh)*.155)}
  .night-east img{right:calc((100cqw - 154cqh)*.155)}
  .night-seat{width:min(26cqh,27cqw)}
  .night-title{top:58%}
  .rp .night-title h2{font-size:min(7.5cqh,calc(78cqw / var(--line)))}
}
@container (aspect-ratio < 1){
  .night-seat{width:min(22cqh,40cqw);top:31.5%}
  .night-atlas img{height:min(58cqh,97cqw);top:5cqh;mask-image:linear-gradient(transparent,black 16%)}
  .night-west img{left:calc(19cqw - min(36cqh,60cqw))}
  .night-east img{right:calc(19cqw - min(36cqh,60cqw))}
  .night-atlas{mask-image:linear-gradient(black 32%,#000b 48%,transparent 58%)}
  .night-west{mask-image:linear-gradient(90deg,black 24%,transparent 96%)}
  .night-east{mask-image:linear-gradient(270deg,black 24%,transparent 96%)}
  .night-title{top:53.8%}
  .rp .night-title h2{font-size:min(6.8cqh,calc(81cqw / var(--word)));line-height:1.14;margin:1.65cqh 0}
  .night-title h2 span{display:block}
  .night-imprint{font-size:min(3.2cqw,1.66cqh);letter-spacing:.255em}
  .night-key{font-size:clamp(13px,3.55cqw,19px);gap:.9em;letter-spacing:.055em}
  .night-shore{height:39cqh;object-position:50% 95%}
  .night-reflection{height:11%}
  .night-landscape{--wash:clamp(44px,8cqh,82px)}
}
@container (aspect-ratio < 1/2){
  .night-seat{top:32.8%}
  .night-title{top:52%}
}
@media(max-width:1000px){
  .night-subject{display:none}
  .rp-bar>div{column-gap:clamp(12px,2vw,20px)}
}
@media(max-width:760px){
  .night-imprint .night-kind{display:inline;font:400 1em var(--kr);margin-left:.6em;letter-spacing:.06em}
  .night-imprint span:first-child{margin:0 .95em}
}
@media(prefers-reduced-motion:reduce){
  .night-reflection{animation:none}
  .night-cover *,.sp-page .rp-bar,.rp-keys svg{transition:none!important}
}
@media(max-height:650px) and (min-aspect-ratio:1){
  .night-seat{top:35%;width:min(24cqh,21cqw)}
  .night-title{top:58%}
}
@media print{
  .sp-page[data-open=true]{background:white}
  .rp .night-cover{min-height:0;height:230mm;break-inside:avoid;break-after:page;--appear:1!important}
  .sp-page .rp .night-down{display:none}
  .rp .night-cover{--wash:0px;--wake:0!important}
  .night-cover .night-landscape{mask-image:none!important}
  .rp-dial{opacity:.78!important}
  .night-cover .night-seat,.rp-core .rp-dock img{visibility:visible!important}
  .night-landscape,.night-title,.night-rays,.night-gilt,.night-atlas,.night-face,.night-flight{opacity:1!important;transform:none!important;translate:none!important}
  .night-atlas{opacity:.76!important}
  .night-landscape{--wash:0px}
  .sp-page[data-travel] :is(.sp-leaf,.sp-slot[data-center=true] .sp-tile){opacity:1}
}
`;
