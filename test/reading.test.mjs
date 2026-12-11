import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { birthInstant, createChart, createDraw, currentSky, describeSkyMoments, explainReading, interpret, localDate, moveDraw, toggleSelection } from '../src/reading.mjs';
import { dateInZone } from '../src/birth-time-zone.mjs';
import { currentPlanets, setDe440Table } from '../src/ephemeris.mjs';
import { deckCardPose } from '../src/deck-wheel.mjs';
import { projectOrbit } from '../src/sky.mjs';
import { moonLighting } from '../src/surfaces.mjs';
import { buildPreview } from '../scripts/build.mjs';
import { createAppServer } from '../server.mjs';

const cards = JSON.parse(await readFile(new URL('../assets/cards.json', import.meta.url), 'utf8'));
const now = new Date('2026-12-07T01:00:00Z');

test('deck preserves all 78 card identities and interpretation metadata', async () => {
  const manifest = JSON.parse(await readFile(new URL('../../astral-archive/data/cards-78.json', import.meta.url), 'utf8').catch(() => 'null'));
  assert.equal(cards.length, 78);
  assert.equal(new Set(cards.map(card => card.id)).size, 78);
  assert.ok(cards.every(card => card.name_ko && card.meaning && card.symbols.length));
  if (manifest) assert.deepEqual(cards.map(card => card.id), manifest.map(card => card.id));
});

test('birth dates use the entered UTC offset, including midnight rollover', () => {
  assert.equal(localDate(now, -480), '2026-12-06');
  assert.equal(birthInstant('2000-01-01', '03:15', 540, now).toISOString(), '1999-12-31T18:15:00.000Z');
  assert.throws(() => birthInstant('2026-12-07', '12:00', 540, now));
  assert.throws(() => birthInstant('2025-02-29', '07:00', 540, now));
  assert.throws(() => birthInstant('2024-02-29', '24:00', 540, now));
  assert.throws(() => birthInstant('2000-01-01', '03:15', Infinity, now));
});

test('birth region uses its historical offset and determines the local date limit', () => {
  const instant = new Date('2026-12-07T02:00:00Z');
  assert.equal(dateInZone(instant, 'America/New_York'), '2026-12-06');
  assert.equal(dateInZone(instant, 'Asia/Seoul'), '2026-12-07');

  const cases = [
    ['2024-01-15', 'America/New_York', -300],
    ['2024-07-15', 'America/New_York', -240],
    ['1955-01-15', 'Asia/Seoul', 510],
  ];
  for (const [date, timeZone, offset] of cases) {
    const birth = { date, time: '12:00' };
    assert.deepEqual(createChart({ ...birth, timeZone }, now), createChart({ ...birth, offset }, now));
  }
});

test('birth region handles skipped and repeated hours at a clock change', () => {
  const timeZone = 'America/New_York';
  assert.throws(() => createChart({ date: '2024-03-10', time: '02:30', timeZone }, now), /없었던 시각/);
  assert.throws(() => createChart({ date: '2024-11-03', time: '01:30', timeZone }, now), /같은 시각이 두 번/);
  const birth = { date: '2024-11-03', time: '01:30' };
  assert.notEqual(createChart({ ...birth, offset: -240 }, now).natalMoon.longitude,
    createChart({ ...birth, offset: -300 }, now).natalMoon.longitude);
  assert.equal(createChart({ date: '2018-11-04', timeZone: 'America/Sao_Paulo', unknown: true }, now).natalMoon, null);
  assert.throws(() => createChart({ date: '2011-12-30', timeZone: 'Pacific/Apia', unknown: true }, now), /사용한 날짜/);
});

test('known birth time affects lunar position and unknown time omits natal Moon', () => {
  const birth = { date: '2000-01-01', time: '12:00', offset: 0, unknown: false };
  const chart = createChart(birth, now);
  assert.ok(Math.abs(chart.natalSun.longitude - 280.37) < 0.1);
  assert.equal(chart.natalSun.source, 'jpl-elements');
  assert.ok(Math.abs(chart.natalMoon.longitude - 223.32) < 0.25);
  assert.equal(chart.natalMoon.source, 'schlyter-model');
  assert.notEqual(chart.natalMoon.longitude, createChart({ ...birth, time: '20:00' }, now).natalMoon.longitude);
  assert.equal(createChart({ ...birth, unknown: true, time: null }, now).natalMoon, null);
});

