import { Document, Font, Link, Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer';
import g400 from '@fontsource/geist/files/geist-latin-400-normal.woff?url';
import g500 from '@fontsource/geist/files/geist-latin-500-normal.woff?url';
import g600 from '@fontsource/geist/files/geist-latin-600-normal.woff?url';
import g700 from '@fontsource/geist/files/geist-latin-700-normal.woff?url';
import m400 from '@fontsource/geist-mono/files/geist-mono-latin-400-normal.woff?url';
import m500 from '@fontsource/geist-mono/files/geist-mono-latin-500-normal.woff?url';
import s400 from '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff?url';
import s400i from '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff?url';
import { CATEGORY_LABEL, type Plant, type TaskKind } from '../data/plants';
import { DATA_SOURCES, SOURCES, type Source } from '../data/sources';
import type { Zone } from '../data/zones';
import { MONTHS, MONTHS_LONG, MONTH_START, fmtMd, fmtRange } from '../lib/dates';
import { RATING_LABEL, overlapsMonth, rate, segments, startsInMonth, tasksFor, varietiesFor, waterNeeds, type CalItem, type Rating, type ZoneHit } from '../lib/engine';
import { whyWhen } from '../lib/explain';
import { familyLabel, monthOf, pestWatch, rotationGroups, shortOrg, waterNoun } from '../lib/brief';
import { CATEGORY_ORDER, KIND } from '../lib/kinds';
import type { Soil } from '../lib/live';
import { phLabel, soilNotes } from '../lib/soil';
import type { Loc } from '../lib/url-state';

export interface PdfSections {
  timeline: boolean;
  calendar: boolean;
  guides: boolean;
  water: boolean;
  sources: boolean;
}

export interface PlanInput {
  loc: Loc;
  hit: ZoneHit;
  plants: Plant[];
  items: CalItem[];
  canopy: number;
  hardiness: string;
  elevationFt: number | null;
  soil: Soil | null;
  sections: PdfSections;
  paper: 'LETTER' | 'A4';
  generated: Date;
}

let fontsReady = false;
function registerFonts() {
  if (fontsReady) return;
  fontsReady = true;
  const abs = (u: string) => new URL(u, document.baseURI).href;
  Font.register({
    family: 'Geist',
    fonts: [
      { src: abs(g400), fontWeight: 400 },
      { src: abs(g500), fontWeight: 500 },
      { src: abs(g600), fontWeight: 600 },
      { src: abs(g700), fontWeight: 700 },
    ],
  });
  Font.register({
    family: 'GeistMono',
    fonts: [
      { src: abs(m400), fontWeight: 400 },
      { src: abs(m500), fontWeight: 500 },
    ],
  });
  Font.register({
    family: 'Serif',
    fonts: [
      { src: abs(s400), fontWeight: 400 },
      { src: abs(s400i), fontWeight: 400, fontStyle: 'italic' },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
}

/** Print-safe (darker) versions of the on-screen colors. */
const PK: Record<TaskKind, string> = {
  plant: '#4d7c0f',
  sow: '#65a30d',
  prune: '#c2410c',
  spray: '#1d4ed8',
  pest: '#dc2626',
  thin: '#db2777',
  harvest: '#ca8a04',
  water: '#0284c7',
  feed: '#16a34a',
  protect: '#7c3aed',
  tend: '#0f766e',
};
const RC: Record<Rating, string> = { 3: '#3f6212', 2: '#0f766e', 1: '#b45309', 0: '#b91c1c' };
const C = { ink: '#14171c', muted: '#5f6875', faint: '#949ba6', line: '#e3e6eb', soft: '#f4f5f7', accent: '#3f6212' };
const pct = (d: number) => `${(d / 365) * 100}%`;

// No lineHeight anywhere: @react-pdf/layout 5.2 re-resolves already-resolved styles when it lays a page out again,
// multiplying a lineHeight by the font size each time, until long plans crash. The fonts' own 1.3 spacing is used instead.
const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 56, paddingHorizontal: 44, fontFamily: 'Geist', fontSize: 9, color: C.ink },
  brand: { fontFamily: 'GeistMono', fontSize: 6.8, letterSpacing: 1.4, color: C.muted, textTransform: 'uppercase' },
  eyebrow: { fontFamily: 'GeistMono', fontSize: 6.5, letterSpacing: 1.1, color: C.muted, textTransform: 'uppercase' },
  h1: { fontFamily: 'Serif', fontSize: 42, marginBottom: -9 },
  h2: { fontFamily: 'Serif', fontSize: 27, marginTop: 1, marginBottom: 4 },
  h3: { fontSize: 11, fontWeight: 600, marginTop: 14, marginBottom: 5 },
  body: { fontSize: 9, color: '#2b3038' },
  small: { fontSize: 7.5, color: C.muted },
  mono: { fontFamily: 'GeistMono', fontSize: 7.3, color: C.muted },
  foot: { fontFamily: 'GeistMono', fontSize: 6.5, color: C.faint, letterSpacing: 0.4 },
  bulletRow: { flexDirection: 'row', marginBottom: 3 },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 4, marginRight: 7 },
});

