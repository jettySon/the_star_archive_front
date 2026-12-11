import assert from 'node:assert/strict';
import test from 'node:test';
import { buildConstellationField, pickConstellation } from '../src/constellation-field.mjs';
import { projectSkyPosition, skyCenter } from '../src/star-map.mjs';
import { ringCameraRadius } from '../src/three-sky.mjs';

test('sky map centers the aimed direction and clips the opposite sky', () => {
  const camera = { azimuth: 0, altitude: 30 };
  const viewport = { width: 600, height: 400 };
  assert.deepEqual(projectSkyPosition(0, 30, camera, viewport), { x: 300, y: 200 });
  assert.ok(projectSkyPosition(15, 30, camera, viewport).x > 300);
  assert.ok(projectSkyPosition(345, 30, camera, viewport).x < 300);
  assert.ok(projectSkyPosition(0, 60, camera, viewport).y < 200);
  assert.equal(projectSkyPosition(180, 5, camera, viewport), null);
});

test('framing a group spanning true north does not turn the map south', () => {
  const center = skyCenter([{ azimuth: 356, altitude: 45 }, { azimuth: 4, altitude: 45 }]);
  assert.ok(Math.min(center.azimuth, 360 - center.azimuth) < 1e-8);
  assert.ok(center.altitude >= 45 && center.altitude < 46);
  assert.equal(skyCenter([]), null);
});

test('the overview keeps the full horizon in frame and finds a constellation by its line', () => {
  const view = {
    overview: true,
    stars: [
      { id: 1, azimuth: 0, altitude: 0 },
      { id: 2, azimuth: 0, altitude: 45 },
      { id: 3, azimuth: 180, altitude: 0 },
      { id: 4, azimuth: 180, altitude: 45 },
      { id: 5, azimuth: 90, altitude: -1 },
    ],
    groups: [
      { id: 'north', segments: [[1, 2]] },
      { id: 'south', segments: [[3, 4], [4, 5]] },
    ],
  };
  const field = buildConstellationField(view, { azimuth: 0, altitude: 35 }, { width: 320, height: 300 });
  assert.equal(field.stars.size, 4);
  assert.deepEqual(field.groups.map(({ segments }) => segments), [[[1, 2]], [[3, 4]]]);
  assert.ok([...field.stars.values()].every(({ x, y }) => x > 0 && x < 320 && y > 0 && y < 300));
  assert.ok(field.stars.get(1).y < field.stars.get(2).y);
  assert.ok(field.stars.get(3).y > field.stars.get(4).y);
  assert.equal(pickConstellation(field, 164, 75)?.id, 'north');
  assert.equal(pickConstellation(field, 154, 220)?.id, 'south');
  assert.equal(pickConstellation(field, 240, 150), null);
});

test('the tilted WebGL ring stays inside the visible part of the sky at each viewport shape', () => {
  const cases = [
    { frame: [1440, 900], focus: { left: 0, top: 48, width: 1440, height: 802 } },
    { frame: [320, 568], focus: { left: 0, top: 44, width: 320, height: 480 } },
    { frame: [844, 390], focus: { left: 0, top: 30, width: 844, height: 390 } },
    { frame: [390, 640], focus: { left: -8, top: -90, width: 406, height: 400 } },
  ];
  for (const { frame: [width, height], focus } of cases) {
    const radius = ringCameraRadius(focus, width, height);
    // A sphere enclosing the outer ring bounds its projection at all tilt angles.
    const ringRadius = 1.18;
    const cameraDistance = 5.5;
    const extent = radius * ringRadius * cameraDistance / Math.sqrt(cameraDistance ** 2 - ringRadius ** 2);
    const x = focus.left + focus.width / 2;
    const y = focus.top + focus.height / 2;
    assert.ok(radius > 0);
    assert.ok(x - extent > Math.max(0, focus.left));
    assert.ok(y - extent > Math.max(0, focus.top));
    assert.ok(x + extent < Math.min(width, focus.left + focus.width));
    assert.ok(y + extent < Math.min(height, focus.top + focus.height));
  }
  assert.equal(ringCameraRadius({ left: 0, top: -500, width: 320, height: 380 }, 320, 568), 0);
});
