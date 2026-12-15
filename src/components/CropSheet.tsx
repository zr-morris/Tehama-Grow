import { useEffect, useRef, type RefObject } from 'react';
import { Archive, ArrowUpRight, Check, CircleDot, Earth, Plus, X } from 'lucide-react';
import { CATEGORY_LABEL, type Fit, type Plant } from '../data/plants';
import type { Zone } from '../data/zones';
import { fitOf, rate, varietiesFor } from '../lib/engine';
import { familyLabel } from '../lib/brief';
import { CATEGORY_ICON } from '../lib/kinds';
import { RatingBadge } from './ui';

const FITS: Fit[] = ['valley', 'foothill', 'mountain'];

/** Full background, world varieties and research links for one crop. Opens as a bottom sheet on phones. */
export function CropSheet({ p, zone, selected, onToggle, onClose }: { p: Plant | null; zone: Zone; selected: boolean; onToggle: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (p && !d.open) d.showModal();
    if (!p && d.open) d.close();
    body.current?.scrollTo({ top: 0 });
  }, [p]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="sheet mx-auto mb-0 mt-auto w-full max-w-none overflow-hidden rounded-t-[28px] border border-white/10 bg-[#0b0e13] p-0 text-white shadow-[0_40px_120px_-20px_black] sm:m-auto sm:w-[min(94vw,50rem)] sm:rounded-[28px]"
      aria-labelledby="crop-title"
    >
      {p && <SheetBody p={p} zone={zone} selected={selected} onToggle={onToggle} onClose={onClose} bodyRef={body} />}
    </dialog>
  );
}

function SheetBody({
  p,
  zone,
  selected,
  onToggle,
  onClose,
  bodyRef,
}: {
  p: Plant;
  zone: Zone;
  selected: boolean;
  onToggle: () => void;
  onClose: () => void;
  bodyRef: RefObject<HTMLDivElement | null>;
}) {
  const r = rate(p, zone);
  const vars = varietiesFor(p, zone);
  const here = fitOf(zone);
  const Icon = CATEGORY_ICON[p.category];
  const fitting = vars.filter((v) => v.ok).length;
  return (
    <div className="flex max-h-[92dvh] flex-col sm:max-h-[86dvh]">
      <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/15 sm:hidden" aria-hidden />
      <header className="flex shrink-0 items-start gap-4 border-b border-white/[0.06] px-5 pb-4 pt-3 sm:px-7 sm:pt-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-lime/10 text-lime">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{CATEGORY_LABEL[p.category]}</p>
          <h2 id="crop-title" className="display mt-0.5 text-[2rem] leading-[0.95] sm:text-[2.5rem]">
            {p.name}
          </h2>
          {p.latin && <p className="mt-1 truncate font-serif text-[1.05rem] italic text-white/50">{p.latin}</p>}
        </div>
        <button type="button" onClick={onClose} className="-mr-2 rounded-full p-2 text-fog hover:bg-white/5 hover:text-white" aria-label="Close">
          <X className="size-5" />
        </button>
      </header>

      <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
        <div className="flex flex-wrap items-center gap-2">
          {p.category !== 'basics' && <RatingBadge rating={r.rating} />}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-xs text-white/70">
            <Earth className="size-3.5 text-ice" /> {p.origin}
          </span>
          {p.family !== '—' && <span className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-white/55">{familyLabel(p.family)}</span>}
          <span className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-white/55">{p.perennial ? 'Perennial' : 'Annual'}</span>
        </div>

        <p className="mt-4 text-[0.95rem] leading-relaxed text-white/80">{p.about}</p>

        {p.category !== 'basics' && (
          <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <p className="eyebrow mb-2">In the {zone.name} zone</p>
            <ul className="space-y-1.5">
              {[...r.reasons, ...r.tips].map((t) => (
                <li key={t} className="flex gap-2 text-[0.82rem] leading-relaxed text-white/75">
                  <CircleDot className="mt-1 size-3 shrink-0 text-lime" /> {t}
                </li>
              ))}
            </ul>
          </div>
        )}

        {vars.length > 0 && (
          <section className="mt-6">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h3 className="text-[0.95rem] font-medium text-white">Varieties from around the world</h3>
              <span className="tnum font-mono text-[0.68rem] text-fog">
                {fitting} of {vars.length} suit your zone
              </span>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {vars.map(({ v, ok, flag }) => (
                <li key={v.name} className={`rounded-2xl border p-3 ${ok ? 'border-white/[0.08] bg-white/[0.025]' : 'border-white/[0.04] opacity-55'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[0.86rem] font-medium leading-snug text-white">
                      {v.url ? (
                        <a href={v.url} target="_blank" rel="noreferrer noopener" className="hover:text-lime">
                          {v.name}
                          <ArrowUpRight className="ml-0.5 inline size-3 opacity-60" aria-label="(opens the variety page)" />
                        </a>
                      ) : (
                        v.name
                      )}
                    </p>
                    {v.chill ? <span className="tnum shrink-0 font-mono text-[0.62rem] text-fog">{v.chill} chill h</span> : null}
                  </div>
                  {v.origin && (
                    <p className="mt-0.5 flex items-center gap-1 text-[0.7rem] text-ice/80">
                      <Earth className="size-3 shrink-0" /> {v.origin}
                    </p>
                  )}
                  <p className="mt-1.5 text-[0.76rem] leading-relaxed text-white/65">{v.note}</p>
                  {flag && <p className={`mt-1 text-[0.7rem] ${ok ? 'text-[#ffcf85]' : 'text-[#ff9b9b]'}`}>{flag}</p>}
                  {v.fit && (
                    <p className="mt-2 flex gap-1">
                      {FITS.map((f) => {
                        const on = v.fit!.includes(f);
                        return (
                          <span
                            key={f}
                            className={`rounded-full px-1.5 py-px text-[0.6rem] capitalize ${
                              on ? (f === here ? 'bg-lime/15 text-lime' : 'bg-white/[0.07] text-white/70') : 'text-white/20 line-through'
                            }`}
                          >
                            {f}
                          </span>
                        );
                      })}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-6">
          <h3 className="mb-3 text-[0.95rem] font-medium text-white">Research &amp; further reading</h3>
          <ul className="divide-y divide-white/[0.05] overflow-hidden rounded-2xl border border-white/[0.07]">
            {p.refs.map((ref) => (
              <li key={ref.url}>
                <a href={ref.url} target="_blank" rel="noreferrer noopener" className="group flex items-center gap-3 px-4 py-3 transition hover:bg-white/[0.03]">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.85rem] text-white group-hover:text-lime">{ref.title}</span>
                    <span className="block text-[0.7rem] text-fog">
                      {ref.org}
                      {ref.archived && (
                        <span className="ml-1.5 inline-flex items-center gap-1 text-white/40">
                          · <Archive className="size-3" /> archived copy
                        </span>
                      )}
                    </span>
                  </span>
                  <ArrowUpRight className="size-4 shrink-0 text-fog group-hover:text-lime" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[0.68rem] leading-relaxed text-white/40">
            Every link was checked in December 2026. UC Davis and UC ANR crop pages block automated checks, so those open a dated Internet Archive copy.
          </p>
        </section>
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.06] px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-7">
        <span className="text-[0.75rem] text-fog">{selected ? 'In your plan' : 'Not in your plan yet'}</span>
        <button type="button" onClick={onToggle} className={selected ? 'btn-ghost' : 'btn-lime'}>
          {selected ? <Check className="size-4" /> : <Plus className="size-4" />}
          {selected ? 'Added · remove' : 'Add to my plan'}
        </button>
      </footer>
    </div>
  );
}
