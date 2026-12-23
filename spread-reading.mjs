import {annualDomains} from './src/press/almanac.mjs';

export function spreadInput(input,report) {
  const {cards,spread}=input;
  if(spread==='ORACLE'){
    input.concern=report.concern;
  }else if(spread==='ALMANAC'){
    input.fields=annualDomains.map(({label},i)=>({label,months:report.pairs[i].map(m=>cards[m].role)}));
  }
  if(report.moon)input.moon=report.moon;
  return input;
}

const annualGuide=`첫 장은 chart.year에 해당하는 한 해의 큰 변화예요. 열두 달은 각각 그달의 카드와 month를 읽고 가장 두드러진 사건과 그 여파를 짚어요. 모든 달을 ‘이번 달은’으로 시작하거나 비슷한 연락과 제안으로 채우지 마세요.
fields의 각 reading에는 지정된 두 달만 3월, 11월처럼 숫자와 월을 붙여 써요. 각 달의 카드와 천체에 맞게 그 분야에서 무슨 일이 생길지 한두 문장씩 구분해요. 두 달에 같은 사건이 이어진다고 가정하지 마세요. 해당 월의 본문과 모순되지 않게 쓰고, action은 월 이름을 반복하지 말고 두 시기 중 더 도움이 될 조언 하나만 골라요.
details와 fields의 score는 해당 시기나 분야의 일이 얼마나 순조롭게 풀릴지 0~100 사이 정수로 나타내요. 높은 점수는 반가운 기회나 성과, 중간은 기대와 아쉬움이 섞인 결과, 낮은 점수는 지연이나 차질이 본문에서 드러나게 해요. 점수는 확률이 아니며 본문에 쓰지 마세요.`;

const lifeGuide=`첫 장의 전체 흐름이 다음 다섯 분야에서 어떻게 나타날지 분야별 카드와 focus를 함께 읽어요. 기간을 임의로 정하지 마세요. 마지막 ‘별의 조언’은 앞서 가장 눈에 띈 변화 하나를 골라 그 이유와 대응을 풀어요.
intersectionPair에는 다섯 분야의 카드 방향과 상징, 천체 조합을 비교해 서로 가장 뚜렷하게 영향을 주는 두 분야를 골라요. intersection에는 그 두 카드의 이름을 짚고 한쪽에서 생길 일이 다른 쪽에 어떤 결과를 가져올지 한 장면으로 이어 써요. 각 분야에서 이미 들려준 전망과 맞아야 해요.`;

export const detailedInstructions=annual=>`title은 예상되는 변화를 담은 짧고 온전한 문장이에요. 각 reading의 첫 문장에 무슨 일이 생길지 바로 말하고, 그 일이 어떻게 전개될지까지 2~3문장으로 들려줘요. 좋은 운은 기회와 성과를, 엇갈리는 운은 기대와 달라지는 대목을 구체적으로 짚어요. ‘노력하면 잘돼요’ 같은 조건부 충고나 누구에게나 맞는 생활 요령은 빼요. 조언은 action에만 한 문장으로 써요.
연애운은 새 인연이나 상대가 먼저 보일 호감, 연락이 엇갈리는 모습처럼 만남과 애정의 변화를 읽어요. 대인운과 인간관계운은 우정이나 주변의 도움, 갈등 등 연애와 다른 사건을 골라요. 재물운은 돈이 들어오거나 나갈 계기, 일과 학업은 제안에 대한 반응이나 성과를 짚어요. 생활 리듬과 건강운은 일상에서 쉴 여유나 수면 습관이 어떻게 달라질지만 다뤄요.
${annual?annualGuide:lifeGuide}
passage는 중심 카드와 관련된 두 ${annual?'달을':'분야를'} 직접 짚어 전체 운세를 짧게 정리해요. letter는 카드 한 장에서 읽은 따뜻한 인사로 마무리해요.`;
