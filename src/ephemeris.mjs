import { svsMoonRecords, svsMoonStart } from './moon-data.mjs';

const ephemerisDayMs = 86_400_000;
const ephemerisStep = ephemerisDayMs / 4;
const ephemerisRadians = Math.PI / 180;
const j2000Epoch = Date.UTC(2000, 0, 1, 12);
const astronomicalUnitKm = 149_597_870.7;
const moonBarycenterFactor = 1 / (1 + 81.300568);
const de440Start = Date.UTC(1899, 11, 30);
const de440Rows = 293_669;
const de440Stride = 5 * 4;
let de440Data = null;

const ephSin = value => Math.sin(value * ephemerisRadians);
const ephCos = value => Math.cos(value * ephemerisRadians);
const wrapAngle = (value, period = 360) => ((value % period) + period) % period;
const boundedFraction = value => Math.max(0, Math.min(1, value));

// JPL Solar System Dynamics, Earth-Moon barycenter, Tables 1 and 2a.
// https://ssd.jpl.nasa.gov/planets/approx_pos.html
const jplNearElements = [
  [1.00000261, .00000562], [.01671123, -.00004392], [-.00001531, -.01294668],
  [100.46457166, 35999.37244981], [102.93768193, .32327364], [0, 0],
];
const jplLongElements = [
  [1.00000018, -.00000003], [.01673163, -.00003661], [-.00054346, -.01337178],
  [100.46691572, 35999.37306329], [102.93005885, .31795260], [-5.11260389, -.24123856],
];

// JPL Solar System Dynamics Table 1, 1800 through 2050, ecliptic J2000.
const jplVisibleElements = [
  ['mercury', '수성', [
    [.38709927, .00000037], [.20563593, .00001906], [7.00497902, -.00594749],
    [252.25032350, 149472.67411175], [77.45779628, .16047689], [48.33076593, -.12534081],
  ]],
  ['venus', '금성', [
    [.72333566, .00000390], [.00677672, -.00004107], [3.39467605, -.00078890],
    [181.97909950, 58517.81538729], [131.60246718, .00268329], [76.67984255, -.27769418],
  ]],
  ['mars', '화성', [
    [1.52371034, .00001847], [.09339410, .00007882], [1.84969142, -.00813131],
    [-4.55343205, 19140.30268499], [-23.94362959, .44441088], [49.55953891, -.29257343],
  ]],
  ['jupiter', '목성', [
    [5.20288700, -.00011607], [.04838624, -.00013253], [1.30439695, -.00183714],
    [34.39644051, 3034.74612775], [14.72847983, .21252668], [100.47390909, .20469106],
  ]],
  ['saturn', '토성', [
    [9.53667594, -.00125060], [.05386179, -.00050991], [2.48599187, .00193609],
    [49.95424423, 1222.49362201], [92.59887831, -.41897216], [113.66242448, -.28867794],
  ]],
];

const outerElements = [
  ['uranus', '천왕성', [
    [19.18916464, -.00196176], [.04725744, -.00004397], [.77263783, -.00242939],
    [313.23810451, 428.48202785], [170.95427630, .40805281], [74.01692503, .04240589],
  ]],
  ['neptune', '해왕성', [
    [30.06992276, .00026291], [.00859048, .00005105], [1.77004347, .00035372],
    [-55.12002969, 218.45945325], [44.96476227, -.32241464], [131.78422574, -.00508664],
  ]],
];

function ephCentury(instant) {
  return (instant.getTime() - j2000Epoch + 69_184) / (ephemerisDayMs * 36525);
}

function ephPolynomial(time, coefficients) {
  return coefficients.reduceRight((value, coefficient) => value * time + coefficient, 0);
}

function ephRotateX([x, y, z], angle) {
  return [x, y * ephCos(angle) + z * ephSin(angle), z * ephCos(angle) - y * ephSin(angle)];
}

function ephRotateZ([x, y, z], angle) {
  return [x * ephCos(angle) + y * ephSin(angle), y * ephCos(angle) - x * ephSin(angle), z];
}

// IAU 2006 P03 frame bias + precession, with the mean obliquity rotation
// cancelling the final equatorial rotation. Same formulation as the generator.
function equatorialToEclipticOfDate(vector, century) {
  const gamma = ephPolynomial(century, [-.052928, 10.556378, .4932044, -.00031238, -.000002788, .0000000260]) / 3600;
  const phi = ephPolynomial(century, [84381.412819, -46.811016, .0511268, .00053289, -.000000440, -.0000000176]) / 3600;
  const psi = ephPolynomial(century, [-.041775, 5038.481484, 1.5584175, -.00018522, -.000026452, -.0000000148]) / 3600;
  return ephRotateZ(ephRotateX(ephRotateZ(vector, gamma), phi), -psi);
}

function polarVector(longitude, latitude, distance) {
  return [
    distance * ephCos(latitude) * ephCos(longitude),
    distance * ephCos(latitude) * ephSin(longitude),
    distance * ephSin(latitude),
  ];
}

