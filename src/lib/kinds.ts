import {
  Apple,
  Bean,
  Bug,
  Carrot,
  Cherry,
  createLucideIcon,
  LeafyGreen,
  Nut,
  Citrus,
  Droplets,
  Flower2,
  Grape,
  Leaf,
  ListChecks,
  Salad,
  Scissors,
  Shield,
  Shovel,
  SprayCan,
  Sprout,
  SunMedium,
  TreeDeciduous,
  Wheat,
  type LucideIcon,
} from 'lucide-react';
import type { Category, TaskKind } from '../data/plants';

export const KIND: Record<TaskKind, { label: string; color: string; Icon: LucideIcon }> = {
  plant: { label: 'Plant', color: '#9be15d', Icon: Shovel },
  sow: { label: 'Sow', color: '#c6f36a', Icon: Sprout },
  prune: { label: 'Prune', color: '#ffb547', Icon: Scissors },
  spray: { label: 'Spray', color: '#7aa2ff', Icon: SprayCan },
  pest: { label: 'Pest watch', color: '#ff7a59', Icon: Bug },
  thin: { label: 'Thin', color: '#ff8fb1', Icon: Flower2 },
  harvest: { label: 'Harvest', color: '#ffd166', Icon: Apple },
  water: { label: 'Water', color: '#4cc9f0', Icon: Droplets },
  feed: { label: 'Feed', color: '#b8f2a0', Icon: Leaf },
  protect: { label: 'Protect', color: '#c7a6ff', Icon: Shield },
  tend: { label: 'Tend', color: '#3dd6b5', Icon: Wheat },
};

/** Lucide has no onion or pumpkin, so these two are drawn here in the same 24px, 2px-stroke style. */
const Onion = createLucideIcon('onion', [
  ['path', { d: 'M12 3c0 3.5-7 5.5-7 11a7 7 0 0 0 14 0c0-5.5-7-7.5-7-11z', key: 'o1' }],
  ['path', { d: 'M12 8c-1.6 2-3 3.8-3 6.2a3 3 0 0 0 6 0C15 11.8 13.6 10 12 8z', key: 'o2' }],
  ['path', { d: 'M10 21l-.8 1.5M12 21v1.8M14 21l.8 1.5', key: 'o3' }],
]);
const Pumpkin = createLucideIcon('pumpkin', [
  ['path', { d: 'M12 7c-4.6 0-8 2.9-8 6.6S7.4 20 12 20s8-2.7 8-6.4S16.6 7 12 7z', key: 'p1' }],
  ['path', { d: 'M12 7c-1.9 1.6-2.6 4-2.6 6.5S10.1 18.4 12 20M12 7c1.9 1.6 2.6 4 2.6 6.5S13.9 18.4 12 20', key: 'p2' }],
  ['path', { d: 'M12 7V4.5C12 3.7 12.7 3 13.5 3H15', key: 'p3' }],
]);

export const CATEGORY_ICON: Record<Category, LucideIcon> = {
  basics: ListChecks,
  'tree-fruit': Apple,
  'specialty-fruit': TreeDeciduous,
  nut: Nut,
  citrus: Citrus,
  vine: Grape,
  berry: Cherry,
  fruiting: SunMedium,
  cucurbit: Pumpkin,
  corn: Wheat,
  legume: Bean,
  root: Carrot,
  leafy: LeafyGreen,
  brassica: Salad,
  allium: Onion,
  'perennial-veg': Sprout,
  herb: Leaf,
};

export const CATEGORY_ORDER: Category[] = [
  'basics',
  'tree-fruit',
  'specialty-fruit',
  'nut',
  'citrus',
  'vine',
  'berry',
  'fruiting',
  'cucurbit',
  'corn',
  'legume',
  'root',
  'leafy',
  'brassica',
  'allium',
  'perennial-veg',
  'herb',
];
