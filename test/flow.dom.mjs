import test from 'node:test';
import assert from 'node:assert/strict';
import { Quaternion } from 'three';
import { build } from 'esbuild';
import { buildPreview } from '../scripts/build.mjs';
import { createRequire } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { currentSky } from '../src/reading.mjs';
import { catalogConstellations, geocentricStars, observableStars, visibleConstellations } from '../src/observatory.mjs';
import { buildConstellationField, pickConstellation } from '../src/constellation-field.mjs';
import { celestialCenter } from '../src/star-map.mjs';

const require = createRequire(import.meta.url);
const { JSDOM } = require(process.env.JSDOM_MODULE ?? 'jsdom');
const preview = await buildPreview();
const seoulSite = { latitude: 37.5665, longitude: 126.978 };

function catalogGroupsAt(timestamp) {
  return catalogConstellations(geocentricStars(new Date(timestamp)));
}

function shownGroupButtons(list) {
  return [...list.querySelectorAll('button:not([hidden])')];
}

function assertShownGroups(list, expected) {
  const buttons = shownGroupButtons(list);
  assert.ok(buttons.every(button => !button.disabled));
  assert.deepEqual(buttons.map(button => button.textContent.trim()).sort(), expected);
}

function assertAimedAt(direction, group) {
  const target = celestialCenter(group.stars);
  assert.equal(direction.textContent, `적경 ${Math.round(target.rightAscension) % 360}° · 적위 ${Math.round(target.declination)}°`);
}

function setSkyLayout(window, width = 1060, height = 600, left = 190, top = 120) {
  const measure = window.HTMLElement.prototype.getBoundingClientRect;
  window.HTMLElement.prototype.getBoundingClientRect = function () {
    if (this.id !== 'sky-view') return measure.call(this);
    return { width, height, x: left, y: top, left, top, right: left + width, bottom: top + height };
  };
}

function setClientDimension(window, id, property, value) {
  const base = Object.getOwnPropertyDescriptor(window.Element.prototype, property).get;
  Object.defineProperty(window.HTMLElement.prototype, property, {
    configurable: true,
    get() { return this.id === id ? value : base.call(this); },
  });
}

