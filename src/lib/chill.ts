/**
 * Chill Portions by the Dynamic Model (Fishman, Erez & Couvillon 1987; Erez et al. 1990),
 * the chill model preferred by UC Davis fruit and nut researchers for California.
 * Input: consecutive hourly temperatures in °C. Same implementation as scripts/clim.py.
 */
export function chillPortions(tempsC: readonly number[]): number {
  const E0 = 4153.5;
  const E1 = 12888.8;
  const A0 = 139500.0;
  const A1 = 2.567e18;
  const slp = 1.6;
  const Tf = 277.0;
  const aa = A0 / A1;
  const ee = E1 - E0;
  let x = 0;
  let total = 0;
  let prevXi = 0;
  for (const T of tempsC) {
    const TK = T + 273.0;
    const ft = (slp * Tf * (TK - Tf)) / TK;
    const sr = Math.exp(Math.min(ft, 700));
    const xi = sr / (1 + sr);
    const xs = aa * Math.exp(ee / TK);
    const ak1 = A1 * Math.exp(-E1 / TK);
    const S = x >= 1 ? x * (1 - prevXi) : x;
    x = xs - (xs - S) * Math.exp(-ak1);
    if (x >= 1) total += x * xi;
    prevXi = xi;
  }
  return total;
}

/** "Chill hours" as used throughout this app: hours between 32 and 45 °F. */
export const chillHours = (tempsF: readonly number[]): number => tempsF.filter((t) => t >= 32 && t <= 45).length;
