/** Shared building blocks for the PDFs: fonts, text cleanup, vector icons, the logo and the zone map. */
import { Circle, Defs, Ellipse, Font, Line, LinearGradient, Path, Polygon, Polyline, Rect, Stop, Svg, Text, View } from '@react-pdf/renderer';
import g400 from '@fontsource/geist/files/geist-latin-400-normal.woff?url';
import g500 from '@fontsource/geist/files/geist-latin-500-normal.woff?url';
import g600 from '@fontsource/geist/files/geist-latin-600-normal.woff?url';
import g700 from '@fontsource/geist/files/geist-latin-700-normal.woff?url';
import m400 from '@fontsource/geist-mono/files/geist-mono-latin-400-normal.woff?url';
import m500 from '@fontsource/geist-mono/files/geist-mono-latin-500-normal.woff?url';
import s400 from '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff?url';
import s400i from '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff?url';
import type { LucideIcon } from 'lucide-react';
import { PLACES } from '../data/places';
import { ZONE_GRID } from '../data/zone-grid';
import { ZONES, ZONE_IDS, type ZoneId } from '../data/zones';

let fontsReady = false;
/** Registers the fonts once. Works on the page and inside a Web Worker. */
export function registerFonts() {
  if (fontsReady) return;
  fontsReady = true;
  const base = typeof document !== 'undefined' ? document.baseURI : self.location.href;
  const abs = (u: string) => new URL(u, base).href;
  Font.register({
    family: 'Geist',
    fonts: [
      { src: abs(g400), fontWeight: 400 },
      { src: abs(g500), fontWeight: 500 },
      { src: abs(g600), fontWeight: 600 },
      { src: abs(g700), fontWeight: 700 },
    ],
  });
  Font.register({
    family: 'GeistMono',
    fonts: [
      { src: abs(m400), fontWeight: 400 },
      { src: abs(m500), fontWeight: 500 },
    ],
  });
  Font.register({
    family: 'Serif',
    fonts: [
      { src: abs(s400), fontWeight: 400 },
      { src: abs(s400i), fontWeight: 400, fontStyle: 'italic' },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
}

/** Characters the bundled Geist, Geist Mono and Instrument Serif fonts can print, beyond Latin-1. */
const PDF_EXTRA = new Set([0x131, 0x152, 0x153, 0x2bc, 0x2c6, 0x2da, 0x2dc, 0x2013, 0x2014, 0x2018, 0x2019, 0x201a, 0x201c, 0x201d, 0x201e, 0x2022, 0x2026, 0x2032, 0x2033, 0x2039, 0x203a, 0x2044, 0x20ac, 0x2122, 0x2212]);

/** Fold anything the fonts lack (Ō, Ž, ă, →, ⅛) so nothing prints as a blank box. */
export const pt = (t: string): string =>
  t
    .replace(/\s*→\s*/g, ' to ')
    .replace(/⅛/g, '1/8')
    .replace(/≥\s*/g, 'at least ')
    .replace(/[\u2009\u202f]/g, ' ')
    .replace(/\u200b/g, '')
    .replace(/[^\u0000-\u00ff]/g, (ch) => (PDF_EXTRA.has(ch.codePointAt(0)!) ? ch : ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\u0000-\u00ff]/g, '')));

// ───────────────────────── icons ─────────────────────────

type IconNode = [string, Record<string, string | number>][];

/** The drawing instructions inside a Lucide icon component. */
export function iconNode(I: LucideIcon): IconNode {
  try {
    const el = (I as unknown as { render: (p: object, r: null) => { props: { icon?: { node?: IconNode }; iconNode?: IconNode } } }).render({}, null);
    return el.props.icon?.node ?? el.props.iconNode ?? [];
  } catch {
    return [];
  }
}

/** A Lucide icon drawn as PDF vector paths. */
export function PdfIcon({ icon, size = 14, color = '#14171c', width = 2 }: { icon: LucideIcon; size?: number; color?: string; width?: number }) {
  const n = (v: string | number | undefined) => Number(v ?? 0);
  const st = { stroke: color, strokeWidth: width, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size}>
      {iconNode(icon).map(([tag, a], i) => {
        switch (tag) {
          case 'path':
            return <Path key={i} d={String(a.d)} {...st} />;
          case 'circle':
            return <Circle key={i} cx={n(a.cx)} cy={n(a.cy)} r={n(a.r)} {...st} />;
          case 'ellipse':
            return <Ellipse key={i} cx={n(a.cx)} cy={n(a.cy)} rx={n(a.rx)} ry={n(a.ry)} {...st} />;
          case 'rect':
            return <Rect key={i} x={n(a.x)} y={n(a.y)} width={n(a.width)} height={n(a.height)} rx={n(a.rx)} ry={n(a.ry ?? a.rx)} {...st} />;
          case 'line':
            return <Line key={i} x1={n(a.x1)} y1={n(a.y1)} x2={n(a.x2)} y2={n(a.y2)} {...st} />;
          case 'polyline':
            return <Polyline key={i} points={String(a.points)} {...st} />;
          case 'polygon':
            return <Polygon key={i} points={String(a.points)} {...st} />;
          default:
            return null;
        }
      })}
    </Svg>
  );
}