test('reports both natal solar signs if birth time is unknown on a crossing day', () => {
  const chart = createChart({ date: '2024-03-20', unknown: true, offset: 0 }, now);
  assert.equal(chart.natalSun.sign, '물고기자리 · 양자리 경계');
});

test('the two sky stories describe calculated placements and avoid unknown Moon and cusp claims', () => {
  const observedAt = new Date('2026-12-09T00:41:00Z');
  const birth = { date: '2000-02-29', time: '15:37', timeZone: 'Asia/Seoul' };
  const story = describeSkyMoments(createChart(birth, observedAt));
  assert.match(story.birth, /물고기자리.*염소자리.*태어나셨네요/);
  assert.match(story.today, /^오늘은 태양과 달이 모두 사수자리에 있는 날입니다/);

  const unknown = describeSkyMoments(createChart({ ...birth, date: '2024-03-20', unknown: true, offset: 0, timeZone: undefined }, observedAt));
  assert.match(unknown.birth, /물고기자리 · 양자리 경계/);
  assert.doesNotMatch(unknown.birth, /달이|상상력/);
  assert.equal(unknown.today, story.today);
});

test('cards stay unique and reachable in a full cyclic draw', () => {
  const draw = createDraw(cards, 3, () => 0.42);
  assert.notDeepEqual(draw.deck, cards);
  assert.deepEqual(new Set(draw.deck), new Set(cards));
  const visible = new Set();
  moveDraw(draw, -1);
  assert.equal(draw.cursor, 77);
  for (let step = 0; step < 78; step++) {
    moveDraw(draw, 1);
    visible.add(draw.deck[draw.cursor].id);
  }
  assert.equal(visible.size, 78);
  assert.equal(draw.cursor, 77);
});

test('all 78 wheel positions wrap and seven front cards remain selectable at each viewport', () => {
  for (const width of [320, 390, 1040]) {
    const ring = Array.from({ length: 78 }, (_, index) => deckCardPose(index, 0, 78, width, 350));
    assert.equal(new Set(ring.map(({ x, y }) => `${x},${y}`)).size, 78);
    assert.deepEqual(ring.map((pose, index) => pose.front ? index : null).filter(index => index !== null),
      [0, 1, 2, 3, 75, 76, 77]);
    assert.deepEqual(deckCardPose(77, 77, 78, width, 350), ring[0]);
    assert.ok(ring[39].scale < ring[0].scale);
    assert.ok(ring.every(pose => Math.abs(pose.x) < width / 2));
  }
});

test('one-, three-, and five-card readings enforce the limit and allow deselection', () => {
  for (const count of [1, 3, 5]) {
    const draw = createDraw(cards, count, () => 0.42);
    for (let index = 0; index < count; index++) assert.ok(toggleSelection(draw, index));
    assert.equal(toggleSelection(draw, count), false);
    assert.ok(toggleSelection(draw, 0));
    assert.ok(toggleSelection(draw, 77));
    assert.equal(draw.selected.length, count);
    assert.equal(new Set(draw.selected).size, count);
  }
});

test('interpretation reflects the selected card and current Moon', () => {
  const birth = { date: '2000-01-01', time: '12:00', offset: 540 };
  const chart = createChart(birth, now);
  const reading = interpret(chart, [cards[0]]);
  assert.ok(reading.includes(cards[0].meaning));
  assert.ok(reading.includes(chart.currentMoon.sign));
  assert.notEqual(reading, interpret(chart, [cards[2]]));
  const movedMoon = createChart(birth, new Date(now.getTime() + 5 * 86_400_000));
  assert.notEqual(reading, interpret(movedMoon, [cards[0]]));
});

