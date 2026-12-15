import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, Download, LoaderCircle, Lock, MapPin, RotateCcw, ShieldCheck, SlidersHorizontal, X, type LucideIcon } from 'lucide-react';
import { CATEGORY_GROUPS, CATEGORY_LABEL, PLANTS, PLANT_BY_ID, type Category } from '../data/plants';
import { ZONES, ZONE_IDS, ZONE_LIST, type ZoneId } from '../data/zones';
import { CATEGORY_ICON } from '../lib/kinds';
import type { Loc } from '../lib/url-state';
import { Cancelled, startGuide, type GuideJob } from '../pdf/build-guide';
import { ALL_SECTIONS, GUIDE_SECTIONS, estimateGuide, isComplete, type GuideInput, type GuideSections } from '../pdf/guide-plan';

/** "complete" is the generic booklet: everything in, nothing about the reader added. "custom" unlocks every choice. */
type Edition = 'complete' | 'custom';
type CropMode = 'all' | 'plan' | 'groups';

const GROUPS: { label: string; cats: Category[] }[] = [{ label: 'Essentials', cats: ['basics'] }, ...CATEGORY_GROUPS];
const ALL_CATS: Category[] = GROUPS.flatMap((g) => g.cats);
const EVERYTHING = { zones: [...ZONE_IDS], plants: null, hideUnfit: false, sections: ALL_SECTIONS };

interface Props {
  open: boolean;
  onClose: () => void;
  /** The reader's spot, if they picked one. Only used when they choose to mark it, or for the "my zone" and "my plan" shortcuts. */
  loc: Loc | null;
  zoneId: ZoneId | null;
  planIds: string[];
}

const mb = (n: number) => `${(n / 1_048_576).toFixed(1)} MB`;
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function Toggle({ on, label, sub, onChange }: { on: boolean; label: string; sub?: string; onChange: (v: boolean) => void }) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-2.5 transition ${on ? 'border-lime/30 bg-lime/[0.05]' : 'border-white/[0.07] bg-white/[0.02]'}`}
    >
      <input type="checkbox" className="sr-only" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className={`grid size-5 shrink-0 place-items-center rounded-md border ${on ? 'border-lime bg-lime text-[#0b0f05]' : 'border-white/20'}`}>
        {on && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm text-white">{label}</span>
        {sub && <span className="block text-[0.72rem] leading-snug text-fog">{sub}</span>}
      </span>
    </label>
  );
}

function EditionCard({ on, Icon, title, sub, onPick }: { on: boolean; Icon: LucideIcon; title: string; sub: string; onPick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={`relative flex h-full flex-col rounded-2xl border p-3.5 text-left transition sm:p-4 ${on ? 'border-lime/50 bg-lime/[0.06] shadow-[0_0_0_1px_rgb(198_243_106/0.25)]' : 'border-white/[0.08] bg-white/[0.02] hover:border-white/20'}`}
    >
      <span className="flex items-center gap-2.5">
        <span className={`grid size-8 shrink-0 place-items-center rounded-xl ${on ? 'bg-lime text-[#0b0f05]' : 'bg-white/[0.06] text-white/70'}`}>
          <Icon className="size-4" />
        </span>
        <span className="flex-1 text-[0.95rem] font-medium text-white">{title}</span>
        <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${on ? 'border-lime bg-lime text-[#0b0f05]' : 'border-white/20'}`}>
          {on && <Check className="size-3" strokeWidth={3} />}
        </span>
      </span>
      <span className="mt-2 block text-[0.74rem] leading-snug text-fog">{sub}</span>
    </button>
  );
}

