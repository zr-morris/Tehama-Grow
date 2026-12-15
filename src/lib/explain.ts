import type { Anchor, When } from '../data/plants';
import type { Zone } from '../data/zones';
import { fmtDoy } from './dates';
import { anchorsFor } from './engine';

export const ANCHOR_LABEL: Record<Anchor, string> = {
  leafFall: 'leaf fall',
  soil50: 'the soil warming to 50°F',
  soil60: 'the soil warming to 60°F',
  soil65: 'the soil warming to 65°F',
  soil50Down: 'the soil cooling below 50°F',
  soil60Down: 'the soil cooling below 60°F',
  lastFrost: 'the typical last frost',
  lastFrostSafe: 'the 1-in-10-year last frost',
  firstFrost: 'the typical first frost',
  firstFrostEarly: 'the 1-in-10-year first frost',
  warmTransplant: 'warm soil (60°F) after the last frost',
};

/** One plain sentence on how a task's dates were worked out for this zone. */
export function whyWhen(w: When, z: Zone): string {
  if (w.on === 'date') {
    if (w.shift === 'none') return 'Same timing across the county.';
    const lag = w.shift === 'bloom' ? z.springLag : w.shift === 'harvest' ? Math.round(z.springLag * 0.6) : -z.fallLead;
    if (lag === 0) return 'Standard timing for the Tehama valley floor.';
    return lag > 0
      ? `Valley-floor timing, moved ${lag} days later for this zone's later spring.`
      : `Valley-floor timing, moved ${-lag} days earlier for this zone's earlier fall.`;
  }
  const A = anchorsFor(z);
  const base = `${ANCHOR_LABEL[w.on]} (${fmtDoy(A[w.on])} here)`;
  if (w.from === 0) return `Starts at ${base}.`;
  return w.from > 0 ? `Starts ${w.from} days after ${base}.` : `Starts ${-w.from} days before ${base}.`;
}
