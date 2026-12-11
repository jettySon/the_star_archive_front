import test from 'node:test';
import assert from 'node:assert/strict';

import {
  catalogConstellations, constellationGroups, geocentricPlanets, geocentricStars,
  horizontalPosition, observableStars, observePlanets, visibleConstellations,
} from '../src/observatory.mjs';
import { brightStars } from '../src/stars.mjs';

const j2000 = new Date('2000-01-01T12:00:00Z');
const seoul = { latitude: 37.5665, longitude: 126.978 };
const decemberSky = new Date('2026-12-07T12:00:00Z');

function almost(actual, expected, tolerance = .001) {
  assert.ok(Math.abs(actual - expected) < tolerance, `Expected ${actual} within ${tolerance} of ${expected}`);
}

test('mean sidereal time at J2000 puts an equatorial star on the east and west horizons', () => {
  // USNO Greenwich mean sidereal time at JD 2451545.0 is about 18.697375h.
  const east = horizontalPosition(j2000, 0, 0, 18.697375 + 6, 0);
  const west = horizontalPosition(j2000, 0, 0, 18.697375 - 6, 0);
  const below = horizontalPosition(j2000, 0, 0, 18.697375 + 12, 0);
  almost(east.altitude, 0);
  almost(east.azimuth, 90);
  almost(west.altitude, 0);
  almost(west.azimuth, 270);
  almost(below.altitude, -90);
});

test('precise zenith has a stable angle and the geographic pole has correct altitude', () => {
  const zenith = horizontalPosition(j2000, 0, 0, 18.697375, 0);
  almost(zenith.altitude, 90);
  assert.ok(zenith.azimuth >= 0 && zenith.azimuth < 360);
  const northPole = horizontalPosition(j2000, seoul.latitude, seoul.longitude, 0, 90);
  almost(northPole.altitude, seoul.latitude);
  assert.ok(Math.min(northPole.azimuth, 360 - northPole.azimuth) < .001);
});

test('real stars carry valid J2000 positions and every figure endpoint belongs to its group', () => {
  const anchors = new Map(brightStars.map(star => [star.id, star]));
  assert.equal(anchors.size, brightStars.length);
  assert.ok(brightStars.length >= 50);
  assert.ok(constellationGroups.length >= 8);
  const sirius = anchors.get('sirius');
  assert.equal(sirius.hip, 32349);
  assert.equal(sirius.magnitude, -1.46);
  almost(sirius.raHours, 6.75257, .00001);
  almost(sirius.decDegrees, -16.71314, .00001);
  assert.ok(brightStars.every(star => star.raHours >= 0 && star.raHours < 24
    && Math.abs(star.decDegrees) <= 90 && Number.isFinite(star.magnitude)));
  for (const group of constellationGroups) {
    assert.ok(group.segments.length >= 4);
    for (const [from, to] of group.segments) {
      assert.notEqual(from, to);
      assert.equal(anchors.get(from)?.group, group.id);
      assert.equal(anchors.get(to)?.group, group.id);
    }
  }
});

test('star projection reacts to both observing longitude and date and retains below-horizon points', () => {
  const local = observableStars(decemberSky, seoul);
  const later = observableStars(new Date(decemberSky.getTime() + 6 * 3_600_000), seoul);
  const london = observableStars(decemberSky, { latitude: 51.5072, longitude: -.1276 });
  assert.equal(local.length, brightStars.length);
  assert.ok(local.some(star => star.altitude < 0));
  assert.ok(local.some(star => star.altitude > 0));
  for (const stars of [local, later, london]) {
    assert.ok(stars.every(star => Math.abs(star.altitude) <= 90 && star.azimuth >= 0 && star.azimuth < 360));
  }
  const siriusAt = stars => stars.find(star => star.id === 'sirius');
  assert.ok(Math.abs(siriusAt(local).altitude - siriusAt(later).altitude) > 5);
  assert.ok(Math.abs(siriusAt(local).altitude - siriusAt(london).altitude) > 5);
  const polaris = local.find(star => star.id === 'polaris');
  almost(polaris.altitude, seoul.latitude, 1);
  assert.ok(Math.min(polaris.azimuth, 360 - polaris.azimuth) < 2);
});

