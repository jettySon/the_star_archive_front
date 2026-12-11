import { ephemerisAt } from './ephemeris.mjs';
import { dateInZone, resolveZonedTime } from './birth-time-zone.mjs';

const dayMs = 86_400_000;
const zodiac = '양자리 황소자리 쌍둥이자리 게자리 사자자리 처녀자리 천칭자리 전갈자리 사수자리 염소자리 물병자리 물고기자리'.split(' ');
const lunarPhaseRules = [
  ['삭 무렵', '아직 형태가 없는 생각에 이름 붙이기', '아직 정리되지 않은 생각 하나를 떠올려 보세요.'],
  ['초승달', '작은 시도로 가능성 확인하기', '오늘 가볍게 시험해 볼 수 있는 범위로 좁혀 보세요.'],
  ['상현 무렵', '망설이는 선택지 하나를 좁혀 보기', '마음이 갈리는 선택 하나를 떠올려 보세요.'],
  ['차오르는 달', '이미 시작한 일을 하나 더 다듬기', '지금 이어가는 일에서 생각해 보세요.'],
  ['보름 무렵', '드러난 결과와 감정을 또렷하게 살피기', '이미 눈앞에 드러난 결과나 감정부터 살펴보세요.'],
  ['기우는 달', '이번에 알게 된 점을 돌아보기', '최근에 겪은 일 하나를 되짚어 보세요.'],
  ['하현 무렵', '부담을 줄이고 우선순위를 다시 잡기', '더하기 전에 무엇을 덜어낼 수 있을지 생각해 보세요.'],
  ['그믐달', '마무리할 것과 더 두고 볼 것 가르기', '지금 정리해도 되는 일과 시간을 더 줄 일을 가려 보세요.'],
];

const lunarAspects = [
  [0, '합', '오늘 느끼는 감정과 익숙한 반응이 같은 방향인지 살펴봐요.'],
  [60, '육각', '익숙한 방법을 오늘의 상황에 작게 응용해 봐요.'],
  [90, '사각', '당장 필요한 것과 평소 편하게 느끼던 방식이 어긋나는 지점을 살펴봐요.'],
  [120, '삼각', '평소 자연스럽게 해 온 방식에서 오늘 다시 쓸 수 있는 것을 찾아봐요.'],
  [180, '대립', '어느 한쪽을 고르기 전에 서로 다른 두 필요를 각각 적어 봐요.'],
];
const lunarAspectOrb = 5;
const spreadRoles = ['지금의 흐름', '살펴볼 것', '다음 한 걸음'];

export const readingModes = /** @type {const} */ ({
  daily: {
    title: '오늘의 운세',
    intro: '태어난 날과 오늘의 하늘을 비교하고, 카드 한 장으로 하루를 돌아봐요.',
    count: 1,
    roles: ['오늘의 카드'],
  },
  annual: {
    title: '2027 신년운세',
    intro: '태어난 날의 하늘을 바탕으로 2027년의 주제와 기회, 실천 방향을 살펴봐요.',
    count: 3,
    roles: ['올해의 주제', '열어볼 기회', '실천 방향'],
    prompts: [
      '이 카드의 상징을 2027년의 주제로 삼는다면, 어떤 선택을 더 자주 하고 싶나요?',
      '2027년에 이 카드가 떠올리게 하는 기회를 어디에서 작게 시험해 볼 수 있을까요?',
      '한 해 동안 이어갈 수 있도록, 이 카드의 주제를 어떤 행동으로 옮기고 싶나요?',
    ],
  },
  life: {
    title: '내 운세 총합',
    intro: '태어난 날의 하늘과 카드 다섯 장으로 과거부터 앞으로의 방향까지 살펴봐요.',
    count: 5,
    roles: ['과거', '현재', '반복되는 패턴', '내가 가진 힘', '앞으로의 방향'],
    prompts: [
      '이 카드의 상징과 연결되는 지난 경험은 무엇이고, 그때 무엇을 배웠나요?',
      '이 카드에 비춰 보면, 지금 가장 살펴보고 싶은 삶의 영역은 어디인가요?',
      '비슷한 상황에서 되풀이해 온 선택이나 반응이 있나요?',
      '이 카드가 떠올리게 하는 강점이나 도움 중 다시 쓸 수 있는 것은 무엇인가요?',
      '지나온 경험과 지금 가진 힘을 연결하면, 앞으로 어떤 선택을 해보고 싶나요?',
    ],
  },
});

