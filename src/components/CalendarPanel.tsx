import { useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, Rows3 } from 'lucide-react';
import { PLANT_BY_ID, type TaskKind } from '../data/plants';
import { SOURCES } from '../data/sources';
import type { Zone } from '../data/zones';
import { MONTHS, MONTHS_LONG, MONTH_START, fmtDoy, fmtRange, todayDoy } from '../lib/dates';
import { overlapsMonth, segments, startsInMonth, type CalItem } from '../lib/engine';
import { whyWhen } from '../lib/explain';
import { KIND } from '../lib/kinds';
import { ExtLink, Section } from './ui';

const pct = (d: number) => `${(d / 365) * 100}%`;

export function CalendarPanel({ zone, items, plantIds }: { zone: Zone; items: CalItem[]; plantIds: string[] }) {
  const [view, setView] = useState<'timeline' | 'month'>('timeline');
  const [month, setMonth] = useState(() => new Date().getMonth());
  const [hidden, setHidden] = useState<Set<TaskKind>>(new Set());
  const today = todayDoy();
  const shown = useMemo(() => items.filter((i) => !hidden.has(i.task.kind)), [items, hidden]);
  const kinds = useMemo(() => [...new Set(items.map((i) => i.task.kind))], [items]);
  const groups = plantIds
    .map((id) => ({ p: PLANT_BY_ID[id], rows: shown.filter((i) => i.plant.id === id) }))
    .filter((g) => g.p && g.rows.length > 0);
  const flip = (k: TaskKind) =>
    setHidden((h) => {
      const n = new Set(h);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  return (
    <Section
      id="calendar"
      eyebrow={<>Step 3 · {items.length} tasks timed for the {zone.name} zone</>}
      title={
        <>
          Your year, <em className="text-white/45">task by task</em>
        </>
      }
      aside={
        <div className="flex rounded-full border border-white/10 bg-black/30 p-1">
          <button type="button" onClick={() => setView('timeline')} className={`seg ${view === 'timeline' ? 'seg-on' : ''}`}>
            <Rows3 className="size-3.5" /> Timeline
          </button>
          <button type="button" onClick={() => setView('month')} className={`seg ${view === 'month' ? 'seg-on' : ''}`}>
            <CalendarDays className="size-3.5" /> By month
          </button>
        </div>
      }
    >
      <div className="mb-5 flex flex-wrap gap-1.5">
        {kinds.map((k) => {
          const K = KIND[k];
          const off = hidden.has(k);
          return (
            <button
              key={k}
              type="button"
              onClick={() => flip(k)}
              aria-pressed={!off}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.72rem] transition ${off ? 'border-white/10 text-white/35' : 'text-white/85'}`}
              style={off ? undefined : { borderColor: `${K.color}55`, background: `${K.color}12` }}
            >
              <K.Icon className="size-3" style={{ color: off ? undefined : K.color }} /> {K.label}
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl border border-white/[0.06] p-5 text-sm text-fog">Pick some plants above to build your calendar.</p>
      ) : view === 'timeline' ? (
        <div className="scroll-x -mx-2 overflow-x-auto px-2">
          <div className="min-w-[600px]">
            <div className="sticky top-0 grid grid-cols-[8.5rem_1fr] gap-3 sm:grid-cols-[13rem_1fr]">
              <span />
              <div className="relative h-5">
                {MONTHS.map((m, i) => (
                  <span key={m} className={`absolute font-mono text-[0.6rem] uppercase ${new Date().getMonth() === i ? 'text-lime' : 'text-fog'}`} style={{ left: pct(MONTH_START[i] + 3) }}>
                    {m}
                  </span>
                ))}
                <span className="absolute -bottom-1 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-lime shadow-[0_0_10px_#c6f36a]" style={{ left: pct(today) }} />
              </div>
            </div>
            {groups.map((g) => (
              <div key={g.p.id} className="mt-4">
                <p className="mb-1 text-[0.78rem] font-medium text-white">{g.p.name}</p>
                {g.rows.map((it) => {
                  const K = KIND[it.task.kind];
                  return (
                    <div key={it.key} className="grid grid-cols-[8.5rem_1fr] items-center gap-3 py-[3px] sm:grid-cols-[13rem_1fr]">
                      <p className="truncate text-[0.72rem] text-white/60" title={it.task.title}>
                        {it.task.title}
                      </p>
                      <div className="relative h-3.5 rounded-full bg-white/[0.025]">
                        {MONTH_START.slice(1).map((d) => (
                          <span key={d} className="absolute inset-y-0 w-px bg-white/[0.05]" style={{ left: pct(d) }} />
                        ))}
                        <span className="absolute -inset-y-[3px] w-px bg-lime/50" style={{ left: pct(today) }} />
                        {segments(it.win).map(([a, b]) => (
                          <span
                            key={a}
                            title={`${it.task.title}: ${fmtRange(it.win.start, it.win.len)}`}
                            className="absolute inset-y-[2px] rounded-full"
                            style={{ left: pct(a), width: `max(6px, ${((b - a + 1) / 365) * 100}%)`, background: `linear-gradient(90deg, ${K.color}, ${K.color}bb)`, boxShadow: `0 0 12px ${K.color}55` }}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <MonthView items={shown} month={month} setMonth={setMonth} zone={zone} />
      )}
    </Section>
  );
}

function MonthView({ items, month, setMonth, zone }: { items: CalItem[]; month: number; setMonth: (m: number) => void; zone: Zone }) {
  const starting = items.filter((i) => startsInMonth(i.win, month));
  const ongoing = items.filter((i) => !startsInMonth(i.win, month) && overlapsMonth(i.win, month));
  return (
    <div>
      <div className="scroll-x -mx-1 mb-4 flex gap-1 overflow-x-auto px-1 pb-1">
        {MONTHS.map((m, i) => (
          <button key={m} type="button" onClick={() => setMonth(i)} className={`tab min-w-[3.4rem] justify-center ${month === i ? 'tab-on' : ''}`}>
            {m}
          </button>
        ))}
      </div>
      <h3 className="display mb-3 text-3xl text-white">{MONTHS_LONG[month]}</h3>
      {starting.length === 0 && ongoing.length === 0 && <p className="text-sm text-fog">Nothing scheduled this month for your plants.</p>}
      {starting.length > 0 && (
        <>
          <p className="eyebrow mb-2">Starting this month</p>
          <ul className="space-y-2">
            {starting.map((it) => (
              <li key={it.key}>
                <MonthTask it={it} zone={zone} />
              </li>
            ))}
          </ul>
        </>
      )}
      {ongoing.length > 0 && (
        <>
          <p className="eyebrow mb-2 mt-5">Still going</p>
          <ul className="space-y-2">
            {ongoing.map((it) => (
              <li key={it.key}>
                <MonthTask it={it} zone={zone} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function MonthTask({ it, zone }: { it: CalItem; zone: Zone }) {
  const K = KIND[it.task.kind];
  const src = it.task.source ? SOURCES[it.task.source] : null;
  return (
    <details className="group rounded-2xl border border-white/[0.06] bg-white/[0.02] open:bg-white/[0.04]">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-3.5 py-3">
        <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: K.color, boxShadow: `0 0 10px ${K.color}88` }} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-white">{it.task.title}</span>
          <span className="block text-xs text-fog">
            {it.plant.name} · {K.label}
          </span>
        </span>
        <span className="tnum shrink-0 text-right font-mono text-[0.66rem] text-white/70">{fmtRange(it.win.start, it.win.len)}</span>
        <ChevronDown className="size-4 shrink-0 text-fog transition group-open:rotate-180" />
      </summary>
      <div className="space-y-1.5 px-3.5 pb-3.5 pl-[1.6rem] text-[0.82rem] leading-relaxed text-white/70">
        <p>{it.task.detail}</p>
        <p className="text-[0.72rem] text-fog">
          Timing: {whyWhen(it.task.when, zone)} {it.win.len > 0 && it.win.len < 358 ? `Window ends ${fmtDoy(it.win.start + it.win.len)}.` : ''}
        </p>
        {src && (
          <p className="text-[0.72rem]">
            Source: <ExtLink href={src.url}>{src.title}</ExtLink>
          </p>
        )}
      </div>
    </details>
  );
}