test('explained readings connect lunar evidence to a question specific to the selected card', () => {
  const timestamp = new Date('2026-12-07T02:00:00Z');
  const chart = createChart({ date: '1997-04-12', offset: 540, unknown: true }, timestamp);
  const temperance = cards.find(card => card.id === 'MA14');
  const rest = cards.find(card => card.id === 'SW04');
  const balanced = explainReading(chart, [temperance]);
  const restorative = explainReading(chart, [rest]);
  assert.equal(balanced.summary, interpret(chart, [temperance]));
  assert.ok(balanced.summary.includes(chart.currentMoon.sign));
  assert.ok(balanced.reasons.some(({ text }) => text.includes(temperance.name_ko) && text.includes(temperance.meaning)));
  assert.ok(balanced.reasons.some(({ text }) => text.includes('3.7%')));
  assert.ok(!balanced.reasons.some(({ label }) => label.includes('출생 달')));
  assert.ok(balanced.question.trim() && restorative.question.trim());
  assert.notEqual(balanced.question, restorative.question);
});

test('the same card asks a phase-dependent question, including a thin waning Moon', () => {
  const anchor = cards.find(card => card.id === 'MA09');
  const options = { date: '1997-04-12', time: '15:40', offset: 540 };
  const waning = explainReading(createChart(options, new Date('2026-12-07T05:40:00Z')), [anchor]);
  const waxing = explainReading(createChart(options, new Date('2026-12-11T06:00:00Z')), [anchor]);
  assert.match(waning.reasons[0].text, /^그믐달/);
  assert.match(waxing.reasons[0].text, /^초승달/);
  assert.notEqual(waning.question, waxing.question);
});

test('three-card evidence preserves each spread role and uses the final card for the next step', () => {
  const chart = createChart({ date: '1997-04-12', time: '15:40', offset: 540 }, now);
  const selected = [cards[0], cards[14], cards[30]];
  const reading = explainReading(chart, selected);
  for (const card of selected) {
    assert.ok(reading.reasons.some(({ text }) => text.includes(card.name_ko) && text.includes(card.meaning)));
  }
  assert.equal(reading.question, explainReading(chart, selected.slice(-1)).question);
  assert.notEqual(reading.question, explainReading(chart, selected.slice(0, 1)).question);
});

test('birth-Moon evidence uses shortest circular distance and a bounded angle', () => {
  const chart = createChart({ date: '1997-04-12', time: '15:40', offset: 540 }, now);
  const assessment = longitude => explainReading({
    ...chart,
    currentMoon: { ...chart.currentMoon, longitude: 2 },
    natalMoon: { ...chart.natalMoon, longitude },
  }, [cards[0]]).reasons.find(({ label }) => label === '출생 달과의 각도');
  assert.match(assessment(357).text, /5\.0°/);
  assert.equal(assessment(356.9), undefined);
});