const cardQuestions = {
  MA00: '잘해야 한다는 부담 없이 오늘 시험해 볼 가장 작은 첫걸음은 뭘까요?',
  MA01: '필요한 것이 다 갖춰지기를 기다리는 대신, 이미 가진 도구로 무엇을 시작할 수 있을까요?',
  MA02: '겉으로 들리는 말 뒤에서 계속 마음에 걸렸던 단서는 뭘까요?',
  MA03: '이번 주에 돌보고 싶은 관계나 일에 어떤 여유를 남겨둘까요?',
  MA04: '지금 맡고 있는 일에서 책임과 결정 권한을 어디까지 분명히 하면 좋을까요?',
  MA05: '혼자 답을 찾기 전에 경험이 있는 사람에게 어떤 질문을 해볼까요?',
  MA06: '두 선택지 중 어느 쪽이 이번에 지키고 싶은 가치에 더 가까울까요?',
  MA07: '여러 방향으로 흩어진 힘을 오늘 어디에 먼저 쏟아볼까요?',
  MA08: '힘으로 밀어붙이지 않고도 내 입장을 지킬 문장을 어떻게 말해볼까요?',
  MA09: '다른 사람 의견을 듣기 전에 혼자 20분 정리해 보고 싶은 질문은 뭘까요?',
  MA10: '달라진 상황에서 내 손으로 조정할 수 있는 한 가지는 뭘까요?',
  MA11: '결정하기 전에 같은 기준을 나 자신과 상대에게 모두 적용해 보면 어때요?',
  MA12: '결정을 조금 미루고 상대의 입장에서 보면 어떤 선택지가 새로 보일까요?',
  MA13: '다음 단계로 가기 전에 분명하게 마무리하고 싶은 것은 뭘까요?',
  MA14: '한 번에 다 바꾸기 전에, 양쪽 모두 감당할 수 있도록 무엇을 조금만 조정해 볼까요?',
  MA15: '원해서 하고 있는 일과 습관 때문에 계속하는 일을 하나씩 나눠 적어볼까요?',
  MA16: '이미 흔들리는 계획에서 당장 지켜야 할 한 가지와 내려놓을 한 가지는 뭘까요?',
  MA17: '회복하고 있다는 걸 다음 주에 알아차릴 수 있는 작은 신호는 뭘까요?',
  MA18: '지금 느끼는 두려움에서 확인한 사실과 예상하고 있는 일을 나눠 적어볼까요?',
  MA19: '잘 풀린 일을 구체적으로 하나 짚고, 무엇이 그 일을 가능하게 했는지 돌아볼까요?',
  MA20: '예전에도 마음에 걸렸고 지금도 다시 떠오르는 일에 어떤 답을 줄 수 있을까요?',
  MA21: '이 일을 끝냈다고 말하려면 남은 어느 조각을 정리하면 될까요?',
  WA01: '흥미가 생긴 일을 15분짜리 실험으로 시작한다면 뭘 해볼까요?',
  WA02: '멀리 있는 목표까지 가는 두 경로의 첫 단계를 나란히 적어볼까요?',
  WA03: '이미 시작한 일의 결과를 기다리면서 무엇을 준비해 둘까요?',
  WA04: '지금 갖춘 기반에서 함께 기뻐하고 싶은 사람은 누구인가요?',
  WA05: '의견이 다른 사람과도 합의할 수 있는 목표 한 가지는 뭘까요?',
  WA06: '이번 성취에 기여한 행동 중 다시 써먹고 싶은 것은 뭘까요?',
  WA07: '지켜야 할 내 입장과 양보할 수 있는 부분을 어떻게 구분할까요?',
  WA08: '속도가 붙은 일 중 먼저 답해야 할 연락은 무엇인가요?',
  WA09: '계속해 나가려면 지켜야 하는 휴식이나 경계가 있나요?',
  WA10: '혼자 떠안은 책임 하나를 덜어내거나 나눌 수 있을까요?',
  WAPA: '아직 잘 모르지만 가볍게 탐색해 볼 주제는 뭘까요?',
  WAKN: '의욕이 앞서기 전에 확인해 둘 최소 조건 한 가지는 뭘까요?',
  WAQU: '나답게 제안하거나 표현할 수 있는 일은 무엇인가요?',
  WAKI: '내가 그리고 있는 방향을 다른 사람이 이해할 한 문장으로 적어볼까요?',
  CU01: '지금 막 생긴 감정에 이름을 붙이면 어떤 단어가 맞을까요?',
  CU02: '서로 원하는 것을 추측하는 대신 어떤 질문을 건넬 수 있을까요?',
  CU03: '함께 기뻐할 작은 소식을 나누고 싶은 사람은 누구인가요?',
  CU04: '관심이 줄어든 이유가 피곤함인지 실제로 방향을 바꾸고 싶은 건지 살펴볼까요?',
  CU05: '아쉬움을 인정하면서도 아직 남아 있는 도움 한 가지를 찾을 수 있을까요?',
  CU06: '예전의 다정했던 순간에서 오늘 가져오고 싶은 행동 하나는 뭘까요?',
  CU07: '좋아 보이는 선택지를 현실에서 시험해 볼 기준은 뭘까요?',
  CU08: '이미 충분히 애쓴 일 중 이제 손을 놓아도 되는 부분이 있을까요?',
  CU09: '더 채우기 전에 이미 만족하고 있던 것은 무엇이었나요?',
  CU10: '가까운 사람과 함께일 때 편안했던 순간을 다시 만들려면 무엇이 필요할까요?',
  CUPA: '새삼스럽게 다가온 마음을 말이나 글로 어떻게 표현해 볼까요?',
  CUKN: '마음에 둔 제안을 기대와 함께 실제로 할 수 있는 범위까지 말해볼까요?',
  CUQU: '상대의 마음을 들어주면서 내 감정도 잊지 않으려면 어떤 여유가 필요할까요?',
  CUKI: '마음이 가라앉은 뒤 다시 이야기할 수 있도록 지금 무엇을 할 수 있을까요?',
  SW01: '상황을 흐리게 만드는 말 대신 확인하고 싶은 사실 하나를 정해볼까요?',
  SW02: '결정을 미루는 이유를 적으면 어떤 정보가 더 필요할까요?',
  SW03: '속상했던 일을 피하지 않고 어떤 부분이 아팠는지 말해볼까요?',
  SW04: '결론을 내리기 전에 방해받지 않고 쉴 시간을 확보할 수 있을까요?',
  SW05: '이번에 이기기 위해 치러야 하는 대가가 지킬 만한 것인지 살펴볼까요?',
  SW06: '이동하거나 방향을 바꿀 때 챙겨 갈 것과 남겨 둘 것은 뭘까요?',
  SW07: '계획을 세울 때 아직 상대와 확인하지 않은 가정은 무엇인가요?',
  SW08: '실제로 넘을 수 없는 제약과 내가 어렵다고 지레 생각한 일을 가려볼까요?',
  SW09: '반복되는 걱정을 적은 뒤 내일 확인할 수 있는 것 하나를 골라볼까요?',
  SW10: '이미 끝난 일이 다시 시작되지 않으려면 무엇을 정리해 두면 될까요?',
  SWPA: '이미 안다고 생각하는 일에서 다시 확인할 질문은 뭘까요?',
  SWKN: '결정을 서두르기 전에 틀리면 곤란한 전제 하나를 확인해볼까요?',
  SWQU: '지켜야 할 경계를 단정하면서도 정중하게 어떻게 말할 수 있을까요?',
  SWKI: '어느 쪽에나 일관되게 적용할 판단 기준을 한 문장으로 적어볼까요?',
  PE01: '지금 가진 시간이나 자원으로 시험할 수 있는 구체적 기회는 뭘까요?',
  PE02: '동시에 다 하기 어려운 일 중 시간을 바꿔 배치할 수 있는 것은 뭘까요?',
  PE03: '내가 부족한 기술에 도움을 줄 사람에게 무엇을 부탁해볼까요?',
  PE04: '지키고 싶은 것과 잃을까 봐 놓지 못하는 것을 구분해볼까요?',
  PE05: '지금 부족한 자원이나 도움이 있다면 누구에게 작게 요청할 수 있을까요?',
  PE06: '도움을 주거나 받을 때 양쪽이 부담 없이 합의할 범위는 어디까지일까요?',
  PE07: '결과를 판단하기 전에 어느 날짜에 어떤 신호를 다시 확인해볼까요?',
  PE08: '계속 늘리고 싶은 기술에서 오늘 반복할 구체적인 동작은 뭘까요?',
  PE09: '스스로 만들어 온 여유를 어디에 써보고 싶나요?',
  PE10: '오래 함께 쓸 기반을 남기려면 어떤 습관이나 기록을 정리해둘까요?',
  PEPA: '새로 배우고 싶은 일을 이번 주 일정 속 어디에 놓을까요?',
  PEKN: '오래 이어가려면 한 번에 얼마나 하는 게 무리 없을까요?',
  PEQU: '내 생활을 돌보는 일 중 오늘 가장 손쉽게 마련할 수 있는 것은 뭘까요?',
  PEKI: '지금 쌓아 온 것을 지키면서 다음 목표를 위해 얼마만큼의 여유를 남겨둘까요?',
};

