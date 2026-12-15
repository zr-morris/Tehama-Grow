import { useState } from 'react';
import { BookMarked, BookOpen, CalendarRange, Check, CloudSun, FileDown, MapPinned, Mountain, Share2, Sprout, type LucideIcon } from 'lucide-react';

export const NAV: { id: string; label: string; Icon: LucideIcon }[] = [
  { id: 'top', label: 'Map', Icon: MapPinned },
  { id: 'zone', label: 'Zone', Icon: Mountain },
  { id: 'now', label: 'Now', Icon: CloudSun },
  { id: 'plan', label: 'Plan', Icon: Sprout },
  { id: 'calendar', label: 'Calendar', Icon: CalendarRange },
  { id: 'guides', label: 'Guides', Icon: BookOpen },
];

/** Scrolls without touching location.hash, which holds the app state. */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

export function Logo({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="lg-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e4ff9a" />
          <stop offset="1" stopColor="#3dd6b5" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#0d1210" stroke="url(#lg-a)" strokeOpacity="0.5" />
      <path d="M5 23.5c3.2-4.6 6-6.9 8.6-6.9 2.9 0 4 2.6 6.6 2.6 2 0 4-1.3 6.8-4.4" fill="none" stroke="url(#lg-a)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M16 15.5V9.2m0 0c0-2.6 2-4.4 5-4.4 0 2.7-2 4.4-5 4.4Zm0 1.9c0-2-1.6-3.4-4-3.4 0 2.1 1.6 3.4 4 3.4Z" fill="url(#lg-a)" />
    </svg>
  );
}

function useShare() {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: 'My Tehama County grow plan', url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* share sheet dismissed */
    }
  };
  return { copied, share };
}

export function Header({ ready, onPdf, onGuide }: { ready: boolean; onPdf: () => void; onGuide: () => void }) {
  const { copied, share } = useShare();
  return (
    <header className="topbar sticky top-0 z-40">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <button type="button" onClick={() => scrollToId('top')} className="flex items-center gap-2.5" aria-label="Tehama Grow, back to top">
          <Logo />
          <span className="flex items-baseline gap-1.5">
            <span className="display text-[1.45rem] leading-none text-white">Tehama</span>
            <span className="font-mono text-[0.68rem] uppercase tracking-[0.2em] text-lime">Grow</span>
          </span>
        </button>
        {ready && (
          <nav className="ml-6 hidden items-center gap-0.5 lg:flex" aria-label="Sections">
            {NAV.slice(1).map((n) => (
              <button key={n.id} type="button" onClick={() => scrollToId(n.id)} className="rounded-full px-3 py-1.5 text-[0.8rem] text-white/60 transition hover:bg-white/[0.06] hover:text-white">
                {n.label}
              </button>
            ))}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-2">
          {ready && (
            <button type="button" onClick={share} className="btn-ghost hidden sm:inline-flex" aria-live="polite">
              {copied ? <Check className="size-3.5 text-lime" /> : <Share2 className="size-3.5" />}
              {copied ? 'Link copied' : 'Share'}
            </button>
          )}
          <button type="button" onClick={onGuide} className="btn-ghost" title="Everything on this site as an interactive PDF booklet">
            <BookMarked className="size-3.5 text-lime" />
            Field guide
          </button>
          <button type="button" onClick={onPdf} disabled={!ready} className="btn-lime hidden sm:inline-flex" title={ready ? 'Build a PDF of your plan' : 'Pick a location first'}>
            <FileDown className="size-4" /> PDF plan
          </button>
        </div>
      </div>
    </header>
  );
}

/** Thumb-reach section switcher for phones. */
export function Dock({ ready, onPdf }: { ready: boolean; onPdf: () => void }) {
  const { copied, share } = useShare();
  if (!ready) return null;
  return (
    <nav className="dock fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 sm:hidden" aria-label="Sections">
      <div className="glass-strong flex w-full max-w-md items-center justify-between rounded-[22px] p-1.5">
        {NAV.filter((n) => n.id !== 'guides').map((n) => (
          <button key={n.id} type="button" onClick={() => scrollToId(n.id)} className="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[0.62rem] text-white/60 active:bg-white/10">
            <n.Icon className="size-[18px]" />
            {n.label}
          </button>
        ))}
        <button type="button" onClick={share} className="flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[0.62rem] text-white/60 active:bg-white/10">
          {copied ? <Check className="size-[18px] text-lime" /> : <Share2 className="size-[18px]" />}
          Share
        </button>
        <button type="button" onClick={onPdf} className="flex flex-1 flex-col items-center gap-0.5 rounded-2xl bg-lime py-1.5 text-[0.62rem] font-semibold text-[#0b0f05]">
          <FileDown className="size-[18px]" />
          PDF
        </button>
      </div>
    </nav>
  );
}