function openApp(t, setup = () => {}) {
  const dom = new JSDOM(preview, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://star-archive.invalid/' });
  t.after(() => dom.window.close());
  const { window } = dom;
  window.HTMLCanvasElement.prototype.getContext = () => null;
  window.scrollTo = () => {};
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  window.fetch = () => { throw new Error('Standalone flow unexpectedly accessed a network'); };
  setSkyLayout(window);
  setup(window);
  window.eval(window.document.querySelector('script[type="module"]').textContent);
  return window;
}

function setClock(window, timestamp) {
  const utc = Date.parse(timestamp);
  const NativeDate = window.Date;
  window.Date = class extends NativeDate {
    constructor(...args) { super(...(args.length ? args : [utc])); }
    static now() { return utc; }
  };
}

const updateScreen = () => new Promise(resolve => setImmediate(resolve));

async function waitForScreen(check) {
  for (let attempt = 0; attempt < 50 && !check(); attempt++) await delay(10);
  return check();
}

async function fillBirth(window, timeKnown, mode = 'daily') {
  const document = window.document;
  const id = value => document.getElementById(value);
  document.querySelector(`[data-fortune="${mode}"]`).click();
  id('birth-date').value = '1997-04-12';
  if (timeKnown) id('birth-time').value = '15:40';
  else id('unknown-time').click();
  id('birth-form').requestSubmit();
  await updateScreen();
  assert.ok(id('birth').hidden);
  assert.equal(id('chart').hidden, false);
  return id;
}

test('first screen follows the device clock and shows the live sky before any birth input', t => {
  let now = Date.parse('2026-12-07T14:59:59.000Z');
  const ticks = [];
  const { document } = openApp(t, window => {
    const NativeDate = window.Date;
    window.Date = class extends NativeDate {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    };
    window.setInterval = (callback, interval) => {
      ticks.push({ callback, interval });
      return ticks.length;
    };
  });
  assert.equal(document.body.dataset.stage, 'birth');
  assert.equal(document.getElementById('birth-dialog').open, false);
  assert.equal(document.getElementById('birth-form').hidden, true);
  assert.equal(document.getElementById('birth-date').value, '');
  assert.equal(document.getElementById('study').hidden, false);
  assert.equal(document.getElementById('sky-explorer').hidden, false);
  const time = document.getElementById('sky-time');
  assert.match(time.textContent, /KST/);
  assert.equal(Date.parse(time.dateTime), now);
  const originalTime = time.textContent;
  const positions = document.getElementById('sky-positions');
  const { currentSun, currentMoon } = currentSky(new Date(now));
  assert.ok(positions.textContent.includes(currentSun.sign));
  assert.ok(positions.textContent.includes(currentMoon.sign));

  const refresh = ticks.find(({ interval }) => interval === 1000);
  assert.ok(refresh, 'Live clock schedules a one-second update');
  now += 1000;
  refresh.callback();
  assert.equal(Date.parse(time.dateTime), now);
  assert.notEqual(time.textContent, originalTime);
  assert.equal(document.getElementById('birth-date').max, '2026-12-08');
});

test('the Earth-centered sky starts aimed at a constellation from the full catalog', t => {
  const time = '2026-12-07T01:45:00.000Z';
  const window = openApp(t, window => setClock(window, time));
  const { document } = window;
  const list = document.getElementById('live-constellations');
  const detail = document.getElementById('live-constellation-detail');
  const view = document.getElementById('sky-view');
  const direction = document.getElementById('sky-direction');
  const groups = catalogGroupsAt(time);
  const expected = groups.toSorted((a, b) => b.segments.length - a.segments.length)[0];
  assert.equal(document.getElementById('observing-city'), null);
  assertShownGroups(list, groups.map(group => group.name).sort());
  assert.deepEqual(shownGroupButtons(list).filter(button => button.getAttribute('aria-pressed') === 'true')
    .map(button => button.dataset.constellation), [expected.id]);
  assert.ok(detail.textContent.includes(expected.name));
  assert.equal(document.getElementById('reset-sky').hidden, false);
  assert.equal(shownGroupButtons(document.getElementById('constellation-targets')).length, 0);
  assertAimedAt(direction, expected);

  const next = shownGroupButtons(list).find(button => button.dataset.constellation !== expected.id);
  assert.ok(next);
  const previousDirection = direction.textContent;
  next.click();
  assert.deepEqual(shownGroupButtons(list).filter(button => button.getAttribute('aria-pressed') === 'true')
    .map(button => button.textContent.trim()), [next.textContent.trim()]);
  assert.ok(detail.textContent.includes(next.textContent.trim()));
  assert.doesNotMatch(detail.textContent, /지평선|맨눈/);
  assertAimedAt(direction, groups.find(group => group.id === next.dataset.constellation));
  assert.notEqual(direction.textContent, previousDirection);
  assert.equal(document.body.dataset.stage, 'birth');

  assert.equal(view.tabIndex, 0);
  const originalDirection = direction.textContent;
  const turn = new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true });
  view.dispatchEvent(turn);
  assert.equal(turn.defaultPrevented, true);
  assert.notEqual(direction.textContent, originalDirection);
  const keyDirection = direction.textContent;
  const pointer = { pointerId: 2, isPrimary: true, button: 0, buttons: 1, clientY: 80 };
  view.dispatchEvent(new window.PointerEvent('pointerdown', { ...pointer, clientX: 120 }));
  view.dispatchEvent(new window.PointerEvent('pointermove', { ...pointer, clientX: 200 }));
  view.dispatchEvent(new window.PointerEvent('pointerup', { ...pointer, clientX: 200 }));
  assert.notEqual(direction.textContent, keyDirection);
  const afterDrag = direction.textContent;
  for (let step = 0; step < 30; step++) {
    view.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
  }
  assert.equal(direction.textContent, afterDrag, 'Horizontal rotation comes back around after 360°');
});

test('every visible constellation has a sky marker with name preview, visit, and return', t => {
  const time = '2026-12-07T01:45:00.000Z';
  const window = openApp(t, window => setClock(window, time));
  const { document } = window;
  const id = value => document.getElementById(value);
  const stars = geocentricStars(new Date(time));
  const groups = catalogConstellations(stars);
  const skyView = id('sky-view');
  const markers = id('constellation-targets');
  const tooltip = id('constellation-tooltip');
  const tooltipName = id('constellation-tooltip-name');
  const visit = id('visit-constellation');
  const reset = id('reset-sky');
  const markerFor = group => markers.querySelector(`button[data-constellation="${group.id}"]`);

  assert.equal(shownGroupButtons(markers).length, 0);
  reset.click();
  assert.deepEqual(shownGroupButtons(markers).map(button => button.dataset.constellation).sort(),
    groups.map(group => group.id).sort());
  assert.ok(groups.every(group => markerFor(group).getAttribute('aria-label').includes(group.name)));
  skyView.focus();
  assert.equal(tooltip.hidden, true);
  assert.equal(reset.hidden, true);

  const group = groups[1];
  const marker = markerFor(group);
  marker.dispatchEvent(new window.PointerEvent('pointerenter', { pointerType: 'mouse' }));
  assert.equal(tooltipName.textContent, group.name);
  assert.equal(tooltip.hidden, false);
  assert.equal(visit.hidden, true);
  skyView.dispatchEvent(new window.PointerEvent('pointerleave', { pointerType: 'mouse' }));
  assert.equal(tooltip.hidden, true);

  marker.focus();
  assert.equal(tooltipName.textContent, group.name);
  assert.equal(tooltip.hidden, false);
  marker.click();
  assert.equal(visit.hidden, false);
  assert.equal(document.activeElement, visit);

  const bounds = skyView.getBoundingClientRect();
  const field = buildConstellationField({ stars, groups, overview: true }, { orientation: new Quaternion() }, bounds);
  const [fromId, toId] = field.groups[0].segments[0];
  const from = field.stars.get(fromId);
  const to = field.stars.get(toId);
  const x = (from.x + to.x) / 2;
  const y = (from.y + to.y) / 2;
  assert.equal(pickConstellation(field, x, y)?.id, groups[0].id);
  skyView.dispatchEvent(new window.PointerEvent('click', {
    pointerType: 'touch', detail: 1, bubbles: true, clientX: bounds.left + x, clientY: bounds.top + y,
  }));
  assert.equal(tooltipName.textContent, groups[0].name);
  assert.equal(visit.hidden, false);
  assert.equal(reset.hidden, true);

  visit.click();
  assert.equal(tooltip.hidden, true);
  assert.equal(shownGroupButtons(markers).length, 0);
  assert.equal(reset.hidden, false);
  assert.equal(document.activeElement, id('sky-view'));
  assertAimedAt(id('sky-direction'), groups[0]);

  reset.click();
  assert.equal(reset.hidden, true);
  assert.equal(document.activeElement, markerFor(groups[0]));
  assert.equal(shownGroupButtons(markers).length, groups.length);
});