export function localDate(now = new Date(), offset = -now.getTimezoneOffset()) {
  return new Date(now.getTime() + offset * 60_000).toISOString().slice(0, 10);
}

function birthWallTime(date, time, today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < '1900-01-01' || date > today
    || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new Error('생년월일과 출생 시각을 확인해 주세요.');
  }
  const wall = new Date(`${date}T${time}:00Z`);
  if (!Number.isFinite(wall.getTime()) || wall.toISOString().slice(0, 10) !== date) {
    throw new Error('유효한 과거 날짜와 시간을 입력해 주세요.');
  }
  return wall.getTime();
}

function checkBirthInstant(timestamp, now) {
  if (timestamp > now.getTime()) throw new Error('유효한 과거 날짜와 시간을 입력해 주세요.');
  return new Date(timestamp);
}

export function birthInstant(date, time, offset, now = new Date()) {
  if (!Number.isInteger(offset) || offset < -720 || offset > 840) {
    throw new Error('출생 당시 UTC 시차를 확인해 주세요.');
  }
  const wall = birthWallTime(date, time, localDate(now, offset));
  return checkBirthInstant(wall - offset * 60_000, now);
}

function birthPeriod({ date, time, unknown, offset, timeZone }, now) {
  const birthTime = unknown ? '00:00' : time;
  if (!timeZone) {
    const start = birthInstant(date, birthTime, offset, now);
    return { start, nextDay: start.getTime() + dayMs };
  }
  const wall = birthWallTime(date, birthTime, dateInZone(now, timeZone));
  const start = checkBirthInstant(resolveZonedTime(wall, timeZone, unknown), now);
  if (unknown && dateInZone(start, timeZone) !== date) {
    throw new Error('이 지역에서 사용한 날짜인지 확인해 주세요.');
  }
  return { start, nextDay: unknown ? resolveZonedTime(wall + dayMs, timeZone, true) : undefined };
}

