import { Quaternion } from 'three';
import { buildConstellationField, projectConstellationPoint } from './constellation-field.mjs';

const map = { width: 1000, height: 1000 };
const camera = { orientation: new Quaternion() };

export function createLibraryDome(canvas) {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  let field;
  let planets;

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height || !field) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const x = point => point.x / map.width * width;
    const y = point => point.y / map.height * height;

    context.strokeStyle = 'rgba(171, 192, 227, .28)';
    context.lineWidth = .7;
    context.beginPath();
    for (const { segments } of field.groups) {
      for (const [from, to] of segments) {
        const start = field.stars.get(from);
        const end = field.stars.get(to);
        context.moveTo(x(start), y(start));
        context.lineTo(x(end), y(end));
      }
    }
    context.stroke();

    for (const point of field.stars.values()) {
      const radius = Math.min(2.6, Math.max(.80, 1.87 - point.magnitude * .27));
      context.beginPath();
      context.fillStyle = point.magnitude < 1.15 ? '#f9e5b8' : '#c4d8f9';
      context.shadowBlur = radius * 4.6;
      context.shadowColor = point.magnitude < 1.15 ? '#d7a662' : '#9abcff';
      context.arc(x(point), y(point), radius, 0, Math.PI * 2);
      context.fill();
    }
    for (const planet of planets) {
      const point = projectConstellationPoint(planet, camera, map, true);
      if (!point) continue;
      context.fillStyle = planet.name === '태양' ? '#e9bd7b' : '#ede7dc';
      context.shadowColor = context.fillStyle;
      context.shadowBlur = 9;
      context.beginPath();
      context.arc(x(point), y(point), 2.65, 0, Math.PI * 2);
      context.fill();
    }
    context.shadowBlur = 0;
  }

  if (typeof ResizeObserver === 'function') new ResizeObserver(draw).observe(canvas);
  else window.addEventListener('resize', draw);

  return view => {
    field = buildConstellationField({ ...view, overview: true }, camera, map);
    planets = view.planets.filter(planet => planet.name === '달' || planet.name === '태양');
    draw();
  };
}
