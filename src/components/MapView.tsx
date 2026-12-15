import { useEffect, useRef, useState } from 'react';
import { AttributionControl, MapLibreMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { Layers2, RotateCcw } from 'lucide-react';
import { ZONE_LIST, type ZoneId } from '../data/zones';
import { TEHAMA_BBOX } from '../lib/engine';
import type { Loc } from '../lib/url-state';

// Bundlers break MapLibre's own worker lookup, so point it at the copy Vite emits.
setWorkerUrl(workerUrl);

const STYLE = 'https://tiles.openfreemap.org/styles/dark';
const DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const COUNTY: [[number, number], [number, number]] = [
  [TEHAMA_BBOX.west, TEHAMA_BBOX.south],
  [TEHAMA_BBOX.east, TEHAMA_BBOX.north],
];
const zoneColor = ['match', ['get', 'zone'], ...ZONE_LIST.flatMap((z) => [z.id, z.color]), '#888888'];

interface Props {
  loc: Loc | null;
  zoneId: ZoneId | null;
  onPick: (lat: number, lon: number) => void;
  onZone: (id: ZoneId) => void;
}

export function MapView({ loc, zoneId, onPick, onZone }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const pick = useRef(onPick);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // Collapsed on phones so the legend doesn't cover the map.
  const [legend, setLegend] = useState(() => typeof window === 'undefined' || !window.matchMedia('(max-width: 640px)').matches);

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!box.current) return;
    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container: box.current,
        style: STYLE,
        bounds: COUNTY,
        fitBoundsOptions: { padding: 24 },
        pitch: 38,
        maxPitch: 75,
        attributionControl: false,
        cooperativeGestures: window.matchMedia('(pointer: coarse)').matches,
        maxBounds: [
          [-124.8, 38.8],
          [-119.7, 41.4],
        ],
      });
    } catch {
      setFailed(true);
      return;
    }
    mapRef.current = map;
    map.addControl(new AttributionControl({ compact: true }), 'bottom-right');
    map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');
    map.on('load', () => {
      const before = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
      map.addSource('dem-hs', {
        type: 'raster-dem',
        tiles: [DEM],
        tileSize: 256,
        encoding: 'terrarium',
        maxzoom: 13,
        attribution: '<a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">Terrain Tiles</a>',
      });
      map.addSource('dem', { type: 'raster-dem', tiles: [DEM], tileSize: 256, encoding: 'terrarium', maxzoom: 13 });
      map.addLayer(
        {
          id: 'hillshade',
          type: 'hillshade',
          source: 'dem-hs',
          paint: { 'hillshade-exaggeration': 0.45, 'hillshade-shadow-color': '#000000', 'hillshade-highlight-color': '#525c6e', 'hillshade-accent-color': '#0b0f14' },
        },
        before,
      );
      map.addSource('zones', { type: 'geojson', data: new URL('data/tehama-zones.geojson', document.baseURI).href });
      map.addLayer({ id: 'zone-fill', type: 'fill', source: 'zones', filter: ['has', 'zone'] as never, paint: { 'fill-color': zoneColor as never, 'fill-opacity': 0.24 } }, before);
      map.addLayer({ id: 'zone-line', type: 'line', source: 'zones', filter: ['has', 'zone'] as never, paint: { 'line-color': zoneColor as never, 'line-opacity': 0.55, 'line-width': 0.6 } }, before);
      map.addLayer({ id: 'river', type: 'line', source: 'zones', filter: ['==', ['get', 'kind'], 'river'] as never, paint: { 'line-color': '#4cc9f0', 'line-width': 1.8, 'line-opacity': 0.85 } }, before);
      map.addLayer({ id: 'county', type: 'line', source: 'zones', filter: ['==', ['get', 'kind'], 'county'] as never, paint: { 'line-color': '#eef2f8', 'line-width': 1.4, 'line-opacity': 0.75, 'line-dasharray': [3, 2] } });
      map.setTerrain({ source: 'dem', exaggeration: 1.4 });
      setReady(true);
    });
    map.on('click', (e) => pick.current(e.lngLat.lat, e.lngLat.lng));
    return () => {
      map.remove();
      mapRef.current = null;
      marker.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!loc) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (!marker.current) {
      const el = document.createElement('div');
      el.className = 'pin';
      el.innerHTML = '<span></span>';
      marker.current = new Marker({ element: el, anchor: 'center' });
    }
    marker.current.setLngLat([loc.lon, loc.lat]).addTo(map);
    const inView = map.getBounds().contains([loc.lon, loc.lat]) && map.getZoom() >= 9.5;
    if (!inView) map.flyTo({ center: [loc.lon, loc.lat], zoom: 11, pitch: 55, bearing: -10, duration: 2400, essential: true });
  }, [loc, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !map.getLayer('zone-fill')) return;
    const is = ['==', ['get', 'zone'], zoneId ?? ''];
    map.setPaintProperty('zone-fill', 'fill-opacity', (zoneId ? ['case', is, 0.42, 0.1] : 0.24) as never);
    map.setPaintProperty('zone-line', 'line-width', (zoneId ? ['case', is, 1.6, 0.5] : 0.6) as never);
  }, [zoneId, ready]);

  const resetView = () => mapRef.current?.fitBounds(COUNTY, { padding: 24, pitch: 38, bearing: 0, duration: 1600 });

  return (
    <div className="relative h-full w-full bg-[#080b10]">
      {/* Inline position: maplibre-gl.css sets .maplibregl-map { position: relative } outside Tailwind's layers, which would beat `absolute`. */}
      <div ref={box} style={{ position: 'absolute', inset: 0 }} aria-label="Map of Tehama County growing zones. Tap or click to drop a pin." />
      {!ready && !failed && <div className="skeleton pointer-events-none absolute inset-0 !rounded-none opacity-60" />}
      {failed && (
        <div className="absolute inset-0 grid place-items-center p-8 text-center text-sm text-fog">
          This device can’t draw the 3D map (WebGL is off). Search for a town, ZIP code or address instead.
        </div>
      )}
      <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-2">
        <div className="glass-strong pointer-events-auto rounded-2xl p-1.5">
          <button
            type="button"
            onClick={() => setLegend((v) => !v)}
            className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-white/90 hover:bg-white/5"
            aria-expanded={legend}
          >
            <Layers2 className="size-3.5" /> Growing zones
          </button>
          {legend && (
            <ul className="mt-1 space-y-0.5 pb-1">
              {ZONE_LIST.map((z) => (
                <li key={z.id}>
                  <button
                    type="button"
                    onClick={() => onZone(z.id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1 text-left text-[0.72rem] transition hover:bg-white/5 ${zoneId === z.id ? 'bg-white/[0.07] text-white' : 'text-white/70'}`}
                  >
                    <span className="size-2.5 rounded-[4px]" style={{ background: z.color, boxShadow: `0 0 10px ${z.color}88` }} />
                    {z.name}
                    <span className="ml-auto pl-3 font-mono text-[0.62rem] text-white/40">{z.elevation}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2">
        <button type="button" onClick={resetView} className="glass-strong pointer-events-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.72rem] text-white/80 hover:text-white">
          <RotateCcw className="size-3" /> Whole county
        </button>
        {!loc && <span className="glass-strong rounded-full px-3 py-1.5 text-[0.72rem] text-lime">Tap the map to drop a pin</span>}
      </div>
    </div>
  );
}
