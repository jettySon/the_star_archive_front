import * as THREE from 'three';

const bandRadius = 1.121;

const sapphireVertex = `
  varying vec3 faceNormal;
  varying vec3 eye;
  varying vec3 colorOfStone;

  void main() {
    vec4 shape = instanceMatrix * vec4(position, 1.0);
    vec4 view = modelViewMatrix * shape;
    faceNormal = normalMatrix * mat3(instanceMatrix) * normal;
    eye = -view.xyz;
    colorOfStone = instanceColor;
    gl_Position = projectionMatrix * view;
  }
`;

const sapphireFragment = `
  varying vec3 faceNormal;
  varying vec3 eye;
  varying vec3 colorOfStone;

  void main() {
    vec3 normal = normalize(faceNormal);
    vec3 view = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(eye);
    vec3 key = normalize(vec3(-0.44, 0.82, 0.56));
    vec3 rim = normalize(vec3(0.73, -0.32, 0.61));
    vec3 reflection = reflect(-view, normal);
    float broad = pow(max(0.0, dot(reflection, key)), 5.0);
    float flash = pow(max(0.0, dot(reflection, key)), 28.0);
    float fleck = pow(max(0.0, dot(reflection, rim)), 20.0);
    float fresnel = pow(1.0 - max(0.0, dot(normal, view)), 3.0);
    float facet = 0.58 + 0.42 * dot(normal, key);
    vec3 color = colorOfStone * facet * (0.42 + 0.88 * broad);
    color += vec3(0.28, 0.46, 0.82) * (0.46 * flash + 0.13 * fresnel);
    color += vec3(0.73, 0.62, 0.92) * 0.37 * fleck;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

// The profiles are revolved on Y and then aligned with the outward face of the band.
function settingGeometry(profile, sides) {
  const geometry = new THREE.LatheGeometry(profile.map(([radius, depth]) => new THREE.Vector2(radius, depth)), sides);
  return geometry.rotateX(Math.PI / 2);
}

function starGeometry() {
  const positions = [0, 0, .008];
  const triangles = [];
  for (let index = 0; index < 8; index++) {
    const angle = index * Math.PI / 4;
    const radius = index % 2 ? .0048 : .015;
    positions.push(Math.cos(angle) * radius * .81, Math.sin(angle) * radius, 0);
    triangles.push(0, index + 1, (index + 1) % 8 + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2));
  geometry.setIndex(triangles);
  const facets = geometry.toNonIndexed();
  facets.computeVertexNormals();
  return facets;
}

function addSettings(dial, geometry, material, placements) {
  const settings = new THREE.InstancedMesh(geometry, material, placements.length);
  const placement = new THREE.Object3D();
  placements.forEach(({ angle, scale, color }, index) => {
    placement.position.set(Math.sin(angle) * bandRadius, 0, Math.cos(angle) * bandRadius);
    placement.rotation.y = angle;
    placement.scale.setScalar(scale);
    placement.updateMatrix();
    settings.setMatrixAt(index, placement.matrix);
    if (color !== undefined) settings.setColorAt(index, new THREE.Color(color));
  });
  dial.add(settings);
}

export function addDialDetails(dial, { gold, lip, filigree, shadow }) {
  const stones = [
    { angle: .37, scale: 1.12, color: 0x284476 },
    { angle: 1.94, scale: .9, color: 0x302c60 },
    { angle: 3.47, scale: 1.04, color: 0x243c70 },
    { angle: 5.11, scale: .92, color: 0x393564 },
  ];
  const seats = stones.map(({ angle, scale }) => ({ angle, scale }));
  const socket = settingGeometry([
    [0, -.004], [.024, -.004], [.027, .001], [.027, .005], [.023, .009],
    [.020, .009], [.019, .004], [0, .004],
  ], 12);
  addSettings(dial, socket, shadow, seats);

  const collar = settingGeometry([
    [.020, .004], [.025, .004], [.025, .006], [.0225, .013],
    [.0205, .013], [.0192, .010], [.020, .004],
  ], 12);
  addSettings(dial, collar, gold, seats);

  const bead = settingGeometry([
    [.0208, .0116], [.022, .0116], [.0223, .0122], [.0217, .0135],
    [.0206, .0135], [.0208, .0116],
  ], 12);
  addSettings(dial, bead, lip, seats);

  const cut = settingGeometry([
    [0, .004], [.017, .004], [.0205, .0115], [.0185, .016], [.0125, .021], [0, .021],
  ], 8).toNonIndexed();
  cut.computeVertexNormals();
  addSettings(dial, cut, new THREE.ShaderMaterial({
    vertexShader: sapphireVertex,
    fragmentShader: sapphireFragment,
  }), stones);

  const accents = [
    { angle: .83, scale: .72 },
    { angle: 2.61, scale: 1.02 },
    { angle: 4.2, scale: .77 },
    { angle: 5.78, scale: 1.02 },
  ];
  addSettings(dial, starGeometry(), lip, accents);
  const rivet = settingGeometry([[0, 0], [.0054, 0], [.0054, .002], [.0034, .005], [0, .006]], 10);
  addSettings(dial, rivet, filigree, [
    { angle: .93, scale: .82 },
    { angle: 2.51, scale: .86 },
    { angle: 4.3, scale: .73 },
    { angle: 5.88, scale: .86 },
  ]);
}