function vectorPosition([x, y, z], source) {
  return {
    longitude: wrapAngle(Math.atan2(y, x) / ephemerisRadians),
    latitude: Math.atan2(z, Math.hypot(x, y)) / ephemerisRadians,
    distance: Math.hypot(x, y, z),
    source,
  };
}

function ephEccentricAnomaly(mean, eccentricity) {
  const anomaly = (wrapAngle(mean + 180) - 180) * ephemerisRadians;
  let estimate = anomaly;
  for (let step = 0; step < 6; step++) {
    estimate -= (estimate - eccentricity * Math.sin(estimate) - anomaly)
      / (1 - eccentricity * Math.cos(estimate));
  }
  return estimate / ephemerisRadians;
}

function jplHeliocentric(table, century) {
  const [axis, eccentricity, inclination, longitude, perihelion, node] =
    table.map(([value, rate]) => value + rate * century);
  const eccentric = ephEccentricAnomaly(longitude - perihelion, eccentricity);
  const x = axis * (ephCos(eccentric) - eccentricity);
  const y = axis * Math.sqrt(1 - eccentricity ** 2) * ephSin(eccentric);
  const orbit = ephRotateZ(ephRotateX(ephRotateZ([x, y, 0], node - perihelion), -inclination), -node);
  const equatorial = ephRotateX(orbit, -23.43928);
  return equatorialToEclipticOfDate(equatorial, century);
}

function jplSun(instant, century, moon) {
  const table = instant.getUTCFullYear() > 2050 ? jplLongElements : jplNearElements;
  const earthMoonBarycenter = jplHeliocentric(table, century);
  const moonPosition = polarVector(moon.longitude, moon.latitude, moon.distance);
  const sunVector = earthMoonBarycenter.map((value, axisIndex) =>
    -value * astronomicalUnitKm + moonPosition[axisIndex] * moonBarycenterFactor);
  return vectorPosition(sunVector, 'jpl-elements');
}

export function currentPlanets(instant, sun = ephemerisAt(instant).sun, includeOuter = false) {
  const year = instant.getUTCFullYear();
  if (!(year >= 1800 && year <= 2050)) return [];
  const century = ephCentury(instant);
  const referenceSun = Number.isFinite(sun.distance) ? sun : jplSun(instant, century, modeledMoon(instant));
  const earthToSun = polarVector(referenceSun.longitude, referenceSun.latitude, referenceSun.distance);
  const elements = includeOuter ? [...jplVisibleElements, ...outerElements] : jplVisibleElements;
  return elements.map(([id, body, table]) => {
    const vector = jplHeliocentric(table, century).map((value, axisIndex) => value * astronomicalUnitKm + earthToSun[axisIndex]);
    return { id, body, ...vectorPosition(vector, 'jpl-elements') };
  });
}

function ephSample(rowAt, rowCount, position, column, period = 0) {
  const lower = Math.floor(position);
  const upper = Math.min(lower + 1, rowCount - 1);
  const fraction = position - lower;
  const original = rowAt(lower, column);
  if (!fraction || lower === upper) return original;

  const nearOriginal = value => period
    ? original + wrapAngle(value - original + period / 2, period) - period / 2
    : value;
  const next = nearOriginal(rowAt(upper, column));
  const earlier = lower > 0 ? nearOriginal(rowAt(lower - 1, column)) : 2 * original - next;
  const later = upper + 1 < rowCount ? nearOriginal(rowAt(upper + 1, column)) : 2 * next - original;

  // Four evenly-spaced samples, with linear extrapolation only for tangents
  // at the two boundaries. Unwrap angles before fitting the curve.
  const amount = original + .5 * fraction * (
    next - earlier + fraction * (
      2 * earlier - 5 * original + 4 * next - later
      + fraction * (3 * original - earlier - 3 * next + later)
    )
  );
  return period ? wrapAngle(amount, period) : amount;
}

function nasaMoon(instant, century) {
  const position = (instant.getTime() - svsMoonStart) / ephemerisStep;
  if (!Number.isFinite(position) || position < 0 || position > svsMoonRecords.length - 1) return null;

  const rowAt = (row, column) => svsMoonRecords[row][column];
  const ra = ephSample(rowAt, svsMoonRecords.length, position, 0, 24) * 15;
  const dec = ephSample(rowAt, svsMoonRecords.length, position, 1);
  const illuminated = boundedFraction(ephSample(rowAt, svsMoonRecords.length, position, 2) / 100);
  const distance = ephSample(rowAt, svsMoonRecords.length, position, 3);
  return {
    ...vectorPosition(equatorialToEclipticOfDate(polarVector(ra, dec, distance), century), 'nasa-svs'),
    illuminated,
  };
}

