const textureBounds = {
  sun: [30 / 540, 32 / 540, 477 / 540, 473 / 540],
  moon: [38 / 540, 40 / 540, 461 / 540, 460 / 540],
};
const spherePixels = 240;
const radiansPerDegree = Math.PI / 180;

export function moonLighting(sun, moon) {
  const delta = (sun.longitude - moon.longitude) * radiansPerDegree;
  const sunLat = (sun.latitude ?? 0) * radiansPerDegree;
  const moonLat = (moon.latitude ?? 0) * radiansPerDegree;
  // East is left for a geocentric view with ecliptic north up.
  const x = -Math.cos(sunLat) * Math.sin(delta);
  const y = -(Math.sin(sunLat) * Math.cos(moonLat)
    - Math.cos(sunLat) * Math.sin(moonLat) * Math.cos(delta));
  const z = 2 * moon.illuminated - 1;
  const sideways = Math.sqrt(Math.max(0, 1 - z * z));
  const length = Math.hypot(x, y);
  return length > 1e-8 ? { x: x / length * sideways, y: y / length * sideways, z } : { x: sideways, y: 0, z };
}

function textureReady(image) {
  return image?.complete && image.naturalWidth > 0 && image.naturalHeight > 0;
}

function paintTexture(context, image, name, x, y, size, margin = 0) {
  const [left, top, width, height] = textureBounds[name];
  const sourceWidth = width + margin * 2;
  const sourceHeight = height + margin * 2;
  const stretch = (1 + margin * 2 / Math.min(width, height)) * size;
  context.drawImage(image, (left - margin) * image.naturalWidth, (top - margin) * image.naturalHeight,
    sourceWidth * image.naturalWidth, sourceHeight * image.naturalHeight,
    x - stretch, y - stretch, stretch * 2, stretch * 2);
}

export function createPlanetSurfaces(sunTexture, moonTexture) {
  let albedo;
  const moonCache = new Map();
  function moonImage(lighting) {
    const key = [lighting.x, lighting.y, lighting.z].map(value => Math.round(value * 400)).join(':');
    const cached = moonCache.get(key);
    if (cached) return cached;
    const layer = document.createElement('canvas');
    layer.width = layer.height = spherePixels;
    const ctx = layer.getContext('2d');
    if (!ctx) return null;
    if (!albedo) {
      paintTexture(ctx, moonTexture, 'moon', spherePixels / 2, spherePixels / 2, spherePixels / 2);
      albedo = ctx.getImageData(0, 0, spherePixels, spherePixels);
    }
    const surface = ctx.createImageData(spherePixels, spherePixels);
    // Tone-map a thin illuminated limb without moving the physical terminator.
    const peak = lighting.z < 0 ? Math.max(.29, Math.hypot(lighting.x, lighting.y)) : 1;
    const earthshine = .08 + .15 * (1 - lighting.z) / 2;
    for (let row = 0; row < spherePixels; row++) {
      const y = (row + .5) / (spherePixels / 2) - 1;
      for (let col = 0; col < spherePixels; col++) {
        const x = (col + .5) / (spherePixels / 2) - 1;
        const radialSquared = x * x + y * y;
        const index = (row * spherePixels + col) * 4;
        if (radialSquared >= 1 || albedo.data[index + 3] === 0) continue;
        const z = Math.sqrt(1 - radialSquared);
        const incidence = Math.max(0, x * lighting.x + y * lighting.y + z * lighting.z);
        const diffuse = earthshine * (.65 + .35 * z) + (1.27 - earthshine) * (incidence / peak) ** .53;
        surface.data[index] = albedo.data[index] * diffuse;
        surface.data[index + 1] = albedo.data[index + 1] * diffuse + 2;
        surface.data[index + 2] = albedo.data[index + 2] * diffuse + 5;
        surface.data[index + 3] = albedo.data[index + 3] * Math.min(1, (1 - radialSquared) * spherePixels / 2);
      }
    }
    ctx.putImageData(surface, 0, 0);
    if (moonCache.size >= 8) moonCache.delete(moonCache.keys().next().value);
    moonCache.set(key, layer);
    return layer;
  }

  return {
    onLoad(callback) {
      sunTexture?.addEventListener('load', callback);
      moonTexture?.addEventListener('load', callback);
      return () => {
        sunTexture?.removeEventListener('load', callback);
        moonTexture?.removeEventListener('load', callback);
      };
    },
    paint(context, x, y, size, isSun, lighting) {
      if (isSun && textureReady(sunTexture)) {
        paintTexture(context, sunTexture, 'sun', x, y, size, .026);
        return true;
      }
      if (!isSun && lighting && textureReady(moonTexture)) {
        const image = moonImage(lighting);
        if (image) {
          context.drawImage(image, x - size, y - size, size * 2, size * 2);
          return true;
        }
      }
      return false;
    }
  };
}
