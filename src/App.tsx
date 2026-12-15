import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, BookMarked, BookOpen, CalendarRange, CloudSun, Earth, FileDown, Lock, Mountain, Sprout, type LucideIcon } from 'lucide-react';
import { CalendarPanel } from './components/CalendarPanel';
import { FieldGuideDialog } from './components/FieldGuideDialog';
import { Footer } from './components/Footer';
import { GuidesPanel } from './components/GuidesPanel';
import { Dock, Header, Logo, scrollToId } from './components/Header';
import { LocationBar } from './components/LocationBar';
import { MapView } from './components/MapView';
import { NowPanel } from './components/NowPanel';
import { PdfDialog } from './components/PdfDialog';
import { PlanPanel } from './components/PlanPanel';
import { ZonePanel } from './components/ZonePanel';
import { PLACES, ZONE_EXAMPLE, nearestPlace, placeByName } from './data/places';
import { PLANTS, VARIETY_COUNT } from './data/plants';
import { ZONE_IDS, ZONE_LIST, type Zone, type ZoneId } from './data/zones';
import { fmtMd } from './lib/dates';
import { buildCalendar, zoneAt, type ZoneHit } from './lib/engine';
import { readHash, writeHash, type AppState, type Loc } from './lib/url-state';
import { ALL_SECTIONS, estimateGuide } from './pdf/guide-plan';

const QUICK = ['Corning', 'Red Bluff', 'Los Molinos', 'Rancho Tehama', 'Manton', 'Mineral'];

function hardinessFor(loc: Loc, fallback: string): string {
  const byZip = loc.zip ? PLACES.find((p) => p.zip === loc.zip)?.hardiness : undefined;
  if (byZip) return byZip;
  const { place, miles } = nearestPlace(loc.lat, loc.lon);
  return place.hardiness && miles < 4 ? place.hardiness : fallback;
}

