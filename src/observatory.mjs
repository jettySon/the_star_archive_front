import { brightStars, constellationGroups } from './stars.mjs';

export { constellationGroups };

const observerDayMs = 86_400_000;
const observerJ2000 = Date.UTC(2000, 0, 1, 12);
const observerRadians = Math.PI / 180;

function observerWrap(degrees) {
  return ((degrees % 360) + 360) % 360;
}

function daysSinceJ2000(instant) {
  const epochMs = new Date(instant).getTime();
  if (!Number.isFinite(epochMs)) throw new RangeError('Invalid observing time');
  return (epochMs - observerJ2000) / observerDayMs;
}

function observerFrame(instant, latitude, longitude) {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
    || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new RangeError('Invalid observing latitude or longitude');
  }

  const days = daysSinceJ2000(instant);
  const centuries = days / 36525;
  const daysAtMidnight = Math.floor(days + .5) - .5;
  const hours = (days - daysAtMidnight) * 24;

  // Greenwich mean sidereal time from USNO, with UTC used as an estimate of UT1.
  // https://aa.usno.navy.mil/faq/GAST
  const siderealHours = 6.697375 + .065709824279 * daysAtMidnight
    + 1.0027379 * hours + .0000258 * centuries ** 2;
  return {
    sidereal: observerWrap(15 * siderealHours + longitude) * observerRadians,
    sinLatitude: Math.sin(latitude * observerRadians),
    cosLatitude: Math.cos(latitude * observerRadians),
    centuries,
  };
}

function precessObserverStar(rightAscension, declination, centuries) {
  // IAU 1976 precession angles from J2000 in arcseconds (Lieske et al. 1977,
  // Astronomy & Astrophysics 58:1–16). Mean place only, without nutation.
  const radiansPerArcsecond = observerRadians / 3600;
  const zeta = (2306.2181 + (.30188 + .017998 * centuries) * centuries) * centuries * radiansPerArcsecond;
  const z = (2306.2181 + (1.09468 + .018203 * centuries) * centuries) * centuries * radiansPerArcsecond;
  const theta = (2004.3109 + (-.42665 - .041833 * centuries) * centuries) * centuries * radiansPerArcsecond;
  const x = Math.cos(declination) * Math.cos(rightAscension + zeta);
  const y = Math.cos(declination) * Math.sin(rightAscension + zeta);
  const vertical = Math.sin(declination);
  const equatorialX = Math.cos(theta) * x - Math.sin(theta) * vertical;
  const equatorialZ = Math.sin(theta) * x + Math.cos(theta) * vertical;
  return [Math.atan2(y, equatorialX) + z, Math.atan2(equatorialZ, Math.hypot(equatorialX, y))];
}

function toObserverHorizon(rightAscension, declination, frame) {
  const hourAngle = frame.sidereal - rightAscension;
  const cosDeclination = Math.cos(declination);
  const sinDeclination = Math.sin(declination);
  const meridian = cosDeclination * Math.cos(hourAngle);
  const east = -cosDeclination * Math.sin(hourAngle);
  const north = sinDeclination * frame.cosLatitude - meridian * frame.sinLatitude;
  const up = sinDeclination * frame.sinLatitude + meridian * frame.cosLatitude;
  const horizontalDistance = Math.hypot(east, north);
  return {
    altitude: Math.atan2(up, horizontalDistance) / observerRadians,
    // At the exact zenith or nadir azimuth is undefined. Use a stable north marker.
    azimuth: horizontalDistance < 1e-12 ? 0 : observerWrap(Math.atan2(east, north) / observerRadians),
  };
}

function catalogEquatorialPosition(centuries, raHours, decDegrees) {
  if (!Number.isFinite(raHours) || !Number.isFinite(decDegrees) || Math.abs(decDegrees) > 90) {
    throw new RangeError('Invalid equatorial coordinates');
  }
  return precessObserverStar(
    observerWrap(raHours * 15) * observerRadians,
    decDegrees * observerRadians,
    centuries,
  );
}

function observeCatalogPosition(frame, raHours, decDegrees) {
  const [rightAscension, declination] = catalogEquatorialPosition(frame.centuries, raHours, decDegrees);
  return toObserverHorizon(rightAscension, declination, frame);
}

