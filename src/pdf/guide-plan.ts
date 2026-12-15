/** What goes into the Field Guide booklet. Kept free of react-pdf so the dialog can use it without loading the PDF engine. */
import { PLANTS, type Plant } from '../data/plants';
import { ZONES, ZONE_IDS, type ZoneId } from '../data/zones';
import { MONTH_START } from '../lib/dates';
import { rate, tasksFor } from '../lib/engine';
import { CATEGORY_ORDER } from '../lib/kinds';

export interface GuideSections {
  zones: boolean;
  crops: boolean;
  year: boolean;
  planning: boolean;
  journal: boolean;
  sources: boolean;
}

export const GUIDE_SECTIONS: { key: keyof GuideSections; label: string; sub: string }[] = [
  { key: 'zones', label: 'The six zones', sub: 'Frost, chill, heat, soil and rain, with the best crops for each zone' },
  { key: 'crops', label: 'Crop encyclopedia', sub: 'Background, zone fit, world varieties, care dates and research' },
  { key: 'year', label: 'Grower’s year', sub: 'Month-by-month checklists for each zone, with tick boxes' },
  { key: 'planning', label: 'Planning tools', sub: 'Crop rotation by plant family and a pest and disease watch' },
  { key: 'journal', label: 'Journal pages', sub: 'A fillable season log, a sketch grid and notes' },
  { key: 'sources', label: 'Sources', sub: 'Data sources, UC IPM guides and research partners' },
];

export const ALL_SECTIONS: GuideSections = { zones: true, crops: true, year: true, planning: true, journal: true, sources: true };

export interface GuideInput {
  /** Zones to cover, in any order. All six for the complete edition. */
  zones: ZoneId[];
  /** Crop ids to include, or null for every crop. */
  plants: string[] | null;
  /** Leave out crops rated "not recommended" in every chosen zone. */
  hideUnfit: boolean;
  sections: GuideSections;
  paper: 'LETTER' | 'A4';
  /** The reader's spot, marked on the maps when known. */
  pin: { lat: number; lon: number; label: string } | null;
  generated: Date;
}

/** The chosen zones, in county order. */
export const guideZones = (g: Pick<GuideInput, 'zones'>): ZoneId[] => ZONE_IDS.filter((id) => g.zones.includes(id));

/** The crops in the booklet, in category order. */
export function guidePlants(g: Pick<GuideInput, 'zones' | 'plants' | 'hideUnfit'>): Plant[] {
  const ids = g.plants ? new Set(g.plants) : null;
  const zs = guideZones(g).map((id) => ZONES[id]);
  const keep = PLANTS.filter(
    (p) => (!ids || ids.has(p.id)) && (!g.hideUnfit || p.category === 'basics' || zs.some((z) => rate(p, z).rating > 0)),
  );
  return CATEGORY_ORDER.flatMap((c) => keep.filter((p) => p.category === c));
}

/** True when nothing has been filtered out. */
export const isComplete = (g: Pick<GuideInput, 'zones' | 'plants' | 'hideUnfit' | 'sections'>): boolean =>
  g.zones.length === ZONE_IDS.length && g.plants === null && !g.hideUnfit && Object.values(g.sections).every(Boolean);

const monthIdx = (doy: number): number => {
  let m = 0;
  for (let i = 0; i < 12; i++) if (MONTH_START[i] <= doy) m = i;
  return m;
};

export interface GuideEstimate {
  pages: number;
  crops: number;
  varieties: number;
  tasks: number;
}

/**
 * Page count and contents, estimated before building. Fitted to measured layouts: the complete edition is 511 pages,
 * and crop pages grow with the care jobs, varieties, background text and research links each crop carries.
 */
export function estimateGuide(g: Pick<GuideInput, 'zones' | 'plants' | 'hideUnfit' | 'sections'>): GuideEstimate {
  const zs = guideZones(g).map((id) => ZONES[id]);
  const plants = guidePlants(g);
  const s = g.sections;
  const varieties = plants.reduce((n, p) => n + p.varieties.length, 0);
  const months = zs.map(() => new Array<number>(12).fill(0));
  let tasks = 0;
  let cropPages = 0;
  for (const p of plants) {
    const keys = new Set<string>();
    zs.forEach((z, zi) => {
      for (const it of tasksFor(p, z)) {
        tasks++;
        keys.add(it.key);
        months[zi][monthIdx(it.win.start)]++;
      }
    });
    cropPages += Math.max(1, 1.07 + 0.1979 * keys.size + 0.0132 * p.varieties.length + 0.0012 * p.about.length + 0.0397 * p.refs.length);
  }
  const hasCrops = s.crops && plants.length > 0;
  let n = 4; // cover, contents, how to use, back cover
  if (s.zones) n += 3 + zs.length * 2;
  if (hasCrops) n += 1 + Math.ceil(plants.length / 37) + new Set(plants.map((p) => p.category)).size + cropPages;
  if (s.year) n += 1 + months.reduce((a, ms) => a + ms.reduce((b, c) => b + Math.max(1, Math.ceil((c + 12) / 41)), 0), 0);
  if (s.planning) n += 1 + 2 * Math.ceil(plants.length / 60);
  if (s.journal) n += 5;
  if (s.sources) n += 2 + (plants.length > 30 ? 2 : 1) + (hasCrops ? 1 + Math.ceil(varieties / 180) : 0);
  return { pages: Math.round(n), crops: plants.filter((p) => p.category !== 'basics').length, varieties, tasks };
}
