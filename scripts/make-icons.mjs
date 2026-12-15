// Generates the PNG app icons in public/ from the logo artwork. Run: bun scripts/make-icons.mjs
import sharp from 'sharp';

const glyph = `
  <defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e4ff9a"/><stop offset="1" stop-color="#3dd6b5"/></linearGradient></defs>
  <path d="M5 23.5c3.2-4.6 6-6.9 8.6-6.9 2.9 0 4 2.6 6.6 2.6 2 0 4-1.3 6.8-4.4" fill="none" stroke="url(#a)" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M16 15.8V9.2" stroke="url(#a)" stroke-width="1.5" stroke-linecap="round"/>
  <path d="M16 9.2c0-2.6 2-4.4 5-4.4 0 2.7-2 4.4-5 4.4Zm0 1.9c0-2-1.6-3.4-4-3.4 0 2.1 1.6 3.4 4 3.4Z" fill="url(#a)"/>`;

// Full-bleed square (iOS and Android apply their own rounded mask); glyph kept inside the maskable safe zone.
const square = (scale) => {
  const off = (32 - 32 * scale) / 2;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#0b100d"/><g transform="translate(${off} ${off}) scale(${scale})">${glyph}</g></svg>`,
  );
};

const out = [
  ['public/apple-touch-icon.png', 180, 0.86],
  ['public/icon-192.png', 192, 0.86],
  ['public/icon-512.png', 512, 0.86],
  ['public/icon-maskable-512.png', 512, 0.68],
];
for (const [file, size, scale] of out) {
  await sharp(square(scale), { density: 1200 }).resize(size, size).png().toFile(file);
  console.log('wrote', file);
}