function Footer({ label }: { label: string }) {
  return (
    <View fixed style={{ position: 'absolute', bottom: 24, left: 44, right: 44, flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 0.5, borderTopColor: C.line, paddingTop: 6 }}>
      <Text style={s.foot}>{label}</Text>
      <Text style={s.foot} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  );
}

function Bullet({ color, children }: { color: string; children: string }) {
  return (
    <View style={s.bulletRow} wrap={false}>
      <View style={[s.dot, { backgroundColor: color }]} />
      <Text style={[s.body, { flex: 1 }]}>{children}</Text>
    </View>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={{ width: '33.33%', padding: 3 }}>
      <View style={{ borderWidth: 0.6, borderColor: C.line, borderRadius: 6, paddingVertical: 7, paddingHorizontal: 9, minHeight: 52 }}>
        <Text style={s.eyebrow}>{label}</Text>
        <Text style={{ fontSize: 14, fontWeight: 500, marginTop: 2 }}>{value}</Text>
        {sub ? <Text style={[s.small, { fontSize: 6.8 }]}>{sub}</Text> : null}
      </View>
    </View>
  );
}

function Cover({ d, zone, label }: { d: PlanInput; zone: Zone; label: string }) {
  const f = zone.frost;
  const coords = `${d.loc.lat.toFixed(4)}° N, ${Math.abs(d.loc.lon).toFixed(4)}° W`;
  const growing = d.plants.filter((p) => p.category !== 'basics');
  return (
    <Page size={d.paper} style={s.page}>
      <Footer label={label} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={s.brand}>Tehama Grow · garden &amp; orchard planner</Text>
        <Text style={s.brand}>{d.generated.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</Text>
      </View>
      <View style={{ marginTop: 26 }}>
        <Text style={s.h1}>Garden &amp; orchard plan</Text>
        <Text style={[s.h1, { fontStyle: 'italic', color: C.muted }]}>{d.loc.label}</Text>
      </View>
      <Text style={[s.mono, { marginTop: 8 }]}>
        {coords}
        {d.elevationFt !== null ? ` · about ${Math.round(d.elevationFt / 10) * 10} ft` : ''} · USDA hardiness zone {d.hardiness}
      </Text>

      <View style={{ marginTop: 16, flexDirection: 'row', borderRadius: 8, backgroundColor: C.soft, padding: 12 }}>
        <View style={{ width: 5, borderRadius: 3, backgroundColor: zone.color, marginRight: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={s.eyebrow}>Growing zone</Text>
          <Text style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>{zone.name} zone</Text>
          <Text style={{ fontFamily: 'Serif', fontStyle: 'italic', fontSize: 12.5, color: C.muted }}>{zone.tagline}</Text>
          <Text style={[s.small, { marginTop: 3 }]}>
            {zone.places} · {zone.elevation}
          </Text>
        </View>
      </View>
      {!d.hit.inCounty && <Text style={[s.small, { marginTop: 6 }]}>This spot is on the county line, so the nearest Tehama County zone is used.</Text>}
      <Text style={[s.body, { marginTop: 10 }]}>{zone.description}</Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, marginHorizontal: -3 }}>
        <Stat label="Last spring frost" value={fmtMd(f.last)} sub={`1 year in 10: ${fmtMd(f.lastSafe)}`} />
        <Stat label="First fall frost" value={fmtMd(f.first)} sub={`1 year in 10: ${fmtMd(f.firstEarly)}`} />
        <Stat label="Frost-free season" value={`${f.frostFreeDays} days`} sub="median" />
        <Stat label="Winter chill" value={`${zone.chill.median.toLocaleString()} hours`} sub={`32–45°F, Nov–Feb · mild winter ${zone.chill.min}`} />
        <Stat label="Summer heat" value={`${zone.gdd50.toLocaleString()} GDD`} sub="growing degree-days, base 50°F" />
        <Stat label="Days at 100°F or more" value={`about ${Math.round(zone.heat.days100)}`} sub="per year" />
        <Stat label="Soil reaches 60°F" value={fmtMd(zone.soil.s60)} sub={`50°F by ${fmtMd(zone.soil.s50)}`} />
        <Stat label="Rain" value={`${zone.precipIn} in a year`} sub="mostly November–March" />
        <Stat label="Coldest night, typical winter" value={`${zone.frost.annMinF}°F`} sub={`NOAA ${zone.station.name}`} />
      </View>

      <Text style={s.h3}>Watch for</Text>
      {zone.cautions.map((c) => (
        <Bullet key={c} color={zone.color}>
          {c}
        </Bullet>
      ))}

      {d.soil && (
        <View wrap={false}>
          <Text style={s.h3}>Soil at this spot</Text>
          <Text style={[s.body, { fontWeight: 500 }]}>{d.soil.mapUnit}</Text>
          <Text style={s.small}>
            {[
              d.soil.texture && `Surface: ${d.soil.texture.toLowerCase()}`,
              d.soil.drainage && d.soil.drainage,
              d.soil.ph !== null && `pH ${d.soil.ph.toFixed(1)} (${phLabel(d.soil.ph)})`,
              d.soil.awsCm !== null && `holds ${(d.soil.awsCm / 2.54).toFixed(1)} in of water in the top 5 ft`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <View style={{ marginTop: 4 }}>
            {soilNotes(d.soil).map((n) => (
              <Bullet key={n} color={C.faint}>
                {n}
              </Bullet>
            ))}
          </View>
        </View>
      )}

      {growing.length > 0 && (
        <View>
          {growing.map((p, i) => {
            const r = rate(p, zone);
            const row = (
              <View style={{ flexDirection: 'row', paddingVertical: 3.5, borderBottomWidth: 0.5, borderBottomColor: C.line }}>
                <Text style={{ width: 130, fontWeight: 500 }}>{p.name}</Text>
                <Text style={{ width: 82, fontSize: 7.5, fontWeight: 600, color: RC[r.rating] }}>{RATING_LABEL[r.rating]}</Text>
                <Text style={[s.small, { flex: 1 }]}>{r.reasons[0]}</Text>
              </View>
            );
            // The heading travels with the first rows so it never sits alone at the foot of a page.
            return (
              <View key={p.id} wrap={false}>
                {i === 0 && <Text style={s.h3}>In this plan</Text>}
                {row}
              </View>
            );
          })}
        </View>
      )}
    </Page>
  );
}

function KindLegend({ kinds }: { kinds: TaskKind[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4, marginBottom: 6 }}>
      {kinds.map((k) => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 10, marginBottom: 3 }}>
          <View style={{ width: 9, height: 5, borderRadius: 2.5, backgroundColor: PK[k], marginRight: 4 }} />
          <Text style={s.small}>{KIND[k].label}</Text>
        </View>
      ))}
    </View>
  );
}