test('the fortune menu opens the birth form alongside the live sky', t => {
  const window = openApp(t);
  const { document } = window;
  const id = name => document.getElementById(name);
  const dialog = id('birth-dialog');
  const form = id('birth-form');
  const daily = document.querySelector('[data-fortune="daily"]');
  const dateTrigger = id('birth-date-trigger');
  const datePanel = id('birth-date-panel');

  assert.equal(dialog.tagName, 'DIALOG');
  assert.equal(form.hidden, true);
  assert.deepEqual([...id('fortune-options').querySelectorAll('button')].map(button => button.textContent), [
    '오늘의 운세 1장', '2027 신년운세 3장', '내 운세 총합 5장',
  ]);
  assert.equal(daily.getAttribute('aria-haspopup'), 'dialog');
  assert.equal(daily.getAttribute('aria-controls'), dialog.id);
  daily.click();
  assert.equal(dialog.open, true);
  assert.equal(id('fortune-heading').textContent, '오늘의 운세');
  assert.equal(form.hidden, false);
  assert.equal(document.activeElement, dateTrigger);
  id('close-birth').click();
  assert.equal(form.hidden, true);
  assert.equal(dialog.open, false);
  assert.equal(document.activeElement, daily);

  const annual = document.querySelector('[data-fortune="annual"]');
  annual.click();
  assert.equal(id('fortune-heading').textContent, '2027 신년운세');
  assert.equal(id('birth-submit-label').textContent, '태어난 날의 하늘 보기');
  id('close-birth').click();
  assert.equal(document.activeElement, annual);

  daily.click();
  dateTrigger.click();
  assert.equal(datePanel.hidden, false);
  document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  assert.equal(datePanel.hidden, true);
  assert.equal(dialog.open, true);
  assert.equal(document.activeElement, dateTrigger);
  dateTrigger.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  assert.equal(dialog.open, false);
  assert.equal(document.activeElement, daily);

  assert.equal(id('study').hidden, false);
  assert.equal(id('sky-explorer').hidden, false);
  assert.equal(shownGroupButtons(id('live-constellations')).length, catalogGroupsAt('2026-12-07T01:45:00.000Z').length);
  const motion = id('study-motion');
  assert.equal(motion.textContent, '장면 멈추기');
  motion.click();
  assert.equal(motion.textContent, '장면 움직이기');
  motion.click();
  assert.equal(motion.textContent, '장면 멈추기');
});

