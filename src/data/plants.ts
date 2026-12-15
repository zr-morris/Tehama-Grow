/**
 * Every crop the app knows, gathered from the category files in ./crops.
 * Care timing lives in each crop's `tasks`; background, varieties and research links live beside it.
 */
import { COOL } from './crops/cool';
import { FRUIT } from './crops/fruit';
import { HERBS } from './crops/herbs';
import { ORCHARD } from './crops/orchard';
import { SUMMER } from './crops/summer';
import type { Category, Plant } from './crops/kit';

export type { Anchor, Category, Fit, Plant, Ref, Shift, Task, TaskKind, Variety, When } from './crops/kit';
export { KC } from './crops/kit';

export const PLANTS: Plant[] = [...ORCHARD, ...FRUIT, ...SUMMER, ...COOL, ...HERBS];

export const PLANT_BY_ID: Record<string, Plant> = Object.fromEntries(PLANTS.map((p) => [p.id, p]));

export const CATEGORY_LABEL: Record<Category, string> = {
  basics: 'Basics',
  'tree-fruit': 'Fruit trees',
  'specialty-fruit': 'Figs, olives & rare fruit',
  nut: 'Nut trees',
  citrus: 'Citrus',
  vine: 'Grapes & vines',
  berry: 'Berries',
  fruiting: 'Tomatoes, peppers & kin',
  cucurbit: 'Squash, melons & gourds',
  corn: 'Corn, grains & sunflowers',
  legume: 'Beans & peas',
  root: 'Roots & tubers',
  leafy: 'Leafy greens',
  brassica: 'Cabbage family',
  allium: 'Onion family',
  'perennial-veg': 'Perennial vegetables',
  herb: 'Herbs',
};

/** Larger groupings used to organize the picker and the guides. */
export const CATEGORY_GROUPS: { label: string; cats: Category[] }[] = [
  { label: 'Orchard', cats: ['tree-fruit', 'specialty-fruit', 'nut', 'citrus'] },
  { label: 'Vines & berries', cats: ['vine', 'berry'] },
  { label: 'Vegetables', cats: ['fruiting', 'cucurbit', 'corn', 'legume', 'root', 'leafy', 'brassica', 'allium', 'perennial-veg'] },
  { label: 'Herbs', cats: ['herb'] },
];

export const VARIETY_COUNT = PLANTS.reduce((n, p) => n + p.varieties.length, 0);

/** Ids from earlier versions of the app that were split into several crops. */
export const RENAMED: Record<string, string[]> = {
  greens: ['lettuce', 'spinach', 'arugula'],
  brassicas: ['broccoli', 'cabbage', 'kale'],
  roots: ['carrot', 'beet', 'radish'],
  herbs: ['rosemary', 'thyme', 'oregano', 'sage'],
};
