import * as THREE from 'three';

const sparkVertex = `
  uniform float pixelRatio;
  uniform float time;
  attribute float extent;
  attribute float glow;
  attribute float phase;
  varying vec3 hue;
  varying float brightness;

  void main() {
    hue = color;
    brightness = glow * (0.83 + 0.17 * sin(time * 1.55 + phase * 6.283185));
    gl_PointSize = max(1.0, extent * pixelRatio);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const sparkFragment = `
  varying vec3 hue;
  varying float brightness;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    float core = exp(-r*r*107.0);
    float halo = 0.41 * exp(-r*r*23.0) + 0.085 * exp(-r*r*6.5);
    float cross = exp(-abs(p.x)*33.0 - abs(p.y)*4.3)
                + exp(-abs(p.y)*39.0 - abs(p.x)*3.8);
    float intensity = (core + halo + 0.21 * cross) * brightness * (1.0 - smoothstep(0.75, 1.0, r));
    gl_FragColor = vec4(hue, intensity);
    #include <colorspace_fragment>
  }
`;

export function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function sparkleLayer(count) {
  const geometry = new THREE.BufferGeometry();
  const attributes = {
    position: new THREE.BufferAttribute(new Float32Array(count * 3), 3),
    color: new THREE.BufferAttribute(new Float32Array(count * 3), 3),
    extent: new THREE.BufferAttribute(new Float32Array(count), 1),
    glow: new THREE.BufferAttribute(new Float32Array(count), 1),
    phase: new THREE.BufferAttribute(new Float32Array(count), 1),
  };
  for (const [name, attribute] of Object.entries(attributes)) {
    geometry.setAttribute(name, attribute.setUsage(THREE.DynamicDrawUsage));
  }
  geometry.setDrawRange(0, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, pixelRatio: { value: 1 } },
    vertexColors: true,
    vertexShader: sparkVertex,
    fragmentShader: sparkFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;

  return {
    points,
    set(index, x, y, z, color, extent, glow, phase) {
      attributes.position.setXYZ(index, x, y, z);
      attributes.color.setXYZ(index, color.r, color.g, color.b);
      attributes.extent.setX(index, extent);
      attributes.glow.setX(index, glow);
      attributes.phase.setX(index, phase);
    },
    sync(count, pixelRatio, time, update = true) {
      if (update) {
        geometry.setDrawRange(0, count);
        for (const attribute of Object.values(attributes)) attribute.needsUpdate = true;
      }
      material.uniforms.time.value = time;
      material.uniforms.pixelRatio.value = pixelRatio;
    },
  };
}