test('custom birth pickers submit a valid leap date and exact minute as ISO values', async t => {
  const window = openApp(t, window => setClock(window, '2026-12-07T02:00:00.000Z'));
  const { document } = window;
  const id = name => document.getElementById(name);
  const dateTrigger = id('birth-date-trigger');
  const datePanel = id('birth-date-panel');
  const timeTrigger = id('birth-time-trigger');
  const timePanel = id('birth-time-panel');
  const date = id('birth-date');
  const time = id('birth-time');
  const form = id('birth-form');
  const unknown = id('unknown-time');

  document.querySelector('[data-fortune="daily"]').click();
  assert.equal(date.min, '1900-01-01');
  assert.equal(date.max, '2026-12-07');
  dateTrigger.click();
  assert.equal(dateTrigger.getAttribute('aria-expanded'), 'true');
  assert.equal(datePanel.querySelector('.picker-day[data-date="2026-12-08"]').disabled, true);
  const chooseYear = year => {
    datePanel.querySelector('.picker-period-trigger[data-period="year"]').click();
    const yearInput = datePanel.querySelector('.picker-year-input');
    yearInput.value = String(year);
    yearInput.dispatchEvent(new window.Event('input', { bubbles: true }));
    datePanel.querySelector('.picker-year-go').click();
  };
  const chooseMonth = month => {
    datePanel.querySelector(`.picker-choice-grid[data-view="month"] .picker-choice[data-value="${month}"]`).click();
  };
  chooseYear(1900);
  chooseMonth(1);
  assert.equal(datePanel.querySelector('.picker-nav[data-direction="previous"]').disabled, true);
  chooseYear(2000);
  chooseMonth(2);
  datePanel.querySelector('.picker-day[data-date="2000-02-29"]').click();
  assert.equal(date.value, '2000-02-29');

  dateTrigger.click();
  timeTrigger.click();
  assert.equal(datePanel.hidden, true);
  assert.equal(timePanel.hidden, false);
  const enterTimePart = (field, value) => {
    id(field).value = value;
    id(field).dispatchEvent(new window.Event('input', { bubbles: true }));
  };
  const confirmTime = timePanel.querySelector('.picker-time-confirm');
  enterTimePart('birth-time-hour', '15');
  enterTimePart('birth-time-minute', '60');
  assert.equal(confirmTime.disabled, true);
  enterTimePart('birth-time-minute', '37');
  confirmTime.click();
  assert.equal(time.value, '15:37');

  timeTrigger.click();
  unknown.click();
  assert.equal(timeTrigger.disabled, true);
  assert.equal(timeTrigger.getAttribute('aria-expanded'), 'false');
  assert.equal(timePanel.hidden, true);
  const unknownBirth = new window.FormData(form);
  assert.equal(unknownBirth.get('date'), '2000-02-29');
  assert.equal(unknownBirth.has('time'), false);
  unknown.click();
  assert.equal(timeTrigger.disabled, false);
  assert.equal(new window.FormData(form).get('time'), '15:37');
  form.requestSubmit();
  await updateScreen();
  assert.equal(id('birth-dialog').open, false);
  assert.equal(id('chart').hidden, false);
  assert.ok(id('chart').querySelector('[aria-label=달]'));
});

test('the Earth-centered sky includes constellations below the former city horizon', t => {
  const present = '2026-12-07T01:45:00.000Z';
  const window = openApp(t, window => setClock(window, present));
  const { document } = window;
  const id = name => document.getElementById(name);
  const time = id('sky-time');
  const list = id('live-constellations');
  const catalog = catalogGroupsAt(present);
  const orion = catalog.find(group => group.id === 'orion');
  const localGroups = visibleConstellations(observableStars(new Date(present), seoulSite));

  assert.ok(orion);
  assert.ok(localGroups.every(group => group.id !== orion.id), 'Orion was below the former Seoul horizon');
  assert.equal(Date.parse(time.dateTime), Date.parse(present));
  assertShownGroups(list, catalog.map(group => group.name).sort());
  id('reset-sky').click();
  const marker = id('constellation-targets').querySelector(`button[data-constellation="${orion.id}"]`);
  assert.ok(marker && !marker.hidden);
  marker.click();
  id('visit-constellation').click();

  assert.equal(id('birth').hidden, false);
  assert.equal(id('birth-dialog').open, false);
  assert.equal(id('live-constellations').querySelector(`[data-constellation="${orion.id}"]`).getAttribute('aria-pressed'), 'true');
  assertAimedAt(id('sky-direction'), orion);
});

test('live sky lets users inspect one body at a time', t => {
  const { document } = openApp(t, window => setClock(window, '2026-12-07T02:00:00Z'));
  const sun = document.getElementById('inspect-sun');
  const moon = document.getElementById('inspect-moon');
  const inspection = document.getElementById('planet-inspection');
  const name = document.getElementById('planet-name');
  const detail = document.getElementById('sky-detail');
  const source = document.getElementById('sky-source');
  const previewCanvas = document.getElementById('planet-preview');
  const direction = document.getElementById('sky-direction');
  const startingDirection = direction.textContent;
  assert.equal(inspection.hidden, true);
  assert.equal(detail.hidden, true);
  assert.equal(previewCanvas.tagName, 'CANVAS');

  sun.click();
  assert.equal(sun.getAttribute('aria-pressed'), 'true');
  assert.equal(moon.getAttribute('aria-pressed'), 'false');
  assert.equal(inspection.hidden, false);
  assert.equal(detail.hidden, false);
  assert.equal(name.textContent, '태양');
  assert.match(source.textContent, /JPL/);
  assert.notEqual(direction.textContent, startingDirection);

  moon.click();
  assert.equal(sun.getAttribute('aria-pressed'), 'false');
  assert.equal(moon.getAttribute('aria-pressed'), 'true');
  assert.equal(detail.hidden, false);
  assert.equal(name.textContent, '달');
  assert.match(detail.textContent, /밝은 면\s+3\.7%/);
  assert.match(source.textContent, /NASA SVS/);

  moon.click();
  assert.equal(moon.getAttribute('aria-pressed'), 'false');
  assert.equal(inspection.hidden, true);
  assert.equal(detail.hidden, true);
  assert.equal(direction.textContent, startingDirection);
});

