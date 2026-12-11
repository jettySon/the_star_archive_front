import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeArchiveBoundLeather, makeScrollMaterials } from './study-scroll-materials.mjs';

const standard = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const mesh = (geometry, material) => new THREE.Mesh(geometry, material);
const lathe = (profile, material) => mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 64), material);
const hoop = (radius, tube, material) => mesh(new THREE.TorusGeometry(radius, tube, 10, 144), material);

export function createStudyMaterials(textures) {
  const { brass } = makeScrollMaterials(textures);
  return {
    brass,
    edge: standard(0xd1aa76, .36, .68),
    bronze: standard(0x736046, .66, .57),
    patina: standard(0x34302a, .8, .23),
  };
}

const propVertex = `
varying vec2 vCoord;
void main() { vCoord = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

export function atmosphere(color, renderOrder = 1) {
  const halo = mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: propVertex, transparent: true, depthWrite: false,
    uniforms: { tone: { value: new THREE.Color(color) }, strength: { value: 0 } },
    fragmentShader: `
      uniform vec3 tone;
      uniform float strength;
      varying vec2 vCoord;
      void main() {
        float radius = length(vCoord * 2.0 - 1.0);
        float alpha = exp(-radius * radius * 5.5) * (1.0 - smoothstep(.65, 1.0, radius));
        gl_FragColor = vec4(tone, alpha * strength);
        #include <colorspace_fragment>
      }
    `,
  }));
  halo.renderOrder = renderOrder;
  return halo;
}

export function makeLamp({ brass, edge, bronze, patina }, room) {
  const object = new THREE.Group();
  object.rotation.x = .23;
  object.add(lathe([
    [0, 0], [.24, 0], [.27,.025], [.267,.056], [.23,.072], [.214,.091], [.16,.107],
    [.13,.13], [.149,.163], [.183,.198], [.184,.235], [.143,.272], [.103,.292], [.085,.325], [0,.335],
  ], brass));
  for (const [radius, height, material] of [[.266,.039,patina],[.219,.088,edge],[.175,.239,bronze],[.104,.315,edge]]) {
    const trim = hoop(radius, .009, material);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = height;
    object.add(trim);
  }
  const wick = mesh(new THREE.CylinderGeometry(.020, .022, .062, 10), patina);
  wick.position.y = .347;
  object.add(wick);
  const glassMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      plate: { value: room }, plateRect: { value: new THREE.Vector4() },
      screen: { value: new THREE.Vector2(1, 1) }, flicker: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormalGlass;
      varying vec2 vGlass;
      void main() {
        vNormalGlass = normalize(normalMatrix * normal); vGlass = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D plate;
      uniform vec4 plateRect;
      uniform vec2 screen;
      uniform float flicker;
      varying vec3 vNormalGlass;
      varying vec2 vGlass;
      void main() {
        vec3 normal = normalize(vNormalGlass);
        float rim = pow(1.0 - abs(normal.z), 2.8);
        float window = pow(max(0.0, dot(normal, normalize(vec3(-.79,.18,.58)))), 28.0);
        float warm = pow(max(0.0, dot(normal, normalize(vec3(.72,-.17,.64)))), 14.0);
        float lip = smoothstep(.936, 1.0, vGlass.y);
        vec2 positionOnScreen = vec2(gl_FragCoord.x / screen.x, screen.y - gl_FragCoord.y / screen.x);
        vec2 uv = (positionOnScreen - plateRect.xy) / plateRect.zw;
        uv += normal.xy * vec2(-.016, .012) * (.52 + .48 * rim);
        vec3 refracted = texture2D(plate, clamp(vec2(uv.x, 1.0 - uv.y), .001, .999)).rgb;
        float glassHue = rim * .11 + warm * (.046 + flicker * .03);
        vec3 color = refracted * .84 + vec3(.28,.20,.12) * glassHue;
        color += vec3(.49,.56,.61) * (window * .48 + rim * .064 + lip * .24);
        color += vec3(.72,.39,.15) * warm * (.16 + flicker * .10);
        float glaze = .075 + rim * .34 + window * .36 + lip * .25;
        gl_FragColor = vec4(color, glaze);
        #include <colorspace_fragment>
      }
    `,
  });
  const glass = lathe([
    [.096,.328], [.13,.352], [.165,.395], [.179,.45], [.184,.505], [.176,.56], [.162,.61], [.14,.65],
    [.119,.70], [.108,.752], [.103,.816], [.104,.886], [.106,.929], [.113,.950], [.113,.961], [.106,.965],
  ], glassMaterial);
  glass.renderOrder = 4;
  object.add(glass);

  const flameShader = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: { value: 0 }, core: { value: 0 } },
    vertexShader: `
      uniform float time;
      varying float vFlameY;
      varying vec3 vFlameNormal;
      void main() {
        vFlameY = position.y / .34;
        vFlameNormal = normalize(normalMatrix * normal);
        vec3 p = position;
        float lift = vFlameY * vFlameY;
        p.x += lift * (.062 * sin(time * 3.2 + vFlameY * 2.8) + .025 * sin(time * 9.7 - vFlameY * 3.1));
        p.z += lift * .027 * cos(time * 4.6 + vFlameY * 5.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float core;
      varying float vFlameY;
      varying vec3 vFlameNormal;
      void main() {
        float depth = pow(max(.0, normalize(vFlameNormal).z), .63);
        float y = vFlameY;
        vec3 amber = mix(vec3(1.0,.18,.034), vec3(1.0,.64,.19), depth * (1.0 - y * .38));
        vec3 hot = mix(vec3(.32,.45,1.0), vec3(1.0,.90,.61), smoothstep(.025,.21,y));
        float opacity = smoothstep(.0,.055,y) * (1.0 - smoothstep(.67,1.0,y));
        gl_FragColor = vec4(mix(amber, hot, core), opacity * depth * mix(.70,.98,core));
        #include <colorspace_fragment>
      }
    `,
  });
  const coreShader = flameShader.clone();
  coreShader.uniforms.core.value = 1;
  const flame = lathe([[0,0],[.019,.016],[.040,.051],[.061,.107],[.055,.165],[.041,.214],[.023,.266],[.008,.306],[0,.34]], flameShader);
  const core = lathe([[0,0],[.014,.023],[.031,.076],[.037,.121],[.029,.170],[.016,.209],[0,.239]], coreShader);
  for (const [shape, order] of [[flame, 3], [core, 3.1]]) {
    shape.position.set(0, .367, .025);
    shape.renderOrder = order;
    object.add(shape);
  }
  const glow = atmosphere(0xff983e, 2);
  glow.position.set(0, .53, -.13);
  glow.scale.set(.45, .52, 1);
  object.add(glow);

  return {
    object,
    projectGlass(rect, height, ratio) {
      glassMaterial.uniforms.plateRect.value.set(rect.left, rect.top, rect.width, rect.height);
      glassMaterial.uniforms.screen.value.set(ratio, height);
    },
    animate(time) {
      const flicker = Math.sin(time * 8) * .087 + Math.sin(time * 3.7) * .11 + Math.sin(time * 15.3) * .032;
      flameShader.uniforms.time.value = coreShader.uniforms.time.value = time;
      flame.scale.y = 1 + flicker * .92;
      core.scale.y = 1 + flicker * .69;
      glassMaterial.uniforms.flicker.value = flicker;
      glow.material.uniforms.strength.value = .33 + flicker * .49;
      return flicker;
    },
  };
}

