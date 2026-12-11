import * as THREE from 'three';
import { atmosphere, createStudyMaterials, makeBook, makeLamp, makeMotes } from './study-props-models.mjs';
import { makeStudyReflections } from './study-textures.mjs';

const halfTurn = Math.PI;
const mix = THREE.MathUtils.lerp;
const hall = {
  wide: { lamp: [.744, .731, .061], book: [.217, .621, .053] },
  upright: { lamp: [.842, .720, .119], book: [.166, .613, .19] },
};

export function createStudyProps({ canvas, plate, stage, shelf, textures }) {
  if (typeof WebGL2RenderingContext === 'undefined') return null;
  const options = { alpha: true, antialias: true, powerPreference: 'low-power' };
  let renderer;
  try {
    const context = canvas.getContext('webgl2', options);
    if (!context) return null;
    renderer = new THREE.WebGLRenderer({ canvas, context, ...options });
  } catch {
    return null;
  }
  renderer.autoClear = false;
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const reflections = renderer.extensions.has('EXT_color_buffer_float') ? makeStudyReflections(renderer) : null;
  scene.environment = reflections?.texture ?? null;
  scene.environmentIntensity = .76;
  const deskProps = new THREE.Group();
  const shelfProps = new THREE.Group();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4800);
  camera.position.z = 2200;
  const plateMap = new THREE.Texture(plate);
  plateMap.colorSpace = THREE.SRGBColorSpace;
  const materials = createStudyMaterials(textures);
  const lamp = makeLamp(materials, plateMap);
  const book = makeBook(materials.edge, textures);
  const bookDust = makeMotes(24, 0xf8d394);
  const lampShadow = atmosphere(0x120b07);
  const shelfShadow = atmosphere(0x120b07);
  const shelfGlow = atmosphere(0xe8b071);
  const lampWash = atmosphere(0xf8a35e);
  const lampLight = new THREE.PointLight(0xffbd7a, 1, 1000, 2);
  const daylight = new THREE.HemisphereLight(0xb4c6e5, 0x55546a, 1.02);
  const windowLight = new THREE.DirectionalLight(0xaabce9, .88);
  windowLight.position.set(-6, 3, -4);
  const lampFill = new THREE.DirectionalLight(0xffd8b4, 1.53);
  lampFill.position.set(7, 3, 5);

  shelfProps.add(book.object, bookDust.points, shelfShadow, shelfGlow);
  deskProps.add(lamp.object, lampShadow, lampWash, lampLight);
  scene.add(shelfProps, deskProps, daylight, windowLight, lampFill);
  lampShadow.material.uniforms.strength.value = .76;
  shelfShadow.material.uniforms.strength.value = .81;

  const portrait = matchMedia('(max-aspect-ratio: 6/5)');
  let paused = false;
  let visible = true;
  let available = true;
  let loaded = false;
  let texturesLoaded = false;
  let frame = null;
  let elapsed = 0;
  let lastPaint = null;
  let width;
  let height;
  let hovered = false;
  let bookCharge = 0;

  function place(object, layout, x, y, scale, z = 0) {
    object.position.set(layout.left + layout.width * x - width / 2, height / 2 - layout.top - layout.height * y, z);
    object.scale.setScalar(scale * layout.width);
  }

  function positionProps() {
    const layout = stage.getBoundingClientRect();
    if (!layout.width || !layout.height) return;
    const placement = portrait.matches ? hall.upright : hall.wide;
    const [lampX, lampY, lampRatio] = placement.lamp;
    const [bookX, bookY, bookRatio] = placement.book;
    const verticalRatio = layout.height / layout.width;
    const lampScale = Math.min(lampRatio, verticalRatio * .12);
    const bookScale = Math.min(bookRatio, verticalRatio * .106);
    place(lamp.object, layout, lampX, lampY, lampScale, 38);
    lamp.projectGlass(layout, height, renderer.getPixelRatio());
    place(lampShadow, layout, lampX, lampY + .004, lampScale * .39, -90);
    lampShadow.scale.y *= .29;
    place(lampWash, layout, lampX - .018, lampY - .055, lampScale * 2.1, -110);
    lampWash.scale.y *= .67;
    lampLight.position.copy(lamp.object.position);
    lampLight.position.y += lamp.object.scale.x * .62;
    lampLight.position.z += lamp.object.scale.x * .4;
    lampLight.distance = lamp.object.scale.x * 3.6;

    place(book.object, layout, bookX, bookY, bookScale, 15);
    place(shelfShadow, layout, bookX, bookY + .001, bookScale * .23, -90);
    shelfShadow.scale.y *= .38;
    place(shelfGlow, layout, bookX, bookY - .062, bookScale * .63, -85);
    shelfGlow.scale.y *= .74;
    bookDust.points.position.copy(book.object.position);
    bookDust.points.scale.copy(book.object.scale);
  }

  function animateBook(time, active) {
    const pulse = Math.max(0, Math.sin(time * .92 - .28)) ** 4;
    if (active) bookCharge = mix(bookCharge, hovered ? 1 : 0, .06);
    const lift = .16 * pulse + .13 * bookCharge;
    shelfGlow.material.uniforms.strength.value = active ? .09 * pulse + .10 * bookCharge : 0;
    book.volume.position.set(-lift * .16, lift * .39, lift * 1.5);
    book.volume.rotation.set(-.035 + lift * .46, -.19 - lift * 1.44, -.065 + Math.sin(time * 2.6) * lift * 1.1);
    for (let index = 0; index < bookDust.positions.count; index++) {
      const offset = index * .647;
      const rise = (time * (.21 + (index % 5) * .024) + index * .179) % 1;
      const angle = offset + time * (.39 + index % 3 * .10);
      const spread = .12 + .29 * rise;
      bookDust.positions.setXYZ(index, Math.cos(angle) * spread - .03, .65 + rise * 1.18, Math.sin(angle) * .25 + .30);
      const power = .44 + .47 * pulse + .20 * bookCharge;
      const twinkle = .53 + Math.sin(time * 4.3 + offset) * .40;
      bookDust.gleams.setX(index, active ? power * Math.sin(rise * halfTurn) * twinkle : 0);
    }
    bookDust.positions.needsUpdate = bookDust.gleams.needsUpdate = true;
  }

  function paint(animate) {
    const flicker = lamp.animate(elapsed);
    lampLight.intensity = lamp.object.scale.x ** 2 * (.68 + flicker * .78);
    lampWash.material.uniforms.strength.value = .10 + flicker * .14;
    animateBook(elapsed, animate);
    renderer.clear();
    renderer.render(scene, camera);
  }

  function isRunning() {
    return visible && available && loaded && !paused && !document.hidden;
  }

  function tick(now) {
    frame = null;
    if (!isRunning()) return;
    if (lastPaint === null || now - lastPaint >= 29) {
      if (lastPaint !== null) elapsed += Math.min(.067, (now - lastPaint) / 1000);
      paint(true);
      lastPaint = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function refresh() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = lastPaint = null;
    canvas.hidden = !(visible && available && loaded);
    if (!canvas.hidden) paint(!paused);
    if (isRunning()) frame = requestAnimationFrame(tick);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.35);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    bookDust.points.material.uniforms.size.value = 6.5 * pixelRatio;
    positionProps();
    refresh();
  }

  shelf.addEventListener('pointerenter', () => { hovered = true; });
  shelf.addEventListener('pointerleave', () => { hovered = false; });
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', () => {
    if (!visible || !loaded || !available) return;
    positionProps();
    if (!isRunning()) paint(false);
  }, { passive: true });
  document.addEventListener('visibilitychange', refresh);
  canvas.addEventListener('webglcontextlost', () => {
    available = false;
    reflections?.dispose();
    refresh();
  });

  function activatePlate() {
    if (!available || !texturesLoaded || !plate.complete || !plate.naturalWidth) return;
    plateMap.needsUpdate = true;
    if (loaded) {
      positionProps();
      refresh();
      return;
    }
    loaded = true;
    refresh();
  }
  resize();
  textures.ready(() => { texturesLoaded = true; activatePlate(); });
  plate.addEventListener('load', activatePlate);

  return {
    setVisible(next) {
      visible = next;
      if (next) positionProps();
      refresh();
    },
    setPaused(next) {
      if (paused === next) return;
      paused = next;
      refresh();
    },
  };
}
