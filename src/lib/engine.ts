import { ELEV_GRID } from '../data/elev-grid';
import { PLANT_BY_ID, type Anchor, type Fit, type Plant, type Shift, type Task, type Variety, type When } from '../data/plants';
import { ZONE_GRID } from '../data/zone-grid';
import { ZONES, ZONE_IDS, type Zone } from '../data/zones';
import { MONTH_DAYS, MONTH_START, daysFrom, fmtMd, inWindow, mdToDoy, mod365 } from './dates';

export const TEHAMA_BBOX = { west: -123.07, south: 39.79, east: -121.34, north: 40.45 } as const;

// ───────────────────────── Where am I? ─────────────────────────

let cells: Int8Array | null = null;

function zoneCells(): Int8Array {
  if (cells) return cells;
  const { cols } = ZONE_GRID;
  const rows: readonly string[] = ZONE_GRID.rows;
  const out = new Int8Array(cols * rows.length).fill(-1);
  rows.forEach((row, r) => {
    let c = 0;
    for (const m of row.matchAll(/([.a-f])(\d+)/g)) {
      const n = Number(m[2]);
      if (m[1] !== '.') out.fill(m[1].charCodeAt(0) - 97, r * cols + c, r * cols + c + n);
      c += n;
    }
  });
  cells = out;
  return out;
}

export interface ZoneHit {
  zone: Zone;
  /** False when the point is just outside the county line and the nearest zone was used. */
  inCounty: boolean;
}

export function zoneAt(lat: number, lon: number): ZoneHit | null {
  const g = zoneCells();
  const { lon0, lat0, step, cols } = ZONE_GRID;
  const nRows = ZONE_GRID.rows.length;
  const c0 = Math.floor((lon - lon0) / step);
  const r0 = Math.floor((lat - lat0) / step);
  const at = (c: number, r: number) => (c < 0 || r < 0 || c >= cols || r >= nRows ? -1 : g[r * cols + c]);
  const z = at(c0, r0);
  if (z >= 0) return { zone: ZONES[ZONE_IDS[z]], inCounty: true };
  for (let rad = 1; rad <= 6; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
        const v = at(c0 + dc, r0 + dr);
        if (v >= 0) return { zone: ZONES[ZONE_IDS[v]], inCounty: false };
      }
    }
  }
  return null;
}

/** Terrain elevation (ft) from the bundled 0.015° grid. Used until the live 90 m value arrives. */
export function gridElevationFt(lat: number, lon: number): number | null {
  const { lon0, lat0, step, cols, rows } = ELEV_GRID;
  const data = ELEV_GRID.data as readonly (readonly number[])[];
  const x = (lon - lon0) / step - 0.5;
  const y = (lat - lat0) / step - 0.5;
  const i = Math.floor(x);
  const k = Math.floor(y);
  const fx = x - i;
  const fy = y - k;
  const at = (ii: number, kk: number) => (ii < 0 || kk < 0 || ii >= cols || kk >= rows ? -1 : (data[kk][ii] ?? -1));
  const pts: [number, number][] = [
    [at(i, k), (1 - fx) * (1 - fy)],
    [at(i + 1, k), fx * (1 - fy)],
    [at(i, k + 1), (1 - fx) * fy],
    [at(i + 1, k + 1), fx * fy],
  ];
  let sw = 0;
  let sv = 0;
  for (const [v, w] of pts) {
    if (v >= 0) {
      sw += w;
      sv += v * w;
    }
  }
  return sw > 0 ? (sv / sw) * 3.28084 : null;
}

// ───────────────────────── Calendar ─────────────────────────

export type Anchors = Record<Anchor, number>;

export function anchorsFor(z: Zone): Anchors {
  const soil60 = mdToDoy(z.soil.s60);
  const lastFrost = mdToDoy(z.frost.last);
  return {
    leafFall: mdToDoy(z.leafFall),
    soil50: mdToDoy(z.soil.s50),
    soil60,
    soil65: mdToDoy(z.soil.s65),
    soil50Down: mdToDoy(z.soil.s50Down),
    soil60Down: mdToDoy(z.soil.s60Down),
    lastFrost,
    lastFrostSafe: mdToDoy(z.frost.lastSafe),
    firstFrost: mdToDoy(z.frost.first),
    firstFrostEarly: mdToDoy(z.frost.firstEarly),
    warmTransplant: Math.max(soil60, lastFrost),
  };
}

function shiftFor(z: Zone, s: Shift): number {
  switch (s) {
    case 'bloom':
      return z.springLag;
    case 'harvest':
      return Math.round(z.springLag * 0.6);
    case 'frost':
      return -z.fallLead;
    default:
      return 0;
  }
}

/** A window that starts on day `start` (0–364) and runs `len` days, possibly wrapping into the next year. */
export interface Win {
  start: number;
  len: number;
}