// Schlyter's geocentric lunar orbital elements and perturbations, used for
// dates outside the official local data tables. Distances use Earth equatorial radii.
// https://stjarnhimlen.se/comp/ppcomp.html
function modeledMoon(instant) {
  const days = (instant.getTime() - Date.UTC(1999, 11, 31)) / ephemerisDayMs;
  const node = 125.1228 - .0529538083 * days;
  const periapsis = 318.0634 + .1643573223 * days;
  const meanMoon = wrapAngle(115.3654 + 13.0649929509 * days);
  const meanSun = 356.047 + .9856002585 * days;
  const elongation = meanMoon + periapsis + node - meanSun - (282.9404 + .0000470935 * days);
  const latitudeArgument = meanMoon + periapsis;
  const eccentricity = .0549;
  const eccentric = ephEccentricAnomaly(meanMoon, eccentricity);
  const x = ephCos(eccentric) - eccentricity;
  const y = Math.sqrt(1 - eccentricity ** 2) * ephSin(eccentric);
  const orbitAngle = Math.atan2(y, x) / ephemerisRadians + periapsis;

  const longitude = wrapAngle(node + Math.atan2(ephSin(orbitAngle) * ephCos(5.1454), ephCos(orbitAngle)) / ephemerisRadians
    - 1.274 * ephSin(meanMoon - 2 * elongation) + .658 * ephSin(2 * elongation) - .186 * ephSin(meanSun)
    - .059 * ephSin(2 * meanMoon - 2 * elongation) - .057 * ephSin(meanMoon - 2 * elongation + meanSun)
    + .053 * ephSin(meanMoon + 2 * elongation) + .046 * ephSin(2 * elongation - meanSun)
    + .041 * ephSin(meanMoon - meanSun) - .035 * ephSin(elongation) - .031 * ephSin(meanMoon + meanSun)
    - .015 * ephSin(2 * latitudeArgument - 2 * elongation) + .011 * ephSin(meanMoon - 4 * elongation));
  const latitude = Math.asin(ephSin(orbitAngle) * ephSin(5.1454)) / ephemerisRadians
    - .173 * ephSin(latitudeArgument - 2 * elongation)
    - .055 * ephSin(meanMoon - latitudeArgument - 2 * elongation)
    - .046 * ephSin(meanMoon + latitudeArgument - 2 * elongation)
    + .033 * ephSin(latitudeArgument + 2 * elongation) + .017 * ephSin(2 * meanMoon + latitudeArgument);
  const distance = 6378.137 * (
    60.2666 * Math.hypot(x, y) - .58 * ephCos(meanMoon - 2 * elongation) - .46 * ephCos(2 * elongation)
  );
  return { longitude, latitude, distance, source: 'schlyter-model' };
}

function modeledIllumination(sun, moon) {
  const cosineElongation = ephSin(sun.latitude) * ephSin(moon.latitude)
    + ephCos(sun.latitude) * ephCos(moon.latitude) * ephCos(moon.longitude - sun.longitude);
  const distanceRatio = moon.distance / sun.distance;
  const cosinePhase = (distanceRatio - cosineElongation)
    / Math.sqrt(1 + distanceRatio ** 2 - 2 * distanceRatio * cosineElongation);
  return boundedFraction((1 + cosinePhase) / 2);
}

export function setDe440Table(bytes) {
  if (bytes === null) {
    de440Data = null;
    return;
  }
  const view = ArrayBuffer.isView(bytes)
    ? new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    : new DataView(bytes);
  if (view.byteLength !== de440Rows * de440Stride) throw new RangeError('Invalid DE440s sample table');
  de440Data = view;
}

function de440At(instant) {
  const cursor = (instant.getTime() - de440Start) / ephemerisStep;
  if (!de440Data || !Number.isFinite(cursor) || cursor < 0 || cursor > de440Rows - 1) return null;
  const rowAt = (row, column) => de440Data.getFloat32(row * de440Stride + column * 4, true);
  const sample = (column, period) => ephSample(rowAt, de440Rows, cursor, column, period);
  const values = [sample(0, 360), sample(1), sample(2, 360), sample(3), sample(4)];
  if (!values.every(Number.isFinite)) throw new RangeError('Invalid DE440s sample');
  const [sunLon, sunLat, moonLon, moonLat, illuminated] = values;
  return {
    sun: { longitude: wrapAngle(sunLon), latitude: sunLat, source: 'jpl-de440s' },
    moon: { longitude: wrapAngle(moonLon), latitude: moonLat, illuminated: boundedFraction(illuminated), source: 'jpl-de440s' },
  };
}

export function ephemerisAt(instant) {
  const de440 = de440At(instant);
  if (de440) return de440;
  // A fixed TT correction is sufficient for the precision of JPL's fitted
  // elements. The supplied DE440s pipeline uses a dated TT correction.
  const century = ephCentury(instant);
  const moon = nasaMoon(instant, century) ?? modeledMoon(instant);
  const sun = jplSun(instant, century, moon);
  return { sun, moon: { ...moon, illuminated: moon.illuminated ?? modeledIllumination(sun, moon) } };
}
