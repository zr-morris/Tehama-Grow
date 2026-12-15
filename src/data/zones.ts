import { MODELED } from './climate.generated';

export type ZoneId =
  | 'valley-north'
  | 'valley-south'
  | 'valley-east'
  | 'foothill-low'
  | 'foothill-upper'
  | 'mountain';

/** Order matches the a–f codes in zone-grid.ts and `idx` in public/data/tehama-zones.geojson. */
export const ZONE_IDS: readonly ZoneId[] = [
  'valley-north',
  'valley-south',
  'valley-east',
  'foothill-low',
  'foothill-upper',
  'mountain',
];

export interface MonthNormal {
  m: number;
  hi: number;
  lo: number;
  precip: number;
  et0: number;
}

export interface Zone {
  id: ZoneId;
  idx: number;
  name: string;
  places: string;
  tagline: string;
  color: string;
  elevation: string;
  hardiness: string;
  description: string;
  /** Long-record NOAA station used for frost and heat statistics. */
  station: { id: string; name: string; elevFt: number; years: string; where: string };
  /** MM-DD dates from the station record. `lastSafe` = 90th percentile last frost, `firstEarly` = 10th percentile first frost. */
  frost: {
    last: string;
    lastSafe: string;
    first: string;
    firstEarly: string;
    frostFreeDays: number;
    /** Share of winters with a 28°F night after Jan 1. */
    hardFreezeShare: number;
    /** 90th percentile date of the last 28°F night, or null if rare. */
    hardFreezeLate: string | null;
    annMinF: number;
  };
  heat: { julMaxF: number; days100: number };
  precipIn: number;
  /** Modeled dates when the 7-day-smoothed top-soil temperature crosses 50/60/65°F. */
  soil: { s50: string; s60: string; s65: string; s60Down: string; s50Down: string };
  heat90: [string, string] | null;
  heat95: [string, string] | null;
  leafFall: string;
  /** Days later than the Corning valley floor that spring events happen (from modeled soil warming + elevation). */
  springLag: number;
  /** Days earlier than the Corning valley floor that fall events happen. */
  fallLead: number;
  cautions: string[];
  chill: { median: number; min: number; max: number; portions: number };
  gdd50: number;
  days100Model: number;
  modelFrost: { last: string; first: string };
  et0In: number;
  precipModelIn: number;
  monthly: MonthNormal[];
  winters: number;
}

function modeled(id: ZoneId) {
  const m = MODELED[id];
  return {
    chill: {
      median: m.chill_hours_median,
      min: m.chill_hours_min,
      max: m.chill_hours_max,
      portions: m.chill_portions_median,
    },
    gdd50: m.gdd50_median,
    days100Model: m.days100_model,
    modelFrost: { last: m.model_last32, first: m.model_first32 },
    et0In: m.annual_et0,
    precipModelIn: m.annual_precip,
    monthly: m.monthly.map((x) => ({ m: x.m, hi: x.hi, lo: x.lo, precip: x.precip, et0: x.et0 })),
    winters: m.winters,
  };
}

