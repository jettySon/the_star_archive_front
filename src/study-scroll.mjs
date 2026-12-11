import * as THREE from 'three';
import { makeScrollMaterials } from './study-scroll-materials.mjs';
import { makeStudyReflections } from './study-textures.mjs';

const paperWidth = 2.24;
const rollRadius = .235;
const shelfRotation = new THREE.Euler(.14, .50, -.035);
const mix = THREE.MathUtils.lerp;
const smooth = value => THREE.MathUtils.smoothstep(value, 0, 1);

function makeScroll(textures) {
  const scroll = new THREE.Group();
  const { wood, brass, rolledPaper, paperEnds, sheet: sheetMaterial } = makeScrollMaterials(textures);
  const outerTint = new THREE.Color(0xc7b898);
  const innerTint = new THREE.Color(0xd2bb97);
  const cordMaterials = [0x6e3028, 0xb56b46].map(color => new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true }));

  function turned(profile, material) {
    const points = profile.map(([axis, radius]) => new THREE.Vector2(radius, axis));
    const geometry = new THREE.LatheGeometry(points, 64);
    geometry.rotateZ(-Math.PI / 2);
    return new THREE.Mesh(geometry, material);
  }

  function roller() {
    const group = new THREE.Group();
    group.add(turned([
      [-1.15, .075], [-1.07, .066], [-.82, .057], [.82, .057], [1.07, .066], [1.15, .075],
    ], wood));
    for (const side of [-1, 1]) {
      const end = new THREE.Group();
      const finial = turned([
        [1.125, .049], [1.15, .054], [1.177, .078], [1.195, .097], [1.214, .097],
        [1.228, .064], [1.257, .055], [1.274, .073], [1.298, .088], [1.319, .087],
        [1.34, .065], [1.355, .04], [1.364, .009], [1.364, 0],
      ], wood);
      end.add(finial);
      for (const center of [1.188, 1.307]) {
        end.add(turned([[center - .009, .083], [center - .006, .10], [center + .006, .10], [center + .009, .082]], brass));
      }
      end.scale.x = side;
      group.add(end);
    }
    return group;
  }

  const upper = roller();
  const lower = roller();
  const roll = new THREE.Group();
  const rollGeometry = new THREE.CylinderGeometry(rollRadius * .97, rollRadius, paperWidth, 78, 20, true);
  const rollVertices = rollGeometry.attributes.position;
  for (let index = 0; index < rollVertices.count; index++) {
    const x = rollVertices.getX(index);
    const y = rollVertices.getY(index);
    const z = rollVertices.getZ(index);
    const angle = Math.atan2(x, z);
    const body = 1 - (y / (paperWidth / 2)) ** 2;
    const warp = 1 + body * (Math.sin(angle * 4 + y * 4) * .03 + Math.sin(angle * 11 - y * 9) * .012);
    rollVertices.setXYZ(index, x * warp, y, z * warp);
  }
  rollGeometry.rotateZ(-Math.PI / 2);
  rollGeometry.computeVertexNormals();
  roll.add(new THREE.Mesh(rollGeometry, rolledPaper));
  lower.add(roll);

  for (const side of [-1, 1]) {
    const radius = side > 0 ? rollRadius * .97 : rollRadius;
    const end = new THREE.Mesh(new THREE.RingGeometry(.062, radius, 78), paperEnds);
    end.rotation.y = side * Math.PI / 2;
    end.position.x = side * paperWidth / 2;
    roll.add(end);
  }

  const lip = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, .061, .226), new THREE.Vector3(-.55, .066, .224),
    new THREE.Vector3(.09, .073, .221), new THREE.Vector3(.72, .079, .219), new THREE.Vector3(1.12, .086, .213),
  ]);
  roll.add(new THREE.Mesh(new THREE.TubeGeometry(lip, 40, .0055, 5, false), paperEnds));

  const ties = new THREE.Group();
  function addCord(points) {
    const curve = new THREE.CatmullRomCurve3(points);
    const steps = 54;
    const frames = curve.computeFrenetFrames(steps, false);
    for (const [strand, material] of cordMaterials.entries()) {
      const braid = Array.from({ length: steps + 1 }, (_, index) => {
        const angle = index * .95 + strand * Math.PI;
        return curve.getPointAt(index / steps)
          .addScaledVector(frames.normals[index], Math.cos(angle) * .008)
          .addScaledVector(frames.binormals[index], Math.sin(angle) * .008);
      });
      ties.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(braid), 76, .011, 6, false), material));
    }
  }
  const tieRadius = rollRadius + .011;
  for (const x of [-.085, -.031]) {
    addCord(Array.from({ length: 18 }, (_, index) => {
      const angle = index * Math.PI * 2 / 17;
      return new THREE.Vector3(x + Math.sin(angle) * .019, Math.sin(angle) * tieRadius, Math.cos(angle) * tieRadius);
    }));
  }
  addCord([
    new THREE.Vector3(-.07, .095, .224), new THREE.Vector3(.016, .135, .277),
    new THREE.Vector3(.084, .108, .30), new THREE.Vector3(.035, .026, .289),
    new THREE.Vector3(-.087, .075, .254), new THREE.Vector3(-.17, .143, .269),
    new THREE.Vector3(-.213, .11, .282), new THREE.Vector3(-.11, .04, .27),
  ]);
  addCord([
    new THREE.Vector3(-.06, .08, .265), new THREE.Vector3(-.04, -.025, .309),
    new THREE.Vector3(.047, -.13, .312), new THREE.Vector3(.167, -.235, .264), new THREE.Vector3(.253, -.255, .249),
  ]);
  addCord([
    new THREE.Vector3(-.097, .078, .251), new THREE.Vector3(-.12, -.028, .281),
    new THREE.Vector3(-.175, -.124, .312), new THREE.Vector3(-.20, -.254, .272),
  ]);

  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(paperWidth, 1, 18, 56), sheetMaterial);
  sheet.frustumCulled = false;
  scroll.add(upper, lower, ties, sheet);

  function unfold(fraction, length, loosen) {
    ties.visible = loosen < 1;
    ties.scale.setScalar(1 + loosen * .26);
    ties.position.set(loosen * .25, -.08 * loosen, .35 * loosen);
    ties.rotation.z = .55 * loosen;
    for (const material of cordMaterials) material.opacity = 1 - loosen;

    upper.visible = sheet.visible = fraction > 0;
    const travel = mix(0, length, fraction);
    const radius = mix(rollRadius, .075, fraction);
    const curlLength = Math.min(travel, radius * Math.PI / 2);
    const flatLength = travel - curlLength;
    lower.position.y = -flatLength;
    lower.position.z = fraction * (.077 + radius);
    lower.rotation.x = travel / (rollRadius * .8);
    // The shell shrinks radially while the wooden shaft retains its dimensions.
    roll.scale.set(1, radius / rollRadius, radius / rollRadius);
    rolledPaper.color.copy(outerTint).lerp(innerTint, fraction);
    if (!sheet.visible) return;

    const { position, uv } = sheet.geometry.attributes;
    for (let index = 0; index < position.count; index++) {
      const cross = uv.getX(index) - .5;
      const distance = travel * (1 - uv.getY(index));
      const curl = Math.max(0, distance - flatLength) / radius;
      const y = -Math.min(distance, flatLength) - radius * Math.sin(curl);
      const wave = Math.sin(distance * 3.2 - fraction * 4) * .07 * (1 - fraction) + cross ** 2 * .045;
      const z = .077 + radius * (1 - Math.cos(curl)) + wave;
      const edge = Math.sin(distance * 13 + cross * 4) * .009 + Math.sin(distance * 49 + cross * 7) * .006;
      position.setXYZ(index, cross * (paperWidth + edge), y, z);
    }
    position.needsUpdate = true;
    sheet.geometry.computeVertexNormals();
  }

  return { scroll, unfold };
}

