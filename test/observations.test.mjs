import test from 'node:test';
import assert from 'node:assert/strict';
import { observations, layoutMarkers } from '../src/observations.mjs';

// Horizons geometric vectors, center 500@399, J2000 ecliptic (AU), 00:00 TDB.
// Longitudes below are rotated into the mean ecliptic/equinox of date.
test('planet longitudes track Horizons samples on both sides of tropical zero', () => {
  for (const [name,date,reference] of [
    ['해왕성','2025-03-30',359.98784], ['해왕성','2025-03-31',.025325],
    ['토성','2026-12-14',7.936973], ['천왕성','1997-04-12',308.276498],
  ]) {
    const t = new Date(Date.parse(date) - 69184);
    const row = observations(t,t,false).find(row => row.name === name);
    assert.ok(Math.abs(row.longitude-reference) < .1);
    assert.equal(Math.floor(row.longitude/30),Math.floor(reference/30));
  }
});
test('unknown time omits exact markers and flags the Neptune ingress', () => {
  const rows = observations(new Date('2025-03-30T00:00Z'),new Date('2025-03-30T23:59Z'),true);
  assert.equal(layoutMarkers(rows).length,0);
  assert.equal(rows.find(row => row.name==='해왕성').sign,'궁 경계 미확정');
  assert.equal(rows.find(row => row.name==='달').sign,'시각 미상');
  assert.equal(rows.find(row => row.name==='태양').sign,'양자리');
});
test('out-of-table planets have no positions or markers', () => {
  const t = new Date('2051-01-01T00:00Z');
  const rows = observations(t,t,false);
  assert.ok(rows.slice(2).every(row => row.sign==='표 범위 밖' && row.longitude===null));
});
