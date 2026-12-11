const day = 86_400_000;
const formatters = new Map();

export class LocalBirthTimeError extends Error {}

function offsetAt(instant, timeZone) {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' });
    formatters.set(timeZone, formatter);
  }
  const name = formatter.formatToParts(instant).find(part => part.type === 'timeZoneName').value;
  if (name === 'GMT') return 0;
  const parts = /^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(name);
  if (!parts) throw new LocalBirthTimeError('이 지역의 UTC 시차를 직접 입력해 주세요.');
  const [, sign, hours, minutes, seconds = 0] = parts;
  const difference = (Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)) * 1000;
  return sign === '-' ? -difference : difference;
}

export function dateInZone(instant, timeZone) {
  return new Date(instant.getTime() + offsetAt(instant, timeZone)).toISOString().slice(0, 10);
}

export function resolveZonedTime(wall, timeZone, dayStart = false) {
  const offsets = new Set([wall - day, wall, wall + day].map(instant => offsetAt(instant, timeZone)));
  const candidates = [...offsets].map(offset => wall - offset).sort((a, b) => a - b);
  const matches = candidates.filter(instant => instant + offsetAt(instant, timeZone) === wall);

  if (dayStart) {
    if (matches.length) return matches[0];
    // If the clock skips midnight, find the first instant at or after the local day boundary.
    let [before, after] = [candidates[0], candidates.at(-1)];
    while (after - before > 1) {
      const middle = Math.floor((before + after) / 2);
      if (middle + offsetAt(middle, timeZone) < wall) before = middle;
      else after = middle;
    }
    return after;
  }

  if (matches.length === 0) {
    throw new LocalBirthTimeError('시계가 앞당겨져 이 지역에 없었던 시각이에요. 기록된 출생 시각을 확인해 주세요.');
  }
  if (matches.length > 1) {
    throw new LocalBirthTimeError('시계가 되돌아가 같은 시각이 두 번 있었어요. 당시 UTC 시차를 직접 입력해 주세요.');
  }
  return matches[0];
}
