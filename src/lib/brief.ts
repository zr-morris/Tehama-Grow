/** Plan-wide advice built from the user's own selections: crop rotation and a pest watch list. */
import type { Plant } from '../data/plants';
import { SOURCES, type Source, type SourceId } from '../data/sources';
import type { Zone } from '../data/zones';
import { MONTHS, MONTH_START } from './dates';
import { tasksFor } from './engine';

const FAMILY_NAME: Record<string, string> = {
  Solanaceae: 'Nightshade family',
  Cucurbitaceae: 'Squash family',
  Brassicaceae: 'Cabbage family',
  Fabaceae: 'Bean family',
  Apiaceae: 'Carrot family',
  Amaranthaceae: 'Beet & spinach family',
  Asteraceae: 'Daisy family',
  Amaryllidaceae: 'Onion family',
  Poaceae: 'Grass family',
  Lamiaceae: 'Mint family',
  Malvaceae: 'Mallow family',
  Convolvulaceae: 'Morning glory family',
  Rosaceae: 'Rose family',
  Rutaceae: 'Citrus family',
  Moraceae: 'Mulberry family',
  Juglandaceae: 'Walnut family',
  Vitaceae: 'Grape family',
  Ericaceae: 'Heath family',
};

export const familyLabel = (f: string): string => (FAMILY_NAME[f] ? `${FAMILY_NAME[f]} · ${f}` : f);

const ROTATION_TIP: Record<string, string> = {
  Solanaceae: 'Tomatoes, peppers, eggplant, tomatillos and potatoes share wilts, blights and nematodes. Move them to a new bed each year and wait three years before the family returns.',
  Cucurbitaceae: 'Squash, melons, cucumbers and gourds share cucumber beetles, squash bugs and mildews. Move them each year.',
  Brassicaceae: 'Cabbage-family crops, radishes and turnips included, share cabbage maggots, aphids and soil diseases. Leave two years between plantings in the same bed.',
  Fabaceae: 'Beans and peas add nitrogen to the soil. Follow them with hungry crops such as corn, squash or cabbage.',
  Amaryllidaceae: 'Onions, garlic, leeks and shallots share thrips and soil-borne rots. Keep the family out of the same bed for 3–4 years.',
  Apiaceae: 'Carrots, parsnips, celery, dill and cilantro share carrot rust fly and leaf blights. Rotate them as a group.',
  'Amaranthaceae': 'Beets, chard and spinach share leaf spots and leafminers. Rotate them as a group.',
  Poaceae: 'Corn and sorghum are heavy feeders. Follow beans or a fava cover crop.',
  Asteraceae: 'Lettuce, chicory and sunflowers share aphids and some leaf diseases. Rotate them as a group.',
};

export interface RotationGroup {
  family: string;
  label: string;
  plants: Plant[];
  tip?: string;
}

/** Annual crops in the plan grouped by botanical family, largest group first. */
export function rotationGroups(plants: Plant[]): RotationGroup[] {
  const by = new Map<string, Plant[]>();
  for (const p of plants) {
    if (p.perennial || p.category === 'basics') continue;
    const list = by.get(p.family) ?? [];
    list.push(p);
    by.set(p.family, list);
  }
  return [...by.entries()]
    .map(([family, list]) => ({ family, label: familyLabel(family), plants: list, tip: ROTATION_TIP[family] }))
    .sort((a, b) => b.plants.length - a.plants.length || a.family.localeCompare(b.family));
}

const WATCH_KINDS = new Set(['pest', 'spray', 'protect']);

export interface PestWatch {
  id: SourceId;
  source: Source;
  plants: string[];
  /** Earliest window start (day of year) of a task that cites this source. */
  start: number;
}

/** Pests and diseases with timed tasks in this plan, in the order they come up in the year. */
export function pestWatch(plants: Plant[], zone: Zone): PestWatch[] {
  const by = new Map<SourceId, PestWatch>();
  for (const p of plants) {
    for (const it of tasksFor(p, zone)) {
      const id = it.task.source;
      if (!id || !WATCH_KINDS.has(it.task.kind)) continue;
      const w = by.get(id) ?? { id, source: SOURCES[id] as Source, plants: [], start: it.win.start };
      if (!w.plants.includes(p.name)) w.plants.push(p.name);
      w.start = Math.min(w.start, it.win.start);
      by.set(id, w);
    }
  }
  return [...by.values()].sort((a, b) => a.start - b.start);
}

/** What to call the plant in the watering table. */
export const waterNoun = (p: Plant): string => (p.category === 'vine' ? 'vine' : p.category === 'berry' ? 'bush' : 'tree');

/** Short month name for a day of the year. */
export function monthOf(doy: number): string {
  const d = ((doy % 365) + 365) % 365;
  let m = 0;
  for (let i = 0; i < 12; i++) if (MONTH_START[i] <= d) m = i;
  return MONTHS[m];
}

/** "UC Statewide IPM Program · Pest Notes" -> "UC Statewide IPM Program". */
export const shortOrg = (org: string): string => org.split(' · ')[0];
