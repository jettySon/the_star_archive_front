import {connectProfiles} from './birth-profiles.mjs';
import { Quaternion } from 'three';
import { createNatalChart, currentSky, localDate, readingModes } from './reading.mjs';
import { createSky } from './sky.mjs';
import { currentPlanets, setDe440Table } from './ephemeris.mjs';
import { moonLighting } from './surfaces.mjs';
import { catalogConstellations, constellationGroups, geocentricPlanets, geocentricStars } from './observatory.mjs';
import { aimCelestialCamera, celestialCameraDirection, celestialCenter, rotateCelestialCamera } from './star-map.mjs';
import { buildConstellationField, pickConstellation } from './constellation-field.mjs';
import { createBirthDatePicker } from './birth-date-picker.mjs';
import { createBirthTimePicker } from './birth-time-picker.mjs';
import { dateInZone, LocalBirthTimeError } from './birth-time-zone.mjs';
import { createLibraryDome } from './library-dome.mjs';

export const sourceLabels = {
  'nasa-svs': 'NASA SVS 천체력 표',
  'jpl-elements': 'NASA JPL 공개 궤도 요소',
  'jpl-de440s': 'NASA JPL DE440s 천체력',
  'schlyter-model': '달 근사 모델',
};

/** Connect the canvas scene and date/time pickers to the mounted React observatory. */
export function mountObservatory(root, surfaces, onBirth) {
  const abort = new AbortController();
  const { signal } = abort;
  const listen = (target, event, handler) => target.addEventListener(event, handler, { signal });
  const byId = id => root.querySelector(`#${id}`);
  const form = byId('birth-form');
  const submit = form.querySelector('[type="submit"]');
  const birthDialog = byId('birth-dialog');
  const skyView = byId('sky-view');
  const constellationTargets = byId('constellation-targets');
  const constellationTooltip = byId('constellation-tooltip');
  const visitConstellation = byId('visit-constellation');
  const resetSkyButton = byId('reset-sky');
  const sky = createSky(byId('sky'), skyView, surfaces, byId('sky-3d'));
  const preview = byId('planet-preview');
  const previewContext = preview.getContext('2d');
  const updateLibraryDome = createLibraryDome(byId('library-dome'));
  const sceneMotion = byId('study-motion');
  const closeBirth = byId('close-birth');
  const fortuneHeading = byId('fortune-heading');
  const fortuneOptions = byId('fortune-options');
  const birthDate = byId('birth-date');
  const birthTime = byId('birth-time');
  const unknownTime = byId('unknown-time');
  const birthError = byId('form-error');
  const planetButtons = { currentSun: byId('inspect-sun'), currentMoon: byId('inspect-moon') };
  /** @type {keyof typeof readingModes | undefined} */
  let activeMode;
  let lastFortuneTrigger;

  const birthZone = byId('birth-zone');
  const manualZone = byId('manual-zone');
  const offsetInput = byId('birth-offset');

  function readUtcOffset() {
    const parts = /^([+-])(\d{2}):([0-5]\d)$/.exec(offsetInput.value.trim().replace('−', '-'));
    if (!parts) return null;
    const [, sign, hours, minutes] = parts;
    const offset = (Number(hours) * 60 + Number(minutes)) * (sign === '-' ? -1 : 1);
    return offset >= -720 && offset <= 840 ? offset : null;
  }

  let activeBirthPicker = null;
  const birthDatePicker = connectBirthPicker(birthDate, createBirthDatePicker, '날짜 선택', value => {
    const [year, month, day] = value.split('-').map(Number);
    return `${year}년 ${month}월 ${day}일`;
  });
  const birthTimePicker = connectBirthPicker(birthTime, createBirthTimePicker, '시간 선택');

  function connectBirthPicker(input, createPicker, placeholder, format = value => value) {
    const trigger = byId(`${input.id}-trigger`);
    const panel = byId(`${input.id}-panel`);
    const display = byId(`${input.id}-display`);
    const picker = { trigger, panel, control: createPicker(panel, input, value => {
      input.value = value;
      syncBirthPickerFields();
      clearBirthError();
      closeBirthPicker(true);
    }) };
    picker.sync = () => {
      display.textContent = input.disabled ? '시간 모름' : input.value ? format(input.value) : placeholder;
      trigger.disabled = input.disabled;
      trigger.toggleAttribute('data-filled', Boolean(input.value) && !input.disabled);
    };
    listen(trigger, 'click', () => {
      const wasOpen = activeBirthPicker === picker;
      closeBirthPicker();
      if (wasOpen) return;
      activeBirthPicker = picker;
      panel.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      picker.control.open();
      picker.control.focus();
    });
    return picker;
  }

  function closeBirthPicker(restoreFocus = false) {
    if (!activeBirthPicker) return;
    const { panel, trigger } = activeBirthPicker;
    activeBirthPicker = null;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus();
  }

  function syncBirthPickerFields() {
    birthTime.disabled = unknownTime.checked;
    birthTime.required = !unknownTime.checked;
    birthDatePicker.sync();
    birthTimePicker.sync();
  }

  function clearBirthError() {
    birthError.textContent = '';
    for (const trigger of [birthDatePicker.trigger, birthTimePicker.trigger, offsetInput]) {
      trigger.removeAttribute('aria-invalid');
      trigger.removeAttribute('aria-describedby');
    }
  }

  function reportBirthError(control, message) {
    clearBirthError();
    birthError.textContent = message;
    control.setAttribute('aria-invalid', 'true');
    control.setAttribute('aria-describedby', 'form-error');
    control.focus();
  }

  function updateDateLimit() {
    const now = new Date();
    const limit = birthZone.value === 'manual'
      ? localDate(now, readUtcOffset() ?? 0)
      : dateInZone(now, birthZone.value);
    if (birthDate.max === limit) return;
    birthDate.max = limit;
    if (activeBirthPicker === birthDatePicker) {
      birthDatePicker.control.open();
      birthDatePicker.control.focus();
    }
  }

  function syncBirthZone() {
    const isManual = birthZone.value === 'manual';
    manualZone.hidden = !isManual;
    offsetInput.disabled = !isManual;
    offsetInput.required = isManual;
    updateDateLimit();
  }

  listen(birthZone, 'change', () => {
    syncBirthZone();
    clearBirthError();
  });
  listen(offsetInput, 'input', () => {
    updateDateLimit();
    clearBirthError();
  });
  syncBirthZone();
  syncBirthPickerFields();

  const profiles=connectProfiles(form,listen,()=>{syncBirthZone();syncBirthPickerFields();clearBirthError();});

  listen(unknownTime, 'change', () => {
    if (activeBirthPicker === birthTimePicker) closeBirthPicker();
    syncBirthPickerFields();
    if (unknownTime.checked && birthTimePicker.trigger.hasAttribute('aria-invalid')) clearBirthError();
  });
  listen(form, 'click', event => {
    if (!activeBirthPicker) return;
    const path = event.composedPath();
    if (!path.includes(activeBirthPicker.panel) && !path.includes(activeBirthPicker.trigger)) closeBirthPicker();
  });

  const skyClock = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    second: '2-digit', hourCycle: 'h23',
  });
  let liveMinute = -1;
  let livePositions;
  let inspectedBody = null;
  let homeSky = null;
  let homeSelection = null;
  let homePointer = null;
  let homeOverview = false;
  let overviewBeforeInspection = false;
  let homeHovered = null;
  let homePinned = null;
  let homeField = null;
  let skyWasDragged = false;
  const overviewCamera = { orientation: new Quaternion(), zoom: .96 };
  aimCelestialCamera(overviewCamera, { rightAscension: 155, declination: 28 });
  const homeCamera = { orientation: overviewCamera.orientation.clone(), zoom: overviewCamera.zoom };

  function buildGeocentricSky(instant, positions) {
    const stars = geocentricStars(instant);
    const planets = geocentricPlanets(instant, { ...positions, planets: currentPlanets(instant, positions.currentSun) });
    return { stars, planets, groups: catalogConstellations(stars) };
  }

  function preferredGroup(groups, selected) {
    const chosen = groups.find(group => group.id === selected);
    return chosen ?? groups.reduce((best, group) => !best || group.segments.length > best.segments.length ? group : best, null);
  }

  function formatSkyDirection({ rightAscension, declination }) {
    return `적경 ${Math.round(rightAscension) % 360}° · 적위 ${Math.round(declination)}°`;
  }

  function describeConstellation(element, group) {
    const representative = group.stars.reduce((best, star) => !best || star.magnitude < best.magnitude ? star : best, null);
    if (!representative) {
      element.textContent = '표시할 대표 별이 없어요.';
      return;
    }
    const heading = group.name;
    const facts = `대표 별 ${group.stars.length}개 · ${representative.name} ${formatSkyDirection(representative)}`;
    if (element.textContent === heading + facts) return;
    const title = document.createElement('strong');
    title.textContent = heading;
    const text = document.createElement('span');
    text.textContent = facts;
    element.replaceChildren(title, text);
  }

  const homeConstellationList = byId('live-constellations');
  const homeConstellationButtons = new Map(constellationGroups.map(group => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'constellation-button';
    button.dataset.constellation = group.id;
    button.textContent = group.name;
    listen(button, 'click', () => focusHomeConstellation(group.id));
    return [group.id, button];
  }));

  const homeMarkers = new Map(constellationGroups.map(group => {
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = 'constellation-target';
    marker.dataset.constellation = group.id;
    marker.setAttribute('aria-label', group.name);
    marker.setAttribute('aria-controls', 'constellation-tooltip');
    marker.setAttribute('aria-expanded', 'false');
    listen(marker, 'pointerenter', () => previewHomeGroup(group.id));
    listen(marker, 'focus', () => previewHomeGroup(group.id));
    listen(marker, 'blur', () => previewHomeGroup(null));
    listen(marker, 'click', event => pinHomeGroup(group.id, event.detail === 0));
    return [group.id, marker];
  }));

  let homeVisibleKey, homeMarkerKey;

  function focusHomeConstellation(id, fromField = false) {
    const group = homeSky?.groups.find(entry => entry.id === id);
    if (!group) return;
    homeOverview = false;
    homeSelection = id;
    homeHovered = homePinned = null;
    inspectedBody = null;
    aimHome(celestialCenter(group.stars));
    renderHomeConstellations();
    renderObservation();
    if (fromField) skyView.focus({ preventScroll: true });
  }

  function refreshHomeTargets() {
    const bounds = skyView.getBoundingClientRect();
    if (homeOverview && homeSky && bounds.width && bounds.height) {
      homeField = buildConstellationField({ ...homeSky, overview: true }, overviewCamera, bounds);
    } else {
      homeField = null;
    }
    const entries = homeField?.groups ?? [];
    const key = entries.map(group => group.id).join(',');
    if (key !== homeMarkerKey) {
      homeMarkerKey = key;
      constellationTargets.replaceChildren(...entries.map(group => homeMarkers.get(group.id)));
    }
    for (const { id, target, anchor } of entries) {
      const marker = homeMarkers.get(id);
      marker.style.left = `${target.x}px`;
      marker.style.top = `${target.y}px`;
      const distance = Math.hypot(anchor.x - target.x, anchor.y - target.y);
      marker.classList.toggle('has-stem', distance > 8);
      marker.style.setProperty('--stem-length', `${distance}px`);
      marker.style.setProperty('--stem-angle', `${Math.atan2(anchor.y - target.y, anchor.x - target.x)}rad`);
    }
    renderHomeTooltip();
  }

  function renderHomeTooltip() {
    const id = homePinned ?? homeHovered;
    const group = homeField?.groups.find(entry => entry.id === id);
    constellationTooltip.hidden = !group;
    visitConstellation.hidden = !homePinned;
    for (const marker of constellationTargets.children) {
      marker.dataset.highlighted = String(marker.dataset.constellation === id);
      marker.setAttribute('aria-expanded', String(marker.dataset.constellation === homePinned));
    }
    if (!group) return;
    const { x, y } = group.target;
    const { width } = skyView.getBoundingClientRect();
    byId('constellation-tooltip-name').textContent = group.name;
    constellationTooltip.dataset.side = y < 105 ? 'below' : 'above';
    constellationTooltip.dataset.pinned = String(Boolean(homePinned));
    constellationTooltip.style.left = `${Math.max(87, Math.min(width - 87, x))}px`;
    constellationTooltip.style.top = `${y}px`;
  }

  function previewHomeGroup(id) {
    if (!homeOverview || homePinned || homeHovered === id) return;
    homeHovered = id;
    renderHomeTooltip();
    drawHomeSky();
  }

  function pinHomeGroup(id, focusVisit = false) {
    if (!homeOverview || !homeField?.groups.some(group => group.id === id)) return;
    homeHovered = null;
    homePinned = id;
    renderHomeTooltip();
    drawHomeSky();
    if (focusVisit) visitConstellation.focus({ preventScroll: true });
  }

  function overviewHome(restoreFocus = false) {
    const previous = homeSelection;
    homeOverview = true;
    homeSelection = homeHovered = homePinned = null;
    inspectedBody = null;
    homeCamera.orientation.copy(overviewCamera.orientation);
    renderHomeConstellations();
    renderObservation();
    const marker = homeMarkers.get(previous);
    if (restoreFocus) (marker?.isConnected ? marker : skyView).focus({ preventScroll: true });
  }

  listen(visitConstellation, 'click', () => focusHomeConstellation(homePinned, true));
  listen(resetSkyButton, 'click', () => overviewHome(true));
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(refreshHomeTargets) : null;
  if (observer) observer.observe(skyView);
  else window.addEventListener('resize', refreshHomeTargets, { signal });

  function renderHomeConstellations() {
    const nextKey = homeSky.groups.map(entry => entry.id).join(',');
    if (homeVisibleKey !== nextKey) {
      homeVisibleKey = nextKey;
      homeConstellationList.replaceChildren(...homeSky.groups.map(entry => homeConstellationButtons.get(entry.id)));
    }
    for (const { id } of homeSky.groups) {
      homeConstellationButtons.get(id).setAttribute('aria-pressed', String(!homeOverview && id === homeSelection));
    }
    const detail = byId('live-constellation-detail');
    const group = homeSky.groups.find(entry => entry.id === homeSelection);
    if (group) describeConstellation(detail, group);
    else {
      const title = homeOverview ? '전체 하늘' : '천구 탐색';
      const text = `수록 별자리 ${homeSky.groups.length}개`;
      if (detail.textContent !== title + text) {
        const label = document.createElement('strong');
        label.textContent = title;
        const description = document.createElement('span');
        description.textContent = text;
        detail.replaceChildren(label, description);
      }
    }
    byId('sky-guide').textContent = homeOverview ? '별자리를 가리키거나 눌러보세요.' : '끌거나 방향키로 회전';
    resetSkyButton.hidden = homeOverview;
    refreshHomeTargets();
  }

  function aimHome(target) {
    if (target) aimCelestialCamera(homeCamera, target);
  }

  function drawHomeSky() {
    const direction = byId('sky-direction');
    direction.textContent = homeOverview ? '' : formatSkyDirection(celestialCameraDirection(homeCamera));
    if (byId('birth').hidden) return;
    sky.show('birth', livePositions, inspectedBody, homeSky && {
      ...homeSky, camera: homeCamera, selected: homeSelection, overview: homeOverview,
      highlighted: homePinned ?? homeHovered, dragging: homePointer !== null && skyWasDragged,
    });
  }

  function rotateHome(horizontal, vertical) {
    if (homeOverview || homeSelection) {
      homeOverview = false;
      homeSelection = homeHovered = homePinned = null;
      renderHomeConstellations();
    }
    rotateCelestialCamera(homeCamera, horizontal, vertical);
    drawHomeSky();
  }

  const skyDirections = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] };
  function handleSkyArrow(event, move) {
    const direction = skyDirections[event.key];
    if (!direction) return;
    event.preventDefault();
    move(...direction);
  }

  listen(skyView, 'keydown', event => {
    if (event.key === 'Escape' && homePinned) {
      const previous = homePinned;
      homePinned = homeHovered = null;
      renderHomeTooltip();
      drawHomeSky();
      homeMarkers.get(previous)?.focus({ preventScroll: true });
    } else if (event.target === skyView) handleSkyArrow(event, rotateHome);
  });
  listen(skyView, 'pointerdown', event => {
    if (event.isPrimary === false || event.button !== 0 || event.target.closest('button, #constellation-tooltip')) return;
    skyWasDragged = false;
    const { width, height } = skyView.getBoundingClientRect();
    const degreesPerPixel = 360 / Math.max(1, Math.min(width, height));
    homePointer = { id: event.pointerId, x: event.clientX, y: event.clientY, degreesPerPixel };
    skyView.focus({ preventScroll: true });
    skyView.setPointerCapture?.(event.pointerId);
    skyView.classList.add('is-dragging');
  });
  listen(skyView, 'pointermove', event => {
    if (!homePointer) {
      if (homeOverview && !homePinned && event.pointerType !== 'touch') {
        const marker = event.target.closest('.constellation-target');
        previewHomeGroup(marker?.dataset.constellation ?? groupAt(event)?.id ?? null);
      }
      return;
    }
    if (homePointer.id !== event.pointerId) return;
    if (!(event.buttons & 1)) {
      endHomePointer(event);
      return;
    }
    const threshold = event.pointerType === 'touch' || homeOverview ? 10 : 5;
    if (!skyWasDragged && Math.hypot(event.clientX - homePointer.x, event.clientY - homePointer.y) < threshold) return;
    skyWasDragged = true;
    rotateHome((event.clientX - homePointer.x) * homePointer.degreesPerPixel,
      (event.clientY - homePointer.y) * homePointer.degreesPerPixel);
    homePointer.x = event.clientX;
    homePointer.y = event.clientY;
  });
  function endHomePointer(event) {
    if (homePointer?.id !== event.pointerId) return;
    homePointer = null;
    skyView.classList.remove('is-dragging');
    if (skyWasDragged) drawHomeSky();
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(skyView, type, endHomePointer);

  function groupAt(event) {
    if (!homeField) return null;
    const bounds = skyView.getBoundingClientRect();
    return pickConstellation(homeField, event.clientX - bounds.left, event.clientY - bounds.top);
  }

  listen(skyView, 'pointerleave', () => previewHomeGroup(null));
  listen(skyView, 'click', event => {
    if (!homeOverview || skyWasDragged || event.target.closest('button, #constellation-tooltip')) return;
    const group = groupAt(event);
    if (group) pinHomeGroup(group.id);
    else if (homePinned) {
      homePinned = homeHovered = null;
      renderHomeTooltip();
      drawHomeSky();
    }
  });

  function paintPreview() {
    if (!previewContext || !inspectedBody || !livePositions) return;
    const sun = inspectedBody === 'currentSun';
    const center = preview.width / 2;
    previewContext.clearRect(0, 0, preview.width, preview.height);
    previewContext.save();
    previewContext.shadowBlur = sun ? 20 : 7;
    previewContext.shadowColor = sun ? '#eb8b3ea8' : '#b0d9e055';
    const lighting = sun ? null : moonLighting(livePositions.currentSun, livePositions.currentMoon);
    surfaces.paint(previewContext, center, center, center * .86, sun, lighting);
    previewContext.restore();
  }

  function renderObservation() {
    for (const [key, button] of Object.entries(planetButtons)) {
      button.disabled = !livePositions;
      button.setAttribute('aria-pressed', String(key === inspectedBody));
    }
    const detail = byId('sky-detail');
    const body = livePositions?.[inspectedBody];
    byId('planet-inspection').hidden = !body;
    detail.hidden = !body;
    if (body) {
      byId('planet-name').textContent = body.body;
      const coordinates = `황경 ${body.longitude.toFixed(2)}°`;
      const illumination = Number.isFinite(body.illuminated) ? `밝은 면 ${(body.illuminated * 100).toFixed(1)}%` : '';
      const planet = homeSky?.planets.find(entry => entry.name === body.body);
      const direction = planet ? formatSkyDirection(planet) : '';
      detail.textContent = [coordinates, illumination, direction].filter(Boolean).join(' · ');
      byId('sky-source').textContent = sourceLabels[body.source] + ' · 표면 연출';
      paintPreview();
    } else {
      detail.textContent = '';
    }
    drawHomeSky();
  }
  const releasePreview = surfaces.onLoad(paintPreview);

  for (const [key, button] of Object.entries(planetButtons)) {
    listen(button, 'click', () => {
      if (!inspectedBody) overviewBeforeInspection = homeOverview;
      inspectedBody = inspectedBody === key ? null : key;
      if (inspectedBody) {
        homeOverview = false;
        homeHovered = homePinned = null;
        const planet = homeSky?.planets.find(entry => entry.name === livePositions?.[inspectedBody]?.body);
        aimHome(planet);
      } else if (overviewBeforeInspection) {
        overviewHome();
        return;
      } else {
        const group = homeSky?.groups.find(entry => entry.id === homeSelection);
        if (group) aimHome(celestialCenter(group.stars));
      }
      renderHomeConstellations();
      renderObservation();
    });
  }

  for (const [mode, fortune] of Object.entries(readingModes)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'study-plaque constellation-action constellation-action--primary';
    button.dataset.fortune = mode;
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', birthDialog.id);
    const title = document.createElement('span');
    title.textContent = fortune.title;
    const count = document.createElement('span');
    count.className = 'fortune-count';
    count.textContent = `${fortune.count}장`;
    button.append(title, ' ', count);
    listen(button, 'click', () => openFortune(mode, button));
    const item = document.createElement('li');
    item.append(button);
    fortuneOptions.append(item);
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let scenePaused = reducedMotion.matches;

  function syncSceneMotion() {
    sceneMotion.textContent = scenePaused ? '장면 움직이기' : '장면 멈추기';
    sky.setHomePaused(scenePaused || birthDialog.open);
  }

  listen(sceneMotion, 'click', () => {
    scenePaused = !scenePaused;
    syncSceneMotion();
  });
  reducedMotion.addEventListener('change', event => {
    scenePaused = event.matches;
    syncSceneMotion();
  }, { signal });
  syncSceneMotion();

  function openFortune(mode, button) {
    if (birthDialog.open) return;
    const fortune = readingModes[mode];
    activeMode = mode;
    lastFortuneTrigger = button;
    fortuneHeading.textContent = fortune.title;
    byId('fortune-intro').textContent = fortune.intro;
    byId('birth-submit-label').textContent = mode === 'daily' ? '두 순간의 하늘 보기' : '태어난 날의 하늘 보기';
    form.hidden = false;
    syncBirthPickerFields();
    if (typeof birthDialog.showModal === 'function') birthDialog.showModal();
    else birthDialog.open = true;
    syncSceneMotion();
    birthDatePicker.trigger.focus({ preventScroll: true });
  }

  function closeFortune(restoreFocus = true) {
    if (!birthDialog.open) return;
    closeBirthPicker();
    clearBirthError();
    if (typeof birthDialog.close === 'function') birthDialog.close();
    else birthDialog.open = false;
    form.hidden = true;
    if (restoreFocus) {
      syncSceneMotion();
      lastFortuneTrigger?.focus({ preventScroll: true });
    }
    activeMode = undefined;
  }

  listen(closeBirth, 'click', () => closeFortune());
  listen(birthDialog, 'cancel', event => {
    event.preventDefault();
    if (activeBirthPicker) closeBirthPicker(true);
    else closeFortune();
  });
  listen(birthDialog, 'keydown', event => {
    if (event.key === 'Escape' && birthDialog.open) {
      event.preventDefault();
      if (activeBirthPicker) closeBirthPicker(true);
      else closeFortune();
    }
  });

  function refreshLiveSky() {
    if (byId('birth').hidden || document.hidden) return;
    const now = new Date();
    const timestamp = byId('sky-time');
    timestamp.dateTime = now.toISOString();
    timestamp.textContent = `${skyClock.format(now)} KST`;
    const minute = Math.floor(now.getTime() / 60_000);
    if (minute === liveMinute) return;
    liveMinute = minute;
    livePositions = currentSky(now);
    const previous = homeSky;
    homeSky = buildGeocentricSky(now, livePositions);
    updateLibraryDome(homeSky);
    const shouldSelect = !homeOverview && (homeSelection || !previous?.groups.length);
    const selection = shouldSelect ? preferredGroup(homeSky.groups, homeSelection) : null;
    const inspected = homeSky.planets.find(planet => planet.name === livePositions[inspectedBody]?.body);
    if (!homeOverview && !previous && inspected) aimHome(inspected);
    else if (!homeOverview && selection && (!previous || selection.id !== homeSelection)) aimHome(celestialCenter(selection.stars));
    homeSelection = selection?.id ?? null;
    const stillVisible = id => homeSky.groups.some(group => group.id === id);
    if (!stillVisible(homeHovered)) homeHovered = null;
    if (!stillVisible(homePinned)) homePinned = null;
    renderHomeConstellations();
    const { currentSun, currentMoon } = livePositions;
    byId('sun-sign').textContent = currentSun.sign;
    byId('moon-sign').textContent = currentMoon.sign;
    renderObservation();
    updateDateLimit();
  }

  const bundledEphemeris = document.getElementById('de440-data');
  if (bundledEphemeris) {
    try {
      setDe440Table(Uint8Array.from(atob(bundledEphemeris.textContent), character => character.charCodeAt(0)));
    } catch (error) {
      console.warn('Could not load the optional DE440s atlas', error);
    }
  } else if (!document.getElementById('deck-data')) {
    fetch('./assets/ephemeris.bin', { signal })
      .then(response => response.ok ? response.arrayBuffer() : null)
      .then(bytes => {
        if (!bytes || signal.aborted) return;
        setDe440Table(bytes);
        liveMinute = -1;
        refreshLiveSky();
      })
      .catch(() => {});
  }
  refreshLiveSky();
  const clockInterval = window.setInterval(refreshLiveSky, 1000);
  document.addEventListener('visibilitychange', refreshLiveSky, { signal });

  listen(form, 'submit', event => {
    event.preventDefault();
    if (submit.disabled || form.hidden || !activeMode) return;
    closeBirthPicker();
    if (!birthDate.validity.valid) {
      const message = birthDate.value ? '1900년부터 오늘까지의 생년월일을 선택해 주세요.' : '생년월일을 선택해 주세요.';
      reportBirthError(birthDatePicker.trigger, message);
      return;
    }
    if (!birthTime.disabled && !birthTime.validity.valid) {
      reportBirthError(birthTimePicker.trigger, '태어난 시간을 선택하거나 시간 모름을 체크해 주세요.');
      return;
    }
    const timeZone = birthZone.value === 'manual' ? undefined : birthZone.value;
    const offset = timeZone ? undefined : readUtcOffset();
    if (offset === null) {
      reportBirthError(offsetInput, '시차를 +09:00 또는 −05:00 형식으로 입력해 주세요.');
      return;
    }
    const data = new FormData(form);
    let chart;
    try {
      const observedAt = new Date();
      chart = {
        ...createNatalChart({
          date: data.get('date'),
          time: data.get('time'),
          unknown: data.has('unknown'),
          timeZone,
          offset,
        }, observedAt),
        ...profiles.identity(),
        birthDay: data.get('date'),
        birthLocalTime: data.get('time'),
        mode: activeMode,
        today: activeMode === 'daily' ? { ...currentSky(observedAt), observedAt } : null,
      };
    } catch (error) {
      const control = error instanceof LocalBirthTimeError && !unknownTime.checked
        ? birthTimePicker.trigger : birthDatePicker.trigger;
      reportBirthError(control, error.message);
      return;
    }
    clearBirthError();
    closeFortune(false);
    onBirth(chart);
  });

  submit.disabled = true;
  return {
    syncStage(stage, chart) {
      if (stage !== 'birth') {
        sky.show(stage, chart);
        return;
      }
      syncSceneMotion();
      refreshLiveSky();
    },
    setCardsReady(ready) {
      submit.disabled = !ready;
    },
    restart() {
      form.reset();
      profiles.reload();
      homeOverview = false;
      homeSelection = homeHovered = homePinned = null;
      inspectedBody = null;
      homeSky = null;
      liveMinute = -1;
      homeCamera.orientation.copy(overviewCamera.orientation);
      closeFortune(false);
      syncBirthZone();
      syncBirthPickerFields();
      clearBirthError();
      updateDateLimit();
      lastFortuneTrigger?.focus({ preventScroll: true });
    },
    dispose() {
      closeFortune(false);
      abort.abort();
      window.clearInterval(clockInterval);
      observer?.disconnect();
      releasePreview();
      sky.dispose();
      fortuneOptions.replaceChildren();
      homeConstellationList.replaceChildren();
      constellationTargets.replaceChildren(constellationTooltip);
    },
  };
}