test('known birth time reaches single-card reading through keyboard navigation', async t => {
  const window = openApp(t);
  const id = await fillBirth(window, true);
  assert.equal(id('chart').querySelector('time').dateTime, '1997-04-12T15:40');
  assert.match(id('chart').querySelector('.journal-list').textContent, /태양양자리/);
  id('chart').querySelector('[aria-label=토성]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await updateScreen();
  assert.equal(id('chart').querySelector('[aria-label=토성]').getAttribute('aria-pressed'), 'true');
  id('chart').querySelector('.journal-switch button:last-child').click();
  await updateScreen();
  assert.match(id('chart').querySelector('time').textContent, /KST/);
  assert.ok(id('chart').querySelector('[aria-label=해왕성]'));
  assert.equal(id('chart').querySelector('.chart-draw').textContent.trim(), '카드 1장 뽑기');
  id('chart').querySelector('.chart-draw').click();
  await updateScreen();
  assert.equal(id('position'), null);
  assert.equal(id('shuffle').classList.contains('constellation-action--primary'), false);
  assert.ok(id('reveal').classList.contains('constellation-action--primary'));
  assert.equal(window.document.querySelector('.deck-style-options'), null);
  assert.equal(id('wheel').querySelector('.fan-card[tabindex="0"]').dataset.index, '0');
  id('wheel').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  await updateScreen();
  const card = window.document.activeElement;
  assert.equal(card.getAttribute('aria-label'), '덱의 78번째 카드');
  card.click();
  await updateScreen();
  id('reveal').click();
  await updateScreen();
  assert.equal(id('reading').hidden, false);
  assert.equal(id('reading-title').textContent, '오늘의 운세');
  assert.equal(id('reading').querySelectorAll('.reading-spread-card').length, 1);
  assert.match(id('reading-unavailable').textContent, /서버에서 실행/);
  assert.equal(id('reading-lead'), null);
  assert.equal(id('reading-evidence'), null);
  assert.equal(id('reading').querySelector('button'), null);
  id('restart').click();
  await updateScreen();
  assert.equal(id('birth').hidden, false);
});

test('the annual forecast omits today and supports three-card drag navigation and restart', async t => {
  const window = openApp(t, window => {
    setClock(window, '2026-12-07T01:45:00.000Z');
    setClientDimension(window, 'wheel', 'clientWidth', 360);
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
  });
  const id = await fillBirth(window, false, 'annual');
  assert.match(id('chart').querySelector('.journal-list').textContent, /달시각 미상/);
  assert.equal(id('chart').querySelectorAll('.journal-switch button').length, 1);
  assert.equal(id('chart').querySelector('.chart-draw').textContent.trim(), '카드 3장 뽑기');
  id('chart').querySelector('.chart-draw').click();
  await updateScreen();
  const wheel = id('wheel');
  assert.deepEqual([...window.document.querySelectorAll('.deck-tools > #shuffle, .deck-controls > #reveal')].map(button => button.id), ['shuffle', 'reveal']);
  wheel.setPointerCapture = () => {};
  function drag(type, x) {
    wheel.dispatchEvent(new window.PointerEvent(type, { bubbles: true, pointerId: 1, isPrimary: true, clientX: x }));
  }
  drag('pointerdown', 200);
  drag('pointermove', 90);
  assert.equal(wheel.querySelector('.fan-card[tabindex="0"]').dataset.index, '0');
  drag('pointerup', 90);
  await updateScreen();
  assert.equal(wheel.querySelector('.fan-card[tabindex="0"]').dataset.index, '3');
  assert.equal(id('reveal').disabled, true);
  assert.equal(wheel.querySelectorAll('.fan-card').length, 78);
  assert.equal(wheel.querySelectorAll('.fan-card[data-front]').length, 7);
  const center = wheel.querySelector('.fan-card[data-index="3"]');
  center.click();
  await updateScreen();
  assert.equal(center.getAttribute('aria-pressed'), 'true');
  assert.doesNotMatch(center.textContent, /✓/);
  id('shuffle').click();
  await updateScreen();
  assert.equal(id('progress').textContent, '3장 중 0장 선택');
  assert.equal(id('shuffle-status').textContent, '78장을 다시 섞었어요.');
  for (const card of [...wheel.querySelectorAll('.fan-card[data-front]')].slice(1, 4)) card.click();
  await updateScreen();
  assert.equal(id('progress').textContent, '3장 중 3장 선택');
  id('reveal').click();
  await updateScreen();
  const spread = [...id('reading').querySelectorAll('.reading-spread-card')];
  assert.deepEqual(spread.map(card => card.style.animationDelay), ['80ms', '230ms', '380ms']);
  assert.equal(id('reading-title').textContent, '2027 신년운세');
  assert.equal(id('reading-title').querySelector('.reading-title-year').textContent, '2027');
  assert.deepEqual(spread.map(card => card.querySelector('p').textContent), [
    '올해의 주제', '열어볼 기회', '실천 방향',
  ]);
  assert.equal(id('reading-cards-heading'), null);
  id('restart').click();
  await updateScreen();
  assert.equal(id('birth').hidden, false);
  assert.equal(id('study').hidden, false);
  assert.equal(id('sky-explorer').hidden, false);
  assert.equal(id('reset-sky').hidden, false);
  assert.equal(shownGroupButtons(id('live-constellations')).filter(button => button.getAttribute('aria-pressed') === 'true').length, 1);
  assert.equal(shownGroupButtons(id('constellation-targets')).length, 0);
  assert.equal(id('birth-dialog').open, false);
  assert.equal(id('birth-date').value, '');
  assert.equal(id('birth-time').disabled, false);
  assert.equal(id('birth-time').required, true);
  assert.equal(window.document.activeElement.dataset.fortune, 'annual');
});

test('the life forecast presents all five roles and starts with a clean deck after restarting', async t => {
  const window = openApp(t, window => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
  });
  const id = await fillBirth(window, true, 'life');
  assert.equal(id('chart-heading').textContent, '내 운세 총합');
  assert.equal(id('chart').querySelectorAll('.journal-figure > svg').length, 1);
  assert.ok(id('chart').querySelector('[aria-label=달]'));
  id('chart').querySelector('.chart-draw').click();
  await updateScreen();
  const cards = [...id('wheel').querySelectorAll('.fan-card[data-front]')];
  for (const card of cards.slice(0, 6)) card.click();
  await updateScreen();
  assert.equal(id('progress').textContent, '5장 중 5장 선택');
  assert.equal(cards[5].getAttribute('aria-pressed'), 'false');
  cards[1].click();
  await updateScreen();
  assert.equal(id('reveal').disabled, true);
  cards[5].click();
  await updateScreen();
  id('reveal').click();
  await updateScreen();
  assert.equal(id('reading-title').textContent, '내 운세 총합');
  const spread = [...id('reading').querySelectorAll('.reading-spread-card:not([hidden])')];
  assert.equal(spread.length, 5);
  assert.deepEqual(spread.map(card => card.querySelector('p').textContent), [
    '과거', '현재', '반복되는 패턴', '내가 가진 힘', '앞으로의 방향',
  ]);
  assert.equal(id('reading-lead'), null);
  id('restart').click();
  await updateScreen();
  assert.equal(id('birth').hidden, false);
  await fillBirth(window, true, 'life');
  assert.equal(id('chart').querySelectorAll('.journal-figure > svg').length, 1);
  id('chart').querySelector('.chart-draw').click();
  await updateScreen();
  assert.equal(id('progress').textContent, '5장 중 0장 선택');
});

