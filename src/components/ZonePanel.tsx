import { Info } from 'lucide-react';
import type { Zone } from '../data/zones';
import { fmtMd } from '../lib/dates';
import type { ZoneHit } from '../lib/engine';
import type { Loc } from '../lib/url-state';
import { ClimateChart } from './ClimateChart';
import { Section, Stat } from './ui';

export function ZonePanel({ zone, hit, loc, hardiness }: { zone: Zone; hit: ZoneHit; loc: Loc; hardiness: string }) {
  const f = zone.frost;
  return (
    <Section
      id="zone"
      eyebrow={<>Growing zone · {loc.label}</>}
      title={
        <>
          <span style={{ color: zone.color, textShadow: `0 0 40px ${zone.color}55` }}>{zone.name}</span> <em className="text-white/45">zone</em>
        </>
      }
      aside={<p className="max-w-xs text-right font-mono text-[0.68rem] uppercase leading-relaxed tracking-wider text-fog">{zone.places}</p>}
    >
      {!hit.inCounty && (
        <p className="mb-4 flex items-start gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-fog">
          <Info className="mt-0.5 size-4 shrink-0" /> This spot sits right on the county line, so the nearest Tehama County zone is shown.
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div>
          <p className="display text-[1.7rem] leading-tight text-white/90 sm:text-[2rem]">
            <em>{zone.tagline}</em>
          </p>
          <p className="mt-4 text-[0.95rem] leading-relaxed text-white/70">{zone.description}</p>
          <ul className="mt-5 space-y-2.5">
            {zone.cautions.map((c) => (
              <li key={c} className="flex gap-3 text-sm leading-relaxed text-white/80">
                <span className="mt-[0.45rem] size-1.5 shrink-0 rounded-full" style={{ background: zone.color, boxShadow: `0 0 8px ${zone.color}` }} />
                {c}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-2.5 self-start sm:grid-cols-3">
          <Stat label="Last spring frost" value={fmtMd(f.last)} sub={<>1 year in 10: {fmtMd(f.lastSafe)}</>} accent="#8fd3ff" />
          <Stat label="First fall frost" value={fmtMd(f.first)} sub={<>1 year in 10: {fmtMd(f.firstEarly)}</>} accent="#8fd3ff" />
          <Stat label="Frost-free season" value={`${f.frostFreeDays} days`} sub="median" />
          <Stat label="Winter chill" value={`${zone.chill.median.toLocaleString()} h`} sub={<>32–45°F, Nov–Feb · mild winter {zone.chill.min}</>} accent="#c6f36a" />
          <Stat label="Summer heat" value={zone.gdd50.toLocaleString()} sub="degree-days (base 50°F)" accent="#ffb547" />
          <Stat label="100°F days" value={`~${Math.round(zone.heat.days100)}`} sub="per year" accent="#ff7a59" />
          <Stat label="Soil warms" value={fmtMd(zone.soil.s60)} sub={<>to 60°F · 50°F by {fmtMd(zone.soil.s50)}</>} />
          <Stat label="Rain" value={`${zone.precipIn} in`} sub="per year, mostly Nov–Mar" />
          <Stat label="USDA hardiness" value={hardiness} sub={`elevation ${zone.elevation}`} />
        </div>
      </div>
      <div className="mt-7 rounded-3xl border border-white/[0.06] bg-black/20 p-4 sm:p-5">
        <p className="eyebrow mb-3">A typical year here</p>
        <ClimateChart zone={zone} />
      </div>
      <p className="mt-4 text-[0.72rem] leading-relaxed text-fog">
        Frost and 100°F days: NOAA station {zone.station.name} ({zone.station.elevFt.toLocaleString()} ft, {zone.station.years}, {zone.station.where}). Chill, heat units, soil
        warming and the monthly chart: modeled for this zone from ERA5 reanalysis ({zone.winters} winters of hourly data, 20 years of daily data). “1 year in 10” means frost came
        that late (or that early) in the worst 10% of years.
      </p>
    </Section>
  );
}