function MonthAxis() {
  return (
    <View style={{ flexDirection: 'row', marginTop: 2 }}>
      <View style={{ width: 150 }} />
      <View style={{ flex: 1, height: 9, position: 'relative' }}>
        {MONTHS.map((m, i) => (
          <Text key={m} style={{ position: 'absolute', left: pct(MONTH_START[i] + 3), fontFamily: 'GeistMono', fontSize: 6, color: C.faint }}>
            {m.toUpperCase()}
          </Text>
        ))}
      </View>
    </View>
  );
}

function Timeline({ d, label }: { d: PlanInput; label: string }) {
  const kinds = [...new Set(d.items.map((i) => i.task.kind))];
  return (
    <Page size={d.paper} style={s.page}>
      <Footer label={label} />
      <Text style={s.eyebrow}>Year at a glance</Text>
      <Text style={s.h2}>Every task on one calendar</Text>
      <KindLegend kinds={kinds} />
      {d.plants.map((p) => {
        const rows = d.items.filter((i) => i.plant.id === p.id);
        if (!rows.length) return null;
        return (
          <View key={p.id} wrap={false} style={{ marginTop: 9 }}>
            <Text style={{ fontSize: 9, fontWeight: 600 }}>{p.name}</Text>
            <MonthAxis />
            {rows.map((it) => (
              <View key={it.key} style={{ flexDirection: 'row', alignItems: 'center', height: 11.5 }}>
                <Text style={{ width: 150, paddingRight: 8, fontSize: 7, color: '#3a404a' }}>
                  {it.task.title.length > 42 ? `${it.task.title.slice(0, 41)}…` : it.task.title}
                </Text>
                <View style={{ flex: 1, height: 7, position: 'relative', backgroundColor: C.soft, borderRadius: 3.5 }}>
                  {MONTH_START.slice(1).map((m) => (
                    <View key={m} style={{ position: 'absolute', left: pct(m), top: 0, bottom: 0, width: 0.6, backgroundColor: '#ffffff' }} />
                  ))}
                  {segments(it.win).map(([a, b]) => (
                    <View key={a} style={{ position: 'absolute', left: pct(a), width: pct(Math.max(b - a + 1, 4)), top: 0, bottom: 0, borderRadius: 3.5, backgroundColor: PK[it.task.kind] }} />
                  ))}
                </View>
              </View>
            ))}
          </View>
        );
      })}
    </Page>
  );
}

