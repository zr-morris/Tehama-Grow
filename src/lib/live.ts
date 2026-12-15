import { useQuery } from '@tanstack/react-query';
import { TEHAMA_BBOX } from './engine';
import { chillHours, chillPortions } from './chill';
import { isoDate } from './dates';

/**
 * Every request below goes straight from the visitor's browser to a free public API
 * that allows cross-origin requests. There is no backend, no API key and nothing to store.
 */
const TZ = 'America%2FLos_Angeles';
const r4 = (n: number) => n.toFixed(4);

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
  return (await res.json()) as T;
}

// ───────── Forecast (Open-Meteo) ─────────

export interface DayForecast {
  date: string;
  hi: number;
  lo: number;
  precip: number;
  pop: number | null;
  et0: number;
  wind: number;
  code: number;
}

export interface Forecast {
  now: { temp: number; rh: number; wind: number; code: number; isDay: boolean; time: string };
  soilF: number | null;
  days: DayForecast[];
  elevationM: number | null;
}

interface OMForecast {
  elevation?: number;
  current: { time: string; temperature_2m: number; relative_humidity_2m: number; wind_speed_10m: number; weather_code: number; is_day: number };
  hourly?: { soil_temperature_6cm?: (number | null)[] };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: (number | null)[];
    et0_fao_evapotranspiration: number[];
    wind_speed_10m_max: number[];
    weather_code: number[];
  };
}

