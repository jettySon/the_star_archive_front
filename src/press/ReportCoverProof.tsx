// Local design proof. Keep gallery styles isolated from the live reading.
const proof=String.raw`<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>My Star Archive · 신년운세 표지 연구</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#181818;color:#ede4d1;font:16px/1.5 Georgia,AppleMyungjo,serif}
header{display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;background:#181818f5;border-bottom:1px solid #fff2;padding:0 4vw;min-height:60px}
b{font:15px Georgia;letter-spacing:.14em}nav{display:flex;gap:1.5em}
a{color:inherit;text-decoration:none}nav a{padding:16px 0;border-bottom:2px solid transparent}
a:hover,nav a[aria-current]{color:#e0ae6f;border-color:currentColor}
main{display:grid;justify-items:center;gap:7vh;padding:3vh 0 8vh}
figure{margin:0;width:min(95%,140svh);scroll-margin-top:76px}
img{display:block;width:100%;height:auto}
figcaption{display:flex;justify-content:space-between;align-items:baseline;gap:1em;margin:0 0 12px;word-break:keep-all}
small{color:#bdb6a9;font:13px/1.5 system-ui}
@media(max-width:720px){b{font-size:12px}nav{gap:14px}figcaption{display:grid;gap:4px}figure{width:100%}figcaption{padding:0 4vw}main{gap:36px}}
</style>
<header><b><a href="?" target="_top" aria-label="별도서관 홈">MY STAR ARCHIVE</a></b><nav aria-label="시안 이동"><a href="#A">A</a><a href="#B">B</a><a href="#C">C</a></nav></header>
<main>
<figure id="A"><figcaption>A　The Celestial Codex<small>천문대에서 바라본 별과 호수</small></figcaption><a href="./assets/report-cover-a.webp"><img width="1586" height="992" alt="천문대와 호수 사이 붉은 별이 비치는 고서풍 표지 원본 보기" src="./assets/report-cover-a.webp"></a></figure>
<figure id="B"><figcaption>B　The Night Archive<small>밤하늘에 남은 올해의 카드</small></figcaption><a href="./assets/report-cover-b.webp"><img width="1586" height="992" alt="황금빛 별자리 사이에 올해의 카드가 떠오르는 표지 원본 보기" src="./assets/report-cover-b.webp"></a></figure>
<figure id="C"><figcaption>C　The Astral Almanac<small>붉은 일식과 대형 활자</small></figcaption><a href="./assets/report-cover-c.webp"><img width="1586" height="992" alt="크게 확대한 달의 판화와 대형 활자를 결합한 연감 표지 원본 보기" src="./assets/report-cover-c.webp"></a></figure>
</main>
<script>
const figures=[...document.querySelectorAll('figure')],links=[...document.querySelectorAll('nav a')];
links.forEach((link,i)=>link.addEventListener('click',event=>{
  event.preventDefault();
  figures[i].scrollIntoView({block:'start'});
}));
function update(){
  const current=figures.reduce((a,b)=>Math.abs(a.getBoundingClientRect().top-76)<Math.abs(b.getBoundingClientRect().top-76)?a:b);
  links.forEach(link=>{if(link.hash==='#'+current.id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')});
}
addEventListener('scroll',update,{passive:true});update();
</script>
</html>
`;
export function ReportCoverProof(){
  return <iframe title="신년운세 표지 비교" srcDoc={proof} style={{position:'fixed',inset:0,width:'100%',height:'100%',border:0,zIndex:100}}/>;
}
