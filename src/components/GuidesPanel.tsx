import { Archive, ArrowUpRight, Bug, Check, ChevronDown, CircleDot, Droplets, Earth, Info, Repeat, Sprout } from 'lucide-react';
import { CATEGORY_LABEL, PLANT_BY_ID, type Plant } from '../data/plants';
import { SOURCES } from '../data/sources';
import type { Zone } from '../data/zones';
import { MONTHS, fmtRange } from '../lib/dates';
import { familyLabel, monthOf, pestWatch, rotationGroups, shortOrg, waterNoun } from '../lib/brief';
import { rate, tasksFor, varietiesFor, waterNeeds, type VarietyPick } from '../lib/engine';
import { whyWhen } from '../lib/explain';
import { CATEGORY_ICON, CATEGORY_ORDER, KIND } from '../lib/kinds';
import { ExtLink, RatingBadge, Section } from './ui';

export function GuidesPanel({ zone, plantIds, canopy, onCanopy }: { zone: Zone; plantIds: string[]; canopy: number; onCanopy: (n: number) => void }) {
  const plants = plantIds.map((id) => PLANT_BY_ID[id]).filter(Boolean);
  const anyWater = plants.some((p) => p.kc);
  const groups = CATEGORY_ORDER.map((c) => ({ c, list: plants.filter((p) => p.category === c) })).filter((g) => g.list.length > 0);
  const firstId = groups[0]?.list[0]?.id;
  return (
    <Section
      id="guides"
      eyebrow={<>Step 4 · {plants.length} guides</>}
      title={
        <>
          Your grower’s guide <em className="text-white/45">for the {zone.name} zone</em>
        </>
      }
      aside={
        anyWater && (
          <label className="flex w-full max-w-xs flex-col gap-1.5 rounded-2xl border border-white/[0.08] bg-black/25 px-4 py-3 text-xs text-fog sm:w-auto">
            <span className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-1.5">
                <Droplets className="size-3.5 text-[#4cc9f0]" /> Canopy width for watering
              </span>
              <b className="tnum font-medium text-white">{canopy} ft</b>
            </span>
            <input type="range" min={4} max={30} step={1} value={canopy} onChange={(e) => onCanopy(Number(e.target.value))} className="range" aria-label="Tree, vine or bush canopy width in feet" />
          </label>
        )
      }
    >
      {plants.length === 0 ? (
        <p className="text-sm text-fog">Pick crops above to build your guide.</p>
      ) : (
        <>
          <PlanBrief plants={plants} zone={zone} />
          <div className="mt-10 space-y-9">
            {groups.map(({ c, list }) => {
              const Icon = CATEGORY_ICON[c];
              return (
                <div key={c}>
                  <p className="mb-3 flex items-center gap-2.5">
                    <span className="grid size-7 place-items-center rounded-lg bg-lime/10 text-lime">
                      <Icon className="size-3.5" />
                    </span>
                    <span className="text-[0.92rem] font-medium text-white">{CATEGORY_LABEL[c]}</span>
                    <span className="tnum font-mono text-[0.68rem] text-fog">{list.length}</span>
                  </p>
                  <div className="space-y-3">
                    {list.map((p) => (
                      <PlantGuide key={p.id} p={p} zone={zone} canopy={canopy} open={p.id === firstId} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </Section>
  );
}

/** Plan-wide view built from the selections: totals, crops that need extra care, rotation and a merged pest watch. */
function PlanBrief({ plants, zone }: { plants: Plant[]; zone: Zone }) {
  const growing = plants.filter((p) => p.category !== 'basics');
  const rot = rotationGroups(growing);
  const pests = pestWatch(plants, zone);
  const suited = growing.reduce((n, p) => n + varietiesFor(p, zone).filter((v) => v.ok).length, 0);
  const tasks = plants.reduce((n, p) => n + tasksFor(p, zone).length, 0);
  const careful = growing.filter((p) => rate(p, zone).rating <= 1);
  const stats: [string, number][] = [
    ['crops', growing.length],
    ['categories', new Set(growing.map((p) => p.category)).size],
    ['varieties suited here', suited],
    ['timed tasks', tasks],
  ];
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <div className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5">
        <p className="eyebrow">Your plan at a glance</p>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          {stats.map(([k, v]) => (
            <div key={k}>
              <dd className="display tnum text-[2rem] leading-none text-white">{v}</dd>
              <dt className="mt-1 text-[0.7rem] text-fog">{k}</dt>
            </div>
          ))}
        </dl>
        {careful.length > 0 && (
          <p className="mt-4 flex gap-2 rounded-2xl border border-[#ffb547]/20 bg-[#ffb547]/[0.05] px-3.5 py-2.5 text-[0.78rem] leading-relaxed text-white/75">
            <Info className="mt-0.5 size-3.5 shrink-0 text-[#ffb547]" />
            <span>
              <b className="font-medium text-white">Needs extra care here:</b> {careful.map((p) => p.name).join(', ')}. Each guide below explains why and what to do.
            </span>
          </p>
        )}
        {rot.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 flex items-center gap-1.5 text-[0.82rem] font-medium text-white">
              <Repeat className="size-3.5 text-lime" /> Rotation plan
            </p>
            <p className="mb-3 text-[0.74rem] leading-relaxed text-fog">Annual crops in the same family share pests and soil diseases. Give each family a different bed every year.</p>
            <ul className="space-y-2">
              {rot.map((g) => (
                <li key={g.family} className="rounded-2xl border border-white/[0.06] px-3.5 py-2.5">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="text-[0.8rem] font-medium text-white">{g.label}</span>
                    <span className="text-[0.72rem] text-lime/90">{g.plants.map((p) => p.name).join(' · ')}</span>
                  </p>
                  {g.tip && <p className="mt-1 text-[0.72rem] leading-relaxed text-white/55">{g.tip}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5">
        <p className="eyebrow flex items-center gap-1.5">
          <Bug className="size-3 text-[#ff7a59]" /> Pest &amp; disease watch for your crops
        </p>
        {pests.length === 0 ? (
          <p className="mt-3 text-[0.8rem] text-fog">No timed pest checks for these crops yet.</p>
        ) : (
          <>
            <p className="mt-2 text-[0.74rem] leading-relaxed text-fog">In the order they come up each year. Each one links to the UC IPM guide for identifying and managing it.</p>
            <ol className="mt-3 divide-y divide-white/[0.05]">
              {pests.map((w) => (
                <li key={w.id} className="flex items-baseline gap-3 py-2">
                  <span className="tnum w-9 shrink-0 font-mono text-[0.66rem] uppercase text-white/50">{monthOf(w.start)}</span>
                  <span className="min-w-0 flex-1">
                    <a href={w.source.url} target="_blank" rel="noreferrer noopener" className="group text-[0.82rem] text-white hover:text-lime">
                      {w.source.title}
                      <ArrowUpRight className="ml-0.5 inline size-3 text-fog group-hover:text-lime" />
                    </a>
                    <span className="block text-[0.7rem] text-fog">{w.plants.join(', ')}</span>
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}

function VarietyRow({ pick: { v, ok, flag } }: { pick: VarietyPick }) {
  return (
    <li className={`flex gap-3 px-3.5 py-2.5 ${ok ? '' : 'opacity-55'}`}>
      {ok ? (
        flag ? (
          <Info className="mt-0.5 size-3.5 shrink-0 text-[#ffb547]" />
        ) : (
          <Check className="mt-0.5 size-3.5 shrink-0 text-lime" strokeWidth={3} />
        )
      ) : (
        <span className="mt-0.5 size-3.5 shrink-0 text-center text-xs leading-none text-[#ff6b6b]">×</span>
      )}
      <span className="min-w-0 text-[0.8rem] leading-relaxed">
        {v.url ? (
          <a href={v.url} target="_blank" rel="noreferrer noopener" className="group font-medium text-white hover:text-lime">
            {v.name}
            <ArrowUpRight className="ml-0.5 inline size-3 text-fog group-hover:text-lime" />
          </a>
        ) : (
          <span className="font-medium text-white">{v.name}</span>
        )}
        {v.chill ? <span className="tnum font-mono text-[0.66rem] text-fog"> · {v.chill} chill h</span> : null}
        {v.origin && (
          <span className="flex items-center gap-1 text-[0.7rem] text-ice/80">
            <Earth className="size-3 shrink-0" /> {v.origin}
          </span>
        )}
        <span className="block text-white/65">{v.note}</span>
        {flag && <span className={`block text-[0.72rem] ${ok ? 'text-[#ffcf85]' : 'text-[#ff9b9b]'}`}>{flag}</span>}
      </span>
    </li>
  );
}

function PlantGuide({ p, zone, canopy, open }: { p: Plant; zone: Zone; canopy: number; open: boolean }) {
  const s = rate(p, zone);
  const tasks = tasksFor(p, zone).sort((a, b) => a.win.start - b.win.start);
  const vars = varietiesFor(p, zone);
  const good = vars.filter((v) => v.ok);
  const rest = vars.filter((v) => !v.ok);
  const water = waterNeeds(p, zone, canopy);
  const Icon = CATEGORY_ICON[p.category];
  const maxW = water ? Math.max(1, ...water) : 1;
  const basics = p.category === 'basics';
  return (
    <details open={open} className="group overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.02] open:bg-white/[0.03]" id={`guide-${p.id}`}>
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/[0.05] text-white/80">
          <Icon className="size-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-medium text-white">{p.name}</span>
          <span className="block truncate text-xs text-fog">
            {p.latin ? <i className="font-serif text-[0.85rem] text-white/50">{p.latin}</i> : null}
            {p.latin ? ' · ' : ''}
            {tasks.length} tasks{vars.length > 0 ? ` · ${good.length} varieties for your zone` : ''}
          </span>
        </span>
        {!basics && (
          <span className="hidden sm:block">
            <RatingBadge rating={s.rating} />
          </span>
        )}
        <ChevronDown className="size-5 shrink-0 text-fog transition group-open:rotate-180" />
      </summary>
      <div className="grid gap-6 px-4 pb-5 sm:px-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="space-y-5">
          {!basics && (
            <div className="sm:hidden">
              <RatingBadge rating={s.rating} />
            </div>
          )}
          <div>
            <p className="eyebrow mb-2">Background</p>
            <p className="text-[0.88rem] leading-relaxed text-white/75">{p.about}</p>
            {!basics && (
              <p className="mt-2.5 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-0.5 text-[0.7rem] text-white/70">
                  <Earth className="size-3 text-ice" /> {p.origin}
                </span>
                <span className="rounded-full border border-white/10 px-2.5 py-0.5 text-[0.7rem] text-white/55">{familyLabel(p.family)}</span>
                <span className="rounded-full border border-white/10 px-2.5 py-0.5 text-[0.7rem] text-white/55">{p.perennial ? 'Perennial' : 'Annual'}</span>
              </p>
            )}
          </div>
          {!basics && (
            <div>
              <p className="eyebrow mb-2">Fit for the {zone.name} zone</p>
              <ul className="space-y-1.5">
                {[...s.reasons, ...s.tips].map((r) => (
                  <li key={r} className="flex gap-2 text-[0.82rem] leading-relaxed text-white/75">
                    <CircleDot className="mt-1 size-3 shrink-0 text-lime" /> {r}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {vars.length > 0 && (
            <div>
              <p className="eyebrow mb-2 flex items-center justify-between">
                <span>Varieties for your zone</span>
                <span className="tnum normal-case tracking-normal text-white/40">
                  {good.length} of {vars.length}
                </span>
              </p>
              {good.length > 0 ? (
                <ul className="divide-y divide-white/[0.05] rounded-2xl border border-white/[0.06]">
                  {good.map((v) => (
                    <VarietyRow key={v.v.name} pick={v} />
                  ))}
                </ul>
              ) : (
                <p className="text-[0.8rem] text-fog">None of the varieties in the library are a sure bet here. See the list below for the closest options.</p>
              )}
              {rest.length > 0 && (
                <details className="group/more mt-2">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 py-1 text-[0.74rem] text-fog hover:text-white">
                    <ChevronDown className="size-3.5 transition group-open/more:rotate-180" /> {rest.length} more that suit other zones
                  </summary>
                  <ul className="mt-1 divide-y divide-white/[0.05] rounded-2xl border border-white/[0.04]">
                    {rest.map((v) => (
                      <VarietyRow key={v.v.name} pick={v} />
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
          {p.refs.length > 0 && (
            <div>
              <p className="eyebrow mb-2">Research &amp; further reading</p>
              <ul className="divide-y divide-white/[0.05] overflow-hidden rounded-2xl border border-white/[0.06]">
                {p.refs.map((ref) => (
                  <li key={ref.url}>
                    <a href={ref.url} target="_blank" rel="noreferrer noopener" className="group flex items-center gap-3 px-3.5 py-2.5 transition hover:bg-white/[0.03]">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.8rem] text-white group-hover:text-lime">{ref.title}</span>
                        <span className="block text-[0.68rem] text-fog">
                          {ref.org}
                          {ref.archived && (
                            <span className="ml-1 inline-flex items-center gap-1 text-white/40">
                              · <Archive className="size-3" /> archived copy
                            </span>
                          )}
                        </span>
                      </span>
                      <ArrowUpRight className="size-3.5 shrink-0 text-fog group-hover:text-lime" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="space-y-5">
          <div>
            <p className="eyebrow mb-2 flex items-center gap-1.5">
              <Sprout className="size-3 text-lime" /> Care schedule
            </p>
            <ol className="relative space-y-2 border-l border-white/[0.07] pl-4">
              {tasks.map((it) => {
                const K = KIND[it.task.kind];
                const src = it.task.source ? SOURCES[it.task.source] : null;
                return (
                  <li key={it.key} className="relative">
                    <span className="absolute -left-[1.32rem] top-1.5 size-2.5 rounded-full ring-4 ring-[#0b0f14]" style={{ background: K.color }} />
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="tnum font-mono text-[0.68rem] text-white/60">{fmtRange(it.win.start, it.win.len)}</span>
                      <span className="text-[0.62rem] uppercase tracking-wider" style={{ color: K.color }}>
                        {K.label}
                      </span>
                    </p>
                    <p className="text-sm text-white">{it.task.title}</p>
                    <p className="text-[0.8rem] leading-relaxed text-white/65">{it.task.detail}</p>
                    <p className="mt-0.5 text-[0.7rem] text-fog">
                      {whyWhen(it.task.when, zone)}
                      {src && (
                        <>
                          {' '}
                          <ExtLink href={src.url}>
                            {shortOrg(src.org)}: {src.title}
                          </ExtLink>
                        </>
                      )}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
          {water && (
            <div className="rounded-2xl border border-[#4cc9f0]/15 bg-[#4cc9f0]/[0.04] p-4">
              <p className="eyebrow mb-3 flex items-center gap-1.5">
                <Droplets className="size-3 text-[#4cc9f0]" /> Water: gallons per week for one {waterNoun(p)}, {canopy} ft across
              </p>
              <div className="flex h-28 items-end gap-1">
                {water.map((g, i) => (
                  <div key={MONTHS[i]} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="tnum text-[0.6rem] text-white/70">{g > 0 ? g : ''}</span>
                    <span className="w-full rounded-md bg-gradient-to-t from-[#4cc9f0]/40 to-[#4cc9f0]" style={{ height: `${(g / maxW) * 70}%`, minHeight: g > 0 ? 3 : 0 }} />
                    <span className="font-mono text-[0.55rem] text-fog">{MONTHS[i][0]}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[0.7rem] leading-relaxed text-fog">
                Estimated with the FAO-56 crop-coefficient method from this zone’s average water use (ET0) and rain, for drip irrigation. Water use scales with canopy area: a plant half as
                wide needs about a quarter as much. Use it as a starting point and check soil moisture 6–12 in down.
              </p>
            </div>
          )}
        </div>
      </div>
    </details>
  );
}