export function resolveWhen(w: When, z: Zone, A: Anchors = anchorsFor(z)): Win | null {
  let s: number;
  let e: number;
  if (w.on === 'date') {
    s = mdToDoy(w.from);
    e = mdToDoy(w.to);
    if (e < s) e += 365;
    const k = shiftFor(z, w.shift);
    s += k;
    e += k;
  } else {
    const base = A[w.on];
    s = base + w.from;
    e = base + w.to;
    if (w.endOn) {
      let t = A[w.endOn] + w.to;
      while (t < s) t += 365;
      e = t;
    }
    if (w.until) {
      let u = A[w.until];
      while (u < base - 120) u += 365;
      if (u <= s) return null; // the season ends before this task could start
      e = Math.min(e, u);
    }
  }
  return { start: mod365(s), len: Math.max(0, Math.min(364, Math.round(e - s))) };
}

export interface CalItem {
  key: string;
  plant: Plant;
  task: Task;
  win: Win;
}

export function tasksFor(p: Plant, z: Zone, A: Anchors = anchorsFor(z)): CalItem[] {
  const out: CalItem[] = [];
  p.tasks.forEach((t, i) => {
    if (t.zones && !t.zones.includes(z.id)) return;
    if (t.minSeason && z.frost.frostFreeDays < t.minSeason) return;
    const win = resolveWhen(t.when, z, A);
    if (win) out.push({ key: `${p.id}:${i}`, plant: p, task: t, win });
  });
  return out;
}

export function buildCalendar(ids: readonly string[], z: Zone): CalItem[] {
  const A = anchorsFor(z);
  return ids
    .flatMap((id) => (PLANT_BY_ID[id] ? tasksFor(PLANT_BY_ID[id], z, A) : []))
    .sort((a, b) => a.win.start - b.win.start || a.plant.name.localeCompare(b.plant.name));
}

export const isActive = (it: CalItem, doy: number): boolean => inWindow(doy, it.win.start, it.win.len);

export interface Upcoming {
  it: CalItem;
  active: boolean;
  /** Days until it starts (0 if active). */
  inDays: number;
  /** Days left in the window. */
  left: number;
}

export function upcoming(items: CalItem[], today: number, horizon = 42): Upcoming[] {
  return items
    .map((it) => {
      const active = isActive(it, today);
      return {
        it,
        active,
        inDays: active ? 0 : daysFrom(today, it.win.start),
        left: daysFrom(today, it.win.start + it.win.len),
      };
    })
    .filter((u) => u.active || u.inDays <= horizon)
    .sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      return a.active ? a.left - b.left : a.inDays - b.inDays;
    });
}

export function overlapsMonth(win: Win, m: number): boolean {
  const ms = MONTH_START[m];
  const md = MONTH_DAYS[m] - 1;
  return inWindow(ms, win.start, win.len) || inWindow(win.start, ms, md);
}

export const startsInMonth = (win: Win, m: number): boolean => win.start >= MONTH_START[m] && win.start < MONTH_START[m] + MONTH_DAYS[m];

/** Splits a window into one or two [from, to] day ranges inside a single year. */
export function segments(win: Win): [number, number][] {
  const end = win.start + win.len;
  return end <= 364 ? [[win.start, end]] : [[win.start, 364], [0, end - 365]];
}

// ───────────────────────── Suitability ─────────────────────────

export type Rating = 0 | 1 | 2 | 3;

export const RATING_LABEL: Record<Rating, string> = {
  3: 'Excellent fit',
  2: 'Good fit',
  1: 'With extra care',
  0: 'Not recommended',
};

export interface Suitability {
  rating: Rating;
  reasons: string[];
  tips: string[];
}

const floor50 = (n: number) => Math.max(100, Math.floor(n / 50) * 50);
const LATE_FROST = mdToDoy('04-10');
const VERY_LATE_FROST = mdToDoy('05-01');
const BLOOM_SAFE = mdToDoy('04-15');