test('constellations require a connected pair of stars at or above the horizon', () => {
  const stars = [
    { id: 'alnitak', group: 'orion', altitude: 4, azimuth: 92 },
    { id: 'alnilam', group: 'orion', altitude: 0, azimuth: 89 },
    { id: 'mintaka', group: 'orion', altitude: -2, azimuth: 86 },
    { id: 'dubhe', group: 'ursa-major', altitude: 8, azimuth: 14 },
    { id: 'alkaid', group: 'ursa-major', altitude: 6, azimuth: 19 },
    { id: 'polaris', group: 'ursa-minor', altitude: 35, azimuth: 1 },
  ];
  const [orion, ...otherGroups] = visibleConstellations(stars);
  assert.deepEqual(otherGroups, []);
  assert.equal(orion.id, 'orion');
  assert.deepEqual(orion.segments, [['alnilam', 'alnitak']]);
  assert.deepEqual(orion.stars, stars.slice(0, 2));
  assert.equal(orion.stars[0], stars[0]);
});

test('visible figures preserve projected positions and stable catalog order', () => {
  const stars = observableStars(decemberSky, seoul);
  const visible = visibleConstellations(stars);
  assert.ok(visible.length > 0 && visible.length < constellationGroups.length);
  assert.deepEqual(visible.map(group => group.id), constellationGroups
    .filter(group => visible.some(figure => figure.id === group.id)).map(group => group.id));

  const byId = new Map(stars.map(star => [star.id, star]));
  for (const group of visible) {
    const visibleIds = new Set(group.stars.map(star => star.id));
    for (const star of group.stars) {
      assert.ok(star.altitude >= 0);
      assert.equal(star, byId.get(star.id));
    }
    assert.ok(group.segments.length >= 1);
    assert.ok(group.segments.every(pair => pair.every(id => visibleIds.has(id))));
  }
});

test('solar and lunar ecliptic-of-date placements and extra planets project independently', () => {
  const placements = {
    currentSun: { longitude: 0, latitude: 0, source: 'fixture' },
    currentMoon: { longitude: 180, latitude: 0, illuminated: .999 },
    planets: [{ id: 'mars', body: '화성', longitude: 90, latitude: 1, source: 'fixture' }],
  };

  const site = { latitude: 0, longitude: 0 };
  const [sun, moon, mars] = observePlanets(j2000, site, placements);
  const sameSunFromEquatorial = horizontalPosition(j2000, 0, 0, 0, 0);
  almost(sun.altitude, sameSunFromEquatorial.altitude);
  almost(sun.azimuth, sameSunFromEquatorial.azimuth);
  almost(sun.altitude, -moon.altitude);
  almost(Math.abs(sun.azimuth - moon.azimuth), 180);
  assert.equal(sun.id, 'sun');
  assert.equal(moon.illuminated, .999);
  assert.equal(mars.id, 'mars');
  assert.equal(mars.name, '화성');
  assert.equal(mars.source, 'fixture');
  assert.deepEqual(observePlanets(j2000, site, { natalSun: placements.currentSun }), [sun]);
});

test('invalid observing time and site and malformed equatorial latitude are rejected', () => {
  assert.throws(() => observableStars(new Date(NaN), seoul), RangeError);
  assert.throws(() => observableStars(j2000, { latitude: 91, longitude: 0 }), RangeError);
  assert.throws(() => observableStars(j2000, { latitude: 0, longitude: 181 }), RangeError);
  assert.throws(() => horizontalPosition(j2000, 0, 0, 13, -91), RangeError);
});

test('the geocentric sky preserves southern targets and all catalog figures in a common frame', () => {
  const stars = geocentricStars(j2000);
  const sirius = stars.find(star => star.id === 'sirius');
  const siriusCatalog = brightStars.find(star => star.id === sirius.id);
  almost(sirius.rightAscension, siriusCatalog.raHours * 15);
  almost(sirius.declination, siriusCatalog.decDegrees);
  assert.ok(stars.every(star => star.rightAscension >= 0 && star.rightAscension < 360 && Math.abs(star.declination) <= 90));
  const groups = catalogConstellations(stars);
  assert.deepEqual(groups.map(group => group.id), constellationGroups.map(group => group.id));
  assert.deepEqual(groups.map(group => group.segments), constellationGroups.map(group => group.segments));
  assert.ok(groups.some(group => group.stars.includes(sirius)));

  const [sun, moon] = geocentricPlanets(j2000, {
    currentSun: { longitude: 270, latitude: 0, source: 'fixture' },
    currentMoon: { longitude: 90, illuminated: .98 },
  });
  almost(sun.rightAscension, 270);
  almost(sun.declination, -23.4393);
  almost(moon.rightAscension, 90);
  almost(moon.declination, 23.4393);
  assert.equal(moon.illuminated, .98);
});