function Monthly({ d, label }: { d: PlanInput; label: string }) {
  return (
    <Page size={d.paper} style={s.page}>
      <Footer label={label} />
      <Text style={s.eyebrow}>Month by month</Text>
      <Text style={s.h2}>Your checklist</Text>
      <Text style={s.small}>Tick tasks off as you go. Full instructions for each task are in the plant guides.</Text>
      {MONTHS_LONG.map((name, m) => {
        const starting = d.items.filter((i) => startsInMonth(i.win, m));
        const ongoing = d.items.filter((i) => !startsInMonth(i.win, m) && overlapsMonth(i.win, m) && i.win.len < 358);
        return (
          <View key={name} style={{ marginTop: 13 }}>
            <View minPresenceAhead={50} wrap={false} style={{ flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 0.8, borderBottomColor: C.ink, paddingBottom: 2, marginBottom: 2 }}>
              <Text style={{ fontFamily: 'Serif', fontSize: 18, flex: 1 }}>{name}</Text>
              <Text style={[s.eyebrow, { marginBottom: 3 }]}>
                {starting.length} new · {ongoing.length} continuing
              </Text>
            </View>
            {starting.length === 0 && <Text style={[s.small, { paddingVertical: 3 }]}>No new tasks start this month.</Text>}
            {starting.map((it) => (
              <View key={it.key} wrap={false} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 3, borderBottomWidth: 0.5, borderBottomColor: C.line }}>
                <View style={{ width: 8, height: 8, borderWidth: 0.8, borderColor: C.faint, borderRadius: 1.5, marginTop: 2, marginRight: 7 }} />
                <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: PK[it.task.kind], marginTop: 3.5, marginRight: 6 }} />
                <Text style={[s.mono, { width: 88, paddingTop: 1 }]}>{fmtRange(it.win.start, it.win.len)}</Text>
                <Text style={{ flex: 1, fontSize: 8.8 }}>
                  <Text style={{ fontWeight: 500 }}>{it.task.title}</Text>
                  <Text style={{ color: C.muted }}>
                    {'  '}
                    {it.plant.name} · {KIND[it.task.kind].label.toLowerCase()}
                  </Text>
                </Text>
              </View>
            ))}
            {ongoing.length > 0 && (
              <Text style={[s.small, { marginTop: 4 }]}>
                <Text style={{ fontWeight: 600, color: '#3a404a' }}>Still going: </Text>
                {ongoing.map((i) => `${i.task.title} (${i.plant.name})`).join(' · ')}
              </Text>
            )}
          </View>
        );
      })}
    </Page>
  );
}