function placement(body, position) {
  const index = Math.floor(position.longitude / 30);
  return { body, ...position, index, sign: zodiac[index] };
}

export function currentSky(now = new Date()) {
  const { sun, moon } = ephemerisAt(now);
  return {
    currentSun: placement('태양', sun),
    currentMoon: placement('달', moon),
  };
}

export function createNatalChart(birth, now = new Date()) {
  const { unknown } = birth;
  const { start, nextDay } = birthPeriod(birth, now);
  const { sun, moon } = ephemerisAt(start);
  const natalSun = placement('태양', sun);
  if (unknown) {
    const end = new Date(Math.min(nextDay - 1, now.getTime()));
    const latestSun = placement('태양', ephemerisAt(end).sun);
    if (natalSun.index !== latestSun.index) natalSun.sign = `${natalSun.sign} · ${latestSun.sign} 경계`;
  }
  return { natalSun, natalMoon: unknown ? null : placement('달', moon), unknown };
}

export function createChart(birth, now = new Date()) {
  return { ...createNatalChart(birth, now), ...currentSky(now) };
}

export function shuffleDeck(cards, random = Math.random) {
  const deck = [...cards];
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  return deck;
}

export function createDraw(cards, count, random) {
  if (!Object.values(readingModes).some(mode => mode.count === count) || cards.length < count) {
    throw new RangeError('지원하지 않는 카드 배열');
  }
  return { deck: shuffleDeck(cards, random), selected: [], count, cursor: 0 };
}