/** The Tehama Grow mark, as on the site. */
export function PdfLogo({ size = 22 }: { size?: number }) {
  return (
    <Svg viewBox="0 0 32 32" width={size} height={size}>
      <Defs>
        <LinearGradient id="lgA" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#e4ff9a" />
          <Stop offset="1" stopColor="#3dd6b5" />
        </LinearGradient>
      </Defs>
      <Rect x={1} y={1} width={30} height={30} rx={9} ry={9} fill="#0d1210" stroke="#7f9d45" strokeWidth={1} />
      <Path d="M5 23.5c3.2-4.6 6-6.9 8.6-6.9 2.9 0 4 2.6 6.6 2.6 2 0 4-1.3 6.8-4.4" fill="none" stroke="#b9ec7a" strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M16 15.5V9.2m0 0c0-2.6 2-4.4 5-4.4 0 2.7-2 4.4-5 4.4Zm0 1.9c0-2-1.6-3.4-4-3.4 0 2.1 1.6 3.4 4 3.4Z" fill="url(#lgA)" />
    </Svg>
  );
}

// ───────────────────────── zone map ─────────────────────────

interface Run {
  c: number;
  r: number;
  n: number;
  z: number;
}
let MAP: { runs: Run[]; minC: number; maxC: number; minR: number; maxR: number } | null = null;

function mapData() {
  if (MAP) return MAP;
  const runs: Run[] = [];
  let minC = Infinity;
  let maxC = -Infinity;
  let minR = Infinity;
  let maxR = -Infinity;
  const rows: readonly string[] = ZONE_GRID.rows;
  rows.forEach((row, r) => {
    let c = 0;
    for (const m of row.matchAll(/([.a-f])(\d+)/g)) {
      const n = Number(m[2]);
      if (m[1] !== '.') {
        runs.push({ c, r, n, z: m[1].charCodeAt(0) - 97 });
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c + n);
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
      }
      c += n;
    }
  });
  MAP = { runs, minC, maxC, minR, maxR };
  return MAP;
}

/** East-west squash for degrees of longitude at Tehama County's latitude. */
const KX = Math.cos((40.1 * Math.PI) / 180);

/** Towns labeled on the map, and which side of the dot the label sits on. */
const MAP_TOWNS: [string, 'l' | 'r'][] = [
  ['Red Bluff', 'l'],
  ['Corning', 'l'],
  ['Gerber', 'r'],
  ['Los Molinos', 'r'],
  ['Vina', 'r'],
  ['Rancho Tehama', 'l'],
  ['Paskenta', 'r'],
  ['Manton', 'r'],
  ['Paynes Creek', 'l'],
  ['Mineral', 'l'],
  ['Mill Creek', 'r'],
];

