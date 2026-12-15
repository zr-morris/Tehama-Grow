/**
 * Building blocks for the crop data: types, timing helpers, shared care tasks and research links.
 * Every file in this folder imports from here; nothing here imports a crop.
 */
import { ARCHIVE } from '../archive.generated';
import type { SourceId } from '../sources';
import type { ZoneId } from '../zones';

export type Category =
  | 'basics'
  | 'tree-fruit'
  | 'specialty-fruit'
  | 'nut'
  | 'citrus'
  | 'vine'
  | 'berry'
  | 'fruiting'
  | 'cucurbit'
  | 'corn'
  | 'legume'
  | 'root'
  | 'leafy'
  | 'brassica'
  | 'allium'
  | 'perennial-veg'
  | 'herb';
export type TaskKind = 'plant' | 'sow' | 'prune' | 'spray' | 'pest' | 'thin' | 'harvest' | 'water' | 'feed' | 'protect' | 'tend';

/** Zone-specific reference dates. See `anchorsFor` in lib/engine.ts. */
export type Anchor =
  | 'leafFall'
  | 'soil50'
  | 'soil60'
  | 'soil65'
  | 'soil50Down'
  | 'soil60Down'
  | 'lastFrost'
  | 'lastFrostSafe'
  | 'firstFrost'
  | 'firstFrostEarly'
  | 'warmTransplant';

/**
 * How a calendar date moves away from the Corning valley floor (the baseline).
 * bloom: later by the zone's spring lag. harvest: later by ~60% of it. frost: earlier by the zone's fall lead.
 */
export type Shift = 'bloom' | 'harvest' | 'frost' | 'none';

export type When =
  | { on: 'date'; from: string; to: string; shift: Shift }
  | { on: Anchor; from: number; to: number; until?: Anchor; endOn?: Anchor };

export interface Task {
  kind: TaskKind;
  title: string;
  detail: string;
  when: When;
  source?: SourceId;
  zones?: ZoneId[];
  /** Only for zones with at least this many median frost-free days. */
  minSeason?: number;
}

export type Fit = 'valley' | 'foothill' | 'mountain';

export interface Variety {
  name: string;
  /** Typical nursery chill rating, hours below 45°F. */
  chill?: number;
  note: string;
  fit?: Fit[];
  /** Where the variety was bred or comes from. */
  origin?: string;
  /** A page about this exact variety (e.g. the UC Riverside Citrus Variety Collection). */
  url?: string;
}

/** A research or reference page a gardener can open for the background on a crop. */
export interface Ref {
  title: string;
  org: string;
  url: string;
  /** True when the link opens an Internet Archive copy of the page. */
  archived?: boolean;
}

export interface Plant {
  id: string;
  name: string;
  latin?: string;
  category: Category;
  blurb: string;
  perennial: boolean;
  /** Range of chill needs across common varieties (hours). The low end gates the species. */
  chill?: [number, number];
  /** Approx. temperature that damages an established plant, °F. */
  minTempF?: number;
  /** Median frost-free days the crop needs. */
  minSeason?: number;
  /** Growing degree-days (base 50°F, Mar–Oct) the crop needs to ripen well. */
  minGdd?: number;
  earlyBloom?: boolean;
  heatSensitive?: boolean;
  coolSeason?: boolean;
  /** Monthly crop coefficients Jan–Dec for the tree watering estimate (FAO-56 method). */
  kc?: readonly number[];
  varieties: Variety[];
  tasks: Task[];
  override?: Partial<Record<ZoneId, { score: number; why: string }>>;
  /** Background: where it comes from, its history, and how it behaves in Tehama County. */
  about: string;
  /** Region of origin or domestication. */
  origin: string;
  /** Botanical family, used for crop rotation. */
  family: string;
  refs: Ref[];
}

/** The care half of a crop (timing and ratings). */
export type Schedule = Omit<Plant, 'about' | 'origin' | 'family' | 'refs' | 'varieties'>;
/** The knowledge half of a crop (background, varieties, research). May also refine the name and blurb. */
export type Profile = Pick<Plant, 'about' | 'origin' | 'family' | 'refs' | 'varieties'> & Partial<Pick<Plant, 'name' | 'latin' | 'blurb'>>;

