// Draws the iPad app icon (1024², opaque) and launch splash (2732²) with zero
// dependencies: the same analytic panda as make-icons.mjs, plus cheeks, rasterized
// and written as RGB PNGs straight into the Xcode asset catalog.
import { deflateSync } from 'node:zlib';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'ios', 'App', 'App', 'Assets.xcassets');
if (!existsSync(assets)) {
  console.error('No ios/ project yet: run `npx cap add ios` first.');
  process.exit(1);
}

const CRC_TABLE = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
// rgb: Float32Array-free plain Buffer of w*h*3 bytes. App Store icons must not have alpha.
function encodeRGB(w, h, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const INK = hex('#221F1D'), WHITE = hex('#FFFFFF'), BLUSH = hex('#F2A0B5');

function ellipse(x, y, cx, cy, rx, ry, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const dx = x - cx, dy = y - cy;
  const u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry;
  return (Math.hypot(u, v) - 1) * Math.min(rx, ry); // ~signed distance, <0 inside
}

// The panda in a 120×120 design space (ears at the top, face below).
const SHAPES = [
  [27, 27, 16, 16, 0, INK, 1],
  [93, 27, 16, 16, 0, INK, 1],
  [60, 66, 46, 42, 0, INK, 1], // outline ring
  [60, 66, 43.5, 39.5, 0, WHITE, 1], // face
  [41, 62, 13.5, 16, -0.33, INK, 1],
  [79, 62, 13.5, 16, 0.33, INK, 1],
  [42, 61, 5.6, 5.6, 0, WHITE, 1],
  [78, 61, 5.6, 5.6, 0, WHITE, 1],
  [42.8, 61.5, 2.9, 2.9, 0, INK, 1],
  [78.8, 61.5, 2.9, 2.9, 0, INK, 1],
  [34, 81, 7, 4, 0, BLUSH, 0.85],
  [86, 81, 7, 4, 0, BLUSH, 0.85],
  [60, 78, 6, 4.4, 0, INK, 1],
];

// bg(x, y) gives the background color for a pixel; the panda fills the square
// [ox, ox+side) × [oy, oy+side).
function draw(size, bg, ox, oy, side) {
  const rgb = Buffer.alloc(size * size * 3);
  const S = side / 120;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let [r, g, b] = bg(px / size, py / size);
      const inBox = px >= ox && px < ox + side && py >= oy && py < oy + side;
      if (inBox) {
        const x = (px + 0.5 - ox) / S, y = (py + 0.5 - oy) / S;
        for (const [cx, cy, rx, ry, rot, col, alpha] of SHAPES) {
          const a = Math.max(0, Math.min(1, 0.5 - ellipse(x, y, cx, cy, rx, ry, rot) * S)) * alpha;
          if (a > 0) {
            r += (col[0] - r) * a;
            g += (col[1] - g) * a;
            b += (col[2] - b) * a;
          }
        }
      }
      const i = (py * size + px) * 3;
      rgb[i] = Math.round(r); rgb[i + 1] = Math.round(g); rgb[i + 2] = Math.round(b);
    }
  }
  return encodeRGB(size, size, rgb);
}

// Icon: soft bamboo-green diagonal gradient, panda filling ~80% (iOS rounds the corners).
const G0 = hex('#EAF7E6'), G1 = hex('#A3DE9B');
const icon = draw(1024, (u, v) => {
  const t = (u + v) / 2;
  return G0.map((c, k) => c + (G1[k] - c) * t);
}, 112, 100, 800);
writeFileSync(join(assets, 'AppIcon.appiconset', 'AppIcon-512@2x.png'), icon);
console.log('AppIcon 1024 written');

// Splash: paper-cream like the app background, small panda in the middle.
const CREAM = hex('#FFFDF7');
const splash = draw(2732, () => CREAM, 1366 - 260, 1366 - 280, 520);
for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
  writeFileSync(join(assets, 'Splash.imageset', f), splash);
}
console.log('Splash 2732 written');
