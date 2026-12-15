import { useMemo } from 'react';
import { ChevronDown, CircleCheck, CloudRain, Droplet, Flame, Hourglass, Info, Layers2, Siren, Snowflake, Thermometer, Wind, type LucideIcon } from 'lucide-react';
import { SOURCES } from '../data/sources';
import type { Zone } from '../data/zones';
import { fmtRange, todayDoy } from '../lib/dates';
import { upcoming, type CalItem, type Upcoming } from '../lib/engine';
import { insights, soilHint, type Tone } from '../lib/insights';
import { KIND } from '../lib/kinds';
import { useAlerts, useChill, useForecast, useSoil } from '../lib/live';
import { phLabel, soilNotes } from '../lib/soil';
import type { Loc } from '../lib/url-state';
import { dayShort, wxInfo } from '../lib/wx';
import { ErrorNote, ExtLink, Section, Skeleton } from './ui';

const TONE: Record<Tone, { Icon: LucideIcon; color: string }> = {
  frost: { Icon: Snowflake, color: '#8fd3ff' },
  heat: { Icon: Flame, color: '#ff7a59' },
  rain: { Icon: CloudRain, color: '#4cc9f0' },
  good: { Icon: CircleCheck, color: '#c6f36a' },
  info: { Icon: Info, color: '#aab3c2' },
};