export function makeBook(edge, textures) {
  const object = new THREE.Group();
  const volume = new THREE.Group();
  const leather = makeArchiveBoundLeather(textures.leather);
  const pages = new THREE.MeshStandardMaterial({ color: 0xcac0aa, map: textures.parchment, roughness: .97 });
  const ridge = standard(0x644d32, .9);
  const bookHeight = 1.52;
  const block = mesh(new RoundedBoxGeometry(.133, bookHeight - .06, .43, 2, .012), pages);
  block.position.set(0, bookHeight / 2, -.023);
  volume.add(block);
  for (const side of [-1, 1]) {
    const board = mesh(new RoundedBoxGeometry(.024, bookHeight, .50, 2, .009), leather);
    board.position.set(side * .079, bookHeight / 2, -.021);
    volume.add(board);
  }
  const spine = mesh(new THREE.CylinderGeometry(.092, .091, bookHeight, 17, 1, false, 0, Math.PI), leather);
  spine.rotation.y = -Math.PI / 2;
  spine.position.set(0, bookHeight / 2, .222);
  volume.add(spine);
  for (const y of [.093, .172, .47, 1.10, 1.36, 1.43]) {
    const rib = mesh(new THREE.BoxGeometry(.168, .012, .021), y === .172 || y === 1.36 ? edge : ridge);
    rib.position.set(0, y, .309);
    volume.add(rib);
  }
  const stamp = hoop(.041, .004, edge);
  stamp.scale.y = 1.4;
  stamp.position.set(0, .865, .317);
  volume.add(stamp);
  const rays = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([
    -.034,.865,.324, .034,.865,.324, 0,.814,.324, 0,.916,.324,
  ], 3));
  volume.add(new THREE.LineSegments(rays, new THREE.LineBasicMaterial({ color: 0xb38d62 })));
  const rules = [];
  for (const center of [.32, .86, 1.23]) {
    for (const side of [-1, 1]) {
      const x = side * .062;
      rules.push(x, center - .09, .291, x, center + .09, .291);
      for (const cap of [-1, 1]) {
        const y = center + cap * .09;
        for (let step = 0; step < 5; step++) {
          const edgeX = x * (1 - step / 5);
          const nextX = x * (1 - (step + 1) / 5);
          rules.push(edgeX, y, .223 + Math.sqrt(.092 ** 2 - edgeX ** 2),
            nextX, y, .223 + Math.sqrt(.092 ** 2 - nextX ** 2));
        }
      }
    }
  }
  const tooling = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(rules, 3));
  volume.add(new THREE.LineSegments(tooling, new THREE.LineBasicMaterial({ color: 0xc09d62, transparent: true, opacity: .44 })));
  object.add(volume);
  return { object, volume };
}

export function makeMotes(count, color) {
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const gleams = new THREE.BufferAttribute(new Float32Array(count), 1).setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry().setAttribute('position', positions).setAttribute('aGleam', gleams);
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { tone: { value: new THREE.Color(color) }, size: { value: 4 } },
    vertexShader: `
      attribute float aGleam;
      uniform float size;
      varying float vGleam;
      void main() {
        vGleam = aGleam;
        gl_PointSize = size * (.56 + aGleam * .58);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying float vGleam;
      uniform vec3 tone;
      void main() {
        vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
        float halo = exp(-dot(p,p) * 6.0) * .50;
        float rays = exp(-min(p.x,p.y) * 24.0 - max(p.x,p.y) * 3.4);
        gl_FragColor = vec4(tone, (halo + rays * vGleam * .56) * vGleam * (1.0 - smoothstep(.64, 1.0, length(p))));
        #include <colorspace_fragment>
      }
    `,
  }));
  points.frustumCulled = false;
  return { points, positions, gleams };
}