export const ZONES: Record<ZoneId, Zone> = {
  'valley-north': {
    id: 'valley-north',
    idx: 0,
    name: 'North Valley',
    places: 'Red Bluff · Gerber · Proberta · Tehama',
    tagline: 'Long, hot summers and dependable winter chill.',
    color: '#ffb547',
    elevation: '200–500 ft',
    hardiness: '9a–9b',
    description:
      'The Sacramento Valley floor west of the river, from Tehama north past Red Bluff. Deep alluvial and terrace soils, long hot summers (July highs average about 98°F at Red Bluff Airport) and enough winter chill for almost any fruit tree. Frost usually ends in late February, but 1 year in 10 it frosts as late as the end of March, after peaches and almonds bloom.',
    station: { id: 'USW00024216', name: 'Red Bluff Municipal Airport', elevFt: 354, years: '1991–2025', where: 'in this zone' },
    frost: { last: '02-27', lastSafe: '03-29', first: '11-29', firstEarly: '11-11', frostFreeDays: 284, hardFreezeShare: 0.49, hardFreezeLate: '02-17', annMinF: 25.4 },
    heat: { julMaxF: 98.4, days100: 36.7 },
    precipIn: 23.1,
    soil: { s50: '03-08', s60: '04-20', s65: '05-01', s60Down: '10-29', s50Down: '11-22' },
    heat90: ['06-14', '09-15'],
    heat95: ['06-24', '09-06'],
    leafFall: '11-25',
    springLag: 5,
    fallLead: 5,
    cautions: [
      'Frost can strike as late as Mar 29 (1 year in 10), after peaches, apricots and almonds bloom.',
      'About half of winters bring a 28°F night after New Year’s, so have frost cloth ready for citrus.',
      'Around 37 days a year reach 100°F. Deep-water trees and shade young transplants.',
    ],
    ...modeled('valley-north'),
  },
  'valley-south': {
    id: 'valley-south',
    idx: 1,
    name: 'South Valley',
    places: 'Corning · Richfield · Kirkwood',
    tagline: 'Olive country: hot, dry summers and short-chill winters.',
    color: '#ff6b4a',
    elevation: '200–500 ft',
    hardiness: '9b',
    description:
      'The valley floor west of the river around Corning, home of the county’s olive groves along with prunes, walnuts and almonds. Summers are long and hot. Winters are mild, and in warm winters chill runs short: the mildest of the last 11 winters gave only about 500 chill hours, so low- to moderate-chill varieties crop most reliably. The nearest long-record weather station is Orland, 12 miles south.',
    station: { id: 'USC00046506', name: 'Orland', elevFt: 254, years: '1991–2024', where: '12 mi south' },
    frost: { last: '02-23', lastSafe: '04-08', first: '12-04', firstEarly: '11-16', frostFreeDays: 288, hardFreezeShare: 0.5, hardFreezeLate: '02-20', annMinF: 26.2 },
    heat: { julMaxF: 94.8, days100: 20.8 },
    precipIn: 21.0,
    soil: { s50: '03-02', s60: '04-15', s65: '04-26', s60Down: '11-01', s50Down: '11-27' },
    heat90: ['06-06', '09-16'],
    heat95: ['06-20', '09-08'],
    leafFall: '11-28',
    springLag: 0,
    fallLead: 0,
    cautions: [
      'Warm winters can leave fruit trees short on chill: the mildest of the last 11 gave about 500 hours (modeled). Varieties needing 600 hours or less crop most reliably.',
      'Frost has come as late as Apr 8 at Orland in 1 year in 10.',
      'Olive fruit fly is the main olive pest. Trap from June and protect fruit until harvest.',
    ],
    ...modeled('valley-south'),
  },
  'valley-east': {
    id: 'valley-east',
    idx: 2,
    name: 'East Valley',
    places: 'Los Molinos · Vina · Dairyville',
    tagline: 'Creek-fed orchard ground east of the river.',
    color: '#ff8fb1',
    elevation: '200–500 ft',
    hardiness: '9b',
    description:
      'The valley floor east of the Sacramento River, watered by Antelope, Mill and Deer creeks coming off Lassen: walnut, prune and almond country. Cold air settles on low ground here on still winter nights. The nearest long-record station with temperature data, Chico University Farm, reads colder than Red Bluff, so the frost dates here err on the cautious side.',
    station: { id: 'USC00041715', name: 'Chico University Farm', elevFt: 185, years: '1981–2017', where: '~20 mi southeast' },
    frost: { last: '03-22', lastSafe: '04-10', first: '11-16', firstEarly: '11-04', frostFreeDays: 241, hardFreezeShare: 0.86, hardFreezeLate: '02-25', annMinF: 20.8 },
    heat: { julMaxF: 94.2, days100: 19.2 },
    precipIn: 24.6,
    soil: { s50: '03-03', s60: '04-15', s65: '04-26', s60Down: '11-01', s50Down: '11-25' },
    heat90: ['06-07', '09-16'],
    heat95: ['06-21', '09-08'],
    leafFall: '11-25',
    springLag: 1,
    fallLead: 2,
    cautions: [
      'These frost dates come from Chico University Farm, a cold-air pocket, so they are deliberately conservative. Higher ground often frosts less.',
      'A 28°F hard freeze after New Year’s happens in most winters (86% at the station), so citrus needs protection.',
      'In walnut country, watch for walnut husk fly from July through August.',
    ],
    ...modeled('valley-east'),
  },
  'foothill-low': {
    id: 'foothill-low',
    idx: 3,
    name: 'Low Foothills',
    places: 'Rancho Tehama · Paskenta · Flournoy · Bend',
    tagline: 'Oak-grassland hills: frosty hollows, warm slopes.',
    color: '#9be15d',
    elevation: '500–1,500 ft',
    hardiness: '9a–9b',
    description:
      'Rolling blue-oak and grassland foothills on both sides of the valley. Soils are thinner and rockier in places. On calm nights cold air drains into hollows and creek flats, so spring frost there lasts longer than on the valley floor, while mid-slopes often sit in a warmer “thermal belt.” The comparable long-record station is Stony Gorge Reservoir (800 ft) in the west-side foothills of Glenn County.',
    station: { id: 'USC00048587', name: 'Stony Gorge Reservoir', elevFt: 800, years: '1991–2025', where: '~20 mi south, same foothill belt' },
    frost: { last: '04-11', lastSafe: '04-28', first: '11-10', firstEarly: '10-31', frostFreeDays: 216, hardFreezeShare: 0.94, hardFreezeLate: '03-31', annMinF: 21.2 },
    heat: { julMaxF: 96.7, days100: 27.8 },
    precipIn: 21.1,
    soil: { s50: '03-12', s60: '04-25', s65: '05-06', s60Down: '10-25', s50Down: '11-20' },
    heat90: ['06-07', '09-15'],
    heat95: ['06-21', '09-07'],
    leafFall: '11-20',
    springLag: 10,
    fallLead: 7,
    cautions: [
      'Cold air pools in hollows: at Stony Gorge (800 ft) the typical last frost is Apr 11, and Apr 28 in 1 year in 10.',
      'Soils are shallow and rocky in places. Check the soil card, and plant on berms where drainage is poor.',
      'Slopes run warmer than flats on frosty nights, so put frost-tender trees mid-slope.',
    ],
    ...modeled('foothill-low'),
  },
  'foothill-upper': {
    id: 'foothill-upper',
    idx: 4,
    name: 'Upper Foothills',
    places: 'Manton · Paynes Creek · Ponderosa Way',
    tagline: 'Apple and cherry country with real winters.',
    color: '#3dd6b5',
    elevation: '1,500–3,600 ft',
    hardiness: '9a (8b in cold spots)',
    description:
      'Pine-and-oak foothills climbing toward Lassen in the east and the Yolla Bollys in the west. The county’s best winter chill (about 1,265 hours in a typical winter) and far fewer 100°F days make this the place for apples, cherries, pears and grapes; Manton’s orchards and vineyards are here. Late spring frost is the main risk: at Volta Powerhouse near Manton, it still frosted after May 6 in 1 year in 10.',
    station: { id: 'USC00049390', name: 'Volta Powerhouse (near Manton)', elevFt: 2220, years: '1945–1973', where: 'near Manton' },
    frost: { last: '04-14', lastSafe: '05-06', first: '11-16', firstEarly: '10-22', frostFreeDays: 212, hardFreezeShare: 0.97, hardFreezeLate: '04-05', annMinF: 20.2 },
    heat: { julMaxF: 93.9, days100: 12.3 },
    precipIn: 32.5,
    soil: { s50: '04-02', s60: '05-04', s65: '05-24', s60Down: '10-21', s50Down: '11-15' },
    heat90: ['06-25', '09-06'],
    heat95: null,
    leafFall: '11-12',
    springLag: 30,
    fallLead: 12,
    cautions: [
      'Best chill in the county (about 1,265 hours median), so apples, cherries, pears and European plums thrive.',
      'Frost lasts until mid-April most years and into May 1 year in 10. Skip early bloomers like almonds and apricots.',
      'Only about 12 days a year reach 100°F, but winters bring snow some years.',
    ],
    ...modeled('foothill-upper'),
  },
  mountain: {
    id: 'mountain',
    idx: 5,
    name: 'Mountains',
    places: 'Mineral · Mill Creek · Lassen & Yolla Bolly high country',
    tagline: 'Snowy winters, a short, cool summer season.',
    color: '#7aa2ff',
    elevation: 'above 3,600 ft',
    hardiness: '7a–7b',
    description:
      'Conifer forest and mountain meadows above about 3,600 ft. Winters are snowy and the growing season is short and cool: Mineral (4,875 ft) averages about 74 frost-free days, and 1 year in 10 the first fall frost arrives by early July. Grow cool-season crops, garlic, potatoes and hardy berries, and give warm-season crops row covers or a hoop house. Sun-facing slopes can get several more frost-free weeks than meadow floors.',
    station: { id: 'USC00045679', name: 'Mineral', elevFt: 4875, years: '1950–2024', where: 'in this zone' },
    frost: { last: '06-18', lastSafe: '06-29', first: '08-30', firstEarly: '07-02', frostFreeDays: 74, hardFreezeShare: 1, hardFreezeLate: '06-08', annMinF: 2.6 },
    heat: { julMaxF: 81.3, days100: 0 },
    precipIn: 52.2,
    soil: { s50: '05-09', s60: '06-12', s65: '06-25', s60Down: '09-21', s50Down: '10-24' },
    heat90: null,
    heat95: null,
    leafFall: '10-25',
    springLag: 65,
    fallLead: 34,
    cautions: [
      'Only about 74 frost-free days at Mineral, and frost is possible in any month.',
      'Stick to cool-season crops, garlic, potatoes and berries. Use row covers and wall-o-waters for tomatoes.',
      'Winter lows average about 3°F (hardiness zone 7). Choose truly hardy perennials.',
    ],
    ...modeled('mountain'),
  },
};

export const ZONE_LIST: Zone[] = ZONE_IDS.map((id) => ZONES[id]);