export function FieldGuideDialog({ open, onClose, loc, zoneId, planIds }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const job = useRef<GuideJob | null>(null);
  const [edition, setEdition] = useState<Edition>('complete');
  const [zones, setZones] = useState<ZoneId[]>([...ZONE_IDS]);
  const [cropMode, setCropMode] = useState<CropMode>('all');
  const [cats, setCats] = useState<Category[]>(ALL_CATS);
  const [hideUnfit, setHideUnfit] = useState(false);
  const [sections, setSections] = useState<GuideSections>(ALL_SECTIONS);
  // Off until the reader asks: the place name ends up in a file they may share.
  const [markSpot, setMarkSpot] = useState(false);
  const [paper, setPaper] = useState<'LETTER' | 'A4'>('LETTER');
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [err, setErr] = useState('');
  const [made, setMade] = useState<{ url: string; name: string; size: number; key: string } | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setErr('');
      d.showModal();
    } else if (!open && d.open) d.close();
  }, [open]);

  useEffect(
    () => () => {
      if (made) URL.revokeObjectURL(made.url);
    },
    [made],
  );

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  useEffect(() => () => job.current?.cancel(), []);

  const custom = edition === 'custom';
  const plan = useMemo(() => (loc ? planIds.filter((id) => PLANT_BY_ID[id]) : []), [loc, planIds]);
  const cm: CropMode = cropMode === 'plan' && plan.length === 0 ? 'all' : cropMode;
  const customPlants = useMemo<string[] | null>(
    () => (cm === 'plan' ? plan : cm === 'groups' && cats.length < ALL_CATS.length ? PLANTS.filter((p) => cats.includes(p.category)).map((p) => p.id) : null),
    [cm, plan, cats],
  );
  // The complete edition ignores every custom choice, so switching back to it is always one tap.
  const input = useMemo(() => (custom ? { zones, plants: customPlants, hideUnfit, sections } : EVERYTHING), [custom, zones, customPlants, hideUnfit, sections]);
  const pin = custom && markSpot && loc ? { lat: loc.lat, lon: loc.lon, label: loc.label } : null;
  const est = useMemo(() => estimateGuide(input), [input]);
  const complete = isComplete(input);
  const anySection = Object.values(input.sections).some(Boolean);
  const needsCrops = input.sections.crops || input.sections.year || input.sections.planning;
  const noCrops = needsCrops && input.plants !== null && input.plants.length === 0;
  const blocked = !anySection ? 'Pick at least one section.' : noCrops ? 'Pick at least one crop group.' : '';
  const seconds = Math.max(4, Math.round(est.pages * 0.055));
  const myZone = zoneId ? ZONES[zoneId] : null;
  // Identifies the current choices, so the button only offers "Build again" for the booklet that was just made.
  const key = JSON.stringify([input, paper, pin]);
  const fresh = made !== null && made.key === key;
  const phone = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, []);
  const quicker = myZone ? `just ${myZone.name}` : 'one or two zones';

  const reset = () => {
    setZones([...ZONE_IDS]);
    setCropMode('all');
    setCats(ALL_CATS);
    setHideUnfit(false);
    setSections(ALL_SECTIONS);
    setMarkSpot(false);
  };

  const toggleZone = (id: ZoneId) => setZones((z) => (z.includes(id) ? (z.length > 1 ? z.filter((x) => x !== id) : z) : [...z, id]));
  const toggleCat = (c: Category) => setCats((l) => (l.includes(c) ? l.filter((x) => x !== c) : [...l, c]));

  const cancel = () => job.current?.cancel();

  const close = () => {
    cancel();
    onClose();
  };

  const build = async () => {
    setBusy(true);
    setErr('');
    setElapsed(0);
    setMade(null);
    const g: GuideInput = { ...input, paper, pin, generated: new Date() };
    const j = startGuide(g);
    job.current = j;
    try {
      const blob = await j.promise;
      const url = URL.createObjectURL(blob);
      const name = `tehama-field-guide-${complete ? 'complete' : 'custom'}${pin ? `-${slug(pin.label)}` : ''}.pdf`;
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setMade({ url, name, size: blob.size, key });
    } catch (e) {
      if (!(e instanceof Cancelled)) {
        console.error(e);
        setErr('Something went wrong building the guide. Please try again, or choose fewer zones or crops.');
      }
    } finally {
      if (job.current === j) job.current = null;
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => {
        // A stray tap outside shouldn't throw away a long build; Esc and Cancel still stop it.
        if (e.target === ref.current && !busy) close();
      }}
      className="m-auto w-[min(95vw,38rem)] overflow-visible rounded-[28px] border border-white/10 bg-[#0b0e13] p-0 text-white shadow-[0_40px_120px_-20px_black]"
      aria-labelledby="guide-title"
    >
      <div className="flex max-h-[min(92dvh,56rem)] flex-col">
        <div className="relative shrink-0 overflow-hidden border-b border-white/[0.06] px-6 pb-4 pt-5">
          <div className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full bg-lime/10 blur-3xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow flex items-center gap-2">
                <BookOpen className="size-3" /> Interactive PDF booklet
              </p>
              <h2 id="guide-title" className="display mt-1 text-[2.3rem] leading-none">
                The <em className="text-gradient">Field Guide</em>
              </h2>
            </div>
            <button type="button" onClick={close} className="rounded-full p-2 text-fog hover:bg-white/5 hover:text-white" aria-label="Close">
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-6">
          <p className="text-[0.84rem] leading-relaxed text-white/60">
            Everything on this site in one booklet, with clickable contents, bookmarks, tick boxes and notes you can type in.
          </p>

          <div role="radiogroup" aria-label="Edition" className="grid gap-2 sm:grid-cols-2">
            <EditionCard
              on={!custom}
              Icon={ShieldCheck}
              title="Complete edition"
              sub="Everything, the same for everyone. Nothing about you or your location is added."
              onPick={() => setEdition('complete')}
            />
            <EditionCard
              on={custom}
              Icon={SlidersHorizontal}
              title="Customize"
              sub={loc ? 'Choose zones, crops and sections, and mark your spot on the maps if you like.' : 'Choose zones, crops and sections.'}
              onPick={() => setEdition('custom')}
            />
          </div>

          {!custom && (
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="eyebrow">What’s inside</p>
              <ul className="mt-2.5 grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
                {GUIDE_SECTIONS.map((o) => (
                  <li key={o.key} className="flex items-center gap-2 text-[0.8rem] text-white/80">
                    <Check className="size-3.5 shrink-0 text-lime" strokeWidth={3} />
                    {o.label}
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex items-start gap-2 border-t border-white/[0.06] pt-3 text-[0.74rem] leading-snug text-fog">
                <MapPin className="mt-0.5 size-3.5 shrink-0" />
                {loc
                  ? `Your spot (${loc.label}) is not marked, so this file is the same one anyone would get. To mark it on the maps, choose Customize.`
                  : 'No location or personal choices are added, so this file is the same one anyone would get.'}
              </p>
            </div>
          )}

          {custom && (
            <>
              <div className="flex items-center justify-between gap-3">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full px-3 py-1 font-mono text-[0.66rem] uppercase tracking-[0.14em] ${complete ? 'bg-lime text-[#0b0f05]' : 'border border-white/15 text-white/80'}`}>
                    {complete ? 'Everything included' : 'Custom edition'}
                  </span>
                  {pin && (
                    <span className="flex items-center gap-1 rounded-full border border-lime/30 px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.1em] text-lime">
                      <MapPin className="size-3" /> {pin.label}
                    </span>
                  )}
                </span>
                {(!complete || markSpot) && (
                  <button type="button" onClick={reset} className="flex items-center gap-1.5 text-[0.78rem] text-fog hover:text-white">
                    <RotateCcw className="size-3.5" /> Reset choices
                  </button>
                )}
              </div>

              {loc && (
                <fieldset>
                  <legend className="eyebrow mb-2">Your spot</legend>
                  <Toggle
                    on={markSpot}
                    onChange={setMarkSpot}
                    label="Mark my spot on the maps"
                    sub={`Adds a pin labeled “${loc.label}” to the cover and zone maps. Anyone you share the file with will see it.`}
                  />
                </fieldset>
              )}

              <fieldset>
                <div className="mb-2 flex items-baseline justify-between gap-3">
                  <legend className="eyebrow">Zones</legend>
                  <span className="flex gap-3 text-[0.74rem]">
                    {zones.length < 6 && (
                      <button type="button" className="text-lime hover:underline" onClick={() => setZones([...ZONE_IDS])}>
                        All six
                      </button>
                    )}
                    {myZone && !(zones.length === 1 && zones[0] === myZone.id) && (
                      <button type="button" className="text-lime hover:underline" onClick={() => setZones([myZone.id])}>
                        Just {myZone.name}
                      </button>
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ZONE_LIST.map((z) => {
                    const on = zones.includes(z.id);
                    return (
                      <button
                        key={z.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleZone(z.id)}
                        className={`chip ${on ? '!border-white/25 !bg-white/[0.08] !text-white' : '!text-white/45'}`}
                      >
                        <span className="size-2 rounded-full" style={{ background: on ? z.color : 'rgb(255 255 255 / 0.2)', boxShadow: on ? `0 0 8px ${z.color}` : 'none' }} />
                        {z.name}
                        {z.id === zoneId && <span className="font-mono text-[0.58rem] text-lime">YOURS</span>}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset>
                <legend className="eyebrow mb-2">Crops</legend>
                <div className="flex w-full rounded-full border border-white/10 bg-black/30 p-1">
                  {(
                    [
                      ['all', `All ${PLANTS.length - 1}`],
                      ...(plan.length ? [['plan', `My plan · ${plan.filter((id) => id !== 'basics').length}`]] : []),
                      ['groups', 'By group'],
                    ] as [CropMode, string][]
                  ).map(([m, label]) => (
                    <button key={m} type="button" onClick={() => setCropMode(m)} className={`seg flex-1 justify-center ${cm === m ? 'seg-on' : ''}`}>
                      {label}
                    </button>
                  ))}
                </div>
                {cm === 'groups' && (
                  <div className="mt-3 space-y-3">
                    <div className="flex gap-3 text-[0.74rem]">
                      <button type="button" className="text-lime hover:underline" onClick={() => setCats(ALL_CATS)}>
                        Select all
                      </button>
                      <button type="button" className="text-lime hover:underline" onClick={() => setCats([])}>
                        Clear
                      </button>
                    </div>
                    {GROUPS.map((g) => (
                      <div key={g.label}>
                        <p className="mb-1.5 text-[0.7rem] text-fog">{g.label}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {g.cats.map((c) => {
                            const on = cats.includes(c);
                            const Icon = CATEGORY_ICON[c];
                            return (
                              <button
                                key={c}
                                type="button"
                                aria-pressed={on}
                                onClick={() => toggleCat(c)}
                                className={`chip ${on ? '!border-lime/40 !bg-lime/[0.08] !text-white' : '!text-white/45'}`}
                              >
                                <Icon className={`size-3.5 ${on ? 'text-lime' : ''}`} />
                                {CATEGORY_LABEL[c]}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {cm === 'plan' && <p className="mt-2 text-[0.74rem] text-fog">The crops you picked in step 3, plus yard and garden basics if you chose them.</p>}
                <div className="mt-3">
                  <Toggle
                    on={hideUnfit}
                    onChange={setHideUnfit}
                    label="Leave out crops that won’t grow here"
                    sub={`Skips crops rated “not recommended” in ${zones.length === 1 ? 'the chosen zone' : 'every chosen zone'}`}
                  />
                </div>
              </fieldset>

              <fieldset>
                <legend className="eyebrow mb-2">Sections</legend>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {GUIDE_SECTIONS.map((o) => (
                    <Toggle key={o.key} on={sections[o.key]} label={o.label} sub={o.sub} onChange={(v) => setSections((s) => ({ ...s, [o.key]: v }))} />
                  ))}
                </div>
              </fieldset>
            </>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="eyebrow">Paper</span>
            <div className="flex rounded-full border border-white/10 bg-black/30 p-1">
              {(['LETTER', 'A4'] as const).map((p) => (
                <button key={p} type="button" onClick={() => setPaper(p)} className={`seg ${paper === p ? 'seg-on' : ''}`}>
                  {p === 'LETTER' ? 'US Letter' : 'A4'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-white/[0.06] bg-black/20 p-5 sm:p-6">
          <p className="tnum flex flex-wrap gap-x-3 gap-y-1 font-mono text-[0.68rem] text-white/60">
            <span className="text-white">~{est.pages.toLocaleString()} pages</span>
            <span>
              {input.zones.length} {input.zones.length === 1 ? 'zone' : 'zones'}
            </span>
            <span>{est.crops} crops</span>
            <span>{est.varieties.toLocaleString()} varieties</span>
            <span>{est.tasks.toLocaleString()} care dates</span>
          </p>
          {busy && (
            <div className="mt-3" role="status" aria-live="polite">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-gradient-to-r from-lime to-[#3dd6b5] transition-[width] duration-1000 ease-linear" style={{ width: `${Math.min(94, (elapsed / seconds) * 100)}%` }} />
              </div>
              <p className="mt-1.5 text-[0.72rem] text-fog">
                Laying out {est.pages.toLocaleString()} pages on your device · {elapsed}s. Usually about {seconds}s on a laptop; phones take longer.
              </p>
            </div>
          )}
          {phone && est.pages > 200 && !busy && !fresh && (
            <p className="mt-3 text-[0.74rem] leading-snug text-white/55">
              On a phone, a booklet this size can take a minute or two to build.{' '}
              {custom ? `Choosing ${quicker} makes it much quicker.` : `For a quicker build, choose Customize and pick ${quicker}.`}
            </p>
          )}
          {err && <p className="mt-3 text-sm text-[#ffb4a0]">{err}</p>}
          {blocked && !busy && <p className="mt-3 text-sm text-[#ffd59a]">{blocked}</p>}
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={build} disabled={busy || Boolean(blocked)} className="btn-lime flex-1 justify-center !py-3 !text-[0.95rem]">
              {busy ? <LoaderCircle className="size-5 animate-spin" /> : <Download className="size-5" />}
              {busy ? 'Building your guide…' : fresh ? 'Build again' : custom ? 'Build & download my guide' : 'Download the complete guide'}
            </button>
            {busy && (
              <button type="button" onClick={cancel} className="btn-ghost !px-4">
                Cancel
              </button>
            )}
          </div>
          {made && fresh && !busy && (
            <p className="mt-3 text-center text-[0.8rem] text-white/70" role="status">
              <Check className="mr-1 inline size-4 text-lime" /> Done, {mb(made.size)}. If it didn’t download,{' '}
              <a href={made.url} target="_blank" rel="noopener" className="link">
                open the guide
              </a>
              .
            </p>
          )}
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[0.7rem] text-fog">
            <Lock className="size-3" /> Made in your browser. Nothing is uploaded or saved.
          </p>
        </div>
      </div>
    </dialog>
  );
}