/** Joins a care schedule with its background, varieties and research links. */
export const crop = (s: Schedule, p: Profile): Plant => ({ ...s, ...p });
/** Adds care tasks to an existing schedule. */
export const withTasks = (s: Schedule, ...extra: Task[]): Schedule => ({ ...s, tasks: [...s.tasks, ...extra] });

// ───────────────────────── timing helpers ─────────────────────────

export const d = (from: string, to: string, shift: Shift = 'bloom'): When => ({ on: 'date', from, to, shift });
export const a = (on: Anchor, from: number, to: number, until?: Anchor): When => ({ on, from, to, until });
export const T = (kind: TaskKind, title: string, detail: string, when: When, extra: Partial<Task> = {}): Task => ({ kind, title, detail, when, ...extra });

export const VALLEY: ZoneId[] = ['valley-north', 'valley-south', 'valley-east'];
export const WARM: ZoneId[] = [...VALLEY, 'foothill-low'];
export const BELOW_MTN: ZoneId[] = [...WARM, 'foothill-upper'];
export const UPPER: ZoneId[] = ['foothill-upper', 'mountain'];

export const KC = {
  deciduous: [0, 0, 0.45, 0.6, 0.8, 0.95, 0.95, 0.95, 0.85, 0.7, 0.45, 0],
  nut: [0, 0, 0.4, 0.6, 0.85, 1.0, 1.05, 1.05, 0.95, 0.75, 0.45, 0],
  olive: [0.5, 0.5, 0.55, 0.6, 0.65, 0.65, 0.65, 0.65, 0.65, 0.6, 0.55, 0.5],
  citrus: [0.65, 0.65, 0.65, 0.65, 0.65, 0.65, 0.65, 0.65, 0.65, 0.65, 0.65, 0.65],
  grape: [0, 0, 0.2, 0.4, 0.55, 0.65, 0.7, 0.7, 0.6, 0.45, 0.25, 0],
} as const;

const FIT: Record<string, Fit> = { v: 'valley', f: 'foothill', m: 'mountain' };

/** A variety: name, origin, note, zones it suits ('v' valley, 'f' foothill, 'm' mountain), chill hours, own page. */
export const V = (name: string, origin: string, note: string, fit = 'vfm', chill = 0, url?: string): Variety => ({
  name,
  origin,
  note,
  fit: [...fit].map((c) => FIT[c]),
  ...(chill ? { chill } : {}),
  ...(url ? { url } : {}),
});

// ───────────────────────── research links ─────────────────────────
// Every URL pattern below was checked for HTTP 200 (December 2026). UC Davis and UC ANR crop pages block
// automated requests, so those links open dated Internet Archive copies that were confirmed to exist.

const archived = (key: string): string => {
  const u = ARCHIVE[key];
  if (!u) throw new Error(`No archived copy recorded for ${key}`);
  return u;
};

/** Internet Archive timestamps for UC Davis Vegetable Research & Information Center crop pages. */
const VRIC = {
  allium: '20140723030747',
  artichoke: '20090208093338',
  asparagus: '20090801010518',
  beans: '20100404145003',
  beetandswisschard: '20110514222257',
  broccoli: '20100609195751',
  cabbage: '20100609202144',
  carrots: '20100609202009',
  celery: '20100609201901',
  cauliflower: '20100609200555',
  chili_pepper: '20110516082536',
  cilantro: '20090913000008',
  corn: '20100609202305',
  cucumber: '20100609195831',
  eggplant: '20100609200757',
  garlic: '20100609201713',
  lettuce: '20090726035827',
  melon_cantaloupe: '20111026200616',
  okra: '20100609200940',
  onion: '20100609202629',
  peas: '20100404144810',
  pepper_bell: '20100609195433',
  potato: '20090712161258',
  pumpkinandsquash: '20110514222139',
  rhubarb: '20150516031754',
  spinach: '20090411234819',
  sweetpotato: '20090623052430',
  tomato: '20090623063919',
  watermelon: '20100609195521',
} as const;

export const ucrPage = (slug: string) => `https://citrusvariety.ucr.edu/citrus/${slug}.html`;

