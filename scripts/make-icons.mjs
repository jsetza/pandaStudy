// Generates extension/icons/icon{16,48,128}.png with zero dependencies:
// analytic panda face rasterized to RGBA, then a hand-rolled PNG encoder.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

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
function encodePNG(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

const smooth = (d) => Math.max(0, Math.min(1, 0.5 - d)); // signed distance -> coverage
function ellipse(x, y, cx, cy, rx, ry, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const dx = x - cx, dy = y - cy;
  const u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry;
  return Math.hypot(u, v) - 1; // <0 inside
}
function blend(buf, i, r, g, b, a) {
  if (a <= 0) return;
  const da = buf[i + 3] / 255;
  const na = a + da * (1 - a);
  if (na <= 0) return;
  buf[i] = Math.round((r * a + buf[i] * da * (1 - a)) / na);
  buf[i + 1] = Math.round((g * a + buf[i + 1] * da * (1 - a)) / na);
  buf[i + 2] = Math.round((b * a + buf[i + 2] * da * (1 - a)) / na);
  buf[i + 3] = Math.round(na * 255);
}
const INK = [34, 31, 29], WHITE = [255, 255, 255];

function draw(size) {
  const buf = Buffer.alloc(size * size * 4);
  const S = size / 120; // design space 120x120
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = (px + 0.5) / S, y = (py + 0.5) / S;
      const i = (py * size + px) * 4;
      const shapes = [
        [ellipse(x, y, 27, 27, 16, 16), INK],
        [ellipse(x, y, 93, 27, 16, 16), INK],
        [ellipse(x, y, 60, 66, 46, 42), INK],          // outline ring
        [ellipse(x, y, 60, 66, 43.5, 39.5), WHITE],    // face
        [ellipse(x, y, 41, 62, 13.5, 16, -0.33), INK],
        [ellipse(x, y, 79, 62, 13.5, 16, 0.33), INK],
        [ellipse(x, y, 42, 61, 5.6, 5.6), WHITE],
        [ellipse(x, y, 78, 61, 5.6, 5.6), WHITE],
        [ellipse(x, y, 42.8, 61.5, 2.9, 2.9), INK],
        [ellipse(x, y, 78.8, 61.5, 2.9, 2.9), INK],
        [ellipse(x, y, 60, 78, 6, 4.4), INK]
      ];
      for (const [d, col] of shapes) {
        const a = smooth(d * S * 1.2);
        blend(buf, i, col[0], col[1], col[2], a);
      }
    }
  }
  return encodePNG(size, size, buf);
}

const dir = join(root, 'extension', 'icons');
mkdirSync(dir, { recursive: true });
for (const size of [16, 48, 128]) {
  writeFileSync(join(dir, `icon${size}.png`), draw(size));
  console.log(`icon${size}.png written`);
}