function equatorialDegrees(rightAscension, declination) {
  return { rightAscension: observerWrap(rightAscension / observerRadians), declination: declination / observerRadians };
}

// Mean equatorial coordinates of date as seen from Earth's center.
export function geocentricStars(instant) {
  const centuries = daysSinceJ2000(instant) / 36525;
  return brightStars.map(({ raHours, decDegrees, ...star }) => ({
    ...star,
    ...equatorialDegrees(...catalogEquatorialPosition(centuries, raHours, decDegrees)),
  }));
}

// Geometric horizon, true north=0°, east=90°. The input frame is J2000.
// Proper motion, atmospheric refraction, extinction and obstacles are omitted.
export function horizontalPosition(instant, latitude, longitude, raHours, decDegrees) {
  return observeCatalogPosition(observerFrame(instant, latitude, longitude), raHours, decDegrees);
}

export function observableStars(instant, { latitude, longitude }) {
  const frame = observerFrame(instant, latitude, longitude);
  return brightStars.map(({ raHours, decDegrees, ...star }) => ({
    ...star,
    ...observeCatalogPosition(frame, raHours, decDegrees),
  }));
}

export function catalogConstellations(stars) {
  const membersByGroup = new Map();
  for (const star of stars) {
    const members = membersByGroup.get(star.group);
    if (members) members.push(star);
    else membersByGroup.set(star.group, [star]);
  }

  return constellationGroups.flatMap(group => {
    const members = membersByGroup.get(group.id) ?? [];
    if (members.length < 2) return [];
    const visibleIds = new Set(members.map(star => star.id));
    const segments = group.segments.filter(pair => pair.every(id => visibleIds.has(id)));
    return segments.length ? [{ ...group, stars: members, segments }] : [];
  });
}

export function visibleConstellations(stars) {
  return catalogConstellations(stars.filter(star => star.altitude >= 0));
}

function equatorialFromObserverEcliptic(longitude, latitude, centuries) {
  // IAU 2006 mean obliquity. Inputs already refer to the ecliptic of date.
  const obliquity = (84381.406 + centuries * (-46.836769 + centuries * (-.0001831
    + centuries * (.0020034 + centuries * (-.000000576 - .0000000434 * centuries))))) * observerRadians / 3600;
  const lon = longitude * observerRadians;
  const lat = latitude * observerRadians;
  const x = Math.cos(lat) * Math.cos(lon);
  const y = Math.cos(lat) * Math.sin(lon);
  const z = Math.sin(lat);
  const equatorialY = y * Math.cos(obliquity) - z * Math.sin(obliquity);
  const equatorialZ = y * Math.sin(obliquity) + z * Math.cos(obliquity);
  return [Math.atan2(equatorialY, x), Math.atan2(equatorialZ, Math.hypot(x, equatorialY))];
}

function placeBodies(centuries, placements, project) {
  const bodies = [
    ['sun', '태양', placements?.currentSun ?? placements?.natalSun],
    ['moon', '달', placements?.currentMoon ?? placements?.natalMoon],
    ...(placements?.planets ?? []).map(planet => [planet.id, planet.name ?? planet.body, planet]),
  ];
  return bodies.flatMap(([id, name, placement]) => {
    if (!placement) return [];
    const [rightAscension, declination] = equatorialFromObserverEcliptic(
      placement.longitude, placement.latitude ?? 0, centuries,
    );
    return [{ id, name, ...placement, ...project(rightAscension, declination) }];
  });
}

export function geocentricPlanets(instant, placements) {
  return placeBodies(daysSinceJ2000(instant) / 36525, placements, equatorialDegrees);
}

// Geocentric points projected onto the site's horizon. Lunar topocentric
// parallax is omitted, so objects near the horizon may differ from eye view.
export function observePlanets(instant, { latitude, longitude }, placements) {
  const frame = observerFrame(instant, latitude, longitude);
  return placeBodies(frame.centuries, placements, (rightAscension, declination) =>
    toObserverHorizon(rightAscension, declination, frame));
}