export const R = {
  ucfn: (crop: string, title: string): Ref => ({ title, org: 'UC Davis Fruit & Nut Research and Information Center', url: archived(`ucfn:${crop}`), archived: true }),
  ucho: (crop: string, title: string): Ref => ({ title, org: 'UC ANR · The California Backyard Orchard', url: archived(`ucho:${crop}`), archived: true }),
  vric: (page: keyof typeof VRIC, title: string): Ref => ({
    title,
    org: 'UC Davis Vegetable Research & Information Center',
    url: `https://web.archive.org/web/${VRIC[page]}/http://vric.ucdavis.edu/veg_info_crop/${page}.htm`,
    archived: true,
  }),
  pmg: (page: string, title: string): Ref => ({ title, org: 'UC IPM · Managing Pests in Gardens', url: `https://ipm.ucanr.edu/PMG/GARDEN/VEGES/${page}.html` }),
  ncsu: (slug: string, title: string): Ref => ({ title, org: 'NC State Extension · Gardener Plant Toolbox', url: `https://plants.ces.ncsu.edu/plants/${slug}/` }),
  morton: (slug: string, title: string): Ref => ({ title, org: 'J. Morton, Fruits of Warm Climates (1987) · Purdue NewCROP', url: `https://hort.purdue.edu/newcrop/morton/${slug}.html` }),
  newcrop: (slug: string, title: string): Ref => ({ title, org: 'Purdue University · NewCROP crop profiles', url: `https://hort.purdue.edu/newcrop/Crops/${slug}.html` }),
  clemson: (slug: string, title: string): Ref => ({ title, org: 'Clemson Extension · Home & Garden Information Center', url: `https://hgic.clemson.edu/factsheet/${slug}/` }),
  ucr: (slug: string, title: string): Ref => ({ title, org: 'UC Riverside · Citrus Variety Collection', url: ucrPage(slug) }),
  ipm: (slug: string, title: string): Ref => ({ title, org: 'UC Statewide IPM Program · Pest Notes', url: `https://ipm.ucanr.edu/home-and-landscape/${slug}/` }),
  link: (title: string, org: string, url: string, isArchived = false): Ref => ({ title, org, url, ...(isArchived ? { archived: true } : {}) }),
};

// ───────────────────────── shared tasks: trees ─────────────────────────

export const plantBareRoot = (what = 'trees'): Task =>
  T(
    'plant',
    `Plant bare-root ${what}`,
    'Nurseries sell bare-root stock in winter. Plant with the graft union 2–3 in above the soil and water in. Plant inside a wire gopher basket with room for roots: pocket gophers kill young trees by eating their roots.',
    a('soil50', -50, 14),
    { source: 'pocket-gophers' },
  );
export const headBack = T(
  'prune',
  'Cut new trees back to knee height',
  'Right after planting, head bare-root trees back to 18–30 in. This forces low scaffold branches and keeps the tree small enough to pick and net from the ground.',
  a('soil50', -55, 20),
);
export const dormantOil = T(
  'spray',
  'Dormant oil spray for scale',
  'A thorough spray of horticultural (narrow-range) oil while trees are dormant controls most scale insects. Spray on a dry, calm day and cover the bark completely.',
  a('leafFall', 15, 60),
  { source: 'scales' },
);
export const whitewash = T(
  'protect',
  'Whitewash young trunks',
  'Paint trunks and the tops of exposed limbs with white interior latex paint diluted 1:1 with water before summer. Sunburned bark invites cytospora canker.',
  d('04-01', '05-15'),
  { source: 'cytospora-canker', zones: WARM },
);
export const deepWater = (what = 'trees'): Task =>
  T(
    'water',
    `Deep-water ${what} through the heat`,
    'Water deeply and less often so the whole root zone is wetted. Use the watering table for gallons per week, keep water off the trunk, and mulch 3–4 in deep, pulled 6 in back from the trunk.',
    d('05-01', '10-15', 'none'),
    { source: 'phytophthora' },
  );
export const birdNet = (from: string, to: string, what = 'fruit'): Task =>
  T(
    'protect',
    'Net against birds',
    `Drape ¼–½ in mesh netting over the tree or row as ${what} starts to color. Netting is the most effective way to protect small orchards and isolated trees.`,
    d(from, to, 'harvest'),
    { source: 'birds' },
  );