test('the result view renders the supplied fortune report without local interpretation', async () => {
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL('../src/reading-view.tsx', import.meta.url))],
    bundle: true, write: false, format: 'cjs', platform: 'node', packages: 'external', jsx: 'automatic',
  });
  const componentModule = { exports: {} };
  new Function('module', 'require', outputFiles[0].text)(componentModule, require);
  const { ReadingView } = componentModule.exports;
  const { createElement } = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const report = {
    readingId: 'test-report', fortuneType: 'DAILY',
    summary: { text: '응답 요약' },
    synthesis: { text: '응답 종합 해석' },
    cards: [{
      card: { cardId: 'MA04', position: 17, orientation: 'REVERSED' }, role: 'TODAY', roleLabel: '응답 카드 자리', symbolism: '응답 카드 상징',
      roleMeaning: '응답 카드 해석', lifeExample: '응답 생활 예시', celestialConnections: [{ text: '응답 천체 연결' }],
    }],
    reflections: [{ role: 'TODAY', question: '응답 성찰 질문', action: '응답 실천' }],
    evidence: [{ id: 'ASTROLOGY:test', kind: 'ASTROLOGY', text: '응답 천체 근거' }],
  };
  const result = JSDOM.fragment(renderToStaticMarkup(createElement(ReadingView, {
    chart: { mode: 'daily' }, cards: [{ id: 'MA04', name_ko: '황제' }], report,
  })));
  assert.equal(result.querySelector('#reading-unavailable'), null);
  assert.equal(result.querySelector('.reading-card-frame').textContent, '황제');
  assert.equal(result.querySelector('.reading-spread-card p').textContent, '응답 카드 자리 · 역방향');
  assert.deepEqual([...result.querySelectorAll('#reading-lead p')].map(p => p.textContent), ['응답 요약', '응답 종합 해석']);
  assert.match(result.querySelector('.reading-entry-copy').textContent, /응답 카드 해석.*응답 천체 연결/);
  assert.match(result.querySelector('.reading-reflection').textContent, /응답 성찰 질문.*응답 실천/);
  assert.match(result.querySelector('#reading-reasons').textContent, /응답 천체 근거/);
});

