import type { Soil } from './live';

export function phLabel(ph: number): string {
  if (ph < 5.6) return 'acidic';
  if (ph < 6.6) return 'slightly acidic';
  if (ph < 7.4) return 'neutral';
  if (ph < 7.9) return 'slightly alkaline';
  return 'alkaline';
}

/** Plain-language planting advice from the mapped soil. */
export function soilNotes(s: Soil): string[] {
  const notes: string[] = [];
  const dr = s.drainage?.toLowerCase() ?? '';
  if (dr.includes('poorly')) notes.push('Water drains slowly here. Plant trees on mounds or berms 12–18 in high to prevent root rot.');
  else if (dr.includes('excessively')) notes.push('Drains fast and dries out quickly. Water more often, and mulch deeply.');
  if (s.restrictionCm !== null && s.restrictionCm < 100)
    notes.push(`A ${(s.restrictionKind ?? 'restrictive layer').toLowerCase()} about ${Math.round(s.restrictionCm / 2.54)} in down limits roots. Plant on mounds and choose smaller rootstocks.`);
  if (s.ph !== null && s.ph >= 7.9) notes.push('Alkaline soil. Watch citrus, blueberries and some fruit trees for yellow leaves with green veins (iron deficiency).');
  if (s.ph !== null && s.ph < 5.6) notes.push('Acidic soil. Blueberries love it; most other crops do better with some lime.');
  if (notes.length === 0) notes.push('No major soil limits are mapped here. Still dig a test hole: fill it with water, and if it hasn’t drained in a day, plant on mounds.');
  return notes;
}