export function App() {
  const [state, setState] = useState<AppState>(readHash);
  const [toast, setToast] = useState<string | null>(null);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  // Debounced: Safari throttles rapid history.replaceState calls (e.g. while dragging a slider).
  useEffect(() => {
    const t = setTimeout(() => writeHash(state), 250);
    return () => clearTimeout(t);
  }, [state]);

  useEffect(() => {
    const sync = () => setState(readHash());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const hit = useMemo(() => (state.loc ? zoneAt(state.loc.lat, state.loc.lon) : null), [state.loc]);
  const zone = hit?.zone ?? null;
  const items = useMemo(() => (zone ? buildCalendar(state.plants, zone) : []), [zone, state.plants]);
  const loc = hit ? state.loc : null;
  const hardiness = loc && zone ? hardinessFor(loc, zone.hardiness) : '';

  const setLoc = useCallback((l: Loc) => {
    if (!zoneAt(l.lat, l.lon)) {
      setToast('That spot is outside Tehama County. This planner covers Tehama County only.');
      return;
    }
    setState((s) => ({ ...s, loc: l }));
  }, []);

  const pickMap = useCallback(
    (lat: number, lon: number) => {
      const { place, miles } = nearestPlace(lat, lon);
      setLoc({ lat, lon, label: miles < 1.2 ? place.name : `Near ${place.name}` });
    },
    [setLoc],
  );

  const pickZone = useCallback(
    (id: ZoneId) => {
      const p = placeByName(ZONE_EXAMPLE[id]);
      if (p) setLoc({ lat: p.lat, lon: p.lon, label: p.name, zip: p.zip });
    },
    [setLoc],
  );

  const openPdf = useCallback(() => setPdfOpen(true), []);
  const openGuide = useCallback(() => setGuideOpen(true), []);
  const ready = Boolean(loc && zone && hit);

  return (
    <>
      <Header ready={ready} onPdf={openPdf} onGuide={openGuide} />
      <main className="mx-auto max-w-7xl px-4 pb-32 sm:px-6 sm:pb-12">
        <section id="top" className="grid scroll-mt-20 gap-5 pt-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8 lg:pt-10">
          <div className="flex min-w-0 flex-col justify-center">
            <p className="eyebrow flex items-center gap-2">
              <span className="live-dot" /> Tehama County, California · free &amp; open source
            </p>
            <h1 className="display mt-4 text-[3.4rem] leading-[0.9] text-white sm:text-[4.7rem] xl:text-[5.5rem]">
              Grow more.
              <br />
              <em className="text-gradient">Guess less.</em>
            </h1>
            <p className="mt-5 max-w-xl text-[1.02rem] leading-relaxed text-white/65">
              Drop a pin anywhere in Tehama County. You get your growing zone, live frost, chill and soil readings, and a care calendar for {PLANTS.length - 1} crops and{' '}
              {VARIETY_COUNT.toLocaleString()} varieties from around the world, timed to your spot and backed by university research you can click through. Take it outside as a PDF plan or the
              complete Field Guide. No sign-up, nothing stored.
            </p>
            <div className="mt-6">
              <LocationBar onPick={setLoc} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {QUICK.map((name) => {
                const p = placeByName(name);
                if (!p) return null;
                const z = zoneAt(p.lat, p.lon)?.zone;
                return (
                  <button key={name} type="button" className="chip" onClick={() => setLoc({ lat: p.lat, lon: p.lon, label: p.name, zip: p.zip })}>
                    <span className="size-2 rounded-full" style={{ background: z?.color, boxShadow: `0 0 8px ${z?.color}` }} />
                    {name}
                    {p.zip && <span className="font-mono text-[0.62rem] text-white/40">{p.zip}</span>}
                  </button>
                );
              })}
            </div>
            {!ready && (
              <button type="button" onClick={openGuide} className="group mt-4 flex w-fit items-center gap-2 text-left text-[0.82rem] text-white/55 hover:text-white">
                <BookMarked className="size-4 text-lime" />
                <span>
                  Or browse everything: <span className="text-white underline decoration-lime/50 underline-offset-4 group-hover:decoration-lime">download the Field Guide</span>
                </span>
              </button>
            )}
            {ready && <ResultCard className="mt-6 hidden lg:block" zone={zone!} loc={loc!} hit={hit!} onPdf={openPdf} />}
          </div>
          <div className="relative h-[62vh] min-h-[420px] overflow-hidden rounded-[28px] border border-white/[0.08] shadow-[0_40px_120px_-40px_rgb(0_0_0/0.9)] lg:h-[min(740px,calc(100dvh-7rem))]">
            <MapView loc={loc} zoneId={zone?.id ?? null} onPick={pickMap} onZone={pickZone} />
          </div>
          {ready && <ResultCard className="lg:hidden" zone={zone!} loc={loc!} hit={hit!} onPdf={openPdf} />}
        </section>

        {ready && loc && zone && hit ? (
          <>
            <ZonePanel zone={zone} hit={hit} loc={loc} hardiness={hardiness} />
            <NowPanel loc={loc} zone={zone} items={items} />
            <PlanPanel zone={zone} selected={state.plants} onChange={(plants) => setState((s) => ({ ...s, plants }))} />
            <CalendarPanel zone={zone} items={items} plantIds={state.plants} />
            <GuidesPanel zone={zone} plantIds={state.plants} canopy={state.canopy} onCanopy={(canopy) => setState((s) => ({ ...s, canopy }))} />
            <section className="reveal glass mt-5 flex flex-col items-start justify-between gap-5 overflow-hidden p-6 sm:flex-row sm:items-center sm:p-8">
              <div>
                <p className="eyebrow">Step 5 · take it outside</p>
                <h2 className="display mt-1.5 text-[2.2rem] leading-[0.95] text-white sm:text-[2.8rem]">
                  Your plan, <em className="text-gradient">on paper.</em>
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/60">
                  A printable PDF with your zone, a year-at-a-glance timeline, a month-by-month checklist and full plant guides. It’s built right here on your device, and nothing is
                  uploaded.
                </p>
              </div>
              <button type="button" onClick={openPdf} className="btn-lime !px-6 !py-3 !text-[0.95rem]">
                <FileDown className="size-5" /> Build my PDF
              </button>
            </section>
            <GuidePromo onGuide={openGuide} />
          </>
        ) : (
          <Intro onZone={pickZone} onGuide={openGuide} />
        )}
        <Footer />
      </main>
      <Dock ready={ready} onPdf={openPdf} />
      {ready && loc && hit && (
        <PdfDialog open={pdfOpen} onClose={() => setPdfOpen(false)} loc={loc} hit={hit} plantIds={state.plants} items={items} canopy={state.canopy} hardiness={hardiness} />
      )}
      <FieldGuideDialog open={guideOpen} onClose={() => setGuideOpen(false)} loc={loc} zoneId={zone?.id ?? null} planIds={state.plants} />
      {toast && (
        <div role="status" className="toast glass-strong fixed inset-x-4 top-20 z-50 mx-auto max-w-md rounded-2xl px-4 py-3 text-center text-sm text-white">
          {toast}
        </div>
      )}
    </>
  );
}

function ResultCard({ zone, loc, hit, onPdf, className = '' }: { zone: Zone; loc: Loc; hit: ZoneHit; onPdf: () => void; className?: string }) {
  return (
    <div key={`${loc.lat},${loc.lon}`} className={`toast glass-strong relative overflow-hidden rounded-3xl p-5 ${className}`}>
      <div className="pointer-events-none absolute -right-10 -top-16 size-48 rounded-full blur-3xl" style={{ background: `${zone.color}33` }} />
      <p className="eyebrow flex items-center gap-2">
        <span className="size-2 rounded-full" style={{ background: zone.color, boxShadow: `0 0 10px ${zone.color}` }} />
        {loc.label} {hit.inCounty ? '' : '· nearest county zone'}
      </p>
      <p className="mt-2 text-2xl font-medium tracking-tight text-white">
        {zone.name} <span className="display text-[1.7rem] italic text-white/55">zone</span>
      </p>
      <p className="mt-0.5 text-sm text-white/60">{zone.tagline}</p>
      <p className="tnum mt-3 font-mono text-[0.7rem] text-white/55">
        Last frost ~{fmtMd(zone.frost.last)} · {zone.chill.median.toLocaleString()} chill hours · {zone.frost.frostFreeDays} frost-free days
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => scrollToId('zone')} className="btn-ghost">
          <ArrowDown className="size-3.5" /> See my plan
        </button>
        <button type="button" onClick={onPdf} className="btn-lime">
          <FileDown className="size-4" /> PDF plan
        </button>
      </div>
    </div>
  );
}

const FEATURES: { Icon: LucideIcon; title: string; body: string }[] = [
  { Icon: Mountain, title: 'Six research-based zones', body: 'Drawn from a 90 m terrain model, the Sacramento River and decades of NOAA station records, from Corning’s olive groves to Mineral’s meadows.' },
  { Icon: CloudSun, title: 'Live conditions', body: 'Forecast frost and heat, this winter’s chill so far, soil temperature, NWS alerts and the USDA-mapped soil under your pin.' },
  { Icon: CalendarRange, title: 'A calendar that moves', body: 'Planting, pruning, spraying, pest traps and harvest are tied to your zone’s frost, soil and leaf-fall dates, so Manton runs weeks behind Corning.' },
  { Icon: Earth, title: 'A world of varieties', body: 'Heirlooms and landraces from Armenia to Japan to Oaxaca, each rated for your zone’s chill, heat and frost, with its origin story.' },
  { Icon: BookOpen, title: 'Research you can check', body: 'Every crop links to UC, Purdue, NC State and Clemson extension research, and pest and disease tasks link to their UC IPM guides.' },
  { Icon: Lock, title: 'Private by design', body: 'No accounts, cookies or tracking. Your plan lives in the page address; the PDF is built on your device.' },
];

function Intro({ onZone, onGuide }: { onZone: (id: ZoneId) => void; onGuide: () => void }) {
  return (
    <>
      <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="reveal glass !rounded-3xl p-5">
            <span className="grid size-9 place-items-center rounded-xl bg-lime/10 text-lime">
              <f.Icon className="size-[18px]" />
            </span>
            <p className="mt-3 text-[0.95rem] font-medium text-white">{f.title}</p>
            <p className="mt-1 text-[0.82rem] leading-relaxed text-white/60">{f.body}</p>
          </div>
        ))}
      </section>
      <section className="reveal glass mt-5 p-5 sm:p-7">
        <p className="eyebrow flex items-center gap-2">
          <Sprout className="size-3" /> Tehama County growing zones
        </p>
        <h2 className="display mt-1.5 text-[2.1rem] leading-[0.95] text-white sm:text-[2.7rem]">
          From valley orchards <em className="text-white/45">to mountain meadows</em>
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-white/60">Pick a zone to jump to a typical town in it, or search for your own address above.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ZONE_LIST.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => {
                onZone(z.id);
                scrollToId('top');
              }}
              className="plant-card group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-left hover:border-white/20"
            >
              <span className="absolute inset-y-0 left-0 w-1" style={{ background: z.color, boxShadow: `0 0 18px ${z.color}` }} />
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-base font-medium text-white">{z.name}</span>
                <span className="font-mono text-[0.62rem] text-white/45">{z.elevation}</span>
              </span>
              <span className="mt-0.5 block text-[0.8rem] text-white/60">{z.tagline}</span>
              <span className="mt-2 block text-[0.72rem] text-fog">{z.places}</span>
              <span className="tnum mt-3 flex gap-4 font-mono text-[0.66rem] text-white/55">
                <span>{z.chill.median.toLocaleString()} chill h</span>
                <span>{z.frost.frostFreeDays} frost-free days</span>
                <span>USDA {z.hardiness.split(' ')[0]}</span>
              </span>
            </button>
          ))}
        </div>
      </section>
      <GuidePromo onGuide={onGuide} />
    </>
  );
}

