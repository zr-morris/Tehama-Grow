import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Moon, Sun, type LucideIcon } from 'lucide-react';

/** WMO weather interpretation codes, as returned by Open-Meteo. */
export function wxInfo(code: number, isDay = true): { label: string; Icon: LucideIcon } {
  if (code === 0) return { label: isDay ? 'Clear' : 'Clear night', Icon: isDay ? Sun : Moon };
  if (code <= 2) return { label: 'Partly cloudy', Icon: CloudSun };
  if (code === 3) return { label: 'Overcast', Icon: Cloud };
  if (code === 45 || code === 48) return { label: 'Fog', Icon: CloudFog };
  if (code >= 51 && code <= 57) return { label: 'Drizzle', Icon: CloudDrizzle };
  if (code >= 61 && code <= 67) return { label: 'Rain', Icon: CloudRain };
  if (code >= 80 && code <= 82) return { label: 'Showers', Icon: CloudRain };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: 'Snow', Icon: CloudSnow };
  if (code >= 95) return { label: 'Thunderstorms', Icon: CloudLightning };
  return { label: 'Cloudy', Icon: Cloud };
}

export const dayShort = (iso: string): string => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' });

export function dayLabel(iso: string, i: number): string {
  if (i === 0) return 'today';
  if (i === 1) return 'tomorrow';
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
}