export function moveDraw(draw, distance) {
  const length = draw.deck.length;
  draw.cursor = ((draw.cursor + distance) % length + length) % length;
}

export function toggleSelection(draw, index) {
  const card = draw.deck[index];
  if (!card) return false;
  const selectedIndex = draw.selected.indexOf(card);
  if (selectedIndex >= 0) {
    draw.selected.splice(selectedIndex, 1);
    return true;
  }
  if (draw.selected.length === draw.count) return false;
  draw.selected.push(card);
  return true;
}

function lunarPhaseReason(sun, moon) {
  const elongation = (moon.longitude - sun.longitude + 360) % 360;
  // Reserve the new-Moon label for conjunction itself and its immediate neighborhood.
  const nearest = Math.round(elongation / 45) % lunarPhaseRules.length;
  const phaseIndex = nearest === 0 && elongation >= 4 && elongation < 356
    ? (elongation < 180 ? 1 : 7)
    : nearest;
  const [phase, focus, lens] = lunarPhaseRules[phaseIndex];
  const light = (moon.illuminated * 100).toFixed(1);
  return {
    phase,
    focus,
    lens,
    text: `${phase} · 밝은 면 ${light}% (태양에서 달까지 황경 차 ${elongation.toFixed(1)}°). 이 리딩에서는 ‘${focus}’의 단서로 읽어요.`,
  };
}

const zodiacThemes = [
  ['새로운 시작을 마주하는 용기', '감정에 솔직하게 반응하는 힘'],
  ['오래 지킬 가치를 찾는 감각', '익숙한 일상에서 안정을 얻는 마음'],
  ['질문하고 연결하는 호기심', '말로 마음을 정리하는 능력'],
  ['가까운 사람을 보살피는 마음', '편안한 곳으로 돌아와 마음을 돌보는 힘'],
  ['자신을 드러내는 기쁨', '마음을 따뜻하게 표현하는 힘'],
  ['작은 차이를 살피는 세심함', '일상을 정돈하며 균형을 되찾는 힘'],
  ['서로의 관점을 잇는 균형감', '대화에서 마음의 균형을 찾는 힘'],
  ['겉모습 너머를 살피는 집중력', '감정의 깊이를 조용히 들여다보는 힘'],
  ['새로운 시야를 향해 나아가는 호기심', '낯선 가능성에서 마음을 환기하는 힘'],
  ['목표를 꾸준히 쌓아가는 끈기', '감정을 차분히 정리하는 힘'],
  ['익숙한 틀을 새롭게 보는 시선', '한 걸음 물러나 마음을 바라보는 힘'],
  ['풍부한 상상력', '분위기와 감정의 결을 느끼는 섬세함'],
];