/**
 * The six growing zones drawn as vectors from the same grid the site uses.
 * `highlight` greys out every other zone; `pin` marks the reader's spot.
 */
export function ZoneMap({
  width,
  dark = false,
  highlight,
  pin,
  towns = true,
}: {
  width: number;
  dark?: boolean;
  highlight?: ZoneId;
  pin?: { lat: number; lon: number; label: string } | null;
  towns?: boolean;
}) {
  const m = mapData();
  const vbW = (m.maxC - m.minC) * KX;
  const vbH = m.maxR - m.minR + 1;
  const k = width / vbW;
  const height = vbH * k;
  const toXY = (lat: number, lon: number) => ({
    x: ((lon - ZONE_GRID.lon0) / ZONE_GRID.step - m.minC) * KX * k,
    y: (m.maxR + 1 - (lat - ZONE_GRID.lat0) / ZONE_GRID.step) * k,
  });
  const off = dark ? '#1c222b' : '#e3e6eb';
  const fillOf = (z: number) => (highlight && ZONE_IDS[z] !== highlight ? off : ZONES[ZONE_IDS[z]].color);
  const ink = dark ? '#e9edf2' : '#14171c';
  const halo = dark ? '#07090c' : '#ffffff';
  const fs = Math.max(5, Math.min(7, width / 75));
  return (
    <View style={{ width, height, position: 'relative' }}>
      <Svg viewBox={`0 0 ${vbW} ${vbH}`} width={width} height={height}>
        {m.runs.map((u, i) => (
          <Rect key={i} x={(u.c - m.minC) * KX} y={m.maxR - u.r} width={u.n * KX + 0.18} height={1.14} fill={fillOf(u.z)} />
        ))}
      </Svg>
      {towns &&
        MAP_TOWNS.map(([name, side]) => {
          const pl = PLACES.find((p) => p.name === name);
          if (!pl) return null;
          const { x, y } = toXY(pl.lat, pl.lon);
          return (
            <View key={name} style={{ position: 'absolute', left: x - 1.8, top: y - 1.8, width: 3.6, height: 3.6, borderRadius: 1.8, backgroundColor: ink, borderWidth: 0.8, borderColor: halo }}>
              <Text
                style={{
                  position: 'absolute',
                  top: -fs * 0.42,
                  ...(side === 'r' ? { left: 5 } : { right: 5 }),
                  width: 70,
                  textAlign: side === 'r' ? 'left' : 'right',
                  fontSize: fs,
                  fontWeight: 600,
                  color: ink,
                }}
              >
                {name}
              </Text>
            </View>
          );
        })}
      {pin &&
        (() => {
          const { x, y } = toXY(pin.lat, pin.lon);
          return (
            <View style={{ position: 'absolute', left: x - 5, top: y - 5, width: 10, height: 10, borderRadius: 5, borderWidth: 1.6, borderColor: dark ? '#c6f36a' : '#14171c', backgroundColor: dark ? '#07090c' : '#c6f36a' }}>
              <Text style={{ position: 'absolute', left: 12, top: -1, width: 90, fontSize: fs + 0.5, fontWeight: 700, color: dark ? '#c6f36a' : '#14171c' }}>{pt(pin.label)}</Text>
            </View>
          );
        })()}
    </View>
  );
}

/** Zone color key for the map. */
export function ZoneKey({ dark = false, size = 7 }: { dark?: boolean; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {ZONE_IDS.map((id) => (
        <View key={id} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 12, marginBottom: 3 }}>
          <View style={{ width: size + 1, height: size - 1, borderRadius: 1.5, backgroundColor: ZONES[id].color, marginRight: 4 }} />
          <Text style={{ fontSize: size, color: dark ? '#c9cfd8' : '#3a404a' }}>{ZONES[id].name}</Text>
        </View>
      ))}
    </View>
  );
}
