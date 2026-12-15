import { useEffect, useRef, useState } from 'react';
import { Check, FileDown, LoaderCircle, Lock, X } from 'lucide-react';
import { PLANT_BY_ID } from '../data/plants';
import { gridElevationFt, type CalItem, type ZoneHit } from '../lib/engine';
import { useSoil } from '../lib/live';
import type { Loc } from '../lib/url-state';
import type { PdfSections } from '../pdf/PlanDoc';

const OPTIONS: { key: keyof PdfSections; label: string; sub: string }[] = [
  { key: 'timeline', label: 'Year at a glance', sub: 'Every task on one timeline' },
  { key: 'calendar', label: 'Month-by-month checklist', sub: 'With tick boxes for each task' },
  { key: 'guides', label: 'Grower’s guide', sub: 'Background, fit, world varieties, care steps, research links' },
  { key: 'water', label: 'Watering tables', sub: 'Gallons per week for each tree, vine and bush' },
  { key: 'sources', label: 'Sources', sub: 'Every research guide and data source, linked' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  loc: Loc;
  hit: ZoneHit;
  plantIds: string[];
  items: CalItem[];
  canopy: number;
  hardiness: string;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';

export function PdfDialog({ open, onClose, loc, hit, plantIds, items, canopy, hardiness }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const soil = useSoil(loc.lat, loc.lon);
  const [sections, setSections] = useState<PdfSections>({ timeline: true, calendar: true, guides: true, water: true, sources: true });
  const [paper, setPaper] = useState<'LETTER' | 'A4'>('LETTER');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [made, setMade] = useState<{ url: string; name: string } | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setMade(null);
      setErr('');
      d.showModal();
    } else if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => () => {
    if (made) URL.revokeObjectURL(made.url);
  }, [made]);

  const plants = plantIds.map((id) => PLANT_BY_ID[id]).filter(Boolean);

  const build = async () => {
    setBusy(true);
    setErr('');
    try {
      const { renderPlanPdf } = await import('../pdf/PlanDoc');
      const blob = await renderPlanPdf({
        loc,
        hit,
        plants,
        items,
        canopy,
        hardiness,
        elevationFt: gridElevationFt(loc.lat, loc.lon),
        soil: soil.data ?? null,
        sections,
        paper,
        generated: new Date(),
      });
      const url = URL.createObjectURL(blob);
      const name = `tehama-grow-${slug(loc.label)}.pdf`;
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setMade({ url, name });
    } catch (e) {
      console.error(e);
      setErr('Something went wrong building the PDF. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-[min(94vw,31rem)] overflow-visible rounded-[28px] border border-white/10 bg-[#0b0e13] p-0 text-white shadow-[0_40px_120px_-20px_black]"
      aria-labelledby="pdf-title"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">
              {loc.label} · {hit.zone.name} zone
            </p>
            <h2 id="pdf-title" className="display mt-1 text-[2.1rem] leading-none">
              Build your <em className="text-gradient">PDF plan</em>
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-fog hover:bg-white/5 hover:text-white" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <p className="mt-2 text-[0.82rem] text-white/60">
          {plants.length} plant{plants.length === 1 ? '' : 's'} · {items.length} tasks. The cover page always includes your zone, frost dates, chill, soil and fit ratings.
        </p>

        <fieldset className="mt-5 space-y-1.5">
          <legend className="eyebrow mb-2">Include</legend>
          {OPTIONS.map((o) => {
            const disabled = o.key === 'water' && !sections.guides;
            const on = sections[o.key] && !disabled;
            return (
              <label
                key={o.key}
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-2.5 transition ${on ? 'border-lime/30 bg-lime/[0.05]' : 'border-white/[0.07] bg-white/[0.02]'} ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  disabled={disabled}
                  onChange={(e) => setSections((s) => ({ ...s, [o.key]: e.target.checked }))}
                />
                <span className={`grid size-5 shrink-0 place-items-center rounded-md border ${on ? 'border-lime bg-lime text-[#0b0f05]' : 'border-white/20'}`}>
                  {on && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm text-white">{o.label}</span>
                  <span className="block text-[0.72rem] text-fog">{o.sub}</span>
                </span>
              </label>
            );
          })}
        </fieldset>

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="eyebrow">Paper</span>
          <div className="flex rounded-full border border-white/10 bg-black/30 p-1">
            {(['LETTER', 'A4'] as const).map((p) => (
              <button key={p} type="button" onClick={() => setPaper(p)} className={`seg ${paper === p ? 'seg-on' : ''}`}>
                {p === 'LETTER' ? 'US Letter' : 'A4'}
              </button>
            ))}
          </div>
        </div>

        {err && <p className="mt-4 text-sm text-[#ffb4a0]">{err}</p>}

        <button type="button" onClick={build} disabled={busy} className="btn-lime mt-5 w-full justify-center !py-3 !text-[0.95rem]">
          {busy ? <LoaderCircle className="size-5 animate-spin" /> : <FileDown className="size-5" />}
          {busy ? 'Building on your device…' : made ? 'Build again' : 'Build & download PDF'}
        </button>
        {made && (
          <p className="mt-3 text-center text-[0.8rem] text-white/70" role="status">
            <Check className="mr-1 inline size-4 text-lime" /> Done. If it didn’t download,{' '}
            <a href={made.url} target="_blank" rel="noopener" className="link">
              open the PDF
            </a>
            .
          </p>
        )}
        <p className="mt-4 flex items-center justify-center gap-1.5 text-[0.7rem] text-fog">
          <Lock className="size-3" /> Made in your browser. Nothing is uploaded or saved.
        </p>
      </div>
    </dialog>
  );
}
