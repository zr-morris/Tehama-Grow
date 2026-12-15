import { useDeferredValue, useMemo, useState } from 'react';
import { Check, ChevronRight, Earth, Plus, RotateCcw, Search, X } from 'lucide-react';
import { CATEGORY_GROUPS, CATEGORY_LABEL, PLANTS, PLANT_BY_ID, VARIETY_COUNT, type Category, type Plant } from '../data/plants';
import type { Zone } from '../data/zones';
import { rate, type Suitability } from '../lib/engine';
import { CATEGORY_ICON, CATEGORY_ORDER } from '../lib/kinds';
import { CropSheet } from './CropSheet';
import { RatingBadge, Section } from './ui';

const PRESETS: { label: string; ids: string[] }[] = [
  { label: 'Home orchard', ids: ['peach', 'apricot', 'cherry', 'plum', 'apple', 'pear', 'fig', 'pomegranate', 'persimmon', 'almond', 'walnut'] },
  { label: 'Summer garden', ids: ['tomato', 'pepper', 'eggplant', 'squash', 'cucumber', 'melon', 'watermelon', 'beans', 'corn', 'basil'] },
  { label: 'Cool-season garden', ids: ['lettuce', 'spinach', 'broccoli', 'cabbage', 'kale', 'carrot', 'beet', 'peas', 'fava', 'garlic', 'onion'] },
  { label: 'World kitchen', ids: ['tomatillo', 'okra', 'cowpea', 'chickpea', 'asian-greens', 'shiso', 'lemongrass', 'cilantro', 'sweet-potato', 'jujube', 'yuzu'] },
  { label: 'Roots & tubers', ids: ['carrot', 'beet', 'radish', 'turnip', 'parsnip', 'potato', 'sweet-potato', 'sunchoke'] },
  { label: 'Berries & vines', ids: ['grape', 'kiwi', 'blackberry', 'raspberry', 'blueberry', 'strawberry', 'elderberry', 'passionfruit'] },
  { label: 'Herb garden', ids: ['basil', 'cilantro', 'parsley', 'dill', 'mint', 'rosemary', 'thyme', 'oregano', 'sage', 'lavender', 'chives'] },
];

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Everything a search can match: name, latin, origin, family, and every variety's name and origin. */
const HAYSTACK = new Map(PLANTS.map((p) => [p.id, fold([p.name, p.latin, p.origin, p.family, CATEGORY_LABEL[p.category], ...p.varieties.flatMap((v) => [v.name, v.origin])].filter(Boolean).join(' · '))]));

/** The first variety whose name or origin matches, to show why a crop came up in a search. */
function varietyHit(p: Plant, q: string): string | null {
  if (!q || fold(p.name).includes(q)) return null;
  const v = p.varieties.find((x) => fold(x.name).includes(q) || (x.origin && fold(x.origin).includes(q)));
  return v ? `${v.name}${v.origin ? ` · ${v.origin}` : ''}` : null;
}

type Group = 'all' | (typeof CATEGORY_GROUPS)[number]['label'];