test('standalone preview embeds its deck, backgrounds and body artwork', async () => {
  const preview = await buildPreview();
  for (const name of ['astral-field', 'archive-paper', 'archive-leather', 'study-plate', 'study-plate-mobile',
    'sapphire-setting', 'reading-night-sky', 'reading-card-frame']) {
    const background = await readFile(new URL(`../assets/${name}.webp`, import.meta.url));
    assert.ok(preview.includes(`data:image/webp;base64,${background.toString('base64')}`), name);
  }
  for (const name of ['sun', 'moon']) {
    const image = preview.match(new RegExp(`<img\\b[^>]*\\bid="${name}-art"[^>]*>`))?.[0];
    assert.match(image ?? '', /\bsrc="data:image\/webp;base64,[A-Za-z0-9+/=]+"/);
  }
  for (const name of ['reading-title-ko.woff2', 'reading-title-year.woff2']) {
    const font = await readFile(new URL(`../assets/${name}`, import.meta.url));
    assert.ok(preview.includes(`data:font/woff2;base64,${font.toString('base64')}`), name);
  }
  assert.match(preview, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.doesNotMatch(preview, /\bid="(?:instrument-art|study-props|study-materials|parchment-canvas)"|\/assets\/(?:armillary|first-sky|study-materials|celestial-orbits(?:-mobile)?)\.webp/);
  assert.doesNotMatch(preview, /url\(['"]?\.\/assets\//);
  assert.doesNotMatch(preview, /\bsrc="\.\/(?:src|assets)\/|\bhref="\.\/styles/);
  const embedded = preview.match(/id="deck-data">([\s\S]+?)<\/script>/)[1];
  assert.deepEqual(JSON.parse(embedded), cards);
  const script = preview.match(/<script type="module">([\s\S]+?)<\/script>/)[1];
  assert.doesNotMatch(script, /^\s*import\s+.+\sfrom\s/m);
  assert.match(script, /WebGLRenderer/);
  assert.match(script, /function\s+geocentricStars\s*\(/);
  assert.match(script, /function\s+explainReading\s*\(/);
  const parse = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: script, encoding: 'utf8' });
  assert.equal(parse.status, 0, parse.stderr);
});

test('dev server exposes the astronomy modules and body textures', async () => {
  const serve = createAppServer().listeners('request')[0];
  for (const [url, type] of [
    ['/src/app.mjs', 'text/javascript; charset=utf-8'],
    ['/src/moon-data.mjs', 'text/javascript; charset=utf-8'],
    ['/src/ephemeris.mjs', 'text/javascript; charset=utf-8'],
    ['/src/observatory.mjs', 'text/javascript; charset=utf-8'],
    ['/assets/astral-field.webp', 'image/webp'],
    ['/assets/archive-paper.webp', 'image/webp'],
    ['/assets/archive-leather.webp', 'image/webp'],
    ['/assets/study-plate.webp', 'image/webp'],
    ['/assets/study-plate-mobile.webp', 'image/webp'],
    ['/assets/sapphire-setting.webp', 'image/webp'],
    ['/assets/sun.webp', 'image/webp'],
    ['/assets/moon.webp', 'image/webp'],
    ['/assets/reading-title-ko.woff2', 'font/woff2'],
    ['/assets/reading-title-year.woff2', 'font/woff2'],
    ['/assets/reading-font-licenses.txt', 'text/plain; charset=utf-8'],
  ]) {
    let status;
    let contentType;
    const response = {
      writeHead(code, headers) { status = code; contentType = headers?.['Content-Type']; return this; },
      end() {},
    };
    await serve({ url, method: 'HEAD' }, response);
    assert.equal(status, 200, url);
    assert.equal(contentType, type, url);
  }
});


test('JPL Earth-Moon fit places the Sun near the vernal equinox', () => {
  // USNO Earth's Seasons lists the 2024 March equinox at 03:06 UT on March 20.
  const { currentSun } = currentSky(new Date('2024-03-20T03:06:00Z'));
  assert.equal(currentSun.source, 'jpl-elements');
  assert.ok(Math.min(currentSun.longitude, 360 - currentSun.longitude) < .03);
  assert.ok(currentSun.distance > 148_000_000 && currentSun.distance < 150_000_000);
});

test('JPL planet fit returns the five map planets only in its supported years', () => {
  const expected = ['수성', '금성', '화성', '목성', '토성'];
  for (const time of ['1800-01-01T00:00:00Z', '2026-12-07T12:00:00Z', '2050-12-31T23:59:59Z']) {
    const planets = currentPlanets(new Date(time));
    assert.deepEqual(planets.map(body => body.body), expected);
    for (const body of planets) {
      assert.equal(body.source, 'jpl-elements');
      assert.ok(body.longitude >= 0 && body.longitude < 360);
      assert.ok(Number.isFinite(body.latitude) && body.distance > 0);
    }
  }
  for (const time of ['1799-12-31T23:59:59Z', '2051-01-01T00:00:00Z']) {
    assert.deepEqual(currentPlanets(new Date(time)), []);
  }
});

test('JPL planet fit reproduces the close Jupiter–Saturn conjunction', () => {
  // NAIF WebGeocalc example: ~0.10° apparent separation at 18:10 UTC.
  const [, , , jupiter, saturn] = currentPlanets(new Date('2020-12-21T18:10:00Z'));
  const separation = Math.hypot(jupiter.longitude - saturn.longitude, jupiter.latitude - saturn.latitude);
  assert.ok(separation > .06 && separation < .16);
});

test('bundled NASA SVS data reproduces published lunar phase and distance', () => {
  // NASA SVS 5587: 07 Dec 2026 00:00 UT and 02:00 UT.
  const midnight = currentSky(new Date('2026-12-07T00:00:00Z')).currentMoon;
  assert.equal(midnight.source, 'nasa-svs');
  assert.ok(Math.abs(midnight.illuminated - .0402) < 1e-10);
  assert.ok(Math.abs(midnight.distance - 400_570) < 1);

  const betweenSamples = currentSky(new Date('2026-12-07T02:00:00Z')).currentMoon;
  assert.ok(Math.abs(betweenSamples.illuminated - .0371) < .0002);
  assert.ok(Math.abs(betweenSamples.distance - 400_781) < 10);
  assert.ok(betweenSamples.longitude > midnight.longitude);
  assert.equal(betweenSamples.sign, '전갈자리');
});

test('Moon close-up lighting preserves the published shadow and changes from waning to waxing', () => {
  const crescent = currentSky(new Date('2026-12-07T02:00:00Z'));
  const waxing = currentSky(new Date('2026-12-12T02:00:00Z'));
  const waningLighting = moonLighting(crescent.currentSun, crescent.currentMoon);
  const waxingLighting = moonLighting(waxing.currentSun, waxing.currentMoon);
  assert.ok(Math.abs((1 + waningLighting.z) / 2 - crescent.currentMoon.illuminated) < 1e-10);
  assert.ok(Math.abs(Math.hypot(...Object.values(waningLighting)) - 1) < 1e-10);
  assert.ok(waningLighting.x < 0 && waxingLighting.x > 0);
});

test('NASA SVS lookup uses both coverage endpoints and wraps right ascension continuously', () => {
  const moonAt = timestamp => currentSky(new Date(timestamp)).currentMoon;
  for (const time of ['2026-11-26T00:00:00Z', '2026-12-31T18:00:00Z']) {
    assert.equal(moonAt(time).source, 'nasa-svs');
  }
  for (const time of ['2026-11-25T23:59:59Z', '2026-12-31T18:00:01Z']) {
    const moon = moonAt(time);
    assert.equal(moon.source, 'schlyter-model');
    assert.ok(moon.illuminated >= 0 && moon.illuminated <= 1);
  }
  const noon = moonAt('2026-12-17T12:00:00Z').longitude;
  const mid = moonAt('2026-12-17T15:00:00Z').longitude;
  const evening = moonAt('2026-12-17T18:00:00Z').longitude;
  const delta = (earlier, later) => (later - earlier + 360) % 360;
  assert.ok(delta(noon, mid) > 1 && delta(noon, mid) < 2);
  assert.ok(delta(mid, evening) > 1 && delta(mid, evening) < 2);
});

test('optional DE440s table uses its published binary contract and takes priority', t => {
  t.after(() => setDe440Table(null));
  assert.throws(() => setDe440Table(new Uint8Array(32)), /Invalid DE440s/);
  // Synthetic rows exercise reading/priority only. The optional real kernel is not in this fixture.
  const bytes = new Uint8Array(293_669 * 20);
  const table = new DataView(bytes.buffer);
  [280, .01, 223, -5.1, .23].forEach((value, column) => table.setFloat32(column * 4, value, true));
  setDe440Table(bytes);
  const { currentSun, currentMoon } = currentSky(new Date('1899-12-30T00:00:00Z'));
  assert.equal(currentSun.source, 'jpl-de440s');
  assert.equal(currentMoon.source, 'jpl-de440s');
  assert.equal(currentSun.longitude, 280);
  assert.equal(currentMoon.longitude, 223);
  assert.ok(Math.abs(currentMoon.illuminated - .23) < 1e-6);
});

test('live sky is independent from birth input and updates across time', () => {
  const live = currentSky(now);
  const later = currentSky(new Date(now.getTime() + 60_000));
  assert.notEqual(live.currentMoon.longitude, later.currentMoon.longitude);
  assert.notEqual(live.currentSun.longitude, later.currentSun.longitude);
  assert.deepEqual(live, {
    currentSun: createChart({ date: '1997-04-12', time: '12:00', offset: 540 }, now).currentSun,
    currentMoon: createChart({ date: '1997-04-12', time: '12:00', offset: 540 }, now).currentMoon,
  });
});

test('inclined orbit projects near and far sides at different scales', () => {
  const near = projectOrbit(Math.PI / 2, 200, .8, -.2);
  const far = projectOrbit(-Math.PI / 2, 200, .8, -.2);
  assert.ok(near.depth > 0 && far.depth < 0);
  assert.ok(Math.hypot(near.x, near.y) > Math.hypot(far.x, far.y));
});