export function createStudyScroll(canvas, textures, anchor, onReady, onUnavailable) {
  if (typeof WebGL2RenderingContext === 'undefined') return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  const scene = new THREE.Scene();
  const reflections = renderer.extensions.has('EXT_color_buffer_float') ? makeStudyReflections(renderer) : null;
  scene.environment = reflections?.texture ?? null;
  scene.environmentIntensity = .54;
  const camera = new THREE.OrthographicCamera();
  camera.position.z = 1100;
  camera.far = 2500;
  const { scroll, unfold } = makeScroll(textures);
  const roomLight = new THREE.HemisphereLight(0xf0e5d7, 0x706254, 1.50);
  const lamp = new THREE.DirectionalLight(0xffe2bc, 2.05);
  lamp.position.set(4, 5, 5);
  const windowLight = new THREE.DirectionalLight(0xb6c2d0, .49);
  windowLight.position.set(4, 1, -4);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.95, .36), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { strength: { value: .7 } },
    vertexShader: `
      varying vec2 vShadowUv;
      void main() { vShadowUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float strength;
      varying vec2 vShadowUv;
      void main() {
        float radius = length((vShadowUv - .5) * 2.0);
        float alpha = (1.0 - smoothstep(.15, 1.0, radius)) * strength;
        gl_FragColor = vec4(.055, .028, .018, alpha);
      }
    `,
  }));
  scene.add(roomLight, lamp, windowLight, shadow, scroll);

  let frame = 0;
  let finish;
  let available = true;
  let surfaceReady = false;
  let visible = false;
  let width;
  let height;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(width, height, false);
  }

  function shelfPosition(rect) {
    return {
      x: rect.left + rect.width / 2 - width / 2,
      y: height / 2 - rect.top - rect.height / 2,
      scale: Math.min(rect.width / 2.62, rect.height / .51),
    };
  }

  function placeShelfShadow(source) {
    shadow.visible = true;
    shadow.material.uniforms.strength.value = .7;
    shadow.position.set(source.x + source.scale * .08, source.y - source.scale * .242, -source.scale * .27);
    shadow.scale.setScalar(source.scale);
  }

  function showOnShelf() {
    if (!available || !surfaceReady || !visible || finish) return;
    const source = shelfPosition(anchor.getBoundingClientRect());
    scroll.position.set(source.x, source.y, 0);
    scroll.scale.setScalar(source.scale);
    scroll.rotation.copy(shelfRotation);
    placeShelfShadow(source);
    unfold(0, 0, 0);
    canvas.hidden = false;
    renderer.render(scene, camera);
  }

  function end(complete) {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    const done = finish;
    finish = undefined;
    if (complete) {
      canvas.hidden = true;
      done?.();
    } else showOnShelf();
  }

  function updateLayout() {
    resize();
    if (finish) end(true);
    else showOnShelf();
  }

  function setVisible(next) {
    visible = next;
    if (next) showOnShelf();
    else canvas.hidden = true;
  }

  function displayOpen(target) {
    if (!available || !target.width || !target.height) return false;
    const scale = target.width / paperWidth;
    scroll.position.set(target.left + target.width / 2 - width / 2, height / 2 - target.top, 0);
    scroll.rotation.set(0, 0, 0);
    scroll.scale.setScalar(scale);
    shadow.visible = false;
    unfold(1, target.height / scale, 1);
    canvas.hidden = false;
    renderer.render(scene, camera);
    return true;
  }

  function open(sourceElement, target, complete) {
    if (!available || !surfaceReady || !visible || !target.width || !target.height) return false;
    const source = shelfPosition(sourceElement.getBoundingClientRect());
    if (!source.scale) return false;
    const targetX = target.left + target.width / 2 - width / 2;
    const targetY = height / 2 - target.top;
    const targetScale = target.width / paperWidth;
    const length = target.height / targetScale;
    const start = performance.now();
    finish = complete;
    placeShelfShadow(source);

    function animate(time) {
      const elapsed = time - start;
      const lift = smooth(elapsed / 210);
      const reach = smooth((elapsed - 110) / 445);
      const loosen = smooth((elapsed - 340) / 330);
      const paper = smooth((elapsed - 560) / 690);
      scroll.position.set(mix(source.x, targetX, reach), mix(source.y + lift * 20, targetY, reach), lift * 160);
      scroll.scale.setScalar(mix(source.scale * (1 + lift * .12), targetScale, reach));
      scroll.rotation.set(mix(shelfRotation.x, 0, reach), mix(shelfRotation.y, 0, reach) + .17 * Math.sin(reach * Math.PI),
        mix(shelfRotation.z, 0, reach) + .16 * Math.sin(reach * Math.PI));
      shadow.material.uniforms.strength.value = .7 * (1 - smooth(elapsed / 430));
      unfold(paper, length, loosen);
      renderer.render(scene, camera);
      if (elapsed < 1265) frame = requestAnimationFrame(animate);
      else end(true);
    }

    frame = requestAnimationFrame(animate);
    return true;
  }

  window.addEventListener('resize', updateLayout);
  window.addEventListener('scroll', showOnShelf, { passive: true });
  canvas.addEventListener('webglcontextlost', () => {
    available = false;
    reflections?.dispose();
    onUnavailable();
    end(true);
  });
  resize();
  textures.ready(() => {
    if (!available) return;
    surfaceReady = true;
    onReady();
    showOnShelf();
  });
  return { open, setVisible, displayOpen, cancel: () => end(false), finish: () => end(true) };
}
