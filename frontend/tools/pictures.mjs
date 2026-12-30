import { Buffer } from 'node:buffer';
import { encode } from './png.mjs';

// Drawings on a 100 by 100 board, so sample products need no photos or licences.
// Tone 1 is the product colour, below 1 is darker and above 1 is lighter.
const poly = (tone, ...points) => ({ tone, points });
const round = (tone, x, y, rx, ry = rx) => ({ tone, x, y, rx, ry });
const box = (tone, x, y, width, height) =>
  poly(tone, x, y, x + width, y, x + width, y + height, x, y + height);

const shapes = {
  tshirt: [
    poly(1, 36, 22, 64, 22, 88, 36, 79, 52, 70, 47, 70, 82, 30, 82, 30, 47, 21, 52, 12, 36),
    round(0.7, 50, 22, 11, 7),
  ],
  shirt: [
    poly(
      1,
      38,
      18,
      62,
      18,
      80,
      28,
      88,
      66,
      78,
      69,
      70,
      42,
      70,
      84,
      30,
      84,
      30,
      42,
      22,
      69,
      12,
      66,
      20,
      28,
    ),
    poly(0.75, 38, 18, 50, 30, 62, 18, 58, 14, 42, 14),
    box(0.75, 49, 30, 2, 54),
    ...[38, 50, 62, 74].map((y) => round(1.8, 50, y, 1.6)),
  ],
  trousers: [
    poly(1, 33, 14, 67, 14, 74, 88, 56, 88, 50, 40, 44, 88, 26, 88),
    box(0.7, 33, 14, 34, 6),
  ],
  jacket: [
    poly(
      1,
      36,
      16,
      64,
      16,
      82,
      28,
      90,
      70,
      78,
      73,
      72,
      46,
      72,
      86,
      28,
      86,
      28,
      46,
      22,
      73,
      10,
      70,
      18,
      28,
    ),
    poly(0.6, 36, 16, 50, 50, 64, 16, 56, 12, 44, 12),
    box(0.6, 49, 48, 2, 38),
    box(0.75, 33, 62, 11, 3),
    box(0.75, 56, 62, 11, 3),
  ],
  dress: [
    poly(1, 40, 14, 45, 24, 55, 24, 60, 14, 66, 18, 61, 44, 80, 86, 20, 86, 39, 44, 34, 18),
    box(0.65, 39, 42, 22, 4),
  ],
  abaya: [
    poly(
      1,
      42,
      12,
      58,
      12,
      76,
      26,
      88,
      62,
      76,
      66,
      68,
      44,
      78,
      90,
      22,
      90,
      32,
      44,
      24,
      66,
      12,
      62,
      24,
      26,
    ),
    box(1.6, 48, 20, 4, 70),
  ],
  shoe: [
    poly(1, 14, 40, 34, 36, 48, 52, 78, 60, 88, 68, 88, 74, 12, 74),
    box(1.8, 10, 74, 80, 7),
    ...[40, 47, 54].map((x) => poly(1.8, x, 46, x + 3, 44, x + 7, 53, x + 4, 55)),
  ],
  bag: [
    round(0.7, 50, 36, 17, 20),
    round(9, 50, 36, 12, 15),
    poly(1, 18, 36, 82, 36, 88, 84, 12, 84),
    box(0.7, 17, 50, 66, 4),
    round(1.8, 50, 56, 4),
  ],
  watch: [
    poly(0.7, 40, 10, 60, 10, 64, 34, 36, 34),
    poly(0.7, 36, 66, 64, 66, 60, 90, 40, 90),
    round(1, 50, 50, 23),
    round(9, 50, 50, 18),
    box(0.4, 49, 37, 2.4, 14),
    box(0.4, 49, 49, 11, 2.4),
  ],
  phone: [
    box(0.45, 32, 10, 36, 80),
    box(1, 35, 16, 30, 66),
    round(1.8, 50, 86, 2),
    box(1.5, 40, 26, 20, 20),
  ],
  headset: [
    round(0.7, 50, 48, 32, 34),
    round(9, 50, 50, 25, 28),
    box(9, 10, 58, 80, 30),
    box(1, 14, 50, 16, 28),
    box(1, 70, 50, 16, 28),
  ],
  charger: [
    box(1, 28, 34, 44, 46),
    box(0.6, 38, 18, 5, 16),
    box(0.6, 57, 18, 5, 16),
    box(1.8, 44, 66, 12, 5),
  ],
  phoneCase: [
    box(1, 30, 10, 40, 80),
    round(0.5, 41, 23, 6),
    round(0.5, 41, 38, 6),
    box(1.3, 36, 52, 28, 32),
  ],
  powerBank: [
    box(1, 30, 16, 40, 68),
    box(0.6, 36, 22, 10, 4),
    ...[52, 57, 62].map((x) => round(1.8, x, 24, 1.8)),
  ],
  laptop: [
    box(0.45, 20, 22, 60, 42),
    box(1, 23, 25, 54, 36),
    poly(0.7, 14, 66, 86, 66, 94, 76, 6, 76),
  ],
  screen: [
    box(0.35, 10, 20, 80, 50),
    box(1, 13, 23, 74, 44),
    box(0.6, 46, 70, 8, 8),
    box(0.6, 32, 78, 36, 4),
  ],
  sofa: [
    box(0.8, 20, 32, 60, 26),
    box(1, 10, 44, 14, 32),
    box(1, 76, 44, 14, 32),
    box(1.15, 24, 52, 25, 16),
    box(1.15, 51, 52, 25, 16),
    box(0.9, 24, 68, 52, 8),
    box(0.4, 16, 76, 5, 7),
    box(0.4, 79, 76, 5, 7),
  ],
  chair: [
    box(1, 32, 12, 36, 36),
    box(0.8, 28, 52, 44, 9),
    box(0.5, 30, 61, 5, 27),
    box(0.5, 65, 61, 5, 27),
  ],
  table: [poly(1, 20, 34, 80, 34, 92, 46, 8, 46), box(0.6, 14, 46, 6, 38), box(0.6, 80, 46, 6, 38)],
  bed: [
    box(0.6, 10, 24, 8, 58),
    box(0.6, 84, 48, 8, 34),
    box(1, 18, 56, 66, 16),
    box(1.8, 20, 46, 20, 11),
    box(1.2, 42, 50, 42, 10),
  ],
  pot: [
    box(1, 22, 40, 56, 40),
    box(0.6, 10, 48, 12, 6),
    box(0.6, 78, 48, 12, 6),
    box(0.8, 20, 33, 60, 7),
    round(0.5, 50, 29, 5),
  ],
  lamp: [
    poly(1, 36, 14, 64, 14, 78, 46, 22, 46),
    box(0.6, 48, 46, 4, 34),
    round(0.6, 50, 83, 18, 5),
  ],
  tyre: [
    round(0.25, 50, 50, 40),
    round(1, 50, 50, 24),
    round(0.5, 50, 50, 8),
    ...[
      [50, 34],
      [66, 50],
      [50, 66],
      [34, 50],
    ].map(([x, y]) => round(0.5, x, y, 4)),
  ],
  battery: [
    box(1, 14, 32, 72, 48),
    box(0.5, 22, 24, 12, 8),
    box(0.5, 66, 24, 12, 8),
    box(9, 24, 54, 12, 3),
    box(9, 64, 54, 12, 3),
    box(9, 68.5, 49.5, 3, 12),
  ],
  brake: [
    round(0.7, 46, 50, 36),
    round(9, 46, 50, 13),
    ...[
      [46, 24],
      [72, 50],
      [46, 76],
      [20, 50],
    ].map(([x, y]) => round(9, x, y, 3)),
    poly(1, 66, 18, 90, 30, 90, 66, 70, 78, 76, 50),
  ],
  headlight: [
    round(0.5, 44, 50, 32, 28),
    round(1.5, 42, 50, 24, 21),
    poly(1, 74, 36, 92, 28, 92, 34, 76, 42),
    box(1, 78, 47, 14, 6),
    poly(1, 76, 58, 92, 66, 92, 72, 74, 64),
  ],
  bottle: [
    box(0.5, 40, 10, 14, 12),
    poly(1, 34, 24, 60, 24, 74, 38, 74, 88, 26, 88, 26, 32),
    box(9, 32, 50, 36, 24),
    round(1, 50, 62, 7),
  ],
  filter: [
    box(1, 26, 24, 48, 54),
    box(0.6, 22, 18, 56, 8),
    box(0.6, 22, 76, 56, 8),
    ...[33, 41, 49, 57, 65].map((x) => box(0.8, x, 28, 3, 46)),
  ],
};
export const pictureNames = Object.keys(shapes);