export const removeMummies = T(
  'tend',
  'Remove fruit mummies',
  'Pick off and destroy shriveled fruit left on the tree and on the ground. Removing mummies stops brown rot spores from building up for next spring.',
  a('leafFall', 0, 60),
  { source: 'brown-rot' },
);
export const fireBlight = T(
  'pest',
  'Cut out fire blight strikes',
  'In warm, wet springs watch for blackened, hooked shoot tips that look scorched. In dry weather cut 8–12 in below the dead wood and disinfect pruners between cuts. Avoid heavy nitrogen, which feeds soft, susceptible growth.',
  d('03-25', '06-15'),
  { source: 'fire-blight' },
);

/** Plant, feed, water, psyllid watch, frost cover and harvest for citrus. */
export const citrusCare = (frostTo: string, harvestFrom: string, harvestTo: string): Task[] => [
  T(
    'plant',
    'Plant in spring',
    'Plant from containers after the last frost in your warmest, most sheltered spot: against a south- or west-facing wall is ideal. Keep the graft union well above the soil.',
    a('lastFrost', 14, 75),
  ),
  T('feed', 'Feed with citrus fertilizer', 'Give a citrus fertilizer with nitrogen and micronutrients (zinc, iron, manganese) in 3 split doses from late winter to early summer.', d('02-15', '07-31', 'none')),
  T('water', 'Water deeply', 'Water every 5–10 days in summer so the root zone stays moist but never soggy. Mulch, but keep it 6 in back from the trunk.', d('04-15', '10-31', 'none'), {
    source: 'phytophthora',
  }),
  T(
    'pest',
    'Inspect new growth for psyllids and leafminer',
    'Check each flush of new leaves. Asian citrus psyllid spreads huanglongbing (citrus greening), which kills trees: report suspected psyllids to the county agricultural commissioner and never move citrus plants or cuttings between counties.',
    d('07-01', '10-15', 'none'),
    { source: 'asian-citrus-psyllid' },
  ),
  T(
    'protect',
    'Cover on frost nights',
    'On nights forecast below 30°F, drape frost cloth to the ground and water dry soil the day before. Old-style incandescent string lights under the cloth add a few degrees.',
    d('12-01', frostTo, 'none'),
  ),
  T('harvest', 'Harvest by taste', 'Citrus does not ripen after picking and skin color is a poor guide, so taste one first. Most fruit stores well on the tree for weeks.', d(harvestFrom, harvestTo, 'none')),
];

// ───────────────────────── shared tasks: vegetables & herbs ─────────────────────────

export const aphidWatch = (when: When): Task =>
  T(
    'pest',
    'Check for aphids',
    'Look under leaves and on new growth. Knock aphids off with a strong spray of water and let ladybugs and lacewings catch up; avoid heavy nitrogen, which feeds outbreaks.',
    when,
    { source: 'aphids' },
  );
export const fleaBeetles = (when: When): Task =>
  T(
    'pest',
    'Cover seedlings against flea beetles',
    'Flea beetles chew small shot holes in seedlings. Keep row cover over young plants until they have about six leaves, and clear weeds and debris in fall, where adults spend the winter.',
    when,
    { source: 'flea-beetles' },
  );
export const cabbageworms = (when: When): Task =>
  T(
    'pest',
    'Check for cabbageworms and loopers',
    'Look under leaves for green caterpillars and their droppings. Handpick, or spray Bt or spinosad while caterpillars are small; floating row cover keeps the moths and butterflies from laying eggs.',
    when,
    { source: 'imported-cabbageworm' },
  );
export const cucumberBeetles = (when: When): Task =>
  T(
    'pest',
    'Cover young vines against cucumber beetles',
    'Spotted and striped cucumber beetles chew seedlings and spread bacterial wilt and mosaic virus. Cover new plantings with row cover and remove it when flowers open so bees can pollinate.',
    when,
    { source: 'cucumber-beetles' },
  );
export const cutworms = (when: When): Task =>
  T(
    'pest',
    'Collar transplants against cutworms',
    'Cutworms clip seedlings at the soil line overnight. Push a cardboard or tin-can collar 1 in into the soil around each transplant, and look for the curled gray caterpillars by flashlight.',
    when,
    { source: 'cutworms' },
  );