export function PlanPanel({ zone, selected, onChange }: { zone: Zone; selected: string[]; onChange: (ids: string[]) => void }) {
  const [group, setGroup] = useState<Group>('all');
  const [cat, setCat] = useState<Category | null>(null);
  const [query, setQuery] = useState('');
  const [goodOnly, setGoodOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const q = fold(useDeferredValue(query).trim());

  const rated = useMemo(() => new Map(PLANTS.map((p) => [p.id, rate(p, zone)])), [zone]);
  const sel = new Set(selected);
  const toggle = (id: string) => onChange(sel.has(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const addMany = (ids: string[]) => {
    const add = ids.filter((id) => PLANT_BY_ID[id] && (rated.get(id)?.rating ?? 0) >= 2 && !sel.has(id));
    if (add.length) onChange([...selected, ...add]);
  };

  const counts = { 3: 0, 2: 0, 1: 0, 0: 0 } as Record<number, number>;
  PLANTS.forEach((p) => p.category !== 'basics' && counts[rated.get(p.id)!.rating]++);

  const groupCats: Category[] = group === 'all' ? CATEGORY_ORDER : CATEGORY_GROUPS.find((g) => g.label === group)!.cats;
  const cats = q ? CATEGORY_ORDER : cat && groupCats.includes(cat) ? [cat] : groupCats;
  const visible = (p: Plant) => (!goodOnly || p.category === 'basics' || rated.get(p.id)!.rating >= 2) && (!q || HAYSTACK.get(p.id)!.includes(q));
  const sections = cats.map((c) => ({ c, list: PLANTS.filter((p) => p.category === c && visible(p)) })).filter((s) => s.list.length > 0);
  const found = sections.reduce((n, s) => n + s.list.length, 0);
  const picked = (cs: readonly Category[]) => selected.filter((id) => cs.includes(PLANT_BY_ID[id]?.category)).length;
  const chosen = selected.map((id) => PLANT_BY_ID[id]).filter((p): p is Plant => Boolean(p));

  return (
    <Section
      id="plan"
      eyebrow={<>Step 2 · {selected.length} selected</>}
      title={
        <>
          What to grow <em className="text-white/45">here</em>
        </>
      }
      aside={
        <p className="max-w-sm text-right text-[0.78rem] leading-relaxed text-fog">
          {PLANTS.length - 1} crops and {VARIETY_COUNT.toLocaleString()} varieties from around the world. {counts[3]} are excellent and {counts[2]} good fits for the {zone.name} zone, rated
          on winter chill, cold, summer heat, season length and bloom-time frost.
        </p>
      }
    >
      {/* Search + filter */}
      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search crops and varieties</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-fog" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search crops, varieties or places: “Armenian”, “Japan”, “Black Krim”…"
            className="w-full rounded-full border border-white/10 bg-black/30 py-3 pl-11 pr-10 text-[16px] text-white placeholder:text-white/35 focus:border-lime/50 focus:outline-none sm:text-sm"
            enterKeyHint="search"
            autoComplete="off"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-fog hover:text-white" aria-label="Clear search">
              <X className="size-4" />
            </button>
          )}
        </label>
        <label className="tab cursor-pointer self-start sm:self-auto">
          <input type="checkbox" checked={goodOnly} onChange={(e) => setGoodOnly(e.target.checked)} className="accent-[#c6f36a]" /> Good fits only
        </label>
      </div>

      {/* Starter sets */}
      <div className="scroll-x -mx-1 mb-4 flex items-center gap-2 overflow-x-auto px-1 pb-1">
        <span className="eyebrow mr-1 shrink-0">Starter sets</span>
        {PRESETS.map((p) => (
          <button key={p.label} type="button" onClick={() => addMany(p.ids)} className="chip shrink-0" title="Adds the crops in this set that are a good fit for your zone">
            <Plus className="size-3" /> {p.label}
          </button>
        ))}
        <button type="button" onClick={() => onChange(['basics'])} className="chip shrink-0 !text-fog">
          <RotateCcw className="size-3" /> Start over
        </button>
      </div>

      {/* Your plan tray */}
      {chosen.length > 0 && (
        <div className="mb-5 rounded-2xl border border-lime/15 bg-lime/[0.03] p-3">
          <p className="eyebrow mb-2 flex items-center justify-between">
            <span>Your plan · {chosen.length}</span>
            <span className="normal-case tracking-normal text-white/40">Tap a crop to remove it</span>
          </p>
          <div className="scroll-x -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
            {chosen.map((p) => {
              const Icon = CATEGORY_ICON[p.category];
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggle(p.id)}
                  className="group inline-flex shrink-0 items-center gap-1.5 rounded-full border border-lime/25 bg-lime/[0.07] py-1 pl-2 pr-1.5 text-[0.74rem] text-white transition hover:border-[#ff6b6b]/50 hover:bg-[#ff6b6b]/10"
                  aria-label={`Remove ${p.name}`}
                >
                  <Icon className="size-3.5 text-lime" /> {p.name}
                  <X className="size-3 text-white/40 group-hover:text-[#ff9b9b]" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Groups and categories */}
      {!q && (
        <>
          <div className="scroll-x -mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {(['all', ...CATEGORY_GROUPS.map((g) => g.label)] as Group[]).map((g) => {
              const n = g === 'all' ? selected.length : picked(CATEGORY_GROUPS.find((x) => x.label === g)!.cats);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGroup(g);
                    setCat(null);
                  }}
                  className={`tab shrink-0 ${group === g ? 'tab-on' : ''}`}
                >
                  {g === 'all' ? 'Everything' : g}
                  {n > 0 && (
                    // On the lime selected tab, a lime badge would vanish: flip it to a dark pill.
                    <span className={`tnum rounded-full px-1.5 text-[0.65rem] ${group === g ? 'bg-[#0b0f05] font-semibold text-lime' : 'bg-lime/20 text-lime'}`}>{n}</span>
                  )}
                </button>
              );
            })}
          </div>
          {group !== 'all' && groupCats.length > 1 && (
            <div className="scroll-x -mx-1 mb-5 flex gap-1.5 overflow-x-auto px-1 pb-1">
              <button type="button" onClick={() => setCat(null)} className={`chip shrink-0 ${cat === null ? '!border-white/30 !bg-white/10' : ''}`}>
                All {group.toLowerCase()}
              </button>
              {groupCats.map((c) => {
                const Icon = CATEGORY_ICON[c];
                return (
                  <button key={c} type="button" onClick={() => setCat(c)} className={`chip shrink-0 ${cat === c ? '!border-white/30 !bg-white/10' : ''}`}>
                    <Icon className="size-3.5" /> {CATEGORY_LABEL[c]}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
      {q && (
        <p className="mb-4 text-[0.8rem] text-fog" role="status">
          {found ? `${found} crop${found === 1 ? '' : 's'} match “${query.trim()}”` : `Nothing matches “${query.trim()}”. Try a crop, a variety or a country.`}
        </p>
      )}

      <div className="space-y-8">
        {sections.map(({ c, list }) => {
          const Icon = CATEGORY_ICON[c];
          const good = list.filter((p) => rated.get(p.id)!.rating >= 2 && !sel.has(p.id));
          const total = PLANTS.filter((p) => p.category === c).length;
          return (
            <div key={c}>
              <div className="mb-3 flex items-center gap-3">
                <span className="grid size-8 place-items-center rounded-xl bg-white/[0.04] text-lime">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.92rem] font-medium text-white">{CATEGORY_LABEL[c]}</p>
                  <p className="tnum text-[0.68rem] text-fog">
                    {total} crop{total === 1 ? '' : 's'}
                    {picked([c]) > 0 && <span className="text-lime"> · {picked([c])} in your plan</span>}
                  </p>
                </div>
                {c !== 'basics' && good.length > 0 && (
                  <button type="button" onClick={() => addMany(good.map((p) => p.id))} className="btn-ghost shrink-0 !py-1.5 !text-[0.72rem]">
                    <Plus className="size-3.5" /> Add {good.length} good fit{good.length === 1 ? '' : 's'}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {list.map((p) => (
                  <CropCard key={p.id} p={p} s={rated.get(p.id)!} on={sel.has(p.id)} hit={varietyHit(p, q)} onToggle={() => toggle(p.id)} onOpen={() => setOpen(p.id)} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <CropSheet p={open ? PLANT_BY_ID[open] : null} zone={zone} selected={open ? sel.has(open) : false} onToggle={() => open && toggle(open)} onClose={() => setOpen(null)} />
    </Section>
  );
}

function CropCard({ p, s, on, hit, onToggle, onOpen }: { p: Plant; s: Suitability; on: boolean; hit: string | null; onToggle: () => void; onOpen: () => void }) {
  const basics = p.category === 'basics';
  return (
    <div
      className={`plant-card group flex flex-col overflow-hidden rounded-2xl border transition ${
        on ? 'border-lime/50 bg-lime/[0.06] shadow-[0_0_0_1px_rgba(198,243,106,0.15),0_18px_40px_-24px_rgba(198,243,106,0.5)]' : 'border-white/[0.07] bg-white/[0.02] hover:border-white/20'
      } ${s.rating === 0 && !basics ? 'opacity-70' : ''}`}
    >
      <button type="button" aria-pressed={on} onClick={onToggle} className="flex flex-1 flex-col p-3.5 text-left">
        <span className="flex w-full items-start gap-3">
          <span className="min-w-0 flex-1">
            <span className="block text-[0.92rem] font-medium text-white">{p.name}</span>
            {p.latin && <span className="block truncate font-serif text-[0.82rem] italic text-white/45">{p.latin}</span>}
          </span>
          <span className={`grid size-7 shrink-0 place-items-center rounded-full transition ${on ? 'bg-lime text-[#0b0f05]' : 'border border-white/15 text-fog group-hover:text-white'}`}>
            {on ? <Check className="size-4" strokeWidth={3} /> : <Plus className="size-4" />}
          </span>
        </span>
        <span className="mt-2.5">{basics ? <span className="text-[0.7rem] text-lime">For every yard and garden</span> : <RatingBadge rating={s.rating} small />}</span>
        <span className="mt-2 line-clamp-3 text-[0.74rem] leading-snug text-fog">{basics ? p.blurb : s.reasons[0]}</span>
        {hit && <span className="mt-2 line-clamp-1 text-[0.7rem] text-ice">Variety: {hit}</span>}
      </button>
      <button type="button" onClick={onOpen} aria-label={`About ${p.name}: origin, varieties and research`} className="flex items-center gap-2 border-t border-white/[0.05] px-3.5 py-2.5 text-left text-[0.7rem] text-white/55 transition hover:bg-white/[0.03] hover:text-white">
        <Earth className="size-3.5 shrink-0 text-ice/70" />
        <span className="min-w-0 flex-1 truncate">{basics ? 'Year-round essentials' : p.origin}</span>
        {p.varieties.length > 0 && <span className="tnum shrink-0">{p.varieties.length} varieties</span>}
        <span className="flex shrink-0 items-center text-lime/80">
          About <ChevronRight className="size-3.5" />
        </span>
      </button>
    </div>
  );
}
