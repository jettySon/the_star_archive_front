import * as THREE from 'three';
import { createArmillary, GUIDE_RADIUS, GUIDE_TUBE } from './armillary.mjs';
import { seededRandom, sparkleLayer } from './armillary-sparks.mjs';
import { projectConstellationPoint } from './constellation-field.mjs';

const TAU = Math.PI * 2;
const CAMERA_DISTANCE = 5.5;
const POINT_LIMIT = 128;
const SEGMENT_LIMIT = 96;
const GLINT_PHASES = [.57, 2.21, 4.53, 5.45, 1.07, 2.58, 1.36, 4.34];
// Bound the tilted guide ring and its metal rim before allowing for perspective.
const DIAL_BOUND = GUIDE_RADIUS + GUIDE_TUBE + .003;
const PROJECTED_DIAL_BOUND = DIAL_BOUND * CAMERA_DISTANCE / Math.sqrt(CAMERA_DISTANCE ** 2 - DIAL_BOUND ** 2);

export function ringCameraRadius(focus, frameWidth, frameHeight) {
  const centerX = focus.left + focus.width * .5;
  const centerY = focus.top + focus.height * .5;
  const halfView = Math.min(focus.width * .5, focus.height * .5,
    centerX, frameWidth - centerX, centerY, frameHeight - centerY);
  const margin = Math.min(18, Math.max(7, halfView * .055));
  return Math.max(0, Math.min(470, (halfView - margin) / PROJECTED_DIAL_BOUND));
}

function constellationLayer(color, opacity) {
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(SEGMENT_LIMIT * 6), 3);
  position.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setDrawRange(0, 0);
  const material = new THREE.LineBasicMaterial({
    color, opacity, transparent: true, depthWrite: false, depthTest: false,
  });
  const object = new THREE.LineSegments(geometry, material);
  object.frustumCulled = false;
  let count = 0;
  return {
    object,
    reset() { count = 0; },
    add(first, last) {
      if (count >= SEGMENT_LIMIT) return;
      position.setXYZ(count * 2, first.x, first.y, first.z);
      position.setXYZ(count * 2 + 1, last.x, last.y, last.z);
      count++;
    },
    sync() {
      geometry.setDrawRange(0, count * 2);
      position.needsUpdate = true;
    },
  };
}

