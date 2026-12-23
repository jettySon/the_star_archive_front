import {annualDomains} from './src/press/almanac.mjs';
import {intersectionSlots} from './src/press/spread-model.mjs';

export function spreadInput(input,report) {
  const {cards,spread}=input;
  if(spread==='ORACLE'){
    input.concern=report.concern;
  }else if(spread==='ALMANAC'){
    input.fields=annualDomains.map(({label},i)=>({label,months:report.pairs[i].map(m=>cards[m].role)}));
  }else if(spread==='FORTUNA'){
    input.intersection=intersectionSlots(cards[3].orientation==='REVERSED').map(i=>cards[i].role);
  }
  if(report.moon)input.moon=report.moon;
  return input;
}

const peopleGuide=`대인운과 인간관계운은 주변 사람과 지낼 때 생길 법한 일로 풀어요. 누가 어떤 말을 하거나 행동할 때 서운해질 수 있는지 또는 더 가까워질 수 있는지, 해당 카드가 가리키는 쪽을 골라 쉽게 설명해요. 회사에서 업무를 지시하듯 쓰지 마세요.`;

const annualGuide=`첫 장은 올해의 운세예요. details와 fields의 score에는 해당 해석을 바탕으로 얼마나 적극적으로 움직이기 좋은지 0부터 100까지 정수로 요약하세요. 점수는 확률이 아니며 본문에서 언급하지 마세요. 열두 달의 reading에는 그달의 카드와 month를 보고 가장 눈에 띄는 운을 하나씩 골라요. 달마다 카드 이름이나 ‘이번 달은’으로 시작하지 마세요. 첫 문장과 끝맺음이 되풀이되지 않게 해요.
fields의 각 reading에는 지정된 두 달만 3월, 11월처럼 숫자와 월을 붙여 써요. 각 달의 카드와 천체에 맞게 한 달에 한두 문장씩, 그 시기에 기대할 점이나 조심할 점을 분야에 맞춰 따로 알려 주세요. 두 달에 같은 사건이 이어진다고 가정하지 마세요. action은 두 달을 다시 요약하지 말고 본문에서 가장 도움이 될 조언 하나를 골라요. 월 이름은 action에서 반복하지 않아요.`;

const lifeGuide=`첫 장은 전체 운세, 다음 다섯 장은 연애운, 재물운, 직업·학업운, 인간관계운, 건강운이에요. 첫 장을 바탕으로 각 분야의 카드와 focus를 함께 읽어요. 기간을 정하지 마세요. 연애운은 호감이나 애정 표현에 초점을 둬요.
intersection은 지정된 두 카드의 이름을 짚고 한 분야가 다른 분야에 어떻게 영향을 줄 수 있는지 쉽게 설명해요. 마지막 일곱째 카드는 지금 가장 도움이 될 조언을 들려줘요.`;

export const detailedInstructions=annual=>`details와 fields의 title은 핵심을 담은 짧은 한마디예요. 제목은 ‘~도 괜찮아요’처럼 서술어까지 갖춘 문장으로 써요. 단어만 나열하거나 뒷말을 자르지 마세요. reading은 운세를 2~4문장으로 풀고 action은 바로 해 볼 수 있는 조언 한 문장으로 맺어요.
${peopleGuide}
${annual?annualGuide:lifeGuide}
passage는 중심 카드와 관련된 두 ${annual?'달을':'분야를'} 직접 짚어 전체 운세를 짧게 정리해요. letter는 카드 한 장에서 읽은 따뜻한 인사로 마무리해요.`;