for (const missingAt of [null, 'selection', 'reading']) {
  test(missingAt ? `the connected draw replaces a missing session during ${missingAt}`
    : 'the connected draw retries a temporary failure with the same session and request ID', async t => {
    const requests = [];
    const sessionId = '00000000-0000-4000-8000-000000000001';
    const replacementId = '00000000-0000-4000-8000-000000000002';
    const drawPath = './api/v1/fortune-draw-sessions';
    const selectionPath = id => `${drawPath}/${id}/selection`;
    const readingPath = './api/v1/fortune-readings';
    const roles = ['YEAR_THEME', 'OPPORTUNITY', 'ACTION_DIRECTION'];
    const returnedCards = ['MA04', 'MA07', 'MA12'];
    const positions = [3, 1, 2];
    const selections = roles.map((role, index) => ({
      role, card: { position: positions[index], cardId: returnedCards[index], orientation: 'UPRIGHT' },
    }));
    const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
    const missingSession = () => reply({ code: 'DRAW_SESSION_NOT_FOUND' }, 404);
    let temporarilyUnavailable = true;
    const window = openApp(t, window => {
      const embedded = window.document.getElementById('deck-data');
      const cards = JSON.parse(embedded.textContent);
      embedded.remove();
      window.fetch = async (path, options) => {
        if (path === './assets/cards.json') return reply(cards);
        if (path === './assets/ephemeris.bin') return reply(null, 404);
        const body = JSON.parse(options.body);
        requests.push({ path, method: options.method, body });
        if (path === drawPath) {
          return reply({
            sessionId: requests.length === 1 ? sessionId : replacementId,
            positionCount: 78, roles, state: 'OPEN', fortuneType: 'NEW_YEAR_2027',
          });
        }
        if (path.endsWith('/selection')) {
          if (missingAt === 'selection' && path === selectionPath(sessionId)) return missingSession();
          return reply({ state: 'SELECTED', selections });
        }
        if (missingAt === 'reading' && body.drawSessionId === sessionId) return missingSession();
        if (temporarilyUnavailable) {
          temporarilyUnavailable = false;
          return reply({ code: 'KNOWLEDGE_UNAVAILABLE' }, 503);
        }
        return reply({
          readingId: body.requestId, fortuneType: 'NEW_YEAR_2027',
          summary: { text: '서버 요약' }, synthesis: { text: '세 자리의 서버 종합' },
          cards: selections.map(({ role, card }, index) => ({
            role, card, roleLabel: ['올해의 주제', '열어볼 기회', '실천 방향'][index],
            roleMeaning: `서버 카드 해석 ${index + 1}`, symbolism: '', lifeExample: '', celestialConnections: [],
          })),
          reflections: [], evidence: [],
        });
      };
    });
    const submit = window.document.querySelector('#birth-form [type="submit"]');
    assert.ok(await waitForScreen(() => !submit.disabled), 'The connected card catalog should enable the form');
    const id = await fillBirth(window, false, 'annual');
    id('chart').querySelector('.chart-draw').click();
    assert.ok(await waitForScreen(() => id('wheel')), window.document.querySelector('.fortune-feedback')?.textContent);
    for (const position of positions) id('wheel').querySelector(`[data-index="${position - 1}"]`).click();
    await updateScreen();
    id('reveal').click();
    const alert = await waitForScreen(() => window.document.querySelector('.fortune-feedback[role="alert"]'));
    assert.match(alert?.textContent ?? '', /해석 자료/);
    assert.equal(id('shuffle').getAttribute('aria-disabled'), 'true');
    assert.equal(id('reveal').textContent, '해석 다시 요청');
    id('reveal').click();
    assert.ok(await waitForScreen(() => id('reading')), 'The retried reading should be displayed');
    const activeSessionId = missingAt ? replacementId : sessionId;
    assert.deepEqual(requests.map(({ method, path }) => [method, path]), [
      ['POST', drawPath],
      ...(missingAt ? [
        ['PUT', selectionPath(sessionId)],
        ...(missingAt === 'reading' ? [['POST', readingPath]] : []),
        ['POST', drawPath],
      ] : []),
      ['PUT', selectionPath(activeSessionId)],
      ['POST', readingPath],
      ['PUT', selectionPath(activeSessionId)],
      ['POST', readingPath],
    ]);
    for (const { path, method, body } of requests) {
      if (path === drawPath) assert.deepEqual(body, { fortuneType: 'NEW_YEAR_2027' });
      if (method === 'PUT') assert.deepEqual(body, { positions });
    }
    const readings = requests.filter(request => request.path === readingPath);
    const reportRequest = readings.at(-1).body;
    assert.deepEqual(reportRequest, { requestId: reportRequest.requestId, drawSessionId: activeSessionId, natal: { sunSign: 'ARIES' } });
    assert.deepEqual(readings.at(-2).body, reportRequest);
    if (missingAt === 'reading') assert.notEqual(readings[0].body.requestId, reportRequest.requestId);
    assert.equal(id('reading-unavailable'), null);
    assert.match(id('reading-lead').textContent, /세 자리의 서버 종합/);
    assert.deepEqual([...id('reading').querySelectorAll('.reading-entry h3')].map(heading => heading.textContent), ['황제', '전차', '매달린 사람']);
    assert.match(id('reading').textContent, /서버 카드 해석 3/);
  });
}

