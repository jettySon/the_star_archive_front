import * as THREE from 'three';

export function createStudyTextures(image) {
  const atlas = new THREE.Texture(image);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 4;

  function swatch(column, row) {
    const map = atlas.clone();
    map.repeat.set(.48, .48);
    map.offset.set(column * .5 + .01, row * .5 + .01);
    return map;
  }

  const wood = swatch(0, 1);
  // The photographed grain follows the axis of a turned shaft, not its circumference.
  wood.matrixAutoUpdate = false;
  wood.matrix.set(0, .48, .01, -.48, 0, .99, 0, 0, 1);
  const brass = swatch(1, 1);
  const leather = swatch(0, 0);
  const parchment = swatch(1, 0);
  image.addEventListener('load', () => { atlas.needsUpdate = true; });
  if (image.complete && image.naturalWidth) atlas.needsUpdate = true;
  return {
    wood, brass, leather, parchment,
    ready(callback) {
      if (image.complete && image.naturalWidth) callback();
      else image.addEventListener('load', callback, { once: true });
    },
  };
}

export function makeStudyReflections(renderer) {
  const width = 128;
  const height = 64;
  const data = new Float32Array(width * height * 4);
  const sources = [
    { direction: new THREE.Vector3(.68, .39, .62).normalize(), tint: [.98, .63, .38], spread: 17, intensity: 2.6 },
    { direction: new THREE.Vector3(-.56, .30, -.78).normalize(), tint: [.50, .61, .78], spread: 42, intensity: 1.4 },
    { direction: new THREE.Vector3(.83, -.25, .49).normalize(), tint: [1.0, .52, .23], spread: 84, intensity: 1.9 },
  ];

  for (let row = 0; row < height; row++) {
    const latitude = (row + .5) / height * Math.PI - Math.PI / 2;
    for (let column = 0; column < width; column++) {
      const longitude = ((column + .5) / width - .5) * Math.PI * 2;
      const x = Math.cos(latitude) * Math.cos(longitude);
      const y = Math.sin(latitude);
      const z = Math.cos(latitude) * Math.sin(longitude);
      const offset = (row * width + column) * 4;
      data.set([.049, .036, .029, 1], offset);
      for (const { direction, spread, intensity, tint } of sources) {
        const angle = direction.x * x + direction.y * y + direction.z * z;
        const strength = intensity * Math.exp((angle - 1) * spread);
        for (let channel = 0; channel < 3; channel++) data[offset + channel] += strength * tint[channel];
      }
    }
  }
  const source = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  source.mapping = THREE.EquirectangularReflectionMapping;
  source.needsUpdate = true;
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromEquirectangular(source);
  generator.dispose();
  source.dispose();
  return target;
}