/** Characters the bundled Geist, Geist Mono and Instrument Serif fonts can print, beyond Latin-1. */
const PDF_EXTRA = new Set([0x131, 0x152, 0x153, 0x2bc, 0x2c6, 0x2da, 0x2dc, 0x2013, 0x2014, 0x2018, 0x2019, 0x201a, 0x201c, 0x201d, 0x201e, 0x2022, 0x2026, 0x2032, 0x2033, 0x2039, 0x203a, 0x2044, 0x20ac, 0x2122, 0x2212]);

/** Fold anything the fonts lack (Ō, Ž, ă, →, ⅛) so nothing prints as a blank box. */
const pt = (t: string): string =>
  t
    .replace(/\s*→\s*/g, ' to ')
    .replace(/⅛/g, '1/8')
    .replace(/[\u2009\u202f]/g, ' ')
    .replace(/\u200b/g, '')
    .replace(/[^\u0000-\u00ff]/g, (ch) => (PDF_EXTRA.has(ch.codePointAt(0)!) ? ch : ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\u0000-\u00ff]/g, '')));

const LINK = { fontFamily: 'GeistMono', fontSize: 6.6, color: C.accent, textDecoration: 'none' } as const;

function Guide({ p, d, zone }: { p: Plant; d: PlanInput; zone: Zone }) {
  const r = rate(p, zone);
  const tasks = tasksFor(p, zone).sort((a, b) => a.win.start - b.win.start);
  const vars = varietiesFor(p, zone);
  const good = vars.filter((v) => v.ok);
  const rest = vars.filter((v) => !v.ok);
  const water = d.sections.water ? waterNeeds(p, zone, d.canopy) : null;
  const basics = p.category === 'basics';
  return (
    <View style={{ marginTop: 18 }}>
      <View wrap={false} minPresenceAhead={90} style={{ flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: C.ink, paddingBottom: 4 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: 600 }}>{pt(p.name)}</Text>
          {p.latin ? <Text style={{ fontFamily: 'Serif', fontStyle: 'italic', fontSize: 10.5, color: C.muted }}>{pt(p.latin)}</Text> : null}
        </View>
        {!basics && (
          <Text style={{ fontSize: 7.5, fontWeight: 600, color: RC[r.rating], borderWidth: 0.8, borderColor: RC[r.rating], borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2, marginBottom: 2 }}>
            {RATING_LABEL[r.rating]}
          </Text>
        )}
      </View>
      {!basics && (
        <Text style={[s.mono, { marginTop: 5, fontSize: 6.6, letterSpacing: 0.3 }]}>
          {pt([`Origin: ${p.origin}`, familyLabel(p.family), p.perennial ? 'Perennial' : 'Annual'].join('   ·   '))}
        </Text>
      )}
      <Text style={[s.body, { marginTop: 6 }]}>{pt(p.about)}</Text>

      {!basics && (
        <View style={{ marginTop: 6 }}>
          {[...r.reasons, ...r.tips].map((t) => (
            <Bullet key={t} color={RC[r.rating]}>
              {t}
            </Bullet>
          ))}
        </View>
      )}

      {vars.length > 0 && (
        <View>
          <Text style={[s.h3, { fontSize: 9.5, marginTop: 9 }]} minPresenceAhead={30}>
            Varieties for the {zone.name} zone
            <Text style={{ fontWeight: 400, color: C.faint }}>{`   ${good.length} of ${vars.length} in the library`}</Text>
          </Text>
          {good.map(({ v, flag }) => (
            <View key={v.name} wrap={false} style={{ flexDirection: 'row', paddingVertical: 2.5, borderBottomWidth: 0.5, borderBottomColor: C.line }}>
              <View style={{ width: 5, height: 5, borderRadius: 2.5, marginTop: 3.5, marginRight: 7, backgroundColor: flag ? '#b45309' : '#3f6212' }} />
              <View style={{ width: 140, paddingRight: 8 }}>
                {v.url ? (
                  <Link src={v.url} style={{ fontSize: 8.3, fontWeight: 500, color: C.accent, textDecoration: 'none' }}>
                    {pt(v.name)}
                  </Link>
                ) : (
                  <Text style={{ fontSize: 8.3, fontWeight: 500 }}>{pt(v.name)}</Text>
                )}
                {v.origin ? <Text style={{ fontSize: 6.8, color: C.muted }}>{pt(v.origin)}</Text> : null}
              </View>
              <Text style={{ flex: 1, fontSize: 7.8, color: '#3a404a' }}>
                {pt(v.note)}
                {v.chill ? <Text style={{ color: C.faint }}>{`  ${v.chill} chill hours.`}</Text> : null}
                {flag ? <Text style={{ color: '#b45309' }}>{` ${flag}`}</Text> : null}
              </Text>
            </View>
          ))}
          {good.length === 0 && <Text style={[s.small, { marginTop: 2 }]}>None of the varieties in the library are a sure bet in this zone.</Text>}
          {rest.length > 0 && (
            <Text style={[s.small, { fontSize: 7, marginTop: 4, color: C.faint }]}>
              Better suited to other zones: {pt(rest.map(({ v }) => (v.origin ? `${v.name} (${v.origin})` : v.name)).join(', '))}.
            </Text>
          )}
        </View>
      )}

      <Text style={[s.h3, { fontSize: 9.5, marginTop: 10 }]} minPresenceAhead={40}>
        Care schedule for the {zone.name} zone
      </Text>
      {tasks.map((it) => {
        const src: Source | null = it.task.source ? SOURCES[it.task.source] : null;
        return (
          <View key={it.key} wrap={false} style={{ flexDirection: 'row', paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: C.line }}>
            <View style={{ width: 92 }}>
              <Text style={[s.mono, { color: '#3a404a' }]}>{fmtRange(it.win.start, it.win.len)}</Text>
              <Text style={{ fontFamily: 'GeistMono', fontSize: 6.2, letterSpacing: 0.8, color: PK[it.task.kind], marginTop: 1 }}>{KIND[it.task.kind].label.toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 9, fontWeight: 600 }}>{pt(it.task.title)}</Text>
              <Text style={[s.body, { fontSize: 8.2 }]}>{pt(it.task.detail)}</Text>
              <Text style={[s.small, { fontSize: 6.8, marginTop: 1.5, color: C.faint }]}>
                {whyWhen(it.task.when, zone)}
                {src ? ` Source: ${shortOrg(src.org)}, ${src.title}.` : ''}
              </Text>
            </View>
          </View>
        );
      })}

      {water && (
        <View wrap={false} style={{ marginTop: 10, backgroundColor: C.soft, borderRadius: 6, padding: 9 }}>
          <Text style={s.eyebrow}>
            Water: gallons per week for one {waterNoun(p)} with a {d.canopy} ft canopy (drip)
          </Text>
          <View style={{ flexDirection: 'row', marginTop: 5 }}>
            {water.map((g, i) => (
              <View key={MONTHS[i]} style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ fontFamily: 'GeistMono', fontSize: 6, color: C.faint }}>{MONTHS[i].toUpperCase()}</Text>
                <Text style={{ fontSize: 9.5, fontWeight: 500, marginTop: 1, color: g > 0 ? '#0369a1' : C.faint }}>{g > 0 ? g : '–'}</Text>
              </View>
            ))}
          </View>
          <Text style={[s.small, { fontSize: 6.6, marginTop: 5 }]}>
            FAO-56 crop-coefficient estimate from this zone’s average evapotranspiration and rain. Check soil moisture 6–12 in down before watering.
          </Text>
        </View>
      )}

      {p.refs.length > 0 && (
        <View>
          <Text style={[s.h3, { fontSize: 9.5, marginTop: 10 }]} minPresenceAhead={30}>
            Research &amp; further reading
          </Text>
          {p.refs.map((ref) => (
            <View key={ref.url} wrap={false} style={{ marginBottom: 3.5 }}>
              <Text style={{ fontSize: 8, fontWeight: 500 }}>
                {pt(ref.title)}
                <Text style={{ fontWeight: 400, color: C.muted }}>{` · ${pt(ref.org)}${ref.archived ? ' · archived copy' : ''}`}</Text>
              </Text>
              <Link src={ref.url} style={LINK}>
                {ref.url}
              </Link>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

/** Plan-wide advice from the selections: rotation by botanical family and a merged pest watch. */
function Brief({ d, zone }: { d: PlanInput; zone: Zone }) {
  const growing = d.plants.filter((p) => p.category !== 'basics');
  const rot = rotationGroups(growing);
  const pests = pestWatch(d.plants, zone);
  const careful = growing.filter((p) => rate(p, zone).rating <= 1);
  return (
    <View>
      {careful.length > 0 && (
        <View wrap={false} style={{ marginTop: 8, borderLeftWidth: 2, borderLeftColor: '#b45309', paddingLeft: 8, paddingVertical: 2 }}>
          <Text style={s.body}>
            <Text style={{ fontWeight: 600 }}>Needs extra care here: </Text>
            {careful.map((p) => p.name).join(', ')}. Each guide explains why and what to do.
          </Text>
        </View>
      )}
      {rot.length > 0 && (
        <View>
          <Text style={s.h3} minPresenceAhead={60}>
            Rotation plan
          </Text>
          <Text style={[s.small, { marginBottom: 4 }]}>Annual crops in the same family share pests and soil diseases. Give each family a different bed every year.</Text>
          {rot.map((g) => (
            <View key={g.family} wrap={false} style={{ paddingVertical: 3.5, borderBottomWidth: 0.5, borderBottomColor: C.line }}>
              <Text style={{ fontSize: 8.5, fontWeight: 600 }}>
                {g.label}
                <Text style={{ fontWeight: 500, color: C.accent }}>{`    ${g.plants.map((p) => p.name).join(' · ')}`}</Text>
              </Text>
              {g.tip ? <Text style={[s.small, { marginTop: 1 }]}>{g.tip}</Text> : null}
            </View>
          ))}
        </View>
      )}
      {pests.length > 0 && (
        <View>
          <Text style={s.h3} minPresenceAhead={60}>
            Pest &amp; disease watch for your crops
          </Text>
          <Text style={[s.small, { marginBottom: 4 }]}>In the order they come up each year, with the UC IPM guide for each.</Text>
          {pests.map((w) => (
            <View key={w.id} wrap={false} style={{ flexDirection: 'row', paddingVertical: 2.5, borderBottomWidth: 0.5, borderBottomColor: C.line }}>
              <Text style={[s.mono, { width: 34 }]}>{monthOf(w.start).toUpperCase()}</Text>
              <Link src={w.source.url} style={{ width: 170, fontSize: 8.3, fontWeight: 500, color: C.ink, textDecoration: 'none' }}>
                {w.source.title}
              </Link>
              <Text style={[s.small, { flex: 1 }]}>{w.plants.join(', ')}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function Guides({ d, zone, label }: { d: PlanInput; zone: Zone; label: string }) {
  const groups = CATEGORY_ORDER.map((c) => ({ c, list: d.plants.filter((p) => p.category === c) })).filter((g) => g.list.length > 0);
  return (
    <Page size={d.paper} style={s.page}>
      <Footer label={label} />
      <Text style={s.eyebrow}>Grower’s guide</Text>
      <Text style={s.h2}>Your crops, timed for the {zone.name} zone</Text>
      <Brief d={d} zone={zone} />
      {groups.map(({ c, list }) => (
        <View key={c}>
          <View wrap={false} minPresenceAhead={140} style={{ marginTop: 26, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 16, height: 3, borderRadius: 2, backgroundColor: C.accent, marginRight: 7 }} />
            <Text style={[s.eyebrow, { color: C.accent }]}>{`${CATEGORY_LABEL[c]} · ${list.length}`}</Text>
          </View>
          {list.map((p) => (
            <Guide key={p.id} p={p} d={d} zone={zone} />
          ))}
        </View>
      ))}
    </Page>
  );
}

function Sources({ d, label, zone }: { d: PlanInput; label: string; zone: Zone }) {
  const cited = [...new Set(d.items.map((i) => i.task.source).filter((x): x is NonNullable<typeof x> => Boolean(x)))].map((k) => SOURCES[k] as Source);
  cited.sort((a, b) => a.title.localeCompare(b.title));
  const seen = new Set<string>();
  const research = d.plants
    .flatMap((p) => p.refs.map((r) => ({ ...r, crop: p.name })))
    .filter((r) => {
      if (seen.has(r.url)) return false;
      seen.add(r.url);
      return true;
    });
  return (
    <Page size={d.paper} style={s.page}>
      <Footer label={label} />
      <Text style={s.eyebrow}>Sources</Text>
      <Text style={s.h2}>Where this plan comes from</Text>
      {cited.length > 0 && (
        <>
          <Text style={s.h3}>Pest, disease and care guides cited in this plan</Text>
          {cited.map((c) => (
            <View key={c.url} wrap={false} style={{ marginBottom: 4 }}>
              <Text style={{ fontSize: 8.5, fontWeight: 500 }}>
                {c.title} <Text style={{ fontWeight: 400, color: C.muted }}>· {c.org}</Text>
              </Text>
              <Link src={c.url} style={LINK}>
                {c.url}
              </Link>
            </View>
          ))}
        </>
      )}
      {research.length > 0 && (
        <>
          <Text style={s.h3}>Crop research and background</Text>
          {research.map((r) => (
            <View key={r.url} wrap={false} style={{ marginBottom: 4 }}>
              <Text style={{ fontSize: 8.5, fontWeight: 500 }}>
                {pt(r.title)}
                <Text style={{ fontWeight: 400, color: C.muted }}>{` · ${pt(r.org)}${r.archived ? ' (archived copy)' : ''} · for ${pt(r.crop)}`}</Text>
              </Text>
              <Link src={r.url} style={LINK}>
                {r.url}
              </Link>
            </View>
          ))}
        </>
      )}
      <Text style={s.h3}>Climate, soil and map data</Text>
      {DATA_SOURCES.map((x) => (
        <View key={x.name} wrap={false} style={{ marginBottom: 4 }}>
          <Text style={{ fontSize: 8.5, fontWeight: 500 }}>{x.name}</Text>
          <Text style={s.small}>{x.use}</Text>
          <Link src={x.url} style={LINK}>
            {x.url}
          </Link>
        </View>
      ))}
      <Text style={s.h3}>How dates were set</Text>
      <Text style={s.body}>
        Frost dates for the {zone.name} zone come from NOAA station {zone.station.name} ({zone.station.years}). Winter chill, heat units and soil-warming dates were modeled for the zone
        from ERA5 reanalysis. Each task is tied to one of those zone dates, such as leaf fall, the soil reaching 60°F or the last frost, so timing shifts with elevation. Typical last
        frost here is {fmtMd(zone.frost.last)}; the soil usually reaches 60°F by {fmtMd(zone.soil.s60)}.
      </Text>
      <Text style={[s.body, { marginTop: 8 }]}>
        These are planning estimates from long-term averages. Your yard may differ: low spots frost more and slopes less. Adjust to the weather each year, and always follow the product
        label for any spray.
      </Text>
      <Text style={[s.small, { marginTop: 14 }]}>
        Made with Tehama Grow, a free and open-source planner. This PDF was built on your own device; no plan data was sent to or stored on any server.
      </Text>
    </Page>
  );
}

export function PlanDoc({ d }: { d: PlanInput }) {
  const zone = d.hit.zone;
  const label = `Tehama Grow · ${d.loc.label} · ${zone.name} zone`;
  return (
    <Document title={`Garden & orchard plan: ${d.loc.label}`} author="Tehama Grow" subject={`${zone.name} zone, Tehama County, California`} creator="Tehama Grow" producer="Tehama Grow" language="en-US">
      <Cover d={d} zone={zone} label={label} />
      {d.sections.timeline && d.items.length > 0 && <Timeline d={d} label={label} />}
      {d.sections.calendar && d.items.length > 0 && <Monthly d={d} label={label} />}
      {d.sections.guides && d.plants.length > 0 && <Guides d={d} zone={zone} label={label} />}
      {d.sections.sources && <Sources d={d} label={label} zone={zone} />}
    </Document>
  );
}

export async function renderPlanPdf(d: PlanInput): Promise<Blob> {
  registerFonts();
  return pdf(<PlanDoc d={d} />).toBlob();
}