export function NowPanel({ loc, zone, items }: { loc: Loc; zone: Zone; items: CalItem[] }) {
  const fc = useForecast(loc.lat, loc.lon);
  const today = todayDoy();
  const up = useMemo(() => upcoming(items, today, 30), [items, today]);
  const active = useMemo(() => up.filter((u) => u.active).map((u) => u.it), [up]);
  const tips = useMemo(() => (fc.data ? insights(fc.data, active) : []), [fc.data, active]);
  const updated = fc.dataUpdatedAt ? new Date(fc.dataUpdatedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : null;

  return (
    <Section
      id="now"
      eyebrow={
        <span className="flex items-center gap-2">
          <span className="live-dot" /> Live{updated ? ` · updated ${updated}` : ''}
        </span>
      }
      title={
        <>
          Right now <em className="text-white/45">at your pin</em>
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="space-y-4">
          {fc.isPending ? (
            <Skeleton className="h-56" />
          ) : fc.isError ? (
            <ErrorNote what="the forecast" onRetry={() => fc.refetch()} />
          ) : (
            <Conditions f={fc.data} />
          )}
          <Alerts loc={loc} />
          {tips.length > 0 && (
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {tips.map((t) => {
                const { Icon, color } = TONE[t.tone];
                return (
                  <li key={t.title} className="rounded-2xl border p-4" style={{ borderColor: `${color}30`, background: `linear-gradient(160deg, ${color}12, transparent 70%)` }}>
                    <p className="flex items-start gap-2 text-sm font-medium text-white">
                      <Icon className="mt-0.5 size-4 shrink-0" style={{ color }} /> {t.title}
                    </p>
                    <p className="mt-1.5 text-[0.8rem] leading-relaxed text-white/65">{t.body}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">Do now · next 30 days</p>
            <p className="font-mono text-[0.62rem] text-fog">{up.filter((u) => u.active).length} active</p>
          </div>
          {up.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-white/[0.06] p-4 text-sm text-fog">Nothing due for your plants in the next month. Add plants below to fill your calendar.</p>
          ) : (
            <ul className="mt-3 max-h-[34rem] space-y-2 overflow-y-auto pr-1">
              {up.slice(0, 14).map((u) => (
                <li key={u.it.key}>
                  <TaskRow u={u} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {fc.data && <TenDay f={fc.data} />}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <ChillCard loc={loc} zone={zone} />
        <SoilCard loc={loc} />
      </div>
    </Section>
  );
}

function Conditions({ f }: { f: NonNullable<ReturnType<typeof useForecast>['data']> }) {
  const w = wxInfo(f.now.code, f.now.isDay);
  const t0 = f.days[0];
  const elevFt = f.elevationM !== null ? Math.round((f.elevationM * 3.28084) / 10) * 10 : null;
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-white/[0.05] to-transparent p-5">
      <div className="pointer-events-none absolute -right-10 -top-14 size-56 rounded-full bg-[#ffb547]/10 blur-3xl" />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="tnum text-[4.6rem] font-extralight leading-none tracking-tighter text-white">
            {Math.round(f.now.temp)}
            <span className="align-top text-[2rem] text-white/50">°F</span>
          </p>
          <p className="mt-2 text-sm text-white/75">
            {w.label}
            {t0 && (
              <span className="tnum text-fog">
                {' '}
                · high {Math.round(t0.hi)}° · low {Math.round(t0.lo)}°
              </span>
            )}
          </p>
        </div>
        <w.Icon className="size-14 shrink-0 text-white/80" strokeWidth={1.2} />
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2">
        <Mini Icon={Droplet} label="Humidity" value={`${Math.round(f.now.rh)}%`} />
        <Mini Icon={Wind} label="Wind" value={`${Math.round(f.now.wind)} mph`} />
        <Mini Icon={Thermometer} label="Soil, 2 in" value={f.soilF !== null ? `${Math.round(f.soilF)}°F` : '—'} />
      </div>
      {f.soilF !== null && <p className="mt-3 text-[0.78rem] leading-relaxed text-white/60">Soil: {soilHint(f.soilF)}</p>}
      {elevFt !== null && <p className="mt-1 font-mono text-[0.62rem] uppercase tracking-wider text-fog">Forecast for {elevFt.toLocaleString()} ft elevation</p>}
    </div>
  );
}

function Mini({ Icon, label, value }: { Icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-black/25 px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[0.65rem] text-fog">
        <Icon className="size-3" /> {label}
      </p>
      <p className="tnum mt-0.5 text-base text-white">{value}</p>
    </div>
  );
}

function TenDay({ f }: { f: NonNullable<ReturnType<typeof useForecast>['data']> }) {
  const lo = Math.min(...f.days.map((d) => d.lo));
  const hi = Math.max(...f.days.map((d) => d.hi));
  const span = Math.max(1, hi - lo);
  return (
    <div className="mt-4">
      <p className="eyebrow mb-2.5">{f.days.length}-day forecast</p>
      <div className="scroll-x -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1">
        {f.days.map((d, i) => {
          const w = wxInfo(d.code);
          return (
            <div key={d.date} className="min-w-[5.6rem] flex-1 snap-start rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3 py-3 text-center">
              <p className="text-[0.7rem] text-fog">{i === 0 ? 'Today' : dayShort(d.date)}</p>
              <w.Icon className="mx-auto my-2 size-5 text-white/80" strokeWidth={1.5} aria-label={w.label} />
              <p className="tnum text-sm text-white">{Math.round(d.hi)}°</p>
              <div className="relative mx-auto my-1.5 h-10 w-1.5 rounded-full bg-white/[0.06]">
                <div
                  className="absolute inset-x-0 rounded-full bg-gradient-to-b from-[#ffb547] to-[#8fd3ff]"
                  style={{ top: `${((hi - d.hi) / span) * 100}%`, bottom: `${((d.lo - lo) / span) * 100}%` }}
                />
              </div>
              <p className={`tnum text-sm ${d.lo <= 32 ? 'font-medium text-ice' : 'text-white/60'}`}>{Math.round(d.lo)}°</p>
              <p className="tnum mt-1 h-4 text-[0.65rem] text-[#4cc9f0]">{d.precip >= 0.01 ? `${d.precip.toFixed(2)}″` : d.pop && d.pop >= 20 ? `${d.pop}%` : ''}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Alerts({ loc }: { loc: Loc }) {
  const q = useAlerts(loc.lat, loc.lon);
  if (q.isPending || q.isError) return null;
  if (q.data.length === 0)
    return (
      <p className="flex items-center gap-2 px-1 text-[0.78rem] text-fog">
        <CircleCheck className="size-3.5 text-lime" /> No active National Weather Service alerts here.
      </p>
    );
  return (
    <ul className="space-y-2">
      {q.data.map((a) => (
        <li key={a.id}>
          <details className="group rounded-2xl border border-[#ff6b6b]/30 bg-[#ff6b6b]/[0.07]">
            <summary className="flex cursor-pointer list-none items-start gap-3 p-4">
              <Siren className="mt-0.5 size-4 shrink-0 text-[#ff8f8f]" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-white">{a.event}</span>
                <span className="block text-xs text-white/60">
                  {a.ends ? `Until ${new Date(a.ends).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })} · ` : ''}National Weather Service
                </span>
              </span>
              <ChevronDown className="size-4 text-fog transition group-open:rotate-180" />
            </summary>
            <div className="space-y-2 whitespace-pre-line px-4 pb-4 text-[0.8rem] leading-relaxed text-white/70">
              <p>{a.description}</p>
              {a.instruction && <p className="text-white/85">{a.instruction}</p>}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

function TaskRow({ u }: { u: Upcoming }) {
  const k = KIND[u.it.task.kind];
  const src = u.it.task.source ? SOURCES[u.it.task.source] : null;
  const yearRound = u.it.win.len >= 358;
  const status = u.active ? (yearRound || u.left > 7 ? 'Now' : u.left === 0 ? 'Last day' : `${u.left}d left`) : u.inDays === 1 ? 'Tomorrow' : `In ${u.inDays}d`;
  return (
    <details className="group rounded-2xl border border-white/[0.06] bg-white/[0.02] transition open:bg-white/[0.04]">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-3.5 py-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-xl" style={{ background: `${k.color}1a`, color: k.color }}>
          <k.Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm text-white">{u.it.task.title}</span>
          <span className="block truncate text-xs text-fog">
            {u.it.plant.name} · {fmtRange(u.it.win.start, u.it.win.len)}
          </span>
        </span>
        <span className="tnum shrink-0 font-mono text-[0.62rem] uppercase tracking-wider" style={{ color: u.active ? k.color : '#8b93a3' }}>
          {status}
        </span>
        <ChevronDown className="size-4 shrink-0 text-fog transition group-open:rotate-180" />
      </summary>
      <div className="px-3.5 pb-3.5 text-[0.82rem] leading-relaxed text-white/70">
        {u.it.task.detail}
        {src && (
          <span className="mt-1.5 block text-[0.72rem]">
            Source: <ExtLink href={src.url}>{src.title}</ExtLink>
          </span>
        )}
      </div>
    </details>
  );
}

function ChillCard({ loc, zone }: { loc: Loc; zone: Zone }) {
  const q = useChill(loc.lat, loc.lon);
  const typical = zone.chill.median;
  return (
    <div className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5">
      <p className="eyebrow flex items-center gap-2">
        <Hourglass className="size-3" /> Winter chill {q.data ? q.data.season : ''}
      </p>
      {q.isPending ? (
        <Skeleton className="mt-3 h-24" />
      ) : q.isError ? (
        <div className="mt-3">
          <ErrorNote what="this winter's chill" onRetry={() => q.refetch()} />
        </div>
      ) : (
        <>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="tnum text-4xl font-light text-white">{q.data.hours.toLocaleString()}</span>
            <span className="text-sm text-fog">chill hours {q.data.complete ? 'last winter' : 'so far'}</span>
          </p>
          <div className="relative mt-4 h-2 rounded-full bg-white/[0.06]">
            <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#3dd6b5] to-lime" style={{ width: `${Math.min(100, (q.data.hours / typical) * 100)}%` }} />
            <div className="absolute -top-1 h-4 w-px bg-white/40" style={{ left: `${Math.min(100, (zone.chill.min / typical) * 100)}%` }} title="Mildest recent winter" />
          </div>
          <p className="mt-3 text-[0.8rem] leading-relaxed text-white/65">
            {q.data.complete ? 'Total for Nov–Feb. ' : 'Hours between 32 and 45°F since Nov 1. '}A typical full winter here gives about {typical.toLocaleString()} hours (the mildest recent winter gave{' '}
            {zone.chill.min}, marked on the bar). Fruit trees need their rated chill to bloom and set fruit evenly. Chill Portions so far: {q.data.portions.toFixed(1)} of a typical{' '}
            {Math.round(zone.chill.portions)}.
          </p>
        </>
      )}
    </div>
  );
}

function SoilCard({ loc }: { loc: Loc }) {
  const q = useSoil(loc.lat, loc.lon);
  return (
    <div className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5">
      <p className="eyebrow flex items-center gap-2">
        <Layers2 className="size-3" /> Soil under your pin
      </p>
      {q.isPending ? (
        <Skeleton className="mt-3 h-24" />
      ) : q.isError ? (
        <div className="mt-3">
          <ErrorNote what="soil data" onRetry={() => q.refetch()} />
        </div>
      ) : !q.data ? (
        <p className="mt-3 text-sm text-fog">The USDA soil survey has no mapped soil for this exact spot (it may be water or a built-up area). Try moving the pin.</p>
      ) : (
        <>
          <p className="mt-2 text-base leading-snug text-white">{q.data.mapUnit}</p>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[0.78rem]">
            {q.data.texture && <Def k="Surface texture" v={q.data.texture} />}
            {q.data.drainage && <Def k="Drainage" v={q.data.drainage} />}
            {q.data.ph !== null && <Def k="Surface pH" v={`${q.data.ph.toFixed(1)} (${phLabel(q.data.ph)})`} />}
            {q.data.awsCm !== null && <Def k="Holds" v={`${(q.data.awsCm / 2.54).toFixed(1)} in of water in the top 5 ft`} />}
            {q.data.farmland && <Def k="Farmland class" v={q.data.farmland} />}
            {q.data.organicMatter !== null && <Def k="Organic matter" v={`${q.data.organicMatter.toFixed(1)}%`} />}
          </dl>
          <ul className="mt-3 space-y-1.5">
            {soilNotes(q.data).map((n) => (
              <li key={n} className="text-[0.8rem] leading-relaxed text-white/70">
                {n}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[0.68rem] text-fog">
            USDA NRCS soil survey (SSURGO), main soil type in this map unit. <ExtLink href="https://websoilsurvey.nrcs.usda.gov/app/">Web Soil Survey</ExtLink>
          </p>
        </>
      )}
    </div>
  );
}

const Def = ({ k, v }: { k: string; v: string }) => (
  <div>
    <dt className="text-fog">{k}</dt>
    <dd className="text-white/90">{v}</dd>
  </div>
);
