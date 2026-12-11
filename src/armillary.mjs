import * as THREE from 'three';
import { addDialDetails } from './ring-details.mjs';

const TAU = Math.PI * 2;
export const GUIDE_RADIUS = 1.164;
export const GUIDE_TUBE = .0058;

const metalVertex = `
  varying vec3 faceNormal;
  varying vec3 eye;
  varying vec2 surface;
  void main() {
    vec4 shape = vec4(position, 1.0);
    vec3 shapeNormal = normal;
    #ifdef USE_INSTANCING
      shape = instanceMatrix * shape;
      shapeNormal = mat3(instanceMatrix) * shapeNormal;
    #endif
    vec4 view = modelViewMatrix * shape;
    faceNormal = normalMatrix * shapeNormal;
    eye = -view.xyz;
    surface = uv;
    gl_Position = projectionMatrix * view;
  }
`;

const metalFragment = `
  uniform vec3 brass;
  uniform float etched;
  uniform float polish;
  uniform float phase;
  uniform float lantern;
  varying vec3 faceNormal;
  varying vec3 eye;
  varying vec2 surface;

  // Reflect long studio panels, with dark areas between them, on the cut metal profiles.
  float lightPanel(vec3 reflected, vec3 direction, vec2 size, float softness) {
    float facing = dot(reflected, direction);
    vec3 across = normalize(cross(vec3(0.0, 1.0, 0.0), direction));
    vec3 up = cross(direction, across);
    vec2 panel = abs(vec2(dot(reflected, across), dot(reflected, up))) / max(facing, 0.12);
    vec2 edge = 1.0 - smoothstep(size, size + softness, panel);
    return edge.x * edge.y * smoothstep(0.0, 0.32, facing);
  }

  float lineCut(float distanceToStroke, float width) {
    return 1.0 - smoothstep(width, width + max(fwidth(distanceToStroke), 0.009), abs(distanceToStroke));
  }

  float chasedPattern(float offset) {
    float u = surface.x * 6.283185;
    float v = surface.y + offset;
    float wave = sin(u * 36.0);
    float twist = cos(u * 72.0);
    float braid = max(lineCut(v - 0.5 - 0.186 * wave, 0.034), lineCut(v - 0.5 + 0.186 * wave, 0.034));
    float bead = lineCut((v - 0.5) * (v - 0.5) * 185.0 + (1.0 + twist) * 1.35 - 0.68, 0.19);
    float border = lineCut(abs(v - 0.5) - 0.325, 0.012);
    float tick = lineCut(sin(u * 144.0), 0.16) * lineCut(abs(v - 0.5) - 0.406, 0.046);
    float visibility = 1.0 - smoothstep(0.12, 0.45, fwidth(surface.x * 36.0));
    return (max(braid * 0.85, bead) + border * 0.4 + tick * 0.46) * visibility;
  }

  void main() {
    vec3 normal = normalize(faceNormal);
    vec3 view = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(eye);
    vec3 reflectedView = reflect(-view, normal);
    vec3 keyDirection = normalize(vec3(-0.41 + sin(phase) * 0.09, 0.61, 0.77));
    vec3 edgeDirection = normalize(vec3(0.82, -0.17, 0.55));
    vec3 fillDirection = normalize(vec3(-0.13, -0.70, -0.57));
    float softness = mix(0.31, 0.12, polish);
    float key = lightPanel(reflectedView, keyDirection, vec2(0.66, 0.23), softness);
    float edge = lightPanel(reflectedView, edgeDirection, vec2(0.16, 0.55), softness);
    float front = lightPanel(reflectedView, normalize(vec3(-0.30, -0.27, 1.0)), vec2(0.23, 0.13), 0.31);
    float fill = lightPanel(reflectedView, fillDirection, vec2(0.32, 0.49), 0.37);
    float ambient = max(normal.y, 0.0) * 0.12 + pow(1.0 - clamp(dot(normal, view), 0.0, 1.0), 3.0) * 0.155;
    float nearRim = isOrthographic ? 0.55 : 1.0 - smoothstep(4.44, 5.30, eye.z);
    float bounce = pow(max(0.0, dot(normal, normalize(vec3(-0.44, 0.67, 0.83)))), 2.2);

    float u = surface.x * 6.283185;
    float brush = surface.y * 215.0 + sin(u * 13.0) + 0.34 * sin(u * 43.0);
    float grain = sin(brush) * (1.0 - smoothstep(0.65, 2.9, fwidth(brush))) * mix(0.085, 0.027, polish);
    float freckles = sin(u * 47.0 + sin(surface.y * 25.0 + u * 11.0)) * sin(u * 23.0 - surface.y * 37.0);
    float patina = smoothstep(-0.35, 0.72, freckles * 0.65 + sin(u * 7.0 + surface.y * 10.0) * 0.45);
    vec3 agedBrass = mix(brass, brass * vec3(0.61, 0.68, 0.60), patina * mix(.82, .32, polish));
    vec3 color = agedBrass * (0.145 + ambient + grain + bounce * (0.13 + nearRim * 0.93) * polish);
    color += agedBrass * (vec3(1.0, 0.92, 0.81) * key * (1.07 + polish * 2.62)
                   + vec3(1.0, 0.83, 0.66) * edge * (0.49 + polish * 1.36)
                   + vec3(0.86, 0.90, 1.0) * front * (0.24 + polish * 0.59)
                   + vec3(0.49, 0.59, 0.83) * fill * 0.33);

    float lamp = lightPanel(reflectedView, normalize(vec3(0.64, -0.41, 0.65)), vec2(0.27, 0.18), 0.23);
    color += agedBrass * vec3(1.0, 0.59, 0.32) * lamp * lantern;

    float recess = etched * chasedPattern(0.0);
    float cutEdge = etched * chasedPattern(0.026);
    color *= 1.0 - recess * 0.64;
    color += brass * max(cutEdge - recess * 0.72, 0.0) * (0.20 + key * 0.25 + edge * 0.16 + bounce * nearRim * 0.26);
    color /= 1.0 + max(max(color.r, color.g), color.b) * 0.30;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

function brassMaterial(color, polish, etched = 0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      brass: { value: new THREE.Color(color) },
      etched: { value: etched },
      polish: { value: polish },
      phase: { value: 0 },
      lantern: { value: 0 },
    },
    vertexShader: metalVertex,
    fragmentShader: metalFragment,
  });
}

function horizontalRing(radius, tube, material, height) {
  const geometry = new THREE.TorusGeometry(radius, tube, 14, 216);
  geometry.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = height;
  return mesh;
}

function beveledBand(material) {
  const profile = [
    [1.077, -.025], [1.103, -.025], [1.114, -.023], [1.119, -.0175], [1.117, -.0135],
    [1.103, -.0105], [1.103, .0105], [1.117, .0135], [1.119, .0175], [1.114, .023],
    [1.103, .025], [1.077, .025], [1.071, .022], [1.071, -.022], [1.077, -.025],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  return new THREE.Mesh(new THREE.LatheGeometry(profile, 320), material);
}

function recessedTrack(material) {
  const profile = [
    [1.1034, -.0104], [1.1041, -.0076], [1.1041, .0076], [1.1034, .0104],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  return new THREE.Mesh(new THREE.LatheGeometry(profile, 320), material);
}

function engravedFace(material, side) {
  const face = [[1.102, .02516], [1.078, .02516]];
  if (side < 0) face.reverse();
  const profile = face.map(([radius, height]) => new THREE.Vector2(radius, height * side));
  return new THREE.Mesh(new THREE.LatheGeometry(profile, 320), material);
}

class RingStrand extends THREE.Curve {
  constructor(phase) {
    super();
    this.phase = phase;
  }

  getPoint(t, target = new THREE.Vector3()) {
    const angle = t * TAU;
    const twist = angle * 64 + this.phase;
    const radius = 1.050 + .0028 * Math.cos(twist);
    return target.set(radius * Math.cos(angle), radius * Math.sin(angle), .0028 * Math.sin(twist));
  }
}

function braidedMeridian(lip, filigree) {
  const ring = new THREE.Group();
  ring.rotation.y = Math.PI / 2;
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(1.05, .004, 9, 216), filigree));
  for (const [phase, material] of [[0, lip], [Math.PI, filigree]]) {
    const strand = new THREE.TubeGeometry(new RingStrand(phase), 512, .0025, 7, true);
    ring.add(new THREE.Mesh(strand, material));
  }
  return ring;
}

export function createArmillary() {
  const dial = new THREE.Group();
  const band = new THREE.Group();
  const bronze = brassMaterial(0xaa805b, .55);
  const lip = brassMaterial(0xe9c89a, .93);
  const filigree = brassMaterial(0xcda374, .68);
  const shadow = brassMaterial(0x5a3a2a, .24);
  const engravedBrass = brassMaterial(0xbe946a, .58, .84);
  band.add(beveledBand(bronze));
  band.add(recessedTrack(shadow));
  for (const side of [-1, 1]) {
    band.add(engravedFace(engravedBrass, side));
    band.add(horizontalRing(1.1165, .0037, lip, side * .021));
    band.add(horizontalRing(1.1015, .0026, lip, side * .026));
    band.add(horizontalRing(1.075, .0029, filigree, side * .025));
  }

  const meridian = braidedMeridian(lip, filigree);
  const vertical = new THREE.Mesh(new THREE.TorusGeometry(1.007, .0052, 12, 240), lip);
  const guide = new THREE.Mesh(
    new THREE.TorusGeometry(GUIDE_RADIUS, GUIDE_TUBE, 10, 256),
    filigree,
  );
  guide.rotation.set(.38, -.25, -.74);

  const indexShape = new THREE.BoxGeometry(.0048, .009, .0021);
  const indexMarks = new THREE.InstancedMesh(indexShape, lip, 96);
  const index = new THREE.Object3D();
  for (let i = 0; i < indexMarks.count; i++) {
    const angle = i / indexMarks.count * TAU;
    index.position.set(Math.sin(angle) * 1.1055, 0, Math.cos(angle) * 1.1055);
    index.rotation.set(0, angle, 0);
    index.scale.set(1, i % 8 === 0 ? 2.1 : i % 4 === 0 ? 1.3 : .55, 1);
    index.updateMatrix();
    indexMarks.setMatrixAt(i, index.matrix);
  }
  band.add(indexMarks);
  addDialDetails(band, { gold: bronze, lip, filigree, shadow });

  dial.add(band, meridian, vertical, guide);

  function reflect(time, lantern = 0) {
    const phase = time * .26 + 1.4;
    bronze.uniforms.phase.value = engravedBrass.uniforms.phase.value = phase;
    lip.uniforms.phase.value = phase + .5;
    filigree.uniforms.phase.value = phase - .8;
    for (const material of [bronze, engravedBrass, lip, filigree, shadow]) {
      material.uniforms.lantern.value = lantern;
    }
  }

  return { dial, band, meridian, vertical, guide, reflect };
}
