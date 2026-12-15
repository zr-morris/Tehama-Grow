/** Day-of-year helpers on a fixed 365-day (non-leap) calendar. Day 0 = Jan 1. */
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
export const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;
export const MONTH_START = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334] as const;
export const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

const BASE = Date.UTC(2001, 0, 1);
const DAY = 86_400_000;

export const mod365 = (n: number): number => ((Math.round(n) % 365) + 365) % 365;

/** 'MM-DD' to day of year (0–364). */
export function mdToDoy(md: string): number {
  const [m, d] = md.split('-').map(Number);
  return Math.round((Date.UTC(2001, m - 1, d) - BASE) / DAY);
}

export function doyToMonthDay(doy: number): { m: number; d: number } {
  const dt = new Date(BASE + mod365(doy) * DAY);
  return { m: dt.getUTCMonth(), d: dt.getUTCDate() };
}

export function fmtDoy(doy: number, long = false): string {
  const { m, d } = doyToMonthDay(doy);
  return `${(long ? MONTHS_LONG : MONTHS)[m]} ${d}`;
}

export const fmtMd = (md: string, long = false): string => fmtDoy(mdToDoy(md), long);

/** Today's day of year in the visitor's local time (Feb 29 counts as Mar 1). */
export function todayDoy(now = new Date()): number {
  return Math.min(364, Math.round((Date.UTC(2001, now.getMonth(), now.getDate()) - BASE) / DAY));
}

export const monthOf = (doy: number): number => doyToMonthDay(doy).m;

/** True if `doy` falls inside the window that starts at `start` and runs `len` days (wrapping the year). */
export const inWindow = (doy: number, start: number, len: number): boolean => mod365(doy - start) <= len;

/** Days from a forward to b, wrapping the year. */
export const daysFrom = (a: number, b: number): number => mod365(b - a);

export function fmtRange(start: number, len: number): string {
  if (len >= 358) return 'Year-round';
  if (len === 0) return fmtDoy(start);
  const s = doyToMonthDay(start);
  const e = doyToMonthDay(start + len);
  if (s.m === e.m && len < 31) return `${MONTHS[s.m]} ${s.d}–${e.d}`;
  return `${fmtDoy(start)} – ${fmtDoy(start + len)}`;
}

export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
