import { Euler, Quaternion, Vector3 } from 'three';

const mapRadians = Math.PI / 180;
const projectedStar = new Vector3();

// Right ascension increases to the left when looking out from Earth.
function celestialVector(position, target = new Vector3()) {
  const bearing = position.rightAscension * mapRadians;
  const height = position.declination * mapRadians;
  const equator = Math.cos(height);
  return target.set(-equator * Math.sin(bearing), Math.sin(height), equator * Math.cos(bearing));
}

function celestialAngles(vector) {
  const equator = Math.hypot(vector.x, vector.z);
  return {
    rightAscension: equator < 1e-12 ? 0 : (Math.atan2(-vector.x, vector.z) / mapRadians + 360) % 360,
    declination: Math.atan2(vector.y, equator) / mapRadians,
  };
}

export function aimCelestialCamera(camera, position) {
  const pitch = position.declination * mapRadians;
  const yaw = position.rightAscension * mapRadians;
  camera.orientation.setFromEuler(new Euler(pitch, yaw, 0, 'XYZ'));
}

export function rotateCelestialCamera(camera, horizontalDegrees, verticalDegrees) {
  const axis = new Vector3(verticalDegrees, horizontalDegrees, 0);
  const angle = axis.length();
  if (!angle) return;
  const rotation = new Quaternion().setFromAxisAngle(axis.divideScalar(angle), angle * mapRadians);
  camera.orientation.premultiply(rotation).normalize();
}

export function celestialCameraDirection(camera) {
  const forward = new Vector3(0, 0, 1).applyQuaternion(camera.orientation.clone().invert());
  return celestialAngles(forward);
}

export function celestialCenter(stars) {
  if (!stars.length) return null;
  const center = new Vector3();
  const position = new Vector3();
  for (const star of stars) center.add(celestialVector(star, position));
  return celestialAngles(center);
}

export function projectCelestialPosition(position, camera, viewport) {
  const point = celestialVector(position, projectedStar).applyQuaternion(camera.orientation);
  if (point.z < .16) return null;
  const focal = Math.max(viewport.width * .43, viewport.height * .55) * (camera.zoom ?? 1);
  return {
    x: viewport.width / 2 + focal * point.x / point.z,
    y: viewport.height / 2 - focal * point.y / point.z,
  };
}

export function projectSkyPosition(azimuth, altitude, camera, viewport) {
  const bearing = (azimuth - camera.azimuth) * mapRadians;
  const heightAngle = altitude * mapRadians;
  const pitch = camera.altitude * mapRadians;
  const forward = Math.cos(heightAngle) * Math.cos(bearing);
  const zenith = Math.sin(heightAngle);
  const depth = forward * Math.cos(pitch) + zenith * Math.sin(pitch);
  if (depth < .16) return null;

  const focal = Math.max(viewport.width * .43, viewport.height * .55) * (camera.zoom ?? 1);
  const right = Math.cos(heightAngle) * Math.sin(bearing);
  const up = zenith * Math.cos(pitch) - forward * Math.sin(pitch);
  return {
    x: viewport.width / 2 + focal * right / depth,
    y: viewport.height / 2 - focal * up / depth,
  };
}

export function skyCenter(stars) {
  if (!stars.length) return null;
  let east = 0, north = 0, up = 0;
  for (const star of stars) {
    const azimuth = star.azimuth * mapRadians;
    const altitude = star.altitude * mapRadians;
    east += Math.cos(altitude) * Math.sin(azimuth);
    north += Math.cos(altitude) * Math.cos(azimuth);
    up += Math.sin(altitude);
  }
  return {
    azimuth: (Math.atan2(east, north) / mapRadians + 360) % 360,
    altitude: Math.atan2(up, Math.hypot(east, north)) / mapRadians,
  };
}
