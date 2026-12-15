import type { ZoneId } from './zones';

export interface Place {
  name: string;
  lat: number;
  lon: number;
  zip?: string;
  /** USDA Plant Hardiness Zone (2023) for the ZIP code. */
  hardiness?: string;
  aliases?: string[];
}

/** Town centers (OpenStreetMap / Nominatim) and ZIP hardiness zones (USDA 2023 PHZM by ZIP). */
export const PLACES: Place[] = [
  { name: 'Corning', lat: 39.92766, lon: -122.17916, zip: '96021', hardiness: '9b', aliases: ['richfield', 'kirkwood'] },
  { name: 'Red Bluff', lat: 40.17849, lon: -122.23583, zip: '96080', hardiness: '9b', aliases: ['bend', 'antelope'] },
  { name: 'Gerber', lat: 40.05627, lon: -122.15027, zip: '96035', hardiness: '9a', aliases: ['las flores'] },
  { name: 'Los Molinos', lat: 40.02127, lon: -122.10027, zip: '96055', hardiness: '9b' },
  { name: 'Vina', lat: 39.93294, lon: -122.05387, zip: '96092', hardiness: '9b' },
  { name: 'Tehama', lat: 40.0271, lon: -122.12332, zip: '96090', hardiness: '9a' },
  { name: 'Proberta', lat: 40.08155, lon: -122.17055, zip: '96078', hardiness: '9a' },
  { name: 'Dairyville', lat: 40.12988, lon: -122.1211, aliases: ['dairyville'] },
  { name: 'Rancho Tehama', lat: 40.01569, lon: -122.40072, aliases: ['rancho tehama reserve'] },
  { name: 'Flournoy', lat: 39.92043, lon: -122.43611, zip: '96029', hardiness: '9b' },
  { name: 'Paskenta', lat: 39.8846, lon: -122.54583, zip: '96074', hardiness: '9b' },
  { name: 'Manton', lat: 40.43516, lon: -121.86999, zip: '96059', hardiness: '9a' },
  { name: 'Paynes Creek', lat: 40.33543, lon: -121.91499, zip: '96075', hardiness: '9b' },
  { name: 'Mineral', lat: 40.34766, lon: -121.59498, zip: '96063', hardiness: '7b' },
  { name: 'Mill Creek', lat: 40.32627, lon: -121.52276, zip: '96061', hardiness: '7a' },
];

export const ZONE_EXAMPLE: Record<ZoneId, string> = {
  'valley-north': 'Red Bluff',
  'valley-south': 'Corning',
  'valley-east': 'Los Molinos',
  'foothill-low': 'Rancho Tehama',
  'foothill-upper': 'Manton',
  mountain: 'Mineral',
};

export const placeByName = (name: string): Place | undefined => PLACES.find((p) => p.name === name);

export function searchPlaces(q: string): Place[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return PLACES.filter(
    (p) =>
      p.name.toLowerCase().startsWith(s) ||
      p.name.toLowerCase().includes(` ${s}`) ||
      (p.zip && p.zip.startsWith(s)) ||
      p.aliases?.some((a) => a.startsWith(s)),
  );
}

/** Nearest listed town, for labeling dropped pins. */
export function nearestPlace(lat: number, lon: number): { place: Place; miles: number } {
  let best = PLACES[0];
  let bd = Infinity;
  for (const p of PLACES) {
    const dy = (p.lat - lat) * 69;
    const dx = (p.lon - lon) * 69 * Math.cos((lat * Math.PI) / 180);
    const d = Math.hypot(dx, dy);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return { place: best, miles: bd };
}