test('without WebGL, the reduced-motion Canvas draws and reorients the rings, stars, and visible Sun', t => {
  const time = '2026-12-07T02:00:00Z';
  const viewport = { width: 320, height: 295 };
  const arcs = [];
  const paths = [];
  let path;
  let webglAttempts = 0;
  const noOp = () => {};
  const window = openApp(t, window => {
    setClock(window, time);
    const gradient = { addColorStop: noOp };
    const context = {
      arc: (...args) => arcs.push(args),
      drawImage: noOp,
      createRadialGradient: () => gradient,
      createLinearGradient: () => gradient,
      setTransform: noOp, clearRect: noOp, fillRect: noOp,
      fill: noOp, save: noOp, restore: noOp, translate: noOp, rotate: noOp,
      clip: noOp, scale: noOp, setLineDash: noOp,
      ellipse: noOp, rect: noOp, closePath: noOp,
      beginPath: () => { path = []; },
      moveTo: (x, y) => path.push([x, y]),
      lineTo: (x, y) => path.push([x, y]),
      stroke: () => paths.push(path),
    };
    window.WebGL2RenderingContext = class {};
    window.HTMLCanvasElement.prototype.getContext = function getContext(type) {
      if (this.id === 'sky-3d' && type === 'webgl2') webglAttempts += 1;
      return this.id === 'sky' ? context : null;
    };
    setClientDimension(window, 'sky', 'clientWidth', 320);
    setClientDimension(window, 'sky', 'clientHeight', 568);
    setSkyLayout(window, viewport.width, viewport.height, 0, 44);
    window.matchMedia = () => ({ matches: true, addEventListener: noOp });
    window.requestAnimationFrame = () => assert.fail('Reduced motion should skip the animation loop');
  });

  const { document } = window;
  assert.equal(webglAttempts, 1);
  assert.equal(document.getElementById('sky-3d').hidden, true);
  const starPoint = ([x, y]) => arcs.some(([cx, cy, radius]) => cx === x && cy === y && radius > 0 && radius < 5);
  const constellationLines = () => new Set(paths.filter(points => points.length === 2 && points.every(starPoint))
    .map(points => JSON.stringify(points)));
  const ringTraces = () => paths.filter(points => points.length > 20);
  const ringFits = traces => traces.every(trace => trace.every(([x, y]) =>
    x >= 0 && x <= viewport.width && y >= 0 && y <= viewport.height));
  const firstRings = ringTraces();
  const groups = catalogGroupsAt(time);
  const expectedLines = groups.reduce((total, group) => total + group.segments.length, 0);
  assert.ok(firstRings.length > 0, 'The instrument is drawn with sampled paths');
  assert.ok(ringFits(firstRings), 'The initial focused ring is inside the narrow layout');
  assert.ok(constellationLines().size > 0, 'The first view draws the default constellation');

  paths.length = 0;
  arcs.length = 0;
  document.getElementById('reset-sky').click();
  const overviewRings = ringTraces();
  assert.ok(overviewRings.length > 0);
  assert.ok(ringFits(overviewRings), 'The whole overview ring is inside the narrow layout');
  assert.equal(constellationLines().size, expectedLines, 'Every visible group is drawn in overview');

  paths.length = 0;
  arcs.length = 0;
  const next = shownGroupButtons(document.getElementById('live-constellations'))
    .find(button => button.getAttribute('aria-pressed') === 'false');
  assert.ok(next);
  next.click();
  const nextRings = ringTraces();
  assert.ok(nextRings.length > 0);
  assert.ok(ringFits(nextRings), 'The whole focused ring stays inside the narrow layout');
  assert.notDeepEqual(nextRings, overviewRings, 'The instrument changes orientation with the constellation');
  assert.ok(constellationLines().size > 0, 'The new constellation is drawn immediately in reduced motion');
  assert.equal(webglAttempts, 1, 'The fallback does not retry context initialization on every selection');

  const skyView = document.getElementById('sky-view');
  const turnUp = count => {
    for (let step = 0; step < count; step++) {
      paths.length = 0;
      arcs.length = 0;
      skyView.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    }
    const traces = ringTraces();
    assert.ok(traces.length > 0 && ringFits(traces), 'The tilted ring stays entirely inside the view');
    return {
      direction: document.getElementById('sky-direction').textContent,
      traces: traces.map(points => points.map(point => point.map(value => Number(value.toFixed(5))))),
    };
  };
  const start = turnUp(1);
  const opposite = turnUp(15);
  assert.notEqual(opposite.direction, start.direction, 'A half-turn can point to the opposite sky');
  assert.notDeepEqual(opposite.traces, start.traces, 'The ring turns with the sky on the vertical axis');
  assert.deepEqual(turnUp(15), start, 'The camera and rendered ring return after a full vertical turn');

  arcs.length = 0;
  document.getElementById('inspect-sun').click();
  assert.equal(document.getElementById('inspect-sun').getAttribute('aria-pressed'), 'true');
  assert.ok(arcs.some(([x, y, radius, start, end]) => Number.isFinite(x) && Number.isFinite(y)
    && radius >= 6 && start === 0 && end >= Math.PI * 2), 'A visible Sun is rendered as a disc');
});