function inside(shape, x, y) {
  const { points } = shape;
  if (!points) return ((x - shape.x) / shape.rx) ** 2 + ((y - shape.y) / shape.ry) ** 2 <= 1;
  let odd = false;
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    const [ax, ay, bx, by] = [points[i], points[i + 1], points[j], points[j + 1]];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
}

const tones = new Map();
// Four samples in each pixel keep the edges smooth. 0 is the background.
function toneMap(name, size) {
  const key = name + size;
  if (tones.has(key)) return tones.get(key);
  const drawing = shapes[name].toReversed();
  const map = new Float32Array(size * size * 4);
  for (let y = 0; y < size * 2; y++) {
    for (let x = 0; x < size * 2; x++) {
      const at = [((x + 0.5) * 50) / size, ((y + 0.5) * 50) / size];
      const found = drawing.find((shape) => inside(shape, ...at));
      const pixel = (y >> 1) * size + (x >> 1);
      map[pixel * 4 + (y & 1) * 2 + (x & 1)] = found?.tone ?? 0;
    }
  }
  tones.set(key, map);
  return map;
}

export function productPicture(name, color, size) {
  const map = toneMap(name, size);
  const row = size * 3 + 1;
  const pixels = Buffer.alloc(row * size);
  const paper = [243, 245, 241];
  const shade = (tone, channel) => {
    if (tone === 0 || tone === 9) return paper[channel];
    if (tone <= 1) return color[channel] * tone;
    return color[channel] + (255 - color[channel]) * Math.min(tone - 1, 1);
  };
  for (let index = 0; index < size * size; index++) {
    const at = Math.floor(index / size) * row + 1 + (index % size) * 3;
    for (let channel = 0; channel < 3; channel++) {
      let sum = 0;
      for (let sample = 0; sample < 4; sample++) sum += shade(map[index * 4 + sample], channel);
      pixels[at + channel] = Math.round(sum / 4);
    }
  }
  return encode(pixels, size);
}
