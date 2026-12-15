import { Font, pdf } from '@react-pdf/renderer';
import { describe, expect, it } from 'vitest';
import { PLANTS, PLANT_BY_ID } from '../data/plants';
import { buildCalendar, zoneAt } from '../lib/engine';
import { PlanDoc, type PlanInput } from '../pdf/PlanDoc';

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

function input(ids: string[], lat = 39.92766, lon = -122.17916): PlanInput {
  const hit = zoneAt(lat, lon)!;
  return {
    loc: { lat, lon, label: 'Test', zip: '96021' },
    hit,
    plants: ids.map((id) => PLANT_BY_ID[id]),
    items: buildCalendar(ids, hit.zone),
    canopy: 12,
    hardiness: '9b',
    elevationFt: 280,
    soil: null,
    sections: { timeline: true, calendar: true, guides: true, water: true, sources: true },
    paper: 'LETTER',
    generated: new Date('2026-12-15'),
  };
}

const render = async (d: PlanInput) => {
  const buf = await pdf(<PlanDoc d={d} />).toBuffer();
  const chunks: Buffer[] = [];
  for await (const c of buf as unknown as AsyncIterable<Buffer>) chunks.push(Buffer.from(c));
  return Buffer.concat(chunks);
};

describe('PDF plan', () => {
  it('renders a mixed 19-crop plan', async () => {
    const ids = 'basics,peach,fig,jujube,mandarin,grape,blackberry,tomato,pepper,melon,beans,carrot,sweet-potato,lettuce,broccoli,garlic,artichoke,basil,shiso'.split(',');
    const b = await render(input(ids));
    expect(b.subarray(0, 5).toString()).toBe('%PDF-');
  }, 120_000);

  it('renders every crop in groups of eight', async () => {
    const ids = PLANTS.map((p) => p.id);
    for (let i = 0; i < ids.length; i += 8) {
      const b = await render(input(ids.slice(i, i + 8)));
      expect(b.length).toBeGreaterThan(1000);
    }
  }, 300_000);
});
