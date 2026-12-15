import type { ReactNode } from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import { RATING_LABEL, type Rating } from '../lib/engine';

export const RATING_COLOR: Record<Rating, string> = { 3: '#b6f36a', 2: '#3dd6b5', 1: '#ffb547', 0: '#ff6b6b' };

export function Section({
  id,
  eyebrow,
  title,
  aside,
  children,
  className = '',
}: {
  id: string;
  eyebrow: ReactNode;
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`reveal glass mt-5 scroll-mt-20 p-5 sm:p-7 ${className}`}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="display mt-1.5 text-[2.1rem] leading-[0.95] text-white sm:text-[2.7rem]">{title}</h2>
        </div>
        {aside}
      </header>
      {children}
    </section>
  );
}

export function RatingBadge({ rating, small = false }: { rating: Rating; small?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium ${small ? 'px-2 py-0.5 text-[0.7rem]' : 'px-2.5 py-1 text-xs'}`}
      style={{ color: RATING_COLOR[rating], borderColor: `${RATING_COLOR[rating]}55`, background: `${RATING_COLOR[rating]}12` }}
    >
      <span className="size-1.5 rounded-full" style={{ background: RATING_COLOR[rating] }} />
      {RATING_LABEL[rating]}
    </span>
  );
}

export function Stat({ label, value, sub, accent }: { label: string; value: ReactNode; sub?: ReactNode; accent?: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-3">
      <p className="eyebrow !text-[0.6rem]">{label}</p>
      <p className="tnum mt-1 text-xl font-medium tracking-tight text-white sm:text-[1.4rem]" style={accent ? { color: accent } : undefined}>
        {value}
      </p>
      {sub && <p className="mt-0.5 text-[0.72rem] leading-snug text-fog">{sub}</p>}
    </div>
  );
}

export const Skeleton = ({ className = '' }: { className?: string }) => <div className={`skeleton ${className}`} />;

export function ExtLink({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className={`link inline-flex items-baseline gap-0.5 ${className}`}>
      {children}
      <ArrowUpRight className="size-3 shrink-0 self-center opacity-70" aria-hidden />
    </a>
  );
}

export function ErrorNote({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ff7a59]/25 bg-[#ff7a59]/[0.06] px-4 py-3 text-sm text-[#ffc2b0]">
      <span>Couldn’t load {what} just now. The public service may be busy.</span>
      <button type="button" onClick={onRetry} className="btn-ghost">
        <RotateCcw className="size-3.5" /> Try again
      </button>
    </div>
  );
}
