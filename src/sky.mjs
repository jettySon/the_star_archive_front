import { Euler, Quaternion, Vector3 } from 'three';
import { moonLighting } from './surfaces.mjs';
import { aimCelestialCamera, celestialCenter, projectCelestialPosition } from './star-map.mjs';
import { buildConstellationField, projectConstellationPoint } from './constellation-field.mjs';
import { createThreeSky, ringCameraRadius } from './three-sky.mjs';

const tau = Math.PI * 2;
const toRad = Math.PI / 180;
const clamp = (number, minimum, maximum) => Math.min(Math.max(number, minimum), maximum);
const initialDialPose = new Quaternion().setFromEuler(new Euler(26 * toRad, 34 * toRad, 0, 'XYZ'));
const dialIntervals = 144;
const dialAngles = Array.from({ length: dialIntervals + 1 }, (_, index) => index * tau / dialIntervals);
const equator = (angle, height = 0) => [Math.sin(angle) * Math.cos(height), Math.sin(height), Math.cos(angle) * Math.cos(height)];
const meridian = angle => [0, Math.sin(angle), Math.cos(angle)];
const primeVertical = angle => [Math.cos(angle), Math.sin(angle), 0];

function guideProjection(orientation, radius, centerX, centerY) {
  const point = new Vector3();
  return ([x, y, z], scale = 1) => {
    point.set(x, y, z).applyQuaternion(orientation);
    const distance = radius * scale / (1 - point.z * .19);
    return {
      x: centerX + point.x * distance,
      y: centerY - point.y * distance,
      depth: point.z,
    };
  };
}

export function projectOrbit(angle, radius, tilt, roll) {
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius * Math.cos(tilt);
  const depth = Math.sin(angle) * Math.sin(tilt);
  const perspective = 1 / (1 - depth * .22);
  return {
    x: (x * Math.cos(roll) - y * Math.sin(roll)) * perspective,
    y: (x * Math.sin(roll) + y * Math.cos(roll)) * perspective,
    depth,
  };
}

