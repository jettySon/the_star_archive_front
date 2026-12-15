import {createHmac,randomUUID} from 'node:crypto';
import {concernTopics} from './src/question-policy.mjs';

const roles=['지금의 상황','놓치고 있는 점','생각해볼 선택'];
// A small, explicitly upright-only prototype. Each position has its own reading of the pictured symbol.
const deck=[
 ['MA00','바보','짐을 가볍게 꾸린 여행자','시작해 보고 싶은 마음이 준비보다 앞설 수 있어요.','첫걸음이 가벼워 보일수록 어디에 발을 디딜지는 흐릿할 수 있어요.','다시 돌아올 수 있는 작은 시도부터 떠올려 볼 수 있어요.'],
 ['MA09','은둔자','가까운 길을 비추는 등불','혼자 생각할 시간이 필요할 수 있어요.','내가 비추고 있는 한 부분 밖에도 조건이 남아 있을 수 있어요.','지금 분명히 볼 수 있는 한 가지부터 짚어 볼 수 있어요.'],
 ['MA14','절제','두 잔 사이를 오가는 물','두 요구 사이에서 알맞은 비율을 찾는 중일 수 있어요.','양쪽에 똑같이 나누는 일이 언제나 균형을 뜻하지는 않아요.','한꺼번에 바꾸기보다 한쪽의 몫을 조금 조절해 볼 수 있어요.'],
 ['MA17','별','물가에 내려놓은 두 물병','다시 힘을 얻을 여유가 필요할 수 있어요.','멀리 있는 기대를 보느라 오늘 회복할 작은 틈을 놓쳤을 수 있어요.','힘을 덜 들여도 이어갈 수 있는 것 하나를 남겨 볼 수 있어요.'],
 ['SW08','소드 8','눈가리개와 둘러선 검','갈 수 있는 방향이 좁게 느껴질 수 있어요.','확인한 제한과 아직 묻지 않은 조건이 섞여 있을 수 있어요.','정말 정해진 일인지 한 가지를 물어볼 여지가 있어요.'],
 ['SW01','소드 에이스','하늘을 향한 한 자루 검','서로 다른 쟁점을 분명히 할 말이 필요할 수 있어요.','결정의 속도에 가려 누가 영향을 받는지 지나치기 쉬워요.','결정하려는 문제를 한 문장으로 풀어 볼 수 있어요.'],
 ['CU03','컵 3','함께 들어 올린 세 잔','혼자 감당한 일에서 함께한 몫을 발견할 수 있어요.','드러난 성과 뒤에 잘 보이지 않는 기여도 있을 수 있어요.','함께할 수 있는 작은 부분을 구체적으로 나눠 볼 수 있어요.'],
 ['PEQU','펜타클 여왕','손에 놓인 동전과 정원','무엇을 돌보는 데 시간을 쓰는지 돌아볼 때일 수 있어요.','남을 위한 여유와 나를 위한 여유가 다른 셈으로 잡혔을 수 있어요.','내 생활의 기반도 지킬 수 있는 범위에서 나눌 수 있어요.']
];
function reject(status,code){throw Object.assign(Error(code),{status});}
export function concernReading(action,body,{db,guest,day}){
  const fields=action==='open'?[]:['category','draw','positions'];
  if(!body||Object.keys(body).sort().join()!==fields.join())reject(400,'INVALID');
  const scope='concern:'+day,profile='browser';
  const saved=db.receipt(guest,profile,scope);
  if(saved)return {report:saved};
  if(action==='open'){
    const draw=randomUUID();db.open(draw,guest,day,'concern');return {draw,count:deck.length};
  }
  if(action!=='confirm'||typeof body.draw!=='string'||typeof body.category!=='string'||!Object.hasOwn(concernTopics,body.category)||
     !Array.isArray(body.positions)||body.positions.length!==3||new Set(body.positions).size!==3||
     !body.positions.every(i=>Number.isInteger(i)&&i>=0&&i<deck.length))reject(400,'INVALID');
  if(!db.owns(body.draw,guest,day,'concern'))reject(409,'DAY_CHANGED');
  const arranged=deck.map(card=>({card,order:createHmac('sha256',guest).update(body.draw+':'+card[0]).digest('hex')})).sort((a,b)=>a.order.localeCompare(b.order));
  const cards=body.positions.map((position,i)=>{
    const [id,name,symbol,...lines]=arranged[position].card;
    return {id,name,symbol,role:roles[i],text:lines[i]};
  });
  return {report:db.saveReceipt(guest,profile,scope,{day,topic:concernTopics[body.category],cards})};
}
