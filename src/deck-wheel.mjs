// Give nearby cards more of the front arc, then space the rest around the back.
export function deckCardPose(index, cursor, size, width, height) {
  const half = size / 2;
  const offset = (((index - cursor + half) % size + size) % size) - half;
  const distance = Math.abs(offset);
  const step = width < 560 ? .32 : .21;
  const front = step * 3;
  const angle = Math.sign(offset) * (distance <= 3 ? distance * step
    : front + (distance - 3) / (half - 3) * (Math.PI - front));
  const depth = (1 + Math.cos(angle)) / 2;
  return {
    x: Math.sin(angle) * width * .413,
    y: Math.cos(angle) * height * .218,
    scale: .41 + depth * .59,
    tilt: Math.sin(angle) * 23,
    depth,
    front: distance <= 3.5,
  };
}