export function createSky(canvas, liveRegion, surfaces, threeCanvas) {
  const context = canvas.getContext('2d');
  if (!context) return { show() {}, setHomePaused() {}, dispose() {} };
  const listeners = new AbortController();
  const { signal } = listeners;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stars = Array.from({ length: 125 }, () => ({
    x: Math.random() * 2 - 1,
    y: Math.random() * 2 - 1,
    depth: Math.random(),
    glow: Math.random(),
  }));
  const goldDust = Array.from({ length: 112 }, (_, index) => {
    const jitter = value => {
      const sample = Math.sin(value * 127.1) * 43758.5453;
      return sample - Math.floor(sample);
    };
    return {
      angle: index * 2.399963 + jitter(index + 1),
      radius: .57 + .92 * jitter(index + 173),
      shine: jitter(index + 569),
      elevation: (jitter(index + 201) - .5) * 1.18,
    };
  });
  // Fine surface granulation and crater tones, constant between frames.
  const surface = Array.from({ length: 30 }, (_, index) => {
    const distance = Math.sqrt((index + .5) / 30);
    return [Math.cos(index * 2.4) * distance, Math.sin(index * 2.4) * distance, .045 + index % 4 * .027];
  });
  let width;
  let height;
  let stage;
  let homePaused = reduced.matches;
  let chart;
  let tick = 0;
  let previous = null;
  let frame = null;
  let focus = null;
  let inspectedBody = null;
  let localView;
  let localLens;
  let localCamera;
  let dialAlignment;
  let overviewField;
  let dialGeometry;
  let three;
  let triedThree = false;

  function isPaused() {
    return stage === 'birth' ? homePaused : reduced.matches;
  }

  function removeThree() {
    const renderer = three;
    three = null;
    renderer?.dispose();
    if (threeCanvas) threeCanvas.hidden = true;
  }

  function paintThree(view, camera, field) {
    if (!triedThree && threeCanvas && typeof WebGL2RenderingContext !== 'undefined') {
      triedThree = true;
      try {
        three = createThreeSky(threeCanvas, () => {
          removeThree();
          if (isPaused()) queueMicrotask(refresh);
        });
        three?.resize(width, height, Math.min(devicePixelRatio, 1.5));
      } catch {
        removeThree();
      }
    }
    if (!three) return false;
    try {
      const rendered = three.render(tick, focus, camera, view, inspectedBody, field);
      if (rendered === false || !three) {
        removeThree();
        return false;
      }
      threeCanvas.hidden = false;
      return true;
    } catch {
      removeThree();
      return false;
    }
  }

  function radial(x, y, radius, stops, sourceX = x, sourceY = y) {
    const gradient = context.createRadialGradient(sourceX, sourceY, 0, x, y, radius);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    return gradient;
  }

  function halo(x, y, radius, stops) {
    context.fillStyle = radial(x, y, radius, stops);
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function dot(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, tau);
    context.fill();
  }

  function orbitArc(pointAt, stroke, weight, start = 0, end = tau) {
    context.strokeStyle = stroke;
    context.lineWidth = weight;
    const steps = Math.max(6, Math.ceil(84 * (end - start) / tau));
    context.beginPath();
    for (let index = 0; index <= steps; index++) {
      const { x, y } = pointAt(start + (end - start) * index / steps);
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
  }

  function line(from, to, stroke, width = .8) {
    context.strokeStyle = stroke;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
  }

  function diffraction(x, y, angle, length, breadth, color) {
    const horizontal = Math.cos(angle);
    const vertical = Math.sin(angle);
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x - horizontal * length, y - vertical * length);
    context.lineTo(x + vertical * breadth, y - horizontal * breadth);
    context.lineTo(x + horizontal * length, y + vertical * length);
    context.lineTo(x - vertical * breadth, y + horizontal * breadth);
    context.closePath();
    context.fill();
  }

  function sphere(x, y, size, sun, lighting) {
    const amber = [[0, '#fffbe5'], [.33, '#ffeeb0'], [.78, '#f1a950'], [1, '#a84622']];
    const lunar = [[0, '#e2edea'], [.57, '#adbbc4'], [.9, '#6f8190'], [1, '#495f68']];
    const lightSide = lighting?.x < 0 ? -1 : 1;
    if (!sun) {
      dot(x, y, size, radial(x, y, size, [[0, '#283448'], [.72, '#151c2a'], [1, '#26354b']]));
    }
    context.save();
    context.beginPath();
    if (sun) {
      context.arc(x, y, size, 0, tau);
    } else {
      context.ellipse(x, y, size, size, 0, -Math.PI / 2, Math.PI / 2, lightSide < 0);
      for (let index = 0; index <= 18; index++) {
        const angle = index * Math.PI / 18;
        context.lineTo(x + lightSide * -(lighting?.z ?? 0) * Math.sin(angle) * size, y + Math.cos(angle) * size);
      }
      context.closePath();
    }
    context.clip();
    dot(x, y, size, radial(x, y, size, sun ? amber : lunar, x + lightSide * size * .23, y - size * .29));
    for (const [offsetX, offsetY, grain] of surface) {
      dot(x + offsetX * size, y + offsetY * size, size * grain, sun ? '#cc5b2355' : '#46576778');
    }
    context.restore();
  }

  function paintOrb({ x, y }, size, isSun, lighting, selected) {
    const glow = isSun ? '#faaa4b53' : '#a2e4e84c';
    const glimmer = isSun ? '#ffe0a5' : '#d4f4ed';
    halo(x, y, size * (selected ? 6.6 : 4.6), [[0, glow], [.42, glow], [1, '#00000000']]);
    if (!surfaces?.paint(context, x, y, size, isSun, lighting)) sphere(x, y, size, isSun, lighting);
    if (!selected) return;
    line({ x: x + size * 1.58, y }, { x: x + size * 2.13, y }, glimmer);
    line({ x: x - size * 1.58, y }, { x: x - size * 2.13, y }, glimmer);
  }

  function fitLocalLens(view, viewport) {
    const group = view.groups.find(entry => entry.id === view.selected);
    if (inspectedBody || !group) return view.camera.zoom ?? 1;

    const centered = { orientation: new Quaternion(), zoom: 1 };
    aimCelestialCamera(centered, celestialCenter(group.stars));
    let halfWidth = 1;
    let halfHeight = 1;
    for (const star of group.stars) {
      const point = projectCelestialPosition(star, centered, viewport);
      if (!point) continue;
      halfWidth = Math.max(halfWidth, Math.abs(point.x - viewport.width / 2));
      halfHeight = Math.max(halfHeight, Math.abs(point.y - viewport.height / 2));
    }
    return clamp(Math.min(viewport.width * .365 / halfWidth, viewport.height * .365 / halfHeight), .65, 6.2);
  }

  function trackLocalCamera(target, zoom, dragging) {
    if (!localCamera) {
      localCamera = { orientation: target.orientation.clone(), dialOrientation: new Quaternion(), zoom };
    }
    const rotation = localCamera.orientation.angleTo(target.orientation);
    const zoomDelta = zoom - localCamera.zoom;
    if (dragging || homePaused || rotation < .0003) localCamera.orientation.copy(target.orientation);
    else localCamera.orientation.slerp(target.orientation, .23);
    localCamera.zoom = homePaused || Math.abs(zoomDelta) < .008 ? zoom : localCamera.zoom + zoomDelta * .23;
    // Align the first frame for the artwork; future turns use the same sky rotation as the stars.
    dialAlignment ??= target.orientation.clone().invert().multiply(initialDialPose);
    localCamera.dialOrientation.copy(localCamera.orientation).multiply(dialAlignment);
    return localCamera;
  }

  function paintStar(star, rank) {
    const { x, y, magnitude } = star;
    const strength = clamp((4.5 - magnitude) / 4.5, .1, 1);
    const shimmer = .78 + .22 * Math.sin(tick * (1.05 + strength * .7) + magnitude * 7 + x * .021);
    const core = rank === 2 ? 1.6 + strength * 1.35 : rank === 1 ? 1.1 + strength : .55 + strength * .95;
    if (rank === 2) {
      halo(x, y, 15 + strength * 13, [
        [0, '#fff5dddb'],
        [.14, '#e9d1a794'],
        [.36, `rgba(208,178,128,${shimmer * .27})`],
        [1, '#cfab7700'],
      ]);
      const reach = (8 + strength * 9) * shimmer;
      diffraction(x, y, 0, reach, .82, '#f1dcafe1');
      diffraction(x, y, Math.PI / 2, reach * 1.25, .75, '#f7e9cbed');
      dot(x, y, core, '#fbefd9');
      dot(x, y, core * .44, '#fffaf0');
      return;
    }

    if (rank || strength > .42) {
      halo(x, y, 5 + strength * 5, [
        [0, `rgba(218,205,179,${shimmer * .58})`],
        [.23, '#bd9f764c'], [1, '#a78b6500'],
      ]);
    }
    dot(x, y, core, `rgba(233,223,196,${shimmer * (rank ? .96 : .78)})`);
  }

  function traceDial(points, front, stroke, weight, opacity = 1) {
    context.globalAlpha = opacity;
    context.strokeStyle = stroke;
    context.lineWidth = weight;
    context.beginPath();
    let drawing = false;
    for (let index = 1; index < points.length; index++) {
      const from = points[index - 1];
      const to = points[index];
      if ((from.depth + to.depth >= 0) !== front) {
        drawing = false;
        continue;
      }
      if (!drawing) context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
      drawing = true;
    }
    context.stroke();
    context.globalAlpha = 1;
  }

  function makeDial(camera, viewport) {
    const centerX = viewport.width * .5;
    const centerY = viewport.height * .5;
    const radius = ringCameraRadius(focus, width, height);
    if (!radius) return null;
    if (!dialGeometry?.orientation.equals(camera.dialOrientation)
      || dialGeometry.centerX !== centerX || dialGeometry.centerY !== centerY || dialGeometry.radius !== radius) {
      const orientation = camera.dialOrientation.clone();
      const position = guideProjection(orientation, radius, centerX, centerY);
      const elevationSpacing = clamp(7.5 / radius, .022, .048);
      dialGeometry = {
        centerX, centerY, radius, position, elevationSpacing, orientation,
        rings: [
          { points: dialAngles.map(angle => position(equator(angle), 1.1)), emphasis: 1 },
          { points: dialAngles.map(angle => position(equator(angle, elevationSpacing), 1.1)), emphasis: .72 },
          { points: dialAngles.map(angle => position(equator(angle, -elevationSpacing), 1.1)), emphasis: .62 },
          { points: dialAngles.map(angle => position(meridian(angle))), emphasis: .74 },
          { points: dialAngles.map(angle => position(primeVertical(angle), .956)), emphasis: .6 },
        ],
      };
    }
    const gold = context.createLinearGradient(centerX - radius, centerY + radius * .31, centerX + radius, centerY - radius * .46);
    gold.addColorStop(0, '#a86641');
    gold.addColorStop(.16, '#d3915d');
    gold.addColorStop(.32, '#ffe3af');
    gold.addColorStop(.445, '#bf8c61');
    gold.addColorStop(.56, '#f9d4a3');
    gold.addColorStop(.78, '#ffe0a5');
    gold.addColorStop(1, '#ad7857');
    const bronze = context.createLinearGradient(centerX - radius, centerY - radius * .27, centerX + radius, centerY + radius * .31);
    bronze.addColorStop(0, '#42221a25');
    bronze.addColorStop(.22, '#b270456f');
    bronze.addColorStop(.35, '#ebbe7f91');
    bronze.addColorStop(.49, '#783d2b45');
    bronze.addColorStop(.72, '#cf9c649d');
    bronze.addColorStop(.87, '#e7bc828c');
    bronze.addColorStop(1, '#73463155');
    return { ...dialGeometry, gold, bronze };
  }

  function paintDome(dial) {
    const { centerX, centerY, radius, position } = dial;
    halo(centerX, centerY, radius * 1.41, [
      [0, '#52304c38'], [.43, '#73455927'], [.64, '#aa584b22'], [.88, '#6d31521a'], [1, '#321c3400'],
    ]);

    for (const grain of goldDust) {
      const angle = grain.angle + tick * (.019 + .012 * grain.shine);
      const spark = position(equator(angle, grain.elevation), grain.radius);
      const glow = .25 + Math.sin(tick * (.8 + grain.shine) + grain.angle) * .16 + grain.shine * .21;
      dot(spark.x, spark.y, .43 + grain.shine * .93, `rgba(249,185,130,${glow})`);
    }

    const shell = angle => ({
      x: centerX + Math.sin(angle) * radius * 1.17,
      y: centerY - Math.cos(angle) * radius * 1.17,
    });
    orbitArc(shell, '#c4896533', .72);
    orbitArc(angle => ({
      x: centerX + Math.sin(angle) * radius * 1.207,
      y: centerY - Math.cos(angle) * radius * 1.207,
    }), '#b381653a', .52, .12, .91);
    orbitArc(angle => ({
      x: centerX + Math.sin(angle) * radius * 1.207,
      y: centerY - Math.cos(angle) * radius * 1.207,
    }), '#b381653a', .52, Math.PI + .12, Math.PI + .91);
  }

  function paintBronzeBand(dial, front) {
    const [spine, above, below] = dial.rings;
    context.globalAlpha = front ? .76 : .44;
    context.fillStyle = dial.bronze;
    context.beginPath();
    for (let index = 1; index < spine.points.length; index++) {
      if ((spine.points[index - 1].depth + spine.points[index].depth >= 0) !== front) continue;
      const topLeft = above.points[index - 1];
      const topRight = above.points[index];
      const bottomRight = below.points[index];
      const bottomLeft = below.points[index - 1];
      context.moveTo(topLeft.x, topLeft.y);
      context.lineTo(topRight.x, topRight.y);
      context.lineTo(bottomRight.x, bottomRight.y);
      context.lineTo(bottomLeft.x, bottomLeft.y);
      context.closePath();
    }
    context.fill();
    context.globalAlpha = 1;
  }

  function paintRimLight(dial, angle, front, strength) {
    const { position, elevationSpacing } = dial;
    const trace = offset => {
      const points = Array.from({ length: 22 }, (_, index) => position(equator(angle - .23 + index * .022, offset), 1.1));
      const start = points[0];
      const end = points.at(-1);
      const highlight = context.createLinearGradient(start.x, start.y, end.x, end.y);
      highlight.addColorStop(0, '#f3b27400');
      highlight.addColorStop(.29, '#f3b27479');
      highlight.addColorStop(.56, '#fff3ce');
      highlight.addColorStop(.73, '#ffe3ab93');
      highlight.addColorStop(1, '#e6a07500');
      traceDial(points, front, highlight, 4.4, strength * .34);
      traceDial(points, front, highlight, 1.2, strength);
    };
    trace(elevationSpacing);
    trace(-elevationSpacing);
  }

  function paintDialLayer(dial, front) {
    const { position, rings, gold, radius, elevationSpacing } = dial;
    paintBronzeBand(dial, front);
    for (const { points, emphasis } of rings) {
      const opacity = emphasis * (front ? .97 : .54);
      traceDial(points, front, '#f5a25443', 7.2, opacity);
      traceDial(points, front, '#cc915cad', 2.35, opacity);
      traceDial(points, front, gold, emphasis === 1 ? 1.38 : .82, opacity);
    }

    for (let tickIndex = 0; tickIndex < 96; tickIndex++) {
      const angle = tickIndex * tau / 96;
      const base = position(equator(angle, elevationSpacing * .81), 1.1);
      if ((base.depth >= 0) !== front) continue;
      const major = tickIndex % 8 === 0;
      const inset = position(equator(angle, elevationSpacing * (major ? -.81 : .15)), 1.1);
      line(base, inset, front ? (major ? '#ffe8bcb8' : '#edbc8979') : '#b7855b62', major ? 1.08 : .61);
      if (major) {
        const marker = position(equator(angle, -elevationSpacing), 1.1);
        const endpoint = position(equator(angle, -elevationSpacing), 1.071);
        line(marker, endpoint, front ? '#f9d4a597' : '#b7855b6f', .86);
      }
    }

    paintRimLight(dial, .81 + Math.sin(tick * .27) * .48, front, front ? .91 : .48);
    paintRimLight(dial, -1.14 + Math.sin(tick * .19) * .32, front, front ? .7 : .4);
    paintRimLight(dial, 2.71 - Math.sin(tick * .14) * .4, front, front ? .6 : .44);

    if (front) {
      const bearing = -.58;
      const ruler = angle => position(equator(angle), 1.1);
      const marker = ruler(bearing);
      orbitArc(ruler, '#ffe3b6cb', 1.65, bearing - .085, bearing + .085);
      line(marker, position(equator(bearing), 1.02), '#fff2dba3', 1.1);
    }

    for (const [track, offset, scale, speed] of [
      [equator, .89, 1.101, -.21], [equator, 5.35, 1.101, .17],
      [meridian, 2.81, 1, .29], [primeVertical, 4.71, .956, .24],
    ]) {
      const angle = offset + speed * tick;
      const shimmer = position(track(angle), scale);
      if ((shimmer.depth >= 0) !== front) continue;
      const previous = position(track(angle - .12), scale);
      const tangent = Math.atan2(shimmer.y - previous.y, shimmer.x - previous.x);
      const glow = clamp(radius * .127, 17, 42);
      halo(shimmer.x, shimmer.y, glow, [
        [0, front ? '#fff2c9e8' : '#f1c08ea7'], [.17, '#e6a06b70'], [.38, '#b8653d32'], [1, '#ac563a00'],
      ]);
      diffraction(shimmer.x, shimmer.y, tangent, glow * .68, front ? 1.1 : .56, front ? '#ffe7bfcb' : '#e8bb9387');
      diffraction(shimmer.x, shimmer.y, tangent + Math.PI / 2, glow * .25, .55, '#fff0cf9f');
      dot(shimmer.x, shimmer.y, front ? 2.25 : 1.45, '#fff5d9');
    }
  }

  function paintLocalSky(view, current) {
    const viewport = { width: focus.width, height: focus.height };
    localLens ??= fitLocalLens(view, viewport);
    const camera = trackLocalCamera(view.camera, localLens, view.dragging);
    const project = position => projectConstellationPoint(position, camera, viewport, view.overview);
    const field = view.overview
      ? (overviewField ??= buildConstellationField(view, camera, viewport))
      : buildConstellationField(view, camera, viewport);

    if (paintThree(view, camera, field)) {
      context.save();
      context.translate(focus.left, focus.top);
      paintLocalPlanets(view, current, viewport, project);
      context.restore();
      return;
    }

    context.save();
    context.translate(focus.left, focus.top);
    const dial = makeDial(camera, viewport);
    if (dial) {
      paintDome(dial);
      paintDialLayer(dial, false);
      paintDialLayer(dial, true);
    }
    const activeId = view.highlighted ?? view.selected;
    const ranks = new Map();
    for (const group of field.groups) {
      const active = group.id === activeId;
      for (const [fromId, toId] of group.segments) {
        const from = field.stars.get(fromId);
        const to = field.stars.get(toId);
        for (const id of [fromId, toId]) ranks.set(id, Math.max(ranks.get(id) ?? 0, active ? 2 : 1));
        context.globalAlpha = Math.min(from.alpha, to.alpha);
        if (active) {
          line(from, to, '#d0b48721', 7);
          line(from, to, '#eedac259', 2.3);
        }
        line(from, to, active ? '#f5e7c9cf' : '#d5c5a688', .94);
      }
    }
    for (const [id, star] of field.stars) {
      context.globalAlpha = star.alpha;
      paintStar(star, ranks.get(id) ?? 0);
    }
    paintLocalPlanets(view, current, viewport, project);
    context.restore();
  }

  function paintLocalPlanets(view, current, viewport, project) {
    const [sun, moon] = current ?? [];
    const lighting = sun && moon ? moonLighting(sun, moon) : null;
    const selectedPlanet = inspectedBody === 'currentSun' ? 'sun' : inspectedBody === 'currentMoon' ? 'moon' : null;
    const planets = [...view.planets].sort((a, b) => Number(a.id === selectedPlanet) - Number(b.id === selectedPlanet));
    for (const body of planets) {
      const position = project(body);
      if (!position) continue;
      context.globalAlpha = position.alpha;
      if (body.id === 'sun' || body.id === 'moon') {
        const isSun = body.id === 'sun';
        const selected = body.id === selectedPlanet;
        const size = selected ? clamp(viewport.width * .042, 15, 34) : clamp(viewport.width * .018, 6, 14);
        paintOrb(position, size, isSun, lighting, selected);
      } else {
        const size = body.id === 'venus' ? 2.2 : 1.35;
        halo(position.x, position.y, size * 5, [[0, '#ffead781'], [.42, '#e9c49439'], [1, '#cc997700']]);
        dot(position.x, position.y, size, body.id === 'mars' ? '#e9ad86' : '#ffdfae');
      }
    }
    context.globalAlpha = 1;
  }

  function draw(time) {
    frame = null;
    if (previous !== null && !isPaused()) tick += Math.min(time - previous, 50) / 1_000;
    previous = time;
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    if (stage === 'birth') {
      if (focus && localView) paintLocalSky(localView, chart && [chart.currentSun, chart.currentMoon]);
    } else {
      if (threeCanvas && !threeCanvas.hidden) {
        threeCanvas.hidden = true;
        three?.clear();
      }
      if (!stage) return;
      for (const star of stars) {
        const depth = ((star.depth - tick * .012) % 1 + 1) % 1;
        const zoom = .43 + 1.08 * (1 - depth);
        const x = width * .5 + star.x * width * zoom;
        const y = height * .5 + star.y * height * zoom;
        const brightness = (.44 + Math.sin(tick * (1 + star.glow) + star.x * 45) * .21) * (1 - depth * .65);
        dot(x, y, .31 + star.glow * (1 - depth) * 1.32, `rgba(229,233,254,${brightness})`);
      }
    }
    if (!isPaused() && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function refresh() {
    if (signal.aborted) return;
    if (frame !== null) cancelAnimationFrame(frame);
    previous = null;
    draw(performance.now());
  }

  function locateLiveSky() {
    const bounds = liveRegion.getBoundingClientRect();
    if (!bounds.width || !bounds.height) {
      focus = null;
      return;
    }
    if (bounds.width !== focus?.width || bounds.height !== focus?.height) {
      localLens = undefined;
      overviewField = undefined;
    }
    focus = { width: bounds.width, height: bounds.height, left: bounds.x, top: bounds.y };
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 1.8);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    three?.resize(width, height, Math.min(devicePixelRatio, 1.5));
    if (stage === 'birth') locateLiveSky();
    refresh();
  }

  const releaseSurfaces = surfaces?.onLoad(refresh);
  window.addEventListener('scroll', () => {
    if (stage !== 'birth') return;
    locateLiveSky();
    if (homePaused) refresh();
  }, { passive: true, signal });
  resize();
  window.addEventListener('resize', resize, { signal });
  reduced.addEventListener('change', refresh, { signal });
  document.addEventListener('visibilitychange', refresh, { signal });
  function show(nextStage, nextChart, nextInspectedBody, nextLocalView) {
    const changed = stage !== nextStage;
    if (localView?.groups !== nextLocalView?.groups) overviewField = undefined;
    if (localView?.groups !== nextLocalView?.groups || localView?.selected !== nextLocalView?.selected
      || localView?.overview !== nextLocalView?.overview || inspectedBody !== nextInspectedBody) localLens = undefined;
    stage = nextStage;
    chart = nextChart;
    inspectedBody = nextInspectedBody;
    localView = nextLocalView;
    if (stage === 'birth') locateLiveSky();
    if (changed) {
      tick = 0;
      localCamera = undefined;
    }
    refresh();
  }

  return {
    show,
    dispose() {
      listeners.abort();
      releaseSurfaces?.();
      if (frame !== null) cancelAnimationFrame(frame);
      removeThree();
    },
    setHomePaused(paused) {
      if (homePaused === paused) return;
      homePaused = paused;
      if (stage === 'birth') refresh();
    },
  };
}
