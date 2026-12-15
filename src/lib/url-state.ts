import { PLANT_BY_ID, RENAMED } from '../data/plants';

export interface Loc {
  lat: number;
  lon: number;
  label: string;
  zip?: string;
}

export interface AppState {
  loc: Loc | null;
  plants: string[];
  /** Tree canopy width in feet, for the watering tables. */
  canopy: number;
}

export const DEFAULT_PLANTS = ['basics', 'peach', 'apple', 'tomato', 'lettuce', 'garlic'];

/**
 * State lives only in the URL fragment (#...). Browsers never send the fragment to a server,
 * so a plan can be bookmarked or shared without anything being stored or logged.
 */
export function readHash(): AppState {
  if (typeof location === 'undefined') return { loc: null, plants: DEFAULT_PLANTS, canopy: 12 };
  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const at = h.get('at')?.split(',').map(Number);
  const loc =
    at && at.length === 2 && at.every(Number.isFinite)
      ? { lat: at[0], lon: at[1], label: h.get('name') || 'Dropped pin', zip: h.get('zip') || undefined }
      : null;
  const grow = h.get('grow');
  // Older links used combined crops ("greens", "roots"...); expand them to the crops that replaced them.
  const plants =
    grow !== null ? [...new Set(grow.split(',').flatMap((id) => RENAMED[id] ?? [id]))].filter((id) => id in PLANT_BY_ID) : DEFAULT_PLANTS;
  const c = Number(h.get('canopy'));
  return { loc, plants, canopy: c >= 4 && c <= 30 ? c : 12 };
}

export function writeHash(s: AppState): void {
  const h = new URLSearchParams();
  if (s.loc) {
    h.set('at', `${s.loc.lat.toFixed(5)},${s.loc.lon.toFixed(5)}`);
    h.set('name', s.loc.label);
    if (s.loc.zip) h.set('zip', s.loc.zip);
  }
  h.set('grow', s.plants.join(','));
  if (s.canopy !== 12) h.set('canopy', String(s.canopy));
  history.replaceState(null, '', `${location.pathname}${location.search}#${h.toString()}`);
}
