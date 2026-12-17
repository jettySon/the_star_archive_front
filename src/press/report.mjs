import {cardNote} from './reversed-notes.mjs';
import {roles} from './spread-model.mjs';

const themes={
  MA:['중요한 선택의','기준을 세울 때','남의 대답을 듣기 전에 스스로 납득할 조건을 먼저 적어 두세요.','진홍색','#a32e1c','인장'],
  PE:['작은 습관이','실력이 될 때','오래 하고 싶은 일이라면 바쁜 날에도 지킬 수 있는 분량부터 정해 보세요.','황토색','#b0772d','동전'],
  SW:['생각이 맑아지는','거리 두기','결정을 잠시 미뤄 두고, 확인한 사실과 추측을 나눠 보세요.','잉크빛 남색','#263d54','만년필'],
  CU:['마음을 전할','알맞은 순간','마음에 오래 남은 장면을 한 사람에게 들려주는 것부터 시작해 보세요.','호수빛 청록','#28615b','유리잔'],
  WA:['구상에서','첫 시도까지','계획 중 가장 궁금한 대목부터 직접 시험해 볼 때예요.','벽돌색','#a14129','성냥갑'],
  MA17:['다시 꿈꾸기','시작하는 해','한동안 접어 둔 일이 있다면, 가장 즐거웠던 부분부터 다시 시작해 보세요.','밤하늘색','#243b53','별 모양 펜던트'],
  MA14:['서로 다른 속도를','맞추는 법','일과 사람 사이에서 한쪽으로 기울었던 시간을 조금씩 나눠 보세요.','청자색','#527668','유리 물병'],
  MA09:['혼자 있는 시간의','쓸모','누군가의 조언이 필요할 때일수록 먼저 내 생각을 써 보세요.','먹색','#333530','작은 등불'],
  MA19:['기쁨을 밖으로','꺼내는 순간','공들여 온 일이 있다면 이제 가까운 사람에게 보여 주세요.','해바라기색','#d19634','손거울'],
  MA01:['손에 쥔 것으로','시작하는 일','새로운 도구를 들이기 전에 이미 익숙한 것으로 첫 결과를 만들어 보세요.','석류색','#933528','연필']
};
const fields=[
  ['',''],
  ['어떤 만남이 편안한지는 헤어지고 돌아오는 길에 더 선명해져요.','다음 약속을 정할 때 원하는 시간과 장소를 먼저 제안해 보세요.'],
  ['자주 반복되는 작은 지출에 요즘의 우선순위가 묻어나요.','지난 한 달의 결제 중 다시 해도 좋을 것 세 개를 골라 보세요.'],
  ['일과 공부에서 지금 필요한 단서는 최근에 받은 피드백에 있어요.','다음 결과물에 반영할 의견 하나를 작업 노트 첫 줄에 적어 두세요.'],
  ['가까운 사람 사이에도 말로 꺼내야 알 수 있는 기대가 있어요.','다음 대화에서는 짐작만 해 온 것 하나를 직접 물어보세요.'],
  ['바쁜 날 무엇부터 포기하는지 보면 내 생활의 리듬을 알 수 있어요.','이번 주 일정에 쉬는 시간을 먼저 표시해 두세요.'],
  ['앞서 읽은 다섯 분야 중 유독 오래 머문 대목이 있었나요?','한 주 뒤에 그 대목을 다시 읽고, 마음이 어떻게 달라졌는지 살펴보세요.']
];
const connections={
  MA06:'두 사람이 함께할 일을 정할 때 각자 양보하기 어려운 것부터 이야기해 보세요. 솔직하게 말한 작은 차이가 오히려 다음 약속을 편하게 만들 수 있어요.',
  PE02:'두 가지 지출이 겹치면 먼저 시기를 나눠 보세요. 한쪽을 다음 달로 옮기는 것만으로도 선택의 여지가 생겨요.',
  PE08:'같은 과제를 여러 번 다루면서 실력이 붙는 흐름이에요. 첫 시도와 최근 작업을 나란히 펼쳐 보면 다음에 다듬을 곳도 보여요.',
  CU03:'좋은 소식을 함께 기뻐해 준 사람이 떠오른다면, 이번에는 먼저 안부를 건네 보세요. 반가운 이야기는 일상적인 대화에서 시작될 수 있어요.',
  SW04:'쉰다고 비워 둔 시간이 밀린 일로 채워지기 쉬워요. 아무 약속도 없는 저녁을 한 번은 그대로 남겨 두세요.',
  MA09:'한꺼번에 여러 사람에게 조언을 구하면 내 판단이 흐려지기 쉬워요. 가장 먼저 떠올랐던 답을 써 두었다가 이틀 뒤에 다시 읽어 보세요.'
};
export function reportTheme(id,reversed,annual){
  const [first,last,lead,color,ink,object]=themes[id]??themes[id.slice(0,2)];
  const title=reversed?['다시 살펴볼',cardNote(id,true).meaning]:[first,!annual&&id==='MA17'?'시작할 때':last];
  return {title,lead:reversed?cardNote(id,true).text:lead,color,ink,object,
    number:Number(id.slice(2))||({PA:11,KN:12,QU:13,KI:14}[id.slice(2)]??0)};
}