export function rate(p: Plant, z: Zone): Suitability {
  const reasons: string[] = [];
  const tips: string[] = [];
  let r: Rating = 3;
  const cap = (n: Rating, why: string) => {
    if (n < r) r = n;
    reasons.push(why);
  };

  if (p.chill) {
    const [lo, hi] = p.chill;
    const { median, min } = z.chill;
    if (median < lo) cap(0, `Needs at least ${lo} winter chill hours; winters here give about ${median}.`);
    else if (min < lo) cap(2, `Mild winters can leave it short of chill (as low as ${min} hours here).`);
    if (median >= lo && hi > min) {
      tips.push(
        `Winter chill here is about ${median.toLocaleString()} hours in a typical winter and as low as ${min} in a mild one. Varieties rated ${floor50(min)} hours or less crop every year${hi > median ? `; skip varieties rated above ${floor50(median)}` : ''}.`,
      );
    }
  }

  if (p.minTempF !== undefined) {
    const t = z.frost.annMinF;
    const m = p.minTempF;
    if (t < m - 5) cap(0, `The coldest night of a typical winter (${t}°F) is far below what it survives (about ${m}°F). Grow it in a container you can move indoors.`);
    else if (t < m) cap(1, `The coldest night of a typical winter (${t}°F) is below its damage point (about ${m}°F). Plan on frost cloth, or grow it in a container.`);
    else if (t < m + 3) cap(2, `Typical winter lows (about ${t}°F) come close to its limit (${m}°F). Cover it during cold snaps.`);
  }

  if (p.minGdd) {
    const g = z.gdd50;
    if (g < p.minGdd * 0.85) cap(0, `Summers here are too cool to ripen it (about ${g.toLocaleString()} degree-days; it needs about ${p.minGdd.toLocaleString()}).`);
    else if (g < p.minGdd) cap(1, `Summer heat is borderline (about ${g.toLocaleString()} degree-days; it needs ${p.minGdd.toLocaleString()}). Choose early varieties and your warmest spot.`);
  }

  if (p.minSeason) {
    const f = z.frost.frostFreeDays;
    if (f < p.minSeason * 0.85) cap(0, `The frost-free season (about ${f} days) is too short; it needs about ${p.minSeason}.`);
    else if (f < p.minSeason) cap(1, `The frost-free season (about ${f} days) is tight. Use fast varieties, row covers or wall-o-waters.`);
  }

  if (p.earlyBloom) {
    const last = mdToDoy(z.frost.last);
    const safe = mdToDoy(z.frost.lastSafe);
    if (last > VERY_LATE_FROST) cap(0, `It blooms in late winter, but frost here usually lasts until about ${fmtMd(z.frost.last)}.`);
    else if (last > LATE_FROST) cap(1, `It blooms early, and frost here usually lasts until ${fmtMd(z.frost.last)}. Plant on a slope above frost pockets.`);
    else if (safe > BLOOM_SAFE) cap(2, `It blooms early, and 1 year in 10 frost comes as late as ${fmtMd(z.frost.lastSafe)}. Prefer later-blooming varieties.`);
  }

  if (p.heatSensitive && z.days100Model >= 30) {
    cap(p.category === 'berry' ? 1 : 2, `Valley heat (July highs near ${Math.round(z.monthly[6].hi)}°F) stresses it. Give it afternoon shade and steady water.`);
  }

  if (p.coolSeason && z.days100Model >= 30) tips.push('Here it grows best from fall through spring. Summer heat makes it bolt or turn bitter.');
  if (p.coolSeason && z.id === 'mountain') tips.push('In the mountains it grows right through the summer.');

  const o = p.override?.[z.id];
  if (o) return { rating: o.score as Rating, reasons: [o.why], tips };
  if (reasons.length === 0) reasons.push(positiveReason(p, z));
  return { rating: r, reasons, tips };
}

function positiveReason(p: Plant, z: Zone): string {
  if (p.chill) return `Plenty of winter chill (about ${z.chill.median.toLocaleString()} hours) and a ${z.frost.frostFreeDays}-day frost-free season.`;
  if (p.minGdd) return `Long, hot summers (about ${z.gdd50.toLocaleString()} degree-days) suit it well.`;
  if (p.coolSeason) return 'Grows well here in the cool season.';
  if (p.minSeason) return `The ${z.frost.frostFreeDays}-day frost-free season gives it plenty of time.`;
  return 'Well suited to this zone.';
}

export function fitOf(z: Zone): Fit {
  if (z.id.startsWith('valley')) return 'valley';
  return z.id === 'mountain' ? 'mountain' : 'foothill';
}

export interface VarietyPick {
  v: Variety;
  ok: boolean;
  flag?: string;
}

export function varietiesFor(p: Plant, z: Zone): VarietyPick[] {
  const fit = fitOf(z);
  return p.varieties
    .map((v): VarietyPick => {
      const fitOk = !v.fit || v.fit.includes(fit);
      let ok = fitOk;
      let flag: string | undefined;
      if (v.chill) {
        if (v.chill > z.chill.median + 50) {
          ok = false;
          flag = `Needs about ${v.chill} chill hours; a typical winter here gives ${z.chill.median}.`;
        } else if (v.chill > z.chill.min) {
          flag = `May crop lightly after a mild winter (needs about ${v.chill} chill hours).`;
        }
      }
      if (!fitOk && !flag) flag = `Better suited to ${v.fit!.map((f) => (f === 'valley' ? 'valley' : f === 'foothill' ? 'foothill' : 'mountain')).join(' or ')} zones.`;
      return { v, ok, flag };
    })
    .sort((a, b) => Number(b.ok) - Number(a.ok));
}

// ───────────────────────── Water ─────────────────────────

/**
 * Estimated irrigation for one tree, gallons per week, by month (FAO-56 crop-coefficient method):
 * (ET0 × Kc − 75% of rain) × canopy area × 0.623 gal per sq ft-inch ÷ 90% drip efficiency.
 */
export function waterNeeds(p: Plant, z: Zone, canopyFt: number): number[] | null {
  const kc = p.kc;
  if (!kc) return null;
  const area = Math.PI * (canopyFt / 2) ** 2;
  return z.monthly.map((mo, i) => {
    const netIn = Math.max(0, mo.et0 * kc[i] - 0.75 * mo.precip);
    const weekly = (netIn / MONTH_DAYS[i]) * 7;
    return Math.round((weekly * area * 0.623) / 0.9);
  });
}