/** @param {Pick<ReturnType<typeof createNatalChart>, 'natalSun' | 'natalMoon'>} natal */
export function describeNatalSky({ natalSun, natalMoon }) {
  if (natalMoon) {
    const [sunTheme] = zodiacThemes[natalSun.index];
    const [, moonTheme] = zodiacThemes[natalMoon.index];
    return `태양이 ${natalSun.sign}에, 달이 ${natalMoon.sign}에 머물던 하늘 아래 태어나셨네요. 점성술에서는 이 배치를 ‘${sunTheme}’, ‘${moonTheme}’의 조합으로 읽어요.`;
  }
  if (natalSun.sign.endsWith('경계')) {
    return `태양이 ${natalSun.sign}를 지나던 날에 태어나셨네요. 출생 시각을 몰라 태양의 두 가능성을 표시했어요.`;
  }
  return `태양이 ${natalSun.sign}에 있던 날에 태어나셨네요. 점성술에서는 ‘${zodiacThemes[natalSun.index][0]}’에 주목하는 배치예요. 출생 시각을 몰라 달 해석은 생략했어요.`;
}

/** @param {ReturnType<typeof currentSky>} sky */
export function describeDailySky({ currentSun, currentMoon }) {
  const phase = lunarPhaseReason(currentSun, currentMoon);
  const placement = currentSun.sign === currentMoon.sign
    ? `태양과 달이 모두 ${currentSun.sign}에 있는`
    : `${currentSun.sign}의 태양과 ${currentMoon.sign}의 달이 함께하는`;
  return `오늘은 ${placement} 날입니다. ${phase.phase}의 흐름에 맞춰 ‘${phase.focus}’에 마음을 기울여 보세요.`;
}

export function describeSkyMoments(chart) {
  return { birth: describeNatalSky(chart), today: describeDailySky(chart) };
}

function natalLunarReason(chart) {
  if (chart.unknown || !chart.natalMoon) return null;
  const delta = Math.abs(chart.currentMoon.longitude - chart.natalMoon.longitude);
  const separation = Math.min(delta, 360 - delta);
  const aspect = lunarAspects.find(([angle]) => Math.abs(angle - separation) <= lunarAspectOrb);
  if (!aspect) return null;
  const [angle, name, focus] = aspect;
  return {
    focus,
    label: '출생 달과의 각도',
    text: `현재 달(${chart.currentMoon.sign})과 출생 달(${chart.natalMoon.sign})의 황경 간격 ${separation.toFixed(1)}°를 ${name}(${angle}° ±${lunarAspectOrb}°)으로 읽어요. ${focus}`,
  };
}

export function explainReading(chart, cards) {
  const moon = chart.currentMoon;
  const phase = lunarPhaseReason(chart.currentSun, moon);
  const opening = `오늘의 달은 ${phase.phase}이며 황도 기준 ${moon.sign}에 있어요. 이 리딩에서는 ‘${phase.focus}’에 초점을 맞춰요.`;
  const spread = cards.length === 3;
  const cardSummary = spread
    ? `‘${cards[0].meaning}’에서 출발해 ‘${cards[1].meaning}’을 살피고, ‘${cards[2].meaning}’에서 다음 행동의 단서를 찾아봐요.`
    : `${cards[0].name_ko}에서 읽은 ‘${cards[0].meaning}’에 오늘의 관점을 적용해 봐요.`;
  const reasons = [{ label: '달의 위상', text: phase.text }];
  const natal = natalLunarReason(chart);
  if (natal) reasons.push({ label: natal.label, text: natal.text });
  for (const [index, card] of cards.entries()) {
    reasons.push({ label: spread ? spreadRoles[index] : '오늘의 카드', text: `${card.name_ko} · ${card.meaning}` });
  }
  const next = cards.at(-1);
  const cardQuestion = cardQuestions[next.id] ?? `‘${next.meaning}’이라는 주제를 오늘 가장 작게 실천할 방법은 뭘까요?`;
  return {
    summary: [opening, cardSummary, natal?.focus].filter(Boolean).join(' '),
    reasons,
    question: `${phase.lens} ${cardQuestion}`,
  };
}

export function interpret(chart, cards) {
  return explainReading(chart, cards).summary;
}

