import {createServer} from 'node:http';
import {createHash,timingSafeEqual} from 'node:crypto';

const labels={daily:'오늘',annual:'신년',life:'총운',concern:'고민'};
export function aggregateMetrics(){
  const rows=new Map(Object.keys(labels).map(key=>[key,{total:0,errors:0}]));
  let calls=0,fallbacks=0,milliseconds=0,limits=0;
  return {
    confirmation(type,status){
      const row=rows.get(type);
      if(row){row.total++;if(status>=400)row.errors++;}
    },
    composition(ok,elapsed){calls++;if(!ok)fallbacks++;milliseconds+=elapsed;},
    profileLimit(){limits++;},
    render(){
      const share=(count,total)=>total?count+' / '+total+' ('+(100*count/total).toFixed(1)+'%)':'미측정';
      const body=Array.from(rows,([key,row])=>'<tr><th>'+labels[key]+'</th><td>'+row.total+'</td><td>'+share(row.errors,row.total)+'</td></tr>').join('');
      return '<h1>로컬 운세 집계</h1><p>이번 실행의 확정 요청 수입니다. 재시도와 확정 경로의 재조회도 포함합니다. 재시작하면 집계가 초기화됩니다.</p>'+
        '<table><caption>유형별 확정 요청</caption><tr><th>유형</th><th>요청</th><th>오류 응답 비율</th></tr>'+body+'</table>'+
        '<p>오늘 풀이 작성 경로의 대체 비율 · '+share(fallbacks,calls)+'</p><p>작성 경로 평균 대기 · '+(calls?Math.round(milliseconds/calls)+' ms':'미측정')+
        '</p><p>모델 자체 추론 시간 · 미측정</p><p>오늘 다른 프로필 사용으로 거절 · '+limits+'회</p><p>요청 속도 제한 · 미측정</p>';
    }
  };
}
const digest=value=>createHash('sha256').update(value).digest();
export function adminPreview(secret,read){
  if(!/^[A-Za-z0-9_-]{43,128}$/.test(secret??''))throw Error('로컬 관리자 비밀값 설정이 필요합니다.');
  const expected=digest(secret);
  const form='<h1>별도서관 관리자</h1><form method="post" action="/metrics" autocomplete="off"><label>로컬 관리자 키 <input required type="password" name="key" autocomplete="off"></label><button>집계 보기</button></form>';
  return createServer({requestTimeout:5000,headersTimeout:5000,maxHeaderSize:8192},async(req,res)=>{
    const send=(status,body='')=>res.writeHead(status,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'}).end('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>별도서관 관리자</title>'+body+'</html>');
    const host='127.0.0.1:'+req.socket.localPort;
    if(req.headers.host!==host||req.socket.localAddress!=='127.0.0.1')return send(403);
    if(req.method==='GET'&&req.url==='/')return send(200,form);
    if(req.url!=='/metrics'||req.method!=='POST')return send(404);
    if(req.headers.origin!=='http://'+host)return send(403);
    if(req.headers['content-type']!=='application/x-www-form-urlencoded')return send(415);
    let raw='';
    try{for await(const chunk of req){if(raw.length+chunk.length>160)return send(413);raw+=chunk.toString('latin1');}}
    catch{return res.destroy();}
    if(!/^key=[A-Za-z0-9_-]{43,128}$/.test(raw)||!timingSafeEqual(digest(raw.slice(4)),expected))return send(403);
    return send(200,read());
  });
}