const COMPLETE = estimateGuide({ zones: [...ZONE_IDS], plants: null, hideUnfit: false, sections: ALL_SECTIONS });

const GUIDE_PERKS = ['Clickable contents', 'Bookmarks', 'Tick boxes', 'Type-in notes', 'Research links'];

/** The separate, always-available entry point to the Field Guide booklet. */
function GuidePromo({ onGuide }: { onGuide: () => void }) {
  return (
    <section className="reveal glass relative mt-5 overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full bg-lime/[0.07] blur-3xl" />
      <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12">
        <div className="min-w-0">
          <p className="eyebrow flex items-center gap-2">
            <BookMarked className="size-3" /> The Field Guide · interactive PDF
          </p>
          <h2 className="display mt-1.5 text-[2.2rem] leading-[0.95] text-white sm:text-[2.8rem]">
            Everything here, <em className="text-gradient">in one booklet.</em>
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/60">
            All six zones, {COMPLETE.crops} crops, {COMPLETE.varieties.toLocaleString()} world varieties and {COMPLETE.tasks.toLocaleString()} timed care dates in a{' '}
            {Math.floor(COMPLETE.pages / 50) * 50}-plus page booklet. Jump around from the contents, tick off jobs and type notes straight into the file. Take the complete edition,
            or trim it to your zones, crops and sections.
          </p>
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {GUIDE_PERKS.map((p) => (
              <li key={p} className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.1em] text-white/55">
                {p}
              </li>
            ))}
          </ul>
          <button type="button" onClick={onGuide} className="btn-lime mt-6 !px-6 !py-3 !text-[0.95rem]">
            <BookMarked className="size-5" /> Get the Field Guide
          </button>
        </div>
        <BookMock pages={Math.floor(COMPLETE.pages / 50) * 50} />
      </div>
    </section>
  );
}

