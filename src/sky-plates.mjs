import { projectOrbit } from './sky.mjs';
import { moonLighting } from './surfaces.mjs';

const turn = Math.PI * 2;
const dialWidth = 420;
const dialHeight = 260;
const degree = Math.PI / 180;

function ring(context, radius, color, weight = 1) {
  context.beginPath();
  context.arc(0, 0, radius, 0, turn);
  context.strokeStyle = color;
  context.lineWidth = weight;
  context.stroke();
}

function disc(context, x, y, radius, fill) {
  context.beginPath();
  context.arc(x, y, radius, 0, turn);
  context.fillStyle = fill;
  context.fill();
}

function compass(context, radius, color) {
  context.beginPath();
  for (let index = 0; index < 8; index++) {
    const angle = index * turn / 8;
    const length = index % 2 ? radius * .20 : radius;
    context.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
  }
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

function drawBackgroundStars(context, cool) {
  for (let index = 1; index <= 114; index++) {
    const x = ((index * 127.11) % dialWidth) - dialWidth / 2;
    const y = ((index * 61.29) % dialHeight) - dialHeight / 2;
    const strength = (index * .618) % 1;
    context.globalAlpha = .1 + strength * .56;
    disc(context, x, y, .32 + strength * .62, cool ? '#b7d5ff' : '#f4d39b');
  }
  context.globalAlpha = 1;
}

function drawDial(context, cool) {
  const metal = context.createLinearGradient(-90, -95, 90, 95);
  metal.addColorStop(0, '#7d5f3d');
  metal.addColorStop(.27, '#e3c186');
  metal.addColorStop(.53, cool ? '#6c829e' : '#815a3b');
  metal.addColorStop(.78, '#d5a86b');
  metal.addColorStop(1, '#7b5a3a');
  ring(context, 113, metal, 1.3);
  ring(context, 105, '#bd946c7d');
  ring(context, 95, '#916a4957');
  ring(context, 19, '#b6946557');

  context.beginPath();
  for (let index = 0; index < 120; index++) {
    const angle = index * turn / 120;
    const length = index % 10 === 0 ? 15 : index % 5 === 0 ? 9 : 4;
    context.moveTo(Math.cos(angle) * 111, Math.sin(angle) * 111);
    context.lineTo(Math.cos(angle) * (111 - length), Math.sin(angle) * (111 - length));
  }
  context.lineWidth = .75;
  context.strokeStyle = metal;
  context.stroke();

  context.save();
  context.rotate(-.24);
  for (const radius of [96, 62]) {
    context.beginPath();
    context.ellipse(0, 0, radius, radius * Math.cos(.45), 0, 0, turn);
    context.strokeStyle = radius === 96 ? '#c99c6e8a' : '#9aaed066';
    context.stroke();
  }
  context.restore();
  compass(context, 11, cool ? '#f2dab6b5' : '#f6d090bd');

  for (const angle of [-Math.PI / 2, 0, Math.PI / 2, Math.PI]) {
    context.save();
    context.translate(Math.cos(angle) * 113, Math.sin(angle) * 113);
    compass(context, 5, '#e9bd81');
    context.restore();
  }
}

function drawBody(context, surfaces, body, isSun, lighting) {
  const angle = (body.longitude - 90) * degree;
  const { x, y } = projectOrbit(angle, isSun ? 96 : 62, .45, -.24);
  const radius = isSun ? 16 : 12;
  const glow = context.createRadialGradient(x, y, radius * .25, x, y, radius * 3.5);
  glow.addColorStop(0, isSun ? '#ffc67eae' : '#a1c4fb6b');
  glow.addColorStop(.45, isSun ? '#e2a3614d' : '#91b5ed32');
  glow.addColorStop(1, '#00000000');
  disc(context, x, y, radius * 3.5, glow);
  if (!surfaces.paint(context, x, y, radius, isSun, lighting)) {
    // Show a position point until the moon texture can render its actual phase.
    disc(context, x, y, isSun ? radius * .7 : 2.6, isSun ? '#f9cb80' : '#d1e0fa');
  }
}

export function paintSkyPlate(canvas, surfaces, sun, moon, cool) {
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(canvas.width / dialWidth, 0, 0, canvas.height / dialHeight, 0, 0);
  context.clearRect(0, 0, dialWidth, dialHeight);
  context.save();
  context.translate(dialWidth / 2, dialHeight / 2);
  drawBackgroundStars(context, cool);
  drawDial(context, cool);
  drawBody(context, surfaces, sun, true);
  if (moon) drawBody(context, surfaces, moon, false, moonLighting(sun, moon));
  context.restore();
}
