import { useState } from 'react';
import { area, curveMonotoneX, line } from 'd3-shape';
import type { MonthNormal, Zone } from '../data/zones';
import { MONTHS, MONTHS_LONG } from '../lib/dates';

const W = 720;
const H = 250;
const L = 34;
const R = 38;
const T = 18;
const B = 28;
const T_MIN = 20;
const T_MAX = 110;
const P_MAX = 9;

export function ClimateChart({ zone }: { zone: Zone }) {
  const [hover, setHover] = useState<number | null>(null);
  const m = zone.monthly;
  const colW = (W - L - R) / 12;
  const x = (i: number) => L + (i + 0.5) * colW;
  const y = (t: number) => T + (1 - (t - T_MIN) / (T_MAX - T_MIN)) * (H - T - B);
  const ph = (p: number) => (Math.min(p, P_MAX) / P_MAX) * (H - T - B) * 0.5;
  const band = area<MonthNormal>().x((_, i) => x(i)).y0((d) => y(d.lo)).y1((d) => y(d.hi)).curve(curveMonotoneX)(m) ?? '';
  const hi = line<MonthNormal>().x((_, i) => x(i)).y((d) => y(d.hi)).curve(curveMonotoneX)(m) ?? '';
  const lo = line<MonthNormal>().x((_, i) => x(i)).y((d) => y(d.lo)).curve(curveMonotoneX)(m) ?? '';
  const et = line<MonthNormal>().x((_, i) => x(i)).y((d) => H - B - ph(d.et0)).curve(curveMonotoneX)(m) ?? '';
  const cur = hover ?? new Date().getMonth();
  const c = m[cur];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="text-sm text-white">
          <span className="display mr-2 text-2xl">{MONTHS_LONG[cur]}</span>
          <span className="tnum text-fog">
            highs <b className="font-medium text-[#ffb547]">{Math.round(c.hi)}°</b> · lows <b className="font-medium text-ice">{Math.round(c.lo)}°</b> · rain{' '}
            <b className="font-medium text-white">{c.precip.toFixed(1)} in</b> · plants use <b className="font-medium text-lime">{c.et0.toFixed(1)} in</b>
          </span>
        </p>
        <div className="flex gap-3 font-mono text-[0.62rem] uppercase tracking-wider text-fog">
          <span className="flex items-center gap-1.5"><i className="h-2 w-3 rounded-sm bg-gradient-to-b from-[#ffb547] to-[#8fd3ff] opacity-70" />Temp °F</span>
          <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-[#4cc9f0]" />Rain</span>
          <span className="flex items-center gap-1.5"><i className="h-0.5 w-3 bg-lime" />Water use</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-pan-y select-none" role="img" aria-label={`Monthly climate for the ${zone.name} zone`} onPointerLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="cc-band" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffb547" stopOpacity="0.55" />
            <stop offset="1" stopColor="#8fd3ff" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        {[32, 50, 70, 90, 100].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 32 ? '#8fd3ff' : '#ffffff'} strokeOpacity={t === 32 ? 0.35 : 0.06} strokeDasharray={t === 32 ? '3 4' : undefined} />
            <text x={L - 6} y={y(t) + 3} textAnchor="end" className="fill-white/35 font-mono text-[9px]">{t}°</text>
          </g>
        ))}
        <text x={W - R + 6} y={y(32) + 3} className="fill-[#8fd3ff]/60 font-mono text-[9px]">frost</text>
        {m.map((d, i) => (
          <rect key={`p${i}`} x={x(i) - colW * 0.18} width={colW * 0.36} y={H - B - ph(d.precip)} height={ph(d.precip)} rx={3} fill="#4cc9f0" fillOpacity={i === cur ? 0.75 : 0.32} />
        ))}
        <path d={band} fill="url(#cc-band)" />
        <path d={hi} fill="none" stroke="#ffb547" strokeWidth={2} />
        <path d={lo} fill="none" stroke="#8fd3ff" strokeWidth={2} />
        <path d={et} fill="none" stroke="#c6f36a" strokeWidth={1.6} strokeDasharray="5 4" />
        <line x1={x(cur)} x2={x(cur)} y1={T - 6} y2={H - B} stroke="#ffffff" strokeOpacity={0.25} />
        <circle cx={x(cur)} cy={y(c.hi)} r={4} fill="#ffb547" />
        <circle cx={x(cur)} cy={y(c.lo)} r={4} fill="#8fd3ff" />
        {m.map((_, i) => (
          <g key={`m${i}`}>
            <text x={x(i)} y={H - 9} textAnchor="middle" className={`font-mono text-[10px] ${i === cur ? 'fill-white' : 'fill-white/40'}`}>{MONTHS[i]}</text>
            <rect x={L + i * colW} y={0} width={colW} height={H} fill="transparent" onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} />
          </g>
        ))}
      </svg>
    </div>
  );
}
