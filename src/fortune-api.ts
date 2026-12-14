import type { Chart, FortuneReport, ReadingMode, RevealedCard } from './view-model';

const fortuneTypes = {
  daily: 'DAILY',
  annual: 'NEW_YEAR_2027',
  life: 'LIFE_OVERVIEW',
} as const;
const zodiacSigns = [
  'ARIES', 'TAURUS', 'GEMINI', 'CANCER', 'LEO', 'VIRGO',
  'LIBRA', 'SCORPIO', 'SAGITTARIUS', 'CAPRICORN', 'AQUARIUS', 'PISCES',
] as const;
type ZodiacSign = (typeof zodiacSigns)[number];
type Session = { sessionId: string; positionCount: number; roles: string[]; fortuneType: string; state: string };
type Selection = { role: string; card: RevealedCard };

export class FortuneSessionMissing extends Error {
  constructor() {
    super('카드 세션이 만료되었거나 사라졌어요. 해석을 다시 요청하면 고른 위치로 이어갈 수 있어요.');
  }
}

async function send<T>(path: string, method: 'POST' | 'PUT', body: object, signal: AbortSignal): Promise<T> {
  const response = await fetch(`./api/v1/${path}`, {
    method, signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!response.ok) {
    const problem: { code?: string } | null = await response.json().catch(() => null);
    if (response.status === 404 && problem?.code === 'DRAW_SESSION_NOT_FOUND') throw new FortuneSessionMissing();
    if (response.status === 409) throw new Error('이미 확정된 카드 세션이에요. 처음으로 돌아가 다시 시작해 주세요.');
    if (problem?.code === 'NO_PUBLISHED_KNOWLEDGE' || problem?.code === 'KNOWLEDGE_UNAVAILABLE') {
      throw new Error('지금은 해석 자료를 불러올 수 없어요. 잠시 후 다시 시도해 주세요.');
    }
    throw new Error('운세 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
  return response.json().catch(() => { throw new Error('운세 서버의 응답을 읽을 수 없어요. 다시 시도해 주세요.'); });
}

export async function openFortuneSession(mode: ReadingMode, count: number, signal: AbortSignal) {
  const session = await send<Session>(
    'fortune-draw-sessions', 'POST', { fortuneType: fortuneTypes[mode] }, signal,
  );
  if (session.state !== 'OPEN' || session.fortuneType !== fortuneTypes[mode] || !session.sessionId
    || session.positionCount !== 78 || !Array.isArray(session.roles) || session.roles.length !== count) {
    throw new Error('카드 세션을 열 수 없어요. 다시 시도해 주세요.');
  }
  return session;
}

export async function requestFortuneReport(chart: Chart, sessionId: string, positions: number[],
  requestId: string, signal: AbortSignal) {
  const sunSign = zodiacSigns[chart.natalSun.index];
  if (!sunSign || chart.natalSun.sign.endsWith('경계')) {
    throw new Error('태양 별자리를 확정하려면 출생 시각이 필요해요. 처음으로 돌아가 시각을 입력해 주세요.');
  }
  const natal: { sunSign: ZodiacSign; moonLongitudeDeg?: number; moonSign?: ZodiacSign } = { sunSign };
  if (chart.natalMoon) {
    if (chart.mode === 'daily') natal.moonLongitudeDeg = chart.natalMoon.longitude;
    else natal.moonSign = zodiacSigns[chart.natalMoon.index];
  }

  const selection = await send<{ state: string; selections: Selection[] }>(
    `fortune-draw-sessions/${encodeURIComponent(sessionId)}/selection`, 'PUT', { positions }, signal,
  );
  if (selection.state !== 'SELECTED' || !Array.isArray(selection.selections) || selection.selections.length !== positions.length
    || selection.selections.some(({ card }, index) => card.position !== positions[index])) {
    throw new Error('선택한 카드 순서를 확인하지 못했어요. 다시 시도해 주세요.');
  }
  const report = await send<FortuneReport>('fortune-readings', 'POST', {
    requestId, drawSessionId: sessionId, natal,
    ...(chart.today ? { at: chart.today.observedAt.toISOString() } : {}),
  }, signal);
  if (report.readingId !== requestId || report.fortuneType !== fortuneTypes[chart.mode]
    || typeof report.summary?.text !== 'string' || typeof report.synthesis?.text !== 'string'
    || !Array.isArray(report.evidence) || !Array.isArray(report.reflections) || !Array.isArray(report.cards)
    || report.cards.length !== positions.length || report.cards.some(({ role, card, celestialConnections }, index) => {
      const selected = selection.selections[index];
      return role !== selected.role || card.position !== selected.card.position || card.cardId !== selected.card.cardId
        || card.orientation !== selected.card.orientation || !Array.isArray(celestialConnections);
    })) {
    throw new Error('카드와 해석 결과가 일치하지 않아요. 다시 시도해 주세요.');
  }
  return report;
}
