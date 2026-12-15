import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LoaderCircle, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { searchPlaces } from '../data/places';
import { zoneAt } from '../lib/engine';
import { geocode } from '../lib/live';
import type { Loc } from '../lib/url-state';

interface Option {
  key: string;
  label: string;
  sub: string;
  lat: number;
  lon: number;
  zip?: string;
  color?: string;
}

export function LocationBar({ onPick }: { onPick: (l: Loc) => void }) {
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [geo, setGeo] = useState<{ busy: boolean; msg: string }>({ busy: false, msg: '' });
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  const remoteOn = debounced.length >= 3 && !/^\d+$/.test(debounced);
  const remote = useQuery({
    queryKey: ['geocode', debounced],
    queryFn: ({ signal }) => geocode(debounced, signal),
    enabled: remoteOn,
    staleTime: Infinity,
  });

  const options = useMemo<Option[]>(() => {
    const local = searchPlaces(q).slice(0, 6);
    const fromPlaces = local.map((p) => {
      const z = zoneAt(p.lat, p.lon)?.zone;
      return { key: `p:${p.name}`, label: p.name, sub: [p.zip, z?.name].filter(Boolean).join(' · '), lat: p.lat, lon: p.lon, zip: p.zip, color: z?.color };
    });
    const fromGeo = (remoteOn && q.trim() === debounced ? (remote.data ?? []) : [])
      .filter((r) => !local.some((p) => p.name.toLowerCase() === r.label.toLowerCase()))
      .slice(0, 6)
      .map((r, i) => {
        const z = zoneAt(r.lat, r.lon)?.zone;
        return { key: `g:${i}:${r.lat}:${r.lon}`, label: r.label, sub: [r.sub || 'Tehama County', z?.name].filter(Boolean).join(' · '), lat: r.lat, lon: r.lon, color: z?.color };
      });
    return [...fromPlaces, ...fromGeo];
  }, [q, debounced, remoteOn, remote.data]);

  const choose = (o: Option) => {
    onPick({ lat: o.lat, lon: o.lon, label: o.label, zip: o.zip });
    setQ('');
    setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, options.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && options[active]) {
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeo({ busy: false, msg: 'This browser can’t share your location.' });
      return;
    }
    setGeo({ busy: true, msg: '' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        if (!zoneAt(lat, lon)) {
          setGeo({ busy: false, msg: 'You seem to be outside Tehama County. This planner covers Tehama County only, so try a town or address there.' });
          return;
        }
        setGeo({ busy: false, msg: '' });
        onPick({ lat, lon, label: 'My location' });
      },
      (err) =>
        setGeo({
          busy: false,
          msg: err.code === err.PERMISSION_DENIED ? 'Location permission is off. Search instead, or tap the map.' : 'Couldn’t get your location. Search instead, or tap the map.',
        }),
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
    );
  };

  const showList = open && q.trim().length > 0;
  const searching = remoteOn && remote.isFetching;

  return (
    <div ref={wrap} className="relative z-30">
      <div className="search-shell flex items-center gap-2 rounded-2xl p-1.5 pl-4">
        <Search className="size-4 shrink-0 text-fog" aria-hidden />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder="Town, ZIP code or street address"
          aria-label="Search for a town, ZIP code or address in Tehama County"
          role="combobox"
          aria-expanded={showList}
          aria-controls="place-results"
          autoComplete="off"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent py-2 text-[0.95rem] text-white placeholder:text-white/35 focus:outline-none"
        />
        {q && (
          <button type="button" onClick={() => setQ('')} className="rounded-full p-1.5 text-fog hover:text-white" aria-label="Clear search">
            <X className="size-4" />
          </button>
        )}
        <button type="button" onClick={locate} className="btn-lime shrink-0" disabled={geo.busy}>
          {geo.busy ? <LoaderCircle className="size-4 animate-spin" /> : <LocateFixed className="size-4" />}
          <span className="hidden sm:inline">Use my location</span>
        </button>
      </div>
      {geo.msg && <p className="mt-2 px-1 text-xs text-[#ffc2b0]">{geo.msg}</p>}
      {showList && (
        <ul id="place-results" role="listbox" className="glass-strong absolute inset-x-0 top-full mt-2 max-h-[22rem] overflow-auto rounded-2xl p-1.5 shadow-2xl">
          {options.map((o, i) => (
            <li key={o.key} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${i === active ? 'bg-white/[0.08]' : ''}`}
              >
                <MapPin className="size-4 shrink-0" style={{ color: o.color ?? '#8b93a3' }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-white">{o.label}</span>
                  <span className="block truncate text-xs text-fog">{o.sub}</span>
                </span>
              </button>
            </li>
          ))}
          {searching && (
            <li className="flex items-center gap-2 px-3 py-2.5 text-xs text-fog">
              <LoaderCircle className="size-3.5 animate-spin" /> Searching addresses…
            </li>
          )}
          {!searching && options.length === 0 && (
            <li className="px-3 py-2.5 text-xs text-fog">
              {/^\d+$/.test(q.trim()) ? 'No Tehama County ZIP code matches. Try a town name or tap the map.' : q.trim().length < 3 ? 'Keep typing…' : 'Nothing found in Tehama County. Try a nearby town, or tap the map.'}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
