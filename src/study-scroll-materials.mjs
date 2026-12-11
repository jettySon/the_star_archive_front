import { DoubleSide, MeshStandardMaterial } from 'three';

const grain = `
varying vec3 vArchivePoint;
varying vec2 vArchiveUv;

float archiveHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float archiveNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(archiveHash(cell), archiveHash(cell + vec2(1.0, 0.0)), f.x),
    mix(archiveHash(cell + vec2(0.0, 1.0)), archiveHash(cell + 1.0), f.x), f.y);
}

float archiveBand(float distanceToLine, float width) {
  float pixel = max(.0001, fwidth(distanceToLine));
  return 1.0 - smoothstep(max(0.0, width - pixel), width + pixel, distanceToLine);
}
`;

function surface(name, properties, color) {
  const material = new MeshStandardMaterial(properties);
  material.customProgramCacheKey = () => name;
  material.onBeforeCompile = shader => {
    shader.vertexShader = `varying vec3 vArchivePoint; varying vec2 vArchiveUv;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvArchivePoint = position; vArchiveUv = uv;');
    shader.fragmentShader = `${grain}\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`);
  };
  return material;
}

export function makeScrollMaterials(textures) {
  const wood = surface('scroll-walnut', {
    color: 0xe1c6aa, map: textures.wood, bumpMap: textures.wood, bumpScale: .009, roughness: .73,
  }, `
    vec2 p = vec2(vArchivePoint.x * 2.2, atan(vArchivePoint.y, vArchivePoint.z) * 6.0);
    float bend = archiveNoise(p * vec2(2.0, 0.29)) * 4.0;
    float growth = archiveNoise(vec2(p.x * 0.42, p.y * 3.7 + bend));
    float pores = archiveNoise(vec2(p.x * 8.0, p.y * 15.0));
    diffuseColor.rgb *= mix(vec3(.60, .57, .53), vec3(1.10, 1.03, .96), growth * .77 + pores * .23);
    float rub = archiveNoise(vArchivePoint.xy * vec2(89.0, 25.0)) * smoothstep(.057, .112, length(vArchivePoint.yz));
    diffuseColor.rgb += vec3(.10, .054, .025) * rub * rub;
  `);
  const brass = surface('scroll-aged-brass', {
    color: 0xe5c6a0, map: textures.brass, bumpMap: textures.brass, bumpScale: .007, roughness: .48, metalness: .57,
  }, `
    vec2 p = vec2(vArchivePoint.x * 190.0, atan(vArchivePoint.y, vArchivePoint.z) * 24.0);
    float patina = archiveNoise(p * .34) * .73 + archiveNoise(p * 2.7) * .27;
    diffuseColor.rgb *= mix(vec3(.59, .49, .39), vec3(1.17, 1.10, .92), patina);
    float cut = archiveBand(abs(sin(p.y * 2.4 + p.x * .13)), .15);
    diffuseColor.rgb *= 1.0 - cut * .14;
  `);
  const rolledPaper = surface('scroll-wrapped-paper', {
    map: textures.parchment, bumpMap: textures.parchment, bumpScale: .003, roughness: .98,
  }, `
    vec2 p = vArchiveUv * vec2(128.0, 69.0);
    float mottling = archiveNoise(p * .13) * .65 + archiveNoise(p) * .35;
    float fibers = archiveNoise(p * vec2(2.6, .52));
    float wear = smoothstep(.56, .90, mottling + fibers * .17);
    float edge = 1.0 - smoothstep(.0, .084, min(vArchiveUv.y, 1.0 - vArchiveUv.y));
    float foxing = smoothstep(.65, .86, archiveNoise(p * .39)) * archiveNoise(p * .091);
    diffuseColor.rgb *= mix(vec3(.60, .53, .47), vec3(1.11, 1.05, .96), mottling);
    diffuseColor.rgb *= 1.0 - edge * .25;
    diffuseColor.rgb *= 1.0 - foxing * .43;
    diffuseColor.rgb += vec3(.11, .087, .051) * wear;
  `);
  const paperEnds = surface('scroll-paper-layers', { color: 0xc69561, roughness: .97 }, `
    vec2 p = vArchivePoint.xy;
    float angle = atan(p.y, p.x);
    float radius = length(p) + archiveNoise(p * 151.0) * .0015;
    float turns = radius * 376.0 - angle;
    float seam = archiveBand(abs(sin(turns * .5)), .31);
    float fibers = archiveNoise(p * 263.0) * .31 + archiveNoise(p * 54.0) * .69;
    diffuseColor.rgb *= mix(vec3(.59, .42, .30), vec3(1.09, 1.03, .91), fibers);
    diffuseColor.rgb *= 1.0 - seam * .63;
  `);
  const sheet = surface('scroll-open-vellum', { color: 0xfff2dc, map: textures.parchment, side: DoubleSide, roughness: .97 }, `
    vec2 uv = vArchiveUv;
    vec2 p = uv * vec2(410.0, 506.0);
    vec2 margin = min(uv, 1.0 - uv);
    float sides = min(margin.x, margin.y);
    float tide = archiveNoise(p * .031) * .011 + archiveNoise(p * .15) * .006;
    float darkEdge = 1.0 - smoothstep(-.001, .036, sides - tide);
    float foxing = smoothstep(.67, .93, archiveNoise(p * .24)) * archiveNoise(p * .019);
    float grainTone = archiveNoise(p * vec2(.49, .79));
    diffuseColor.rgb *= 1.0 - darkEdge * .44 - foxing * (.24 + darkEdge * .22) + (grainTone - .5) * .09;
    float border = archiveBand(abs(margin.x - .031), .0009) + archiveBand(abs(margin.y - .034), .00078);
    float rule = min(1.0, border) * smoothstep(.022, .031, sides) * (.12 + grainTone * .16);
    diffuseColor.rgb *= 1.0 - rule;
  `);
  return { wood, brass, rolledPaper, paperEnds, sheet };
}

export function makeArchiveBoundLeather(leather) {
  return surface('study-book-leather', { color: 0xedcec3, map: leather, bumpMap: leather, bumpScale: .007, roughness: .86 }, `
    vec2 p = vArchiveUv * vec2(153.0, 227.0);
    float patina = archiveNoise(p * .12) * .72 + archiveNoise(p * .96) * .28;
    float crease = archiveBand(abs(sin(p.x * .51 + archiveNoise(p * .039) * 11.0)), .18);
    float abrasion = smoothstep(.55, .86, archiveNoise(p * .31));
    vec2 border = min(vArchiveUv, 1.0 - vArchiveUv);
    float brokenEdge = (1.0 - smoothstep(.0, .079, min(border.x, border.y))) * abrasion;
    diffuseColor.rgb *= .63 + patina * .66 - crease * .13;
    diffuseColor.rgb += vec3(.11, .066, .037) * (brokenEdge + abrasion * .24);
  `);
}