export async function fetchForecast(lat: number, lon: number, signal?: AbortSignal): Promise<Forecast> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${r4(lat)}&longitude=${r4(lon)}` +
    '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day' +
    '&hourly=soil_temperature_6cm&forecast_hours=1' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,wind_speed_10m_max,weather_code' +
    `&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=${TZ}&forecast_days=10`;
  const j = await getJson<OMForecast>(url, { signal });
  const d = j.daily;
  return {
    now: {
      temp: j.current.temperature_2m,
      rh: j.current.relative_humidity_2m,
      wind: j.current.wind_speed_10m,
      code: j.current.weather_code,
      isDay: j.current.is_day === 1,
      time: j.current.time,
    },
    soilF: j.hourly?.soil_temperature_6cm?.[0] ?? null,
    days: d.time.map((date, i) => ({
      date,
      hi: d.temperature_2m_max[i],
      lo: d.temperature_2m_min[i],
      precip: d.precipitation_sum[i] ?? 0,
      pop: d.precipitation_probability_max[i] ?? null,
      et0: d.et0_fao_evapotranspiration[i] ?? 0,
      wind: d.wind_speed_10m_max[i] ?? 0,
      code: d.weather_code[i],
    })),
    elevationM: typeof j.elevation === 'number' ? j.elevation : null,
  };
}

// ───────── Chill accumulated this winter (Open-Meteo historical forecast) ─────────

export interface ChillSoFar {
  hours: number;
  portions: number;
  from: string;
  to: string;
  complete: boolean;
  season: string;
}

export async function fetchChill(lat: number, lon: number, signal?: AbortSignal, now = new Date()): Promise<ChillSoFar> {
  const y = now.getFullYear();
  const m = now.getMonth();
  const sy = m >= 10 ? y : y - 1;
  const complete = m >= 2 && m <= 9;
  const from = `${sy}-11-01`;
  const to = complete ? isoDate(new Date(sy + 1, 2, 0)) : isoDate(now);
  const url =
    `https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=${r4(lat)}&longitude=${r4(lon)}` +
    `&start_date=${from}&end_date=${to}&hourly=temperature_2m&temperature_unit=fahrenheit&timezone=${TZ}`;
  const j = await getJson<{ hourly: { time: string[]; temperature_2m: (number | null)[] } }>(url, { signal });
  const p = (n: number) => String(n).padStart(2, '0');
  const nowKey = `${isoDate(now)}T${p(now.getHours())}:00`;
  const temps: number[] = [];
  j.hourly.time.forEach((t, i) => {
    const v = j.hourly.temperature_2m[i];
    if (v !== null && (complete || t <= nowKey)) temps.push(v);
  });
  return {
    hours: chillHours(temps),
    portions: chillPortions(temps.map((f) => ((f - 32) * 5) / 9)),
    from,
    to,
    complete,
    season: `${sy}–${String(sy + 1).slice(2)}`,
  };
}

// ───────── Alerts (National Weather Service) ─────────

export interface WxAlert {
  id: string;
  event: string;
  headline: string;
  severity: string;
  ends: string | null;
  description: string;
  instruction: string | null;
}

export async function fetchAlerts(lat: number, lon: number, signal?: AbortSignal): Promise<WxAlert[]> {
  const j = await getJson<{
    features: {
      id: string;
      properties: {
        event: string;
        headline: string | null;
        severity: string;
        ends: string | null;
        expires: string | null;
        description: string;
        instruction: string | null;
      };
    }[];
  }>(`https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`, {
    signal,
    headers: { Accept: 'application/geo+json' },
  });
  return j.features.map((f) => ({
    id: f.id,
    event: f.properties.event,
    headline: f.properties.headline ?? f.properties.event,
    severity: f.properties.severity,
    ends: f.properties.ends ?? f.properties.expires,
    description: f.properties.description,
    instruction: f.properties.instruction,
  }));
}

// ───────── Soil (USDA NRCS Soil Data Access / SSURGO) ─────────

export interface Soil {
  mukey: string;
  mapUnit: string;
  farmland: string | null;
  drainage: string | null;
  /** Available water storage 0–150 cm, cm of water. */
  awsCm: number | null;
  hydGroup: string | null;
  component: string;
  componentPct: number | null;
  taxOrder: string | null;
  taxSubgroup: string | null;
  ph: number | null;
  organicMatter: number | null;
  texture: string | null;
  restrictionCm: number | null;
  restrictionKind: string | null;
}

export async function fetchSoil(lat: number, lon: number, signal?: AbortSignal): Promise<Soil | null> {
  const pt = `point(${r4(lon)} ${r4(lat)})`;
  const query = `SELECT TOP 1 mu.mukey, mu.muname, mu.farmlndcl, ma.drclassdcd, ma.aws0150wta, ma.hydgrpdcd, c.compname, c.comppct_r, c.taxorder, c.taxsubgrp,
 (SELECT TOP 1 ch.ph1to1h2o_r FROM chorizon ch WHERE ch.cokey=c.cokey ORDER BY ch.hzdept_r) AS ph,
 (SELECT TOP 1 ch.om_r FROM chorizon ch WHERE ch.cokey=c.cokey ORDER BY ch.hzdept_r) AS om,
 (SELECT TOP 1 tg.texdesc FROM chorizon ch INNER JOIN chtexturegrp tg ON tg.chkey=ch.chkey AND tg.rvindicator='Yes' WHERE ch.cokey=c.cokey ORDER BY ch.hzdept_r) AS texture,
 (SELECT MIN(cr.resdept_r) FROM corestrictions cr WHERE cr.cokey=c.cokey) AS restrict_cm,
 (SELECT TOP 1 cr.reskind FROM corestrictions cr WHERE cr.cokey=c.cokey ORDER BY cr.resdept_r) AS restrict_kind
 FROM SDA_Get_Mukey_from_intersection_with_WktWgs84('${pt}') k
 INNER JOIN mapunit mu ON mu.mukey=k.mukey INNER JOIN muaggatt ma ON ma.mukey=mu.mukey
 INNER JOIN component c ON c.mukey=mu.mukey AND c.majcompflag='Yes' ORDER BY c.comppct_r DESC`;
  const res = await fetch('https://SDMDataAccess.sc.egov.usda.gov/Tabular/post.rest', {
    method: 'POST',
    // Form encoding keeps this a "simple" CORS request (no preflight).
    body: new URLSearchParams({ format: 'JSON+COLUMNNAME', query }),
    signal,
  });
  if (!res.ok) throw new Error(`Soil Data Access answered ${res.status}`);
  const text = await res.text();
  if (!text.trim()) return null;
  const j = JSON.parse(text) as { Table?: (string | null)[][] };
  if (!j.Table || j.Table.length < 2) return null;
  const [head, row] = j.Table;
  const g = (k: string) => row[head.indexOf(k)] ?? null;
  const n = (k: string) => {
    const v = g(k);
    return v === null || v === '' ? null : Number(v);
  };
  return {
    mukey: g('mukey') ?? '',
    mapUnit: g('muname') ?? 'Unnamed map unit',
    farmland: g('farmlndcl'),
    drainage: g('drclassdcd'),
    awsCm: n('aws0150wta'),
    hydGroup: g('hydgrpdcd'),
    component: g('compname') ?? '',
    componentPct: n('comppct_r'),
    taxOrder: g('taxorder'),
    taxSubgroup: g('taxsubgrp'),
    ph: n('ph'),
    organicMatter: n('om'),
    texture: g('texture'),
    restrictionCm: n('restrict_cm'),
    restrictionKind: g('restrict_kind'),
  };
}

// ───────── Address search (Photon by komoot, OpenStreetMap data) ─────────

export interface GeoResult {
  label: string;
  sub: string;
  lat: number;
  lon: number;
}

export async function geocode(q: string, signal?: AbortSignal): Promise<GeoResult[]> {
  const b = TEHAMA_BBOX;
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&lang=en&bbox=${b.west},${b.south},${b.east},${b.north}`;
  const j = await getJson<{
    features: {
      geometry: { coordinates: [number, number] };
      properties: { name?: string; housenumber?: string; street?: string; city?: string; district?: string; county?: string; postcode?: string };
    }[];
  }>(url, { signal });
  return j.features
    .map((f) => {
      const p = f.properties;
      const [lon, lat] = f.geometry.coordinates;
      const street = [p.housenumber, p.street].filter(Boolean).join(' ');
      return {
        label: p.name && !street ? p.name : street || p.name || 'Unnamed place',
        sub: [p.name && street ? p.name : '', p.city ?? p.district, p.postcode].filter(Boolean).join(' · '),
        lat,
        lon,
      };
    })
    .filter((r) => r.lat >= b.south && r.lat <= b.north && r.lon >= b.west && r.lon <= b.east);
}

// ───────── Hooks (in-memory cache only; nothing persisted) ─────────

const key = (lat: number, lon: number) => [Number(lat.toFixed(3)), Number(lon.toFixed(3))] as const;

export const useForecast = (lat: number, lon: number) =>
  useQuery({ queryKey: ['forecast', ...key(lat, lon)], queryFn: ({ signal }) => fetchForecast(lat, lon, signal), staleTime: 15 * 60_000 });

export const useChill = (lat: number, lon: number) =>
  useQuery({ queryKey: ['chill', ...key(lat, lon)], queryFn: ({ signal }) => fetchChill(lat, lon, signal), staleTime: 6 * 3600_000 });

export const useAlerts = (lat: number, lon: number) =>
  useQuery({ queryKey: ['alerts', ...key(lat, lon)], queryFn: ({ signal }) => fetchAlerts(lat, lon, signal), staleTime: 5 * 60_000 });

export const useSoil = (lat: number, lon: number) =>
  useQuery({ queryKey: ['soil', ...key(lat, lon)], queryFn: ({ signal }) => fetchSoil(lat, lon, signal), staleTime: Infinity, retry: 1 });
