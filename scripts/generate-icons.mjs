// Generates favicon and PWA icons from assets/soot-icon.png using sharp.
// The master is never copied into public/.
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const MASTER = path.join(ROOT, 'assets', 'soot-icon.png');
const OUT = path.join(ROOT, 'public', 'icons');
const PUBLIC = path.join(ROOT, 'public');

function pngToIco(entries) {
  // entries: [{ size, png: Buffer }]
  const count = entries.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  const dir = Buffer.alloc(16 * count);
  let offset = 6 + dir.length;
  entries.forEach((e, i) => {
    const b = i * 16;
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, b);
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, b + 1);
    dir.writeUInt8(0, b + 2);
    dir.writeUInt8(0, b + 3);
    dir.writeUInt16LE(1, b + 4);
    dir.writeUInt16LE(32, b + 6);
    dir.writeUInt32LE(e.png.length, b + 8);
    dir.writeUInt32LE(offset, b + 12);
    offset += e.png.length;
  });
  return Buffer.concat([header, dir, ...entries.map((e) => e.png)]);
}

async function findSymbolBox() {
  const { data, info } = await sharp(MASTER).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const px = (x, y) => {
    const i = (y * width + x) * channels;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const bg = px(2, 2);
  const isBg = (c) => Math.abs(c[0] - bg[0]) + Math.abs(c[1] - bg[1]) + Math.abs(c[2] - bg[2]) < 40;
  let minX = width, minY = height, maxX = 0, maxY = 0;
  const step = 2;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (!isBg(px(x, y))) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    return { left: 0, top: 0, width, height, bg };
  }
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const side = Math.max(w, h);
  const margin = Math.round(side * 0.06);
  const frame = side + margin * 2;
  let left = Math.round((minX + maxX) / 2 - frame / 2);
  let top = Math.round((minY + maxY) / 2 - frame / 2);
  left = Math.max(0, Math.min(width - frame, left));
  top = Math.max(0, Math.min(height - frame, top));
  return { left, top, width: Math.min(frame, width - left), height: Math.min(frame, height - top), bg };
}

const box = await findSymbolBox();
console.log('symbol box', box);
await mkdir(OUT, { recursive: true });

for (const size of [180, 192, 512]) {
  await sharp(MASTER).resize(size, size).png().toFile(path.join(OUT, `soot-icon-${size}.png`));
}

const icoEntries = [];
for (const size of [16, 32, 48]) {
  const buf = await sharp(MASTER)
    .extract({ left: box.left, top: box.top, width: box.width, height: box.height })
    .resize(size, size)
    .flatten({ background: { r: box.bg[0], g: box.bg[1], b: box.bg[2] } })
    .png()
    .toBuffer();
  await writeFile(path.join(OUT, `soot-icon-${size}.png`), buf);
  icoEntries.push({ size, png: buf });
}
await writeFile(path.join(PUBLIC, 'favicon.ico'), pngToIco(icoEntries));
console.log('icons written');
