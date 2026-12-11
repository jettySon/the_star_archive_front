import { projectCelestialPosition, projectSkyPosition } from './star-map.mjs';

const radians = Math.PI / 180;
const distanceSquared = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export function projectConstellationPoint(body, camera, viewport, overview) {
  const celestial = !!camera.orientation;
  if (!celestial && body.altitude < 0) return null;
  const { width, height } = viewport;
  if (overview) {
    if (celestial) {
      // A polar equal-area projection includes both hemispheres in a single disk.
      const bearing = body.rightAscension * radians;
      const latitude = body.declination * radians;
      const distance = Math.min(width, height) * .43 * Math.sqrt((1 - Math.sin(latitude)) / 2);
      return { x: width / 2 - Math.sin(bearing) * distance, y: height / 2 - Math.cos(bearing) * distance, alpha: 1 };
    }
    const bearing = body.azimuth * radians;
    const distance = Math.min(width, height) * .35 * (1 - body.altitude / 90);
    return { x: width / 2 + Math.sin(bearing) * distance, y: height / 2 - Math.cos(bearing) * distance, alpha: 1 };
  }
  const point = celestial ? projectCelestialPosition(body, camera, viewport)
    : projectSkyPosition(body.azimuth, body.altitude, camera, viewport);
  if (!point) return null;
  const edge = Math.min(point.x, point.y, width - point.x, height - point.y);
  const fade = Math.min(48, Math.max(20, width * .08));
  return edge > 0 ? { ...point, alpha: Math.min(1, edge / fade) } : null;
}

export function buildConstellationField(view, camera, viewport) {
  const stars = new Map();
  for (const star of view.stars) {
    const point = projectConstellationPoint(star, camera, viewport, view.overview);
    if (point) stars.set(star.id, { ...point, magnitude: star.magnitude });
  }

  const groups = [];
  for (const group of view.groups) {
    const segments = group.segments.filter(([from, to]) => stars.has(from) && stars.has(to));
    if (!segments.length) continue;
    const points = [...new Set(segments.flat())].map(id => stars.get(id));
    const center = points.reduce((sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y }), { x: 0, y: 0 });
    center.x /= points.length;
    center.y /= points.length;
    points.sort((a, b) => distanceSquared(a, center) - distanceSquared(b, center));
    const target = view.overview ? separateTarget(points, groups, viewport) : points[0];
    const anchor = points.reduce((nearest, point) => distanceSquared(point, target) < distanceSquared(nearest, target) ? point : nearest);
    groups.push({ ...group, segments, anchor, target });
  }
  return { stars, groups };
}

function separateTarget(points, groups, viewport) {
  const offsets = [[-27, -20], [27, -20], [-27, 20], [27, 20], [-40, 0], [40, 0], [0, -40], [0, 40]];
  const candidates = [...points, ...offsets.map(([x, y]) => ({ x: points[0].x + x, y: points[0].y + y }))];
  let best = points[0];
  let bestGap = -1;
  for (const point of candidates) {
    const target = {
      x: Math.min(viewport.width - 22, Math.max(22, point.x)),
      y: Math.min(viewport.height - 22, Math.max(22, point.y)),
    };
    const gap = groups.reduce((minimum, group) => Math.min(minimum, distanceSquared(target, group.target)), Infinity);
    if (gap >= 41 ** 2) return target;
    if (gap > bestGap) {
      bestGap = gap;
      best = target;
    }
  }
  return best;
}

export function pickConstellation(field, x, y, distance = 22) {
  const point = { x, y };
  let match = null;
  let closest = distance ** 2;
  for (const group of field.groups) {
    for (const [fromId, toId] of group.segments) {
      const from = field.stars.get(fromId);
      const to = field.stars.get(toId);
      const span = distanceSquared(from, to);
      const ratio = span ? ((x - from.x) * (to.x - from.x) + (y - from.y) * (to.y - from.y)) / span : 0;
      const progress = Math.max(0, Math.min(1, ratio));
      const gap = distanceSquared(point, { x: from.x + progress * (to.x - from.x), y: from.y + progress * (to.y - from.y) });
      if (gap < closest) {
        match = group;
        closest = gap;
      }
    }
  }
  return match;
}