export function explainFortune(chart, cards) {
  if (chart.today) {
    const daily = explainReading({ ...chart, ...chart.today }, cards);
    const [card] = cards;
    return {
      synthesis: [daily.summary],
      cardReadings: [{
        text: `이 카드가 비추는 주제는 ‘${card.meaning}’이에요. 오늘 할 일이나 나눌 대화 중 이 주제와 맞닿는 장면을 하나 떠올려 보세요.`,
        question: null,
      }],
      reasons: daily.reasons,
      question: daily.question,
    };
  }

  const mode = readingModes[chart.mode];
  const annual = chart.mode === 'annual';
  const span = annual ? '2027년의 선택' : '지나온 경험과 앞으로의 선택';
  const theme = chart.natalMoon
    ? zodiacThemes[chart.natalMoon.index][1]
    : chart.natalSun.sign.endsWith('경계') ? null : zodiacThemes[chart.natalSun.index][0];
  const [first, second, third, fourth, fifth] = cards.map(card => `${card.name_ko}의 ‘${card.meaning}’`);
  const synthesis = annual ? [
    `2027년의 주제는 ${first}에서 시작해요. 이 주제를 어디에 적용할지 막막하다면 ${second}에서 기회의 단서를 찾아보세요. 올해 검토하고 있는 선택 하나에서 두 카드의 주제가 만나는 지점을 짚는 거예요.`,
    `그 지점을 행동으로 옮길 때는 ${third}이라는 주제에 비춰 봐요. 관심 있는 기회 가운데 이 주제를 실제로 시험할 수 있는 작은 행동 하나를 정하고, 해 본 뒤에 무엇이 달라졌는지 돌아보세요.`,
  ] : [
    `과거의 주제는 ${first}, 현재의 주제는 ${second}이에요. 지난 경험이 지금의 선택에 어떤 영향을 줬는지 살펴보세요. 서로 다른 시기의 두 장면을 ${third}이라는 관점에서 돌아보면 어떤 반응이나 선택이 되풀이됐나요?`,
    `${fourth}에서 그 패턴을 다룰 때 써 본 강점이나 도움을 떠올려 보세요. 앞으로의 방향을 보여주는 ${fifth}에 비춰, 비슷한 상황이 다시 왔을 때 유지할 행동 하나와 바꿔 볼 행동 하나를 골라 보세요.`,
  ];
  const contexts = annual
    ? ['올해 우선순위를 정할 때 이 주제를 기준으로 살펴봐요.', '어떤 제안이나 계획을 직접 시험할 가치가 있는지 이 주제에 비춰 보세요.', '관심이 가는 기회를 계속할 수 있는 작은 행동으로 옮길 때 참고해요.']
    : ['지난 선택을 이해하는 실마리로 읽어요.', '요즘 에너지를 쓰고 있는 관계나 일에 이 주제를 비춰 보세요.', '비슷한 순간에 되풀이된 반응을 알아보는 단서로 삼아요.', '어려운 상황에서 이미 해 본 일이나 활용할 수 있는 도움을 찾아보세요.', '지금까지 살펴본 경험과 강점을 다음 선택에 어떻게 쓸지 생각해 보세요.'];
  const cardReadings = cards.map((card, index) => ({
    text: `이 자리에서는 ‘${card.meaning}’에 주목해요. ${contexts[index]}`,
    question: cardQuestions[card.id]?.replace(/오늘 |이번 주에 |이번 주 |내일 |다음 주에 /g, '') ?? mode.prompts[index],
  }));
  return {
    synthesis,
    cardReadings,
    reasons: [
      { label: '출생 하늘', text: describeNatalSky(chart) },
      { label: '카드 배치', text: `${mode.roles.join(' → ')} 순서로, 각 카드의 상징을 해당 질문에 연결해 읽어요.` },
    ],
    question: theme
      ? `출생 하늘에서 읽은 ‘${theme}’을 떠올려 보세요. 이 힘을 ${span}에 어떻게 연결하고 싶나요?`
      : `카드에 비춰 ${span}을 돌아봤을 때, 가장 중요하게 지키고 싶은 가치는 무엇인가요?`,
  };
}