export const hornworms = T(
  'pest',
  'Hunt hornworms',
  'Hornworms peak in midsummer, with a smaller peak in late summer, and are worst in warm inland valleys. Look for dark droppings under stripped leaves and handpick; Bt works on small caterpillars.',
  d('06-15', '09-15', 'none'),
  { source: 'hornworms' },
);
export const evenWater = (when: When): Task =>
  T(
    'water',
    'Water evenly to prevent blossom-end rot',
    'A dark, leathery patch on the bottom of the fruit is blossom-end rot: a calcium shortage in the fruit caused mostly by swings between dry and soggy soil. Keep the root zone evenly moist with drip and mulch.',
    when,
    { source: 'blossom-end-rot' },
  );
export const powderyMildew = (when: When): Task =>
  T(
    'pest',
    'Watch for powdery mildew',
    'White powdery spots on leaves spread fast in late summer. Grow resistant varieties, give plants sun and airflow, and remove the worst leaves; oils or sulfur protect healthy leaves.',
    when,
    { source: 'powdery-mildew-veg' },
  );
export const squashBugs = (when: When): Task =>
  T(
    'pest',
    'Look for squash bugs and eggs',
    'Check undersides of leaves for clusters of bronze eggs and gray nymphs; crush them or scrape them off. Boards laid between plants trap adults overnight.',
    when,
    { source: 'squash-bugs' },
  );

/** Spring and fall sowing and harvest for a cool-season crop. Fall sowings are skipped in the mountains. */
export const coolSeason = (
  what: string,
  o: { spring: [number, number]; fall: [number, number]; harvest: [number, number]; fallHarvest: [number, number]; detail: string; harvestDetail: string },
): Task[] => [
  T('sow', `Sow ${what} in late winter and spring`, o.detail, a('soil50', ...o.spring)),
  T('sow', `Sow ${what} for fall and winter`, `${o.detail} Fall sowings grow through the cool months, when they are sweetest and least troubled by pests.`, a('firstFrost', ...o.fall), {
    zones: BELOW_MTN,
  }),
  T('harvest', 'Harvest spring sowings', o.harvestDetail, a('soil50', ...o.harvest)),
  T('harvest', 'Harvest fall sowings', o.harvestDetail, a('firstFrost', ...o.fallHarvest), { zones: BELOW_MTN }),
];

/** Transplant schedule for the cabbage family: fall is the main season below the mountains. */
export const coleCrop = (what: string, harvestDetail: string, fall: [number, number], spring: [number, number]): Task[] => [
  T('sow', 'Start seeds for fall transplants', `Sow ${what} in flats in light shade (or buy transplants). Summer-sown seedlings need water every day.`, a('firstFrost', -150, -115), {
    zones: BELOW_MTN,
  }),
  T(
    'plant',
    'Set out fall transplants',
    'Plant 18 in apart into moist, compost-rich soil. Below the mountains this is the main season: plants size up in fall and mature in cool weather, with fewer pests.',
    a('firstFrost', -110, -60),
    { zones: BELOW_MTN },
  ),
  T('plant', 'Set out spring transplants', 'Plant 4–6 weeks before the last frost; cabbage-family transplants handle light frost.', a('lastFrost', -35, 14)),
  T(
    'pest',
    'Guard transplants from bagrada bugs',
    'Bagrada bugs, small black-and-orange shield bugs, kill young cabbage-family plants in late summer and fall. Cover new plantings with row cover, handpick, and pull wild mustard nearby.',
    d('08-15', '10-15', 'none'),
    { source: 'bagrada-bug', zones: WARM },
  ),
  cabbageworms(a('lastFrost', 0, 60)),
  T('harvest', 'Harvest the fall planting', harvestDetail, a('firstFrost', ...fall), { zones: BELOW_MTN }),
  T('harvest', 'Harvest the spring planting', harvestDetail, a('lastFrost', ...spring)),
];

/** Woody Mediterranean herbs: fall planting in warm zones, spring planting up high, shear after bloom. */
export const perennialHerb = (): Task[] => [
  T('plant', 'Plant (fall is best below 1,500 ft)', 'Planting in fall lets winter rains establish roots before summer heat. Give full sun and fast drainage.', d('10-01', '11-30', 'frost'), {
    zones: WARM,
  }),
  T('plant', 'Plant in spring', 'Plant after the last hard frost in full sun and gravelly, well-drained soil.', a('lastFrost', 0, 45), { zones: UPPER }),
  T('prune', 'Shear after flowering', 'Cut back by about a third after bloom to keep plants compact. Never cut into bare wood, which rarely resprouts.', d('05-15', '06-30')),
];