function BookMock({ pages }: { pages: number }) {
  return (
    <div className="relative mx-auto hidden h-64 w-48 md:block" aria-hidden>
      <div className="absolute inset-0 translate-x-3 translate-y-2 rotate-[5deg] rounded-[14px] border border-white/10 bg-[#f6f7f9]/90" />
      <div className="absolute inset-0 -rotate-[4deg] overflow-hidden rounded-[14px] border border-white/15 bg-[#07090c] shadow-[0_30px_80px_-20px_black]">
        <div className="absolute -right-10 -top-10 size-40 rounded-full bg-lime/25 blur-2xl" />
        <div className="absolute -bottom-12 -left-8 size-36 rounded-full bg-[#3dd6b5]/20 blur-2xl" />
        <div className="absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-white/10 to-transparent" />
        <div className="relative flex h-full flex-col p-5">
          <Logo />
          <p className="display mt-auto text-[1.9rem] leading-[0.9] text-white">The Field Guide</p>
          <p className="display mt-1 text-[0.95rem] italic leading-tight text-lime">to growing in Tehama County</p>
          <div className="mt-4 flex h-1.5 overflow-hidden rounded-full">
            {ZONE_LIST.map((z) => (
              <span key={z.id} className="flex-1" style={{ background: z.color }} />
            ))}
          </div>
          <p className="mt-2 font-mono text-[0.5rem] uppercase tracking-[0.16em] text-white/50">Complete edition · {pages}+ pages</p>
        </div>
      </div>
    </div>
  );
}
