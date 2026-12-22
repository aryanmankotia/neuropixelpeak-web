#!/usr/bin/env node
/**
 * Converts heavy PNG/JPG assets in `public/images/` to crisp AVIF + WebP variants
 * and generates lightweight favicon icons from `neuropixelpeak-mark.png`.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const IMG_DIR = path.join(ROOT, 'public', 'images');
const PUBLIC_DIR = path.join(ROOT, 'public');

const TARGETS = [
  { name: 'axion-render', ext: '.png', avifQ: 58, webpQ: 82 },
  { name: 'axion-blueprint', ext: '.png', avifQ: 68, webpQ: 84 },
  { name: 'tsc1n-chip', ext: '.jpg', avifQ: 60, webpQ: 82 },
  { name: 'neuropixelpeak-logo-crop', ext: '.png', avifQ: 68, webpQ: 86 },
  { name: 'neuropixelpeak-mark', ext: '.png', avifQ: 68, webpQ: 86 },
];

async function main() {
  for (const t of TARGETS) {
    const src = path.join(IMG_DIR, `${t.name}${t.ext}`);
    if (!fs.existsSync(src)) {
      console.log(`Skip missing ${src}`);
      continue;
    }
    const origSize = fs.statSync(src).size;
    const avifOut = path.join(IMG_DIR, `${t.name}.avif`);
    const webpOut = path.join(IMG_DIR, `${t.name}.webp`);

    await sharp(src).avif({ quality: t.avifQ, effort: 5 }).toFile(avifOut);
    await sharp(src).webp({ quality: t.webpQ }).toFile(webpOut);

    const avifSize = fs.statSync(avifOut).size;
    const webpSize = fs.statSync(webpOut).size;
    console.log(
      `${t.name}${t.ext}: ${(origSize / 1024).toFixed(0)} KB -> avif ${(avifSize / 1024).toFixed(0)} KB, webp ${(webpSize / 1024).toFixed(0)} KB`
    );
  }

  // Generate dedicated favicon PNGs from mark
  const markSrc = path.join(IMG_DIR, 'neuropixelpeak-mark.png');
  if (fs.existsSync(markSrc)) {
    for (const [file, size] of [
      ['favicon-16x16.png', 16],
      ['favicon-32x32.png', 32],
      ['apple-touch-icon.png', 180],
    ]) {
      const out = path.join(PUBLIC_DIR, file);
      await sharp(markSrc)
        .resize(size, size, { fit: 'contain', background: { r: 4, g: 8, b: 15, alpha: 0 } })
        .png({ compressionLevel: 9 })
        .toFile(out);
      console.log(`icon ${file}: ${(fs.statSync(out).size / 1024).toFixed(1)} KB`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