/**
 * @param {'annual'|'life'} kind
 * @param {{id:string,name_ko:string}[]} ordered
 * @param {boolean[]} reversed
 */
export function chapters(kind,ordered,reversed){
  return ordered.map(({id,name_ko},i)=>{
    const note=cardNote(id,reversed[i]);
    const annual=kind==='annual';
    const writing=note.text.replaceAll('오늘',annual?'이번 달':'이번 주');
    const field=fields[i];
    const tailored=!annual&&i>0&&!reversed[i]&&connections[id]&&['','MA06','PE02','PE08','CU03','SW04','MA09'][i]===id;
    return {id,name:name_ko,label:roles[kind][i],i,reversed:reversed[i],...note,
      reading:tailored?connections[id]:!annual&&i>0?field[0]+' '+writing:writing,
      action:!annual&&i>0?field[1]:''};
  });
}

// Pick one card in each part of the year. These are editorial markers, not event probabilities.
/** @param {ReturnType<typeof chapters>} rows */
export function highlights(rows){
  return [1,5,9].map(start=>rows.slice(start,start+4).reduce((best,row)=>{
    const weight=c=>['MA01','SW04','MA19'].includes(c.id)?3:c.id.startsWith('MA')?2:c.reversed?1:0;
    return weight(row)>weight(best)?row:best;
  }));
}
export function sampleSpread(deck,annual,year){
  const ids=annual?['MA17','MA09','CU02','MA01','PE03','PE07','SW04','MA14','PE08','MA19','PE04','CU03','MA21']:
    ['MA14','MA06','PE02','PE08','CU03','SW04','MA09'];
  return {picks:ids.map(id=>deck.findIndex(c=>c.id===id)),reversed:ids.map((_,i)=>annual?i===10:i===2),year,at:Date.now()};
}

const quarters=[
  ['실제로 써 본 시간과 계획에만 쓴 시간을 따로 세어 보세요. 어느 쪽을 더 늘릴지 답이 보일 거예요.',
    '다른 사람과 함께할 때 내 역할을 말로 정해 두면 첫 시도가 훨씬 가벼워져요.'],
  ['석 달 동안 매주 반복해 온 지출과 약속을 펼쳐 보세요. 처음에는 필요했어도 이제는 역할을 다한 것이 있을 수 있어요.',
    '앞으로도 꾸준히 이어 가고 싶은 일에 쓸 시간과 비용을 먼저 남겨 두세요.'],
  ['반가운 사람과 소식을 나누기에 좋은 계절이에요. 요즘 해 온 일을 보여 주고 어떤 점이 기억에 남는지 물어보세요.',
    '기대했던 반응을 얻지 못했다면 답을 재촉하기 전에 서로 생각한 약속이 같았는지 확인해 보세요.'],
  ['올해 마친 일 가운데 다시 하고 싶은 일과 한 번으로 충분한 일을 나눠 보세요. 내년을 위해 남겨 둘 여유가 보일 거예요.',
    '연말까지 남은 약속 중 하나를 덜어 내고, 빈 시간을 그대로 두는 연습을 해 보세요.']
];
/** @param {ReturnType<typeof chapters>} rows */
export function seasonNotes(rows){
  return quarters.map((texts,i)=>{
    const group=rows.slice(1+3*i,4+3*i);
    const key=group.find(r=>r.reversed)??group.find(r=>r.id.startsWith('MA'))??group[1];
    const text=texts[i===0?Number(key.id.startsWith('CU')):i===1?Number(!key.reversed):Number(key.reversed)];
    return {key,text,group};
  });
}

const lunarFocus={
  '삭':'다음 주에 처음 시도할 일을 하나만 남겨 보세요.',
  '초승달':'막 시작한 일이 자리 잡을 수 있게 짧은 시간을 매일 비워 두세요.',
  '상현달':'계속 미뤄 온 결정에 기한을 정해 보세요.',
  '차오르는 달':'마무리하기 전에 빠뜨린 과정이 있는지 확인해 보세요.',
  '보름달':'지금까지의 변화를 누군가에게 보여 주세요.',
  '기우는 달':'도움을 받았던 사람에게 그 뒤의 이야기를 전해 보세요.',
  '하현달':'습관처럼 반복하는 일 한 가지를 덜어 보세요.',
  '그믐달':'다음 약속을 잡기 전에 빈 날을 하루 남겨 두세요.'
};
const signFocus={
  '양자리':'시작을 위한 결단','황소자리':'오래 지킬 생활 리듬','쌍둥이자리':'말과 글로 나누는 생각',
  '게자리':'편안하게 머무는 공간','사자자리':'내가 맡고 싶은 역할','처녀자리':'손볼 수 있는 세부 사항',
  '천칭자리':'두 사람 사이의 균형','전갈자리':'쉽게 꺼내지 못한 속마음','사수자리':'새로 배울 거리',
  '염소자리':'장기적인 목표','물병자리':'익숙한 규칙을 바꿀 방법','물고기자리':'상상한 것을 표현하는 일'
};
export function moonReading(sky){
  const [,sign,phase]=sky.split(' · ');
  return signFocus[sign]&&lunarFocus[phase]?
    sign+'의 주제는 ‘'+signFocus[sign]+'’이에요. '+lunarFocus[phase]:'';
}