export function createThreeSky(canvas, onError) {
  let renderer;
  try {
    const options = { alpha: true, antialias: true, powerPreference: 'low-power' };
    const context = canvas.getContext('webgl2', options);
    if (!context) return null;
    renderer = new THREE.WebGLRenderer({ canvas, context, ...options });
  } catch {
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 30);
  camera.position.z = CAMERA_DISTANCE;
  camera.updateMatrixWorld();
  const { dial, reflect } = createArmillary();
  scene.add(dial);

  const warm = new THREE.Color(0xffc385);
  const ice = new THREE.Color(0xfff2d9);
  const constellationStar = new THREE.Color(0xe2d2ac);
  const faint = new THREE.Color(0xbdb6a3);
  const accent = new THREE.Color(0xffedcd);
  const dustCount = 820;
  const dust = sparkleLayer(dustCount);
  const random = seededRandom(851829);
  for (let i = 0; i < dustCount; i++) {
    const angle = random() * TAU;
    const ringDust = i < 324;
    const height = ringDust ? (random() - .5) * .29 : random() * 2 - 1;
    const weight = Math.sqrt(1 - height * height);
    const radius = ringDust ? 1.005 + random() * .22 : .4 + Math.pow(random(), .81) * 1.09;
    dust.set(i, Math.cos(angle) * weight * radius, height * radius, Math.sin(angle) * weight * radius,
      i % 9 ? warm : faint, 4 + Math.pow(random(), 4) * 7, .34 + random() * .70, random());
  }
  dial.add(dust.points);
  const sparks = sparkleLayer(GLINT_PHASES.length);
  dial.add(sparks.points);
  const observables = sparkleLayer(POINT_LIMIT);
  observables.points.material.depthTest = false;
  observables.points.renderOrder = 3;
  scene.add(observables.points);

  const chartLines = constellationLayer(0xb8ab8f, .58);
  const activeLines = constellationLayer(0xf5e7c9, .86);
  chartLines.object.renderOrder = 1;
  activeLines.object.renderOrder = 2;
  scene.add(chartLines.object, activeLines.object);

  const zAxis = new THREE.Vector3(0, 0, 1);
  const roll = new THREE.Quaternion();
  const inverseDial = new THREE.Quaternion();
  const glintOffset = new THREE.Vector3();
  const glint = new THREE.Vector3();
  const projectedGlint = new THREE.Vector3();
  let frameWidth = 0;
  let frameHeight = 0;
  let pixelRatio = 1;
  let failed = false;
  let dustUploaded = false;

  function lost(event) {
    event.preventDefault();
    failed = true;
    onError?.();
  }
  canvas.addEventListener('webglcontextlost', lost);

  function resize(width, height, ratio) {
    frameWidth = width;
    frameHeight = height;
    pixelRatio = Math.min(ratio || 1, 1.5);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
  }

  function clear() {
    if (failed) return;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, frameWidth, frameHeight);
    renderer.clear();
  }

  function updateStars(viewCamera, focus, view, unit, time, field) {
    const groups = field?.groups ?? view.groups;
    const featured = view.highlighted ?? view.selected;
    const membership = new Map();
    for (const group of groups) {
      for (const segment of group.segments) {
        for (const id of segment) {
          const rank = group.id === featured ? 2 : 1;
          if (rank > (membership.get(id) ?? 0)) membership.set(id, rank);
        }
      }
    }
    const plotted = new Map();
    let count = 0;

    for (const star of view.stars) {
      if (count >= POINT_LIMIT) break;
      const point = field ? field.stars.get(star.id) : projectConstellationPoint(star, viewCamera, focus, view.overview);
      if (!point || point.x < 0 || point.x > focus.width || point.y < 0 || point.y > focus.height) continue;
      const rank = membership.get(star.id) ?? 0;
      const active = rank === 2;
      const brightness = Math.min(1.25, Math.max(.35, .92 - star.magnitude * .115));
      const z = active ? .24 : -.2;
      const positionScale = unit * (1 - z / CAMERA_DISTANCE);
      const x = (point.x - focus.width * .5) * positionScale;
      const y = (focus.height * .5 - point.y) * positionScale;
      plotted.set(star.id, { x, y, z });
      const area = active ? 27 + 16 * brightness : rank ? 15 + 10 * brightness : 5 + 7 * brightness;
      const color = active ? ice : rank ? constellationStar : faint;
      const glow = active ? 1.25 + brightness * .38 : rank ? .61 + brightness * .35 : brightness * .70;
      observables.set(count++, x, y, z, color, area, glow,
        (Number(star.id) * .618) % 1 || count * .43 % 1);
    }

    chartLines.reset();
    activeLines.reset();
    for (const group of groups) {
      const layer = group.id === featured ? activeLines : chartLines;
      for (const [start, end] of group.segments) {
        const first = plotted.get(start);
        const last = plotted.get(end);
        if (first && last) layer.add(first, last);
      }
    }
    chartLines.sync();
    activeLines.sync();
    observables.sync(count, pixelRatio, time);
  }

  function animateReflections(time, focus) {
    reflect(time);
    // Lift the highlights in view depth so the reflective surface doesn't occlude their cores.
    glintOffset.set(0, 0, .028).applyQuaternion(inverseDial.copy(dial.quaternion).invert());
    for (let i = 0; i < GLINT_PHASES.length; i++) {
      const angle = time * (i % 2 ? -.19 : .24) + GLINT_PHASES[i];
      const horizontal = i < 4;
      const x = horizontal ? Math.sin(angle) * 1.1165 : i < 6 ? 0 : Math.cos(angle) * 1.009;
      const y = horizontal ? (i % 2 ? -.021 : .021) : Math.sin(angle) * (i < 6 ? 1.05 : 1.009);
      const z = horizontal ? Math.cos(angle) * 1.1165 : i < 6 ? Math.cos(angle) * 1.05 : 0;
      const strongest = i === 0 || i === 4;
      glint.set(x, y, z).add(glintOffset);
      projectedGlint.copy(glint).applyQuaternion(dial.quaternion).project(camera);
      const screenX = (projectedGlint.x * .5 + .5) * focus.width;
      const screenY = (.5 - projectedGlint.y * .5) * focus.height;
      const margin = Math.min(screenX, focus.width - screenX, screenY, focus.height - screenY,
        focus.left + screenX, frameWidth - focus.left - screenX,
        focus.top + screenY, frameHeight - focus.top - screenY);
      const size = Math.max(0, Math.min(margin * 2, strongest ? 62 : 30 + i % 3 * 7));
      sparks.set(i, glint.x, glint.y, glint.z, accent, size, strongest ? 2.05 : .92, i * .15);
    }
    sparks.sync(GLINT_PHASES.length, pixelRatio, time);
    dust.sync(dustCount, pixelRatio, time, !dustUploaded);
    dustUploaded = true;
  }

  function render(time, focus, viewCamera, view, _inspectedBody, field) {
    if (failed || !focus || !viewCamera || !view || !frameWidth || !frameHeight) return false;
    try {
      const radius = ringCameraRadius(focus, frameWidth, frameHeight);
      if (radius <= 0) {
        clear();
        return true;
      }
      const unit = 1 / radius;
      camera.aspect = focus.width / focus.height;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(focus.height * unit / (2 * CAMERA_DISTANCE)));
      camera.updateProjectionMatrix();

      roll.setFromAxisAngle(zAxis, Math.sin(time * .47) * .016);
      dial.quaternion.copy(roll).multiply(viewCamera.dialOrientation);
      animateReflections(time, focus);
      updateStars(viewCamera, focus, view, unit, time, field);

      clear();
      renderer.setViewport(focus.left, frameHeight - focus.top - focus.height, focus.width, focus.height);
      renderer.render(scene, camera);
      return true;
    } catch {
      failed = true;
      onError?.();
      return false;
    }
  }

  function dispose() {
    canvas.removeEventListener('webglcontextlost', lost);
    const geometries = new Set();
    const materials = new Set();
    scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) materials.add(object.material);
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    renderer.dispose();
  }

  return { render, resize, clear, dispose };
}
