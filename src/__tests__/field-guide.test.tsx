import { writeFileSync } from 'node:fs';
import { Font, pdf } from '@react-pdf/renderer';
import { describe, expect, it } from 'vitest';
import { ZONE_IDS } from '../data/zones';
import { FieldGuideDoc } from '../pdf/FieldGuide';
import { ALL_SECTIONS, type GuideInput } from '../pdf/guide-plan';

const F = `${process.cwd()}/node_modules/@fontsource`;
Font.register({ family: 'Geist', fonts: [400, 500, 600, 700].map((w) => ({ src: `${F}/geist/files/geist-latin-${w}-normal.woff`, fontWeight: w })) });
Font.register({ family: 'GeistMono', fonts: [400, 500].map((w) => ({ src: `${F}/geist-mono/files/geist-mono-latin-${w}-normal.woff`, fontWeight: w })) });
Font.register({
  family: 'Serif',
  fonts: [
    { src: `${F}/instrument-serif/files/instrument-serif-latin-400-normal.woff`, fontWeight: 400 },
    { src: `${F}/instrument-serif/files/instrument-serif-latin-400-italic.woff`, fontWeight: 400, fontStyle: 'italic' },
  ],
});
Font.registerHyphenationCallback((w) => [w]);

const base: GuideInput = {
  zones: [...ZONE_IDS],
  plants: null,
  hideUnfit: false,
  sections: ALL_SECTIONS,
  paper: 'LETTER',
  pin: null,
  generated: new Date('2026-12-15'),
};

const render = async (g: GuideInput) => {
  const buf = await pdf(<FieldGuideDoc g={g} />).toBuffer();
  const chunks: Buffer[] = [];
  for await (const c of buf as unknown as AsyncIterable<Buffer>) chunks.push(Buffer.from(c));
  return Buffer.concat(chunks);
};

describe('Field guide', () => {
  it('renders a small filtered edition', async () => {
    const b = await render({ ...base, zones: ['valley-south'], plants: ['basics', 'peach', 'tomato', 'garlic'], paper: 'A4', pin: { lat: 39.92766, lon: -122.17916, label: 'Corning' } });
    expect(b.subarray(0, 5).toString()).toBe('%PDF-');
    if (process.env.FG_OUT) writeFileSync(`${process.env.FG_OUT}/fg-small.pdf`, b);
  }, 120_000);

  it.skipIf(!process.env.FG_FULL)('renders the complete edition', async () => {
    const t = Date.now();
    const b = await render(base);
    console.log('complete edition', (Date.now() - t) / 1000, 's', b.length, 'bytes');
    expect(b.subarray(0, 5).toString()).toBe('%PDF-');
    if (process.env.FG_OUT) writeFileSync(`${process.env.FG_OUT}/fg-full.pdf`, b);
  }, 600_000);
});
