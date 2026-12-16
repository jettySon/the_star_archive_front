import { ephemerisAt } from './ephemeris.mjs';
import { dateInZone, resolveZonedTime } from './birth-time-zone.mjs';

const dayMs = 86_400_000;
export const zodiac = '양자리 황소자리 쌍둥이자리 게자리 사자자리 처녀자리 천칭자리 전갈자리 사수자리 염소자리 물병자리 물고기자리'.split(' ');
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
  },
  life: {
    title: '내 운세 총합',
    intro: '태어난 날의 하늘과 카드 다섯 장으로 과거부터 앞으로의 방향까지 살펴봐요.',
    count: 5,
    roles: ['과거', '현재', '반복되는 패턴', '내가 가진 힘', '앞으로의 방향'],
  },
});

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
  return { observedFrom: start, observedUntil: unknown ? new Date(Math.min(nextDay - 1, now.getTime())) : start, natalSun, natalMoon: unknown ? null : placement('달', moon), unknown };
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
