/** The Tehama Grow Field Guide: every zone, crop, variety and care date on the site, as one interactive PDF booklet. */
import type { ComponentProps, ReactNode } from 'react';
import { Checkbox, Defs, Document, Link, Page, RadialGradient, Rect, Stop, StyleSheet, Svg, Text, TextInput, View, pdf } from '@react-pdf/renderer';
import {
  BookOpen,
  Bookmark as BookmarkIcon,
  Bug,
  CornerLeftUp,
  CalendarDays,
  LibraryBig,
  ListChecks,
  Mountain,
  MousePointerClick,
  NotebookPen,
  PenLine,
  Printer,
  Sprout,
  type LucideIcon,
} from 'lucide-react';
import { CATEGORY_GROUPS, CATEGORY_LABEL, type Category, type Plant, type When } from '../data/plants';
import { DATA_SOURCES, SOURCES, type Source, type SourceId } from '../data/sources';
import { ZONES, type Zone, type ZoneId } from '../data/zones';
import { MONTHS, MONTHS_LONG, MONTH_START, fmtDoy, fmtMd, fmtRange, mdToDoy } from '../lib/dates';
import { RATING_LABEL, rate, segments, tasksFor, waterNeeds, type CalItem, type Rating, type Suitability, type Win } from '../lib/engine';
import { ANCHOR_LABEL } from '../lib/explain';
import { familyLabel, pestWatch, rotationGroups, shortOrg } from '../lib/brief';
import { CATEGORY_ICON, KIND } from '../lib/kinds';
import { GUIDE_SECTIONS, guidePlants, guideZones, isComplete, type GuideInput, type GuideSections } from './guide-plan';
import { PdfIcon, PdfLogo, ZoneMap, pt, registerFonts } from './kit';

type Bookmark = NonNullable<ComponentProps<typeof Page>['bookmark']>;
type Style = ComponentProps<typeof View>['style'];
type SecKey = keyof GuideSections;

const SIZE: Record<GuideInput['paper'], [number, number]> = { LETTER: [612, 792], A4: [595.28, 841.89] };
const PX = 46;

const INK = '#14171c';
const BODY = '#2d323a';
const MUTED = '#5f6875';
const FAINT = '#9aa1ab';
const LINE = '#e4e7ec';
const SOFT = '#f6f7f9';
const DARK = '#07090c';
const LIME = '#c6f36a';
const GREEN = '#3f6212';
const RC: Record<Rating, string> = { 3: '#3f6212', 2: '#0f766e', 1: '#b45309', 0: '#b91c1c' };
const RD: Record<Rating, string> = { 3: '#84cc16', 2: '#14b8a6', 1: '#f59e0b', 0: '#ef4444' };
const SEC_COLOR: Record<SecKey, string> = { zones: '#7aa2ff', crops: LIME, year: '#ffd166', planning: '#ff7a59', journal: '#c7a6ff', sources: '#9ad8ff' };
const GROUP_COLOR = ['#ffb547', '#ff8fb1', '#9be15d', '#3dd6b5'];
const ZSHORT: Record<ZoneId, string> = {
  'valley-north': 'North Valley',
  'valley-south': 'South Valley',
  'valley-east': 'East Valley',
  'foothill-low': 'Low Foothills',
  'foothill-upper': 'Up. Foothills',
  mountain: 'Mountains',
};

// No lineHeight anywhere: react-pdf multiplies an already-resolved lineHeight each time it lays a page out again,
// which crashes long documents (see PlanDoc). The fonts' own spacing is used instead.
const s = StyleSheet.create({
  page: { paddingTop: 56, paddingBottom: 54, paddingHorizontal: PX, fontFamily: 'Geist', fontSize: 8.4, color: BODY, backgroundColor: '#ffffff' },
  keyed: { paddingTop: 66 },
  dark: { backgroundColor: DARK, padding: 0, fontFamily: 'Geist', color: '#ffffff' },
  chrome: { fontFamily: 'GeistMono', fontSize: 5.8, color: FAINT, letterSpacing: 0.8 },
  eyebrow: { fontFamily: 'GeistMono', fontSize: 6.3, color: MUTED, letterSpacing: 1.1 },
  h1: { fontFamily: 'Serif', fontSize: 40, color: INK },
  body: { fontSize: 8.6, color: BODY },
  small: { fontSize: 7.3, color: MUTED },
  mono: { fontFamily: 'GeistMono', fontSize: 6.6, color: BODY },
  link: { color: GREEN, textDecoration: 'none' },
  plain: { color: INK, textDecoration: 'none' },
});

// ───────────────────────── build context ─────────────────────────

interface Tab {
  n: number;
  color: string;
}

interface Ctx {
  g: GuideInput;
  size: [number, number];
  W: number;
  H: number;
  cw: number;
  zones: Zone[];
  plants: Plant[];
  crops: Plant[];
  cats: Category[];
  items: Record<string, Partial<Record<ZoneId, Map<string, CalItem>>>>;
  fit: Record<string, Partial<Record<ZoneId, Suitability>>>;
  month: Partial<Record<ZoneId, CalItem[][]>>;
  taskCount: number;
  varietyCount: number;
  secs: SecKey[];
  marks: Record<string, number>;
  edition: string;
  date: string;
}

let C: Ctx;

const monthIdx = (doy: number): number => {
  const d = ((doy % 365) + 365) % 365;
  let m = 0;
  for (let i = 0; i < 12; i++) if (MONTH_START[i] <= d) m = i;
  return m;
};

function buildCtx(g: GuideInput): Ctx {
  const size = SIZE[g.paper];
  const zones = guideZones(g).map((id) => ZONES[id]);
  const plants = guidePlants(g);
  const items: Ctx['items'] = {};
  const fit: Ctx['fit'] = {};
  const month: Ctx['month'] = {};
  let taskCount = 0;
  for (const z of zones) month[z.id] = Array.from({ length: 12 }, () => []);
  for (const p of plants) {
    items[p.id] = {};
    fit[p.id] = {};
    for (const z of zones) {
      const list = tasksFor(p, z);
      taskCount += list.length;
      items[p.id][z.id] = new Map(list.map((it) => [it.key, it]));
      fit[p.id][z.id] = rate(p, z);
      for (const it of list) month[z.id]![monthIdx(it.win.start)].push(it);
    }
  }
  for (const z of zones) for (const l of month[z.id]!) l.sort((a, b) => a.win.start - b.win.start || a.plant.name.localeCompare(b.plant.name));
  const crops = plants.filter((p) => p.category !== 'basics');
  const cats = [...new Set(plants.map((p) => p.category))];
  return {
    g,
    size,
    W: size[0],
    H: size[1],
    cw: size[0] - PX * 2,
    zones,
    plants,
    crops,
    cats,
    items,
    fit,
    month,
    taskCount,
    varietyCount: plants.reduce((n, p) => n + p.varieties.length, 0),
    secs: GUIDE_SECTIONS.map((x) => x.key).filter((k) => g.sections[k] && (k !== 'crops' || plants.length > 0)),
    marks: {},
    edition: isComplete(g) ? 'Complete edition' : 'Custom edition',
    date: g.generated.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
  };
}

// ───────────────────────── small helpers ─────────────────────────

/** An outline (bookmarks sidebar) entry. `ref` and `parent` nest entries across pages; react-pdf otherwise only nests within one page. */
const bm = (title: string, ref: string, parent?: string, expanded = false): Bookmark => ({ title: pt(title), ref, parent, expanded, fit: false }) as unknown as Bookmark;

/** A link target that also records which page it lands on, so contents and indexes can print page numbers. */
function Dest({ k }: { k: string }) {
  return (
    <View
      id={k}
      render={({ pageNumber }) => {
        C.marks[k] = pageNumber;
        return null;
      }}
    />
  );
}

const pg = (k: string): string => (C.marks[k] ? String(C.marks[k]) : '');

function PageNo({ k, style }: { k: string; style?: Style }) {
  return <Text style={[{ fontFamily: 'GeistMono', fontSize: 7, color: MUTED, textAlign: 'right', width: 26 }, style ?? {}]} render={() => pg(k)} />;
}

const short = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
const secNo = (k: SecKey) => String(C.secs.indexOf(k) + 1).padStart(2, '0');
const tabOf = (k: SecKey): Tab => ({ n: C.secs.indexOf(k), color: SEC_COLOR[k] });

function groupOf(c: Category): { label: string; color: string } {
  const i = CATEGORY_GROUPS.findIndex((g) => g.cats.includes(c));
  return i < 0 ? { label: 'Essentials', color: LIME } : { label: CATEGORY_GROUPS[i].label, color: GROUP_COLOR[i] ?? LIME };
}

function CropLink({ p, children, style }: { p: Plant; children: ReactNode; style?: Style }) {
  if (!C.g.sections.crops) return <View style={style}>{children}</View>;
  return (
    <Link src={`#crop-${p.id}`} style={[s.plain, style ?? {}]}>
      {children}
    </Link>
  );
}

/** Inline list of crop names, each a link to its pages. */
function CropNames({ list, size = 8 }: { list: Plant[]; size?: number }) {
  if (list.length === 0) return <Text style={{ fontSize: size, color: FAINT }}>None in this edition.</Text>;
  return (
    <Text style={{ fontSize: size, color: INK }}>
      {list.map((p, i) => (
        <Text key={p.id}>
          {C.g.sections.crops ? (
            <Link src={`#crop-${p.id}`} style={s.plain}>
              {pt(p.name)}
            </Link>
          ) : (
            pt(p.name)
          )}
          {i < list.length - 1 ? <Text style={{ color: FAINT }}>{'  ·  '}</Text> : null}
        </Text>
      ))}
    </Text>
  );
}

function Chrome({ crumb, tab }: { crumb: string; tab: Tab }) {
  return (
    <>
      <View fixed style={{ position: 'absolute', top: 24, left: PX, right: PX, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <PdfLogo size={11} />
          <Text style={[s.chrome, { marginLeft: 6, color: INK, fontWeight: 500 }]}>TEHAMA GROW</Text>
          <Text style={s.chrome}>{`   /   FIELD GUIDE   /   ${pt(crumb).toUpperCase()}`}</Text>
        </View>
        <Link src="#contents" style={{ textDecoration: 'none', borderWidth: 0.5, borderColor: LINE, borderRadius: 6, paddingVertical: 2, paddingHorizontal: 6 }}>
          <Text style={[s.chrome, { color: MUTED }]}>CONTENTS</Text>
        </Link>
      </View>
      <View
        fixed
        style={{ position: 'absolute', bottom: 22, left: PX, right: PX, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 0.5, borderTopColor: LINE, paddingTop: 6 }}
      >
        <Text style={s.chrome}>{`TEHAMA COUNTY FIELD GUIDE  ·  ${C.edition.toUpperCase()}  ·  ${C.date.toUpperCase()}`}</Text>
        <Text style={[s.chrome, { color: INK }]} render={({ pageNumber, totalPages }) => `${String(pageNumber).padStart(3, '0')} / ${totalPages}`} />
      </View>
      {tab.n >= 0 && <View
        fixed
        style={{
          position: 'absolute',
          right: 0,
          top: 92 + tab.n * 60,
          width: 14,
          height: 52,
          backgroundColor: tab.color,
          borderTopLeftRadius: 5,
          borderBottomLeftRadius: 5,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontFamily: 'GeistMono', fontSize: 6.2, fontWeight: 500, color: INK }}>{String(tab.n + 1).padStart(2, '0')}</Text>
      </View>}
    </>
  );
}

const KEY_BAR: Style = {
  position: 'absolute',
  top: 42,
  left: PX,
  right: PX,
  height: 15,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  backgroundColor: SOFT,
  borderRadius: 7.5,
  paddingLeft: 8,
  paddingRight: 2,
};

function FitKey() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Text style={[s.chrome, { color: MUTED, marginRight: 9 }]}>FIT KEY</Text>
      {([3, 2, 1, 0] as Rating[]).map((r) => (
        <View key={r} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 9 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: RD[r], marginRight: 3 }} />
          <Text style={{ fontSize: 6.4, color: BODY }}>{RATING_LABEL[r]}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * Running key bar for the crop encyclopedia: the fit-rating legend on every page, and a link back into the Crop finder.
 * `fixed` repeats it on every page a long crop or the finder flows onto. With `legendOnlyOnFirst`, a plain legend bar is
 * laid over it on the first page only (the finder's own start, where a "back" link would point at itself). Conditional
 * render props inside a repeated absolute bar mis-measure in react-pdf's newer layout engine, so this avoids them.
 */
function KeyBar({ to, label, legendOnlyOnFirst = false }: { to: string; label: string; legendOnlyOnFirst?: boolean }) {
  return (
    <>
      <View fixed style={KEY_BAR}>
        <FitKey />
        <Link
          src={`#${to}`}
          style={{ textDecoration: 'none', flexDirection: 'row', alignItems: 'center', backgroundColor: INK, borderRadius: 5.5, paddingVertical: 2.6, paddingLeft: 5, paddingRight: 6 }}
        >
          <PdfIcon icon={CornerLeftUp} size={7} color={LIME} width={2.4} />
          <Text style={{ fontSize: 6.4, fontWeight: 500, color: '#ffffff', marginLeft: 3 }}>{pt(label)}</Text>
          <Text style={{ fontFamily: 'GeistMono', fontSize: 5.8, color: LIME, marginLeft: 5 }} render={() => (pg(to) ? `P.${pg(to)}` : '')} />
        </Link>
      </View>
      {legendOnlyOnFirst && (
        <View style={KEY_BAR}>
          <FitKey />
        </View>
      )}
    </>
  );
}

/** Key bar for a crop group's pages, linking back to that group in the Crop finder. */
const GroupKey = ({ c }: { c: Category }) => <KeyBar to={`finder-${c}`} label={`Back to ${CATEGORY_LABEL[c]} in the Crop finder`} />;

function Title({ k, eyebrow, title, em, intro }: { k?: string; eyebrow: string; title: string; em?: string; intro?: string }) {
  return (
    <View wrap={false} style={{ marginBottom: 12 }}>
      {k && <Dest k={k} />}
      <Text style={[s.eyebrow, { color: GREEN }]}>{pt(eyebrow).toUpperCase()}</Text>
      <Text style={[s.h1, { marginTop: 6 }]}>
        {pt(title)}
        {em ? <Text style={{ fontStyle: 'italic', color: MUTED }}>{` ${pt(em)}`}</Text> : null}
      </Text>
      {intro && <Text style={[s.body, { marginTop: 6, width: '84%', color: MUTED, fontSize: 9.2 }]}>{pt(intro)}</Text>}
    </View>
  );
}

function H({ children, sub, mt = 18 }: { children: string; sub?: string; mt?: number }) {
  return (
    <View
      wrap={false}
      minPresenceAhead={70}
      style={{ marginTop: mt, marginBottom: 7, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', borderBottomWidth: 0.8, borderBottomColor: INK, paddingBottom: 4 }}
    >
      <Text style={{ fontFamily: 'Serif', fontSize: 16, color: INK }}>{pt(children)}</Text>
      {sub ? <Text style={s.eyebrow}>{pt(sub).toUpperCase()}</Text> : null}
    </View>
  );
}

function Notes({ name, label, h = 70 }: { name: string; label: string; h?: number }) {
  return (
    <View wrap={false} style={{ marginTop: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <PdfIcon icon={PenLine} size={8} color={MUTED} />
        <Text style={[s.eyebrow, { marginLeft: 4 }]}>{pt(label).toUpperCase()}</Text>
        <Text style={[s.chrome, { marginLeft: 6 }]}>TAP TO TYPE, OR PRINT AND WRITE</Text>
      </View>
      <View style={{ marginTop: 4, height: h, borderWidth: 0.6, borderColor: LINE, borderRadius: 6, backgroundColor: SOFT, padding: 3 }}>
        <TextInput name={name} multiline fontSize={8.5} style={{ width: '100%', height: h - 7 }} />
      </View>
    </View>
  );
}

function Tick({ name }: { name: string }) {
  return (
    <View style={{ width: 9, height: 9, borderWidth: 0.7, borderColor: '#8a929d', borderRadius: 2, marginRight: 7, backgroundColor: '#ffffff' }}>
      <Checkbox name={name} style={{ width: 7.6, height: 7.6 }} />
    </View>
  );
}

function Glow({ color = LIME, color2 = '#3dd6b5' }: { color?: string; color2?: string }) {
  return (
    <Svg style={{ position: 'absolute', top: 0, left: 0 }} width={C.W} height={Math.floor(C.H) - 2} viewBox={`0 0 ${C.W} ${C.H}`}>
      <Defs>
        <RadialGradient id="g1" cx={0.92} cy={0.06} r={0.75}>
          <Stop offset="0" stopColor={color} stopOpacity={0.2} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="g2" cx={0.02} cy={0.98} r={0.6}>
          <Stop offset="0" stopColor={color2} stopOpacity={0.12} />
          <Stop offset="1" stopColor={color2} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={C.W} height={C.H} fill="url(#g1)" />
      <Rect x={0} y={0} width={C.W} height={C.H} fill="url(#g2)" />
    </Svg>
  );
}

function Brand({ right }: { right: string }) {
  return (
    <View style={{ position: 'absolute', top: 40, left: PX, right: PX, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <PdfLogo size={24} />
        <Text style={{ fontFamily: 'Serif', fontSize: 19, color: '#ffffff', marginLeft: 8 }}>Tehama</Text>
        <Text style={{ fontFamily: 'GeistMono', fontSize: 7, color: LIME, letterSpacing: 2, marginLeft: 5, marginTop: 3 }}>GROW</Text>
      </View>
      <Text style={{ fontFamily: 'GeistMono', fontSize: 6.6, color: '#8b93a3', letterSpacing: 1.4 }}>{right.toUpperCase()}</Text>
    </View>
  );
}

function ZoneDot({ z, size = 7 }: { z: Zone; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: z.color }} />;
}

function FitDots({ p, w = 42 }: { p: Plant; w?: number }) {
  return (
    <>
      {C.zones.map((z) => {
        const r = C.fit[p.id][z.id]!.rating;
        return (
          <View key={z.id} style={{ width: w, alignItems: 'center' }}>
            {p.category === 'basics' ? (
              <Text style={{ fontSize: 6, color: FAINT }}>-</Text>
            ) : (
              <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: RD[r] }} />
            )}
          </View>
        );
      })}
    </>
  );
}

function ZoneHeads({ w = 42, size = 5.6 }: { w?: number; size?: number }) {
  return (
    <>
      {C.zones.map((z) => (
        <View key={z.id} style={{ width: w, alignItems: 'center' }}>
          <View style={{ width: w - 10, height: 2, borderRadius: 1, backgroundColor: z.color, marginBottom: 2 }} />
          <Text style={{ fontFamily: 'GeistMono', fontSize: size, color: MUTED, textAlign: 'center' }}>{ZSHORT[z.id].toUpperCase()}</Text>
        </View>
      ))}
    </>
  );
}

// ───────────────────────── cover, contents, how to ─────────────────────────

function Cover() {
  const zonesLine = C.zones.length === 6 ? 'All six zones' : C.zones.map((z) => z.name).join(', ');
  const stats: [string, string][] = [
    [String(C.zones.length), C.zones.length === 1 ? 'growing zone' : 'growing zones'],
    [String(C.crops.length), 'crops'],
    [C.varietyCount.toLocaleString(), 'world varieties'],
    [C.taskCount.toLocaleString(), 'timed care dates'],
  ];
  return (
    // experimentalPagination switches the whole document to react-pdf's newer layout engine: about 20% faster on the
    // complete edition, and it fills in page numbers the older engine sometimes leaves blank.
    <Page size={C.size} style={s.dark} experimentalPagination bookmark={bm('Cover', 'b:cover')}>
      <Glow />
      <Brand right={`${C.date} edition`} />
      <View style={{ position: 'absolute', top: C.H * 0.155, left: PX, right: PX }}>
        <Text style={{ fontFamily: 'GeistMono', fontSize: 7.4, color: LIME, letterSpacing: 2 }}>{`TEHAMA COUNTY, CALIFORNIA  ·  ${C.edition.toUpperCase()}`}</Text>
        <Text style={{ fontFamily: 'Serif', fontSize: 72, color: '#ffffff', marginTop: 12 }}>The Field Guide</Text>
        <Text style={{ fontFamily: 'Serif', fontStyle: 'italic', fontSize: 38, color: LIME, marginTop: -4 }}>to growing in Tehama County</Text>
        <Text style={{ fontSize: 10.5, color: '#aab2bf', marginTop: 16, width: 390 }}>
          {`${zonesLine}, ${C.crops.length} crops and ${C.varietyCount.toLocaleString()} varieties from around the world. Every planting, pruning, spraying and harvest window, timed to each zone and linked to the university research behind it.`}
        </Text>
        <View style={{ flexDirection: 'row', marginTop: 24, borderTopWidth: 0.5, borderTopColor: '#252c35', paddingTop: 12 }}>
          {stats.map(([v, l]) => (
            <View key={l} style={{ width: '25%' }}>
              <Text style={{ fontFamily: 'Serif', fontSize: 30, color: '#ffffff' }}>{v}</Text>
              <Text style={{ fontFamily: 'GeistMono', fontSize: 6.4, color: '#8b93a3', letterSpacing: 1.2, marginTop: 2 }}>{l.toUpperCase()}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={{ position: 'absolute', left: PX, bottom: 92 }}>
        <ZoneMap width={C.cw} dark pin={C.g.pin} />
      </View>
      <View style={{ position: 'absolute', left: PX, right: PX, bottom: 40, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 330 }}>
          {C.zones.map((z) => (
            <View key={z.id} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 11, marginBottom: 3 }}>
              <ZoneDot z={z} />
              <Text style={{ fontSize: 7, color: '#c9cfd8', marginLeft: 4 }}>{z.name}</Text>
            </View>
          ))}
        </View>
        <Text style={{ fontFamily: 'GeistMono', fontSize: 6.2, color: '#6b7380', letterSpacing: 1.2, textAlign: 'right' }}>{'FREE  ·  OPEN SOURCE  ·  MADE ON YOUR DEVICE'}</Text>
      </View>
    </Page>
  );
}

interface TocItem {
  k: string;
  label: string;
}

function secMeta(k: SecKey): { title: string; em: string; intro: string; icon: LucideIcon; items: TocItem[] } {
  switch (k) {
    case 'zones':
      return {
        title: 'The six',
        em: 'growing zones',
        intro:
          'Tehama County runs from 185 feet on the Sacramento River to nearly 5,000 feet at Mineral. These pages cover each zone’s frost dates, winter chill, summer heat, soil warming and rain, and which crops do best there.',
        icon: Mountain,
        items: [
          { k: 'zone-map', label: 'County map and key dates' },
          ...C.zones.map((z) => ({ k: `zone-${z.id}`, label: z.name })),
        ],
      };
    case 'crops':
      return {
        title: 'Crop',
        em: 'encyclopedia',
        intro: `${C.crops.length} crops in ${C.cats.length} groups. Each one has its background, how it fits every zone, a timing chart, a care calendar with dates for each zone, world varieties and links to the research.`,
        icon: Sprout,
        items: [{ k: 'finder', label: 'Crop finder' }, ...C.cats.map((c) => ({ k: `cat-${c}`, label: CATEGORY_LABEL[c] }))],
      };
    case 'year':
      return {
        title: 'The grower’s',
        em: 'year',
        intro: 'A checklist for every month in every zone, listing each job as it comes due, with tick boxes you can tap and a notes field for the month.',
        icon: CalendarDays,
        items: C.zones.map((z) => ({ k: `year-${z.id}`, label: `${z.name} checklists` })),
      };
    case 'planning':
      return {
        title: 'Planning',
        em: 'tools',
        intro: 'Crop rotation by plant family, so pests and diseases don’t build up in the soil, and a watch list of the pests and diseases these crops face, with when each one starts in each zone.',
        icon: Bug,
        items: [
          { k: 'rotation', label: 'Crop rotation' },
          { k: 'pests', label: 'Pest and disease watch' },
        ],
      };
    case 'journal':
      return {
        title: 'Garden',
        em: 'journal',
        intro: 'Fillable pages to keep a record of your season: a log of what you did, a harvest log, a grid to sketch your beds and a page for notes. Type in them or print them.',
        icon: NotebookPen,
        items: [
          { k: 'log', label: 'Season log' },
          { k: 'harvest', label: 'Harvest log' },
          { k: 'sketch', label: 'Garden plan' },
          { k: 'notes', label: 'Notes' },
        ],
      };
    case 'sources':
      return {
        title: 'Sources',
        em: '& index',
        intro: 'How this guide was put together, the data behind it, the UC pest guides it cites, and indexes of every crop and variety.',
        icon: LibraryBig,
        items: [
          { k: 'method', label: 'How this guide was made' },
          { k: 'data', label: 'Data sources and pest guides' },
          ...(C.g.sections.crops
            ? [
                { k: 'index', label: 'Crop index' },
                { k: 'variety-index', label: 'Variety index' },
              ]
            : []),
        ],
      };
  }
}

function Contents() {
  return (
    <Page size={C.size} style={s.page} bookmark={bm('Contents', 'b:contents')}>
      <Chrome crumb="Contents" tab={{ n: -1, color: '#ffffff' }} />
      <Title k="contents" eyebrow={`${C.edition} · ${C.date}`} title="Contents" intro="Tap any line to go there. Open your PDF app’s bookmarks or outline panel for the full map of this guide, down to every crop and month." />
      <Link src="#how" style={{ textDecoration: 'none', flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 0.6, borderTopColor: LINE }}>
        <Text style={{ width: 34, fontFamily: 'GeistMono', fontSize: 8, color: FAINT }}>00</Text>
        <Text style={{ flex: 1, fontFamily: 'Serif', fontSize: 17, color: INK }}>How to use this guide</Text>
        <PageNo k="how" style={{ fontSize: 9, color: INK }} />
      </Link>
      {C.secs.map((k) => {
        const m = secMeta(k);
        return (
          <View key={k} wrap={false} style={{ borderTopWidth: 0.6, borderTopColor: LINE, paddingVertical: 8 }}>
            <Link src={`#sec-${k}`} style={{ textDecoration: 'none', flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 34, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 6, height: 6, borderRadius: 1.5, backgroundColor: SEC_COLOR[k], marginRight: 5 }} />
                <Text style={{ fontFamily: 'GeistMono', fontSize: 8, color: MUTED }}>{secNo(k)}</Text>
              </View>
              <Text style={{ flex: 1, fontFamily: 'Serif', fontSize: 17, color: INK }}>
                {m.title} <Text style={{ fontStyle: 'italic', color: MUTED }}>{m.em}</Text>
              </Text>
              <PageNo k={`sec-${k}`} style={{ fontSize: 9, color: INK }} />
            </Link>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginLeft: 34, marginTop: 4 }}>
              {m.items.map((it) => (
                <Link key={it.k} src={`#${it.k}`} style={{ textDecoration: 'none', width: '50%', flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 1.6, paddingRight: 14 }}>
                  <Text style={{ fontSize: 7.6, color: BODY }}>{pt(it.label)}</Text>
                  <PageNo k={it.k} style={{ fontSize: 6.6 }} />
                </Link>
              ))}
            </View>
          </View>
        );
      })}
    </Page>
  );
}

const HOW: [LucideIcon, string, string][] = [
  [MousePointerClick, 'Tap to jump', 'Contents lines, crop names and page numbers are all links. CONTENTS at the top of every page brings you back, and the key bar on crop pages returns you to the Crop finder.'],
  [BookmarkIcon, 'Use the bookmarks', 'Open the bookmarks or outline panel in your PDF app for the full map of this guide: sections, zones, crop groups, every crop and every month.'],
  [ListChecks, 'Tick it off', 'The monthly checklists have real tick boxes. Tap one to mark a job done, then save the file to keep your progress.'],
  [PenLine, 'Write it down', 'Every crop and month has a notes field, and the journal has a season log, a harvest log and a sketch grid. Type in them, or print and write.'],
  [BookOpen, 'Check the research', 'Crops link to the UC, Purdue, NC State and Clemson extension pages behind the advice. Pest and disease jobs link to their UC IPM guides.'],
  [Printer, 'Print what you need', 'Print one month’s checklist for the fridge or one crop’s pages for the shed. The links and fields work on screen, and every page prints cleanly.'],
];

function HowTo() {
  return (
    <Page size={C.size} style={s.page} bookmark={bm('How to use this guide', 'b:how')}>
      <Chrome crumb="How to use this guide" tab={{ n: -1, color: '#ffffff' }} />
      <Title
        k="how"
        eyebrow="Start here"
        title="How to use"
        em="this guide"
        intro="This is an interactive PDF. It works best in Apple Books or Files, Preview, Adobe Acrobat or a desktop browser. Most PDF apps support the links, bookmarks, tick boxes and notes fields."
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
        {HOW.map(([icon, t, b]) => (
          <View key={t} style={{ width: '33.33%', padding: 4 }}>
            <View style={{ borderWidth: 0.6, borderColor: LINE, borderRadius: 9, padding: 11, height: 118 }}>
              <View style={{ width: 24, height: 24, borderRadius: 7, backgroundColor: '#eef9d9', alignItems: 'center', justifyContent: 'center' }}>
                <PdfIcon icon={icon} size={13} color={GREEN} />
              </View>
              <Text style={{ fontSize: 9.4, fontWeight: 600, color: INK, marginTop: 9 }}>{t}</Text>
              <Text style={{ fontSize: 7.4, color: MUTED, marginTop: 3 }}>{b}</Text>
            </View>
          </View>
        ))}
      </View>

      <View wrap={false} style={{ flexDirection: 'row', marginTop: 18 }}>
        <View style={{ width: '42%', paddingRight: 18 }}>
          <Text style={[s.eyebrow, { marginBottom: 6 }]}>FIT RATINGS</Text>
          {([3, 2, 1, 0] as Rating[]).map((r) => (
            <View key={r} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 3.4, borderBottomWidth: 0.4, borderBottomColor: LINE }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: RD[r], marginRight: 7 }} />
              <Text style={{ fontSize: 8, fontWeight: 600, color: RC[r], width: 82 }}>{RATING_LABEL[r]}</Text>
              <Text style={{ fontSize: 7, color: MUTED, flex: 1 }}>
                {r === 3 ? 'Thrives with normal care' : r === 2 ? 'Grows well; watch one limit' : r === 1 ? 'Possible with protection' : 'Climate works against it'}
              </Text>
            </View>
          ))}
          <Text style={[s.eyebrow, { marginTop: 14, marginBottom: 6 }]}>ZONE COLORS</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {Object.values(ZONES).map((z) => (
              <View key={z.id} style={{ flexDirection: 'row', alignItems: 'center', width: '50%', marginBottom: 4 }}>
                <ZoneDot z={z} />
                <Text style={{ fontSize: 7.4, color: BODY, marginLeft: 5 }}>{z.name}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={{ width: '58%' }}>
          <Text style={[s.eyebrow, { marginBottom: 6 }]}>KINDS OF JOBS</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {Object.values(KIND).map((k) => (
              <View key={k.label} style={{ width: '33.33%', flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <View style={{ width: 15, height: 15, borderRadius: 4, backgroundColor: k.color, alignItems: 'center', justifyContent: 'center', marginRight: 5 }}>
                  <PdfIcon icon={k.Icon} size={9} color={INK} width={2.2} />
                </View>
                <Text style={{ fontSize: 7.6, color: BODY }}>{k.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View wrap={false} style={{ marginTop: 18, backgroundColor: SOFT, borderRadius: 9, padding: 13, flexDirection: 'row' }}>
        <PdfIcon icon={CalendarDays} size={16} color={GREEN} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ fontSize: 9.4, fontWeight: 600, color: INK }}>About the dates</Text>
          <Text style={{ fontSize: 7.8, color: BODY, marginTop: 3 }}>
            Dates are for a typical year. Each job is tied to something in nature, such as the last frost, the soil warming to 60°F or leaf fall, and those dates come from decades of
            NOAA weather records and modeled climate for each zone. A cold spring or a warm fall moves them, so use the dates as your starting point and watch the weather.
          </Text>
        </View>
      </View>
    </Page>
  );
}

function Divider({ k }: { k: SecKey }) {
  const m = secMeta(k);
  const color = SEC_COLOR[k];
  const two = m.items.length > 7;
  return (
    <Page size={C.size} style={s.dark} bookmark={bm(`${m.title} ${m.em}`, `b:${k}`, undefined, true)}>
      <Glow color={color} />
      <View style={{ position: 'absolute', right: -60, top: 70 }}>
        <PdfIcon icon={m.icon} size={360} color="#141a20" width={0.55} />
      </View>
      <Brand right={`Section ${secNo(k)}`} />
      <View style={{ position: 'absolute', left: PX, right: PX, top: C.H * 0.24 }}>
        <Dest k={`sec-${k}`} />
        <Text style={{ fontFamily: 'GeistMono', fontSize: 8, color, letterSpacing: 2 }}>{`SECTION ${secNo(k)}`}</Text>
        <Text style={{ fontFamily: 'Serif', fontSize: 66, color: '#ffffff', marginTop: 10 }}>{m.title}</Text>
        <Text style={{ fontFamily: 'Serif', fontStyle: 'italic', fontSize: 66, color, marginTop: -10 }}>{m.em}</Text>
        <Text style={{ fontSize: 10.5, color: '#aab2bf', marginTop: 16, width: 390 }}>{pt(m.intro)}</Text>
        <View style={{ marginTop: 28, flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 0.5, borderTopColor: '#252c35' }}>
          {m.items.map((it) => (
            <Link
              key={it.k}
              src={`#${it.k}`}
              style={{
                textDecoration: 'none',
                width: two ? '50%' : '100%',
                paddingRight: two ? 18 : 0,
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: 6,
                borderBottomWidth: 0.5,
                borderBottomColor: '#252c35',
              }}
            >
              <Text style={{ fontSize: 9.4, color: '#e9edf2' }}>{pt(it.label)}</Text>
              <PageNo k={it.k} style={{ color, fontSize: 8 }} />
            </Link>
          ))}
        </View>
      </View>
      <Text style={{ position: 'absolute', bottom: 34, left: PX, fontFamily: 'GeistMono', fontSize: 6.2, color: '#5b6370', letterSpacing: 1.2 }}>
        {`TEHAMA COUNTY FIELD GUIDE  ·  ${C.edition.toUpperCase()}`}
      </Text>
    </Page>
  );
}

// ───────────────────────── zones ─────────────────────────

function ZoneOverview() {
  const tab = tabOf('zones');
  const rows: [string, (z: Zone) => string][] = [
    ['Elevation', (z) => z.elevation],
    ['USDA hardiness zone', (z) => z.hardiness],
    ['Last frost, typical', (z) => fmtMd(z.frost.last)],
    ['Last frost, 1 year in 10', (z) => fmtMd(z.frost.lastSafe)],
    ['First frost, typical', (z) => fmtMd(z.frost.first)],
    ['First frost, 1 year in 10', (z) => fmtMd(z.frost.firstEarly)],
    ['Frost-free days', (z) => String(z.frost.frostFreeDays)],
    ['Coldest night, typical winter', (z) => `${z.frost.annMinF}°F`],
    ['Winter chill hours', (z) => z.chill.median.toLocaleString()],
    ['Chill hours, mild to cold winter', (z) => `${z.chill.min}–${z.chill.max}`],
    ['Chill portions', (z) => String(z.chill.portions)],
    ['Degree-days (base 50°F)', (z) => z.gdd50.toLocaleString()],
    ['July high', (z) => `${z.heat.julMaxF}°F`],
    ['Days at 100°F or more', (z) => String(Math.round(z.days100Model))],
    ['Soil warms to 50°F', (z) => fmtMd(z.soil.s50)],
    ['Soil warms to 60°F', (z) => fmtMd(z.soil.s60)],
    ['Soil warms to 65°F', (z) => fmtMd(z.soil.s65)],
    ['Soil cools below 60°F', (z) => fmtMd(z.soil.s60Down)],
    ['Soil cools below 50°F', (z) => fmtMd(z.soil.s50Down)],
    ['Leaf fall', (z) => fmtMd(z.leafFall)],
    ['Rain per year', (z) => `${z.precipIn} in`],
    ['Water plants use per year (ET0)', (z) => `${z.et0In} in`],
  ];
  const cw = Math.min(64, (C.cw - 150) / C.zones.length);
  return (
    <Page size={C.size} style={s.page} bookmark={bm('County map and key dates', 'b:zone-map', 'b:zones')}>
      <Chrome crumb="The six zones" tab={tab} />
      <Title
        k="zone-map"
        eyebrow={`Section ${secNo('zones')} · Overview`}
        title="Tehama County,"
        em="zone by zone"
        intro="The zones follow elevation, the Sacramento River and cold-air drainage. Valley zones share hot summers and mild winters; the foothills and mountains get later springs, colder winters and more chill."
      />
      <View wrap={false} style={{ alignItems: 'center', marginTop: 2 }}>
        <ZoneMap width={C.cw} pin={C.g.pin} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
        {C.zones.map((z) => (
          <Link key={z.id} src={`#zone-${z.id}`} style={{ textDecoration: 'none', width: '33.33%', flexDirection: 'row', alignItems: 'center', paddingVertical: 3 }}>
            <ZoneDot z={z} size={8} />
            <Text style={{ fontSize: 8, color: INK, marginLeft: 5, fontWeight: 600 }}>{z.name}</Text>
            <Text style={{ fontSize: 6.8, color: MUTED, marginLeft: 5 }}>{z.elevation}</Text>
          </Link>
        ))}
      </View>
      <View break>
        <Dest k="zone-dates" />
        <H mt={0} sub="Frost, chill, heat and soil">
          Key dates and numbers
        </H>
        <View style={{ flexDirection: 'row', paddingBottom: 5 }}>
          <View style={{ width: 150 }} />
          {C.zones.map((z) => (
            <View key={z.id} style={{ width: cw, paddingHorizontal: 3 }}>
              <View style={{ height: 3, borderRadius: 1.5, backgroundColor: z.color, marginBottom: 3 }} />
              <Text style={{ fontSize: 6.6, fontWeight: 600, color: INK }}>{z.name}</Text>
            </View>
          ))}
        </View>
        {rows.map(([label, fn], i) => (
          <View key={label} wrap={false} style={{ flexDirection: 'row', paddingVertical: 4, backgroundColor: i % 2 ? '#ffffff' : SOFT, borderRadius: 3 }}>
            <Text style={{ width: 150, fontSize: 7.4, color: BODY, paddingLeft: 5 }}>{label}</Text>
            {C.zones.map((z) => (
              <Text key={z.id} style={{ width: cw, paddingHorizontal: 3, fontFamily: 'GeistMono', fontSize: 6.8, color: INK }}>
                {pt(fn(z))}
              </Text>
            ))}
          </View>
        ))}
        <Text style={[s.small, { marginTop: 8, fontSize: 6.8 }]}>
          Frost dates come from each zone’s NOAA weather station. Chill, degree-days, soil temperatures, heat days and water use are modeled from ERA5-Land climate data for each
          zone. “1 year in 10” means a frost that late (or that early) happens about one year in ten.
        </Text>
      </View>
    </Page>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={{ width: '20%', padding: 2.5 }}>
      <View style={{ borderWidth: 0.6, borderColor: LINE, borderRadius: 7, paddingVertical: 7, paddingHorizontal: 8, height: 56 }}>
        <Text style={[s.eyebrow, { fontSize: 5.6 }]}>{label.toUpperCase()}</Text>
        <Text style={{ fontFamily: 'Serif', fontSize: 17, color: INK, marginTop: 3 }}>{pt(value)}</Text>
        {sub ? <Text style={{ fontSize: 6, color: MUTED, marginTop: 1 }}>{pt(sub)}</Text> : null}
      </View>
    </View>
  );
}

function Track({ tw, children }: { tw: number; children: ReactNode }) {
  return (
    <View style={{ width: tw, height: 9, position: 'relative' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 4, height: 1, backgroundColor: LINE }} />
      {MONTH_START.slice(1).map((d) => (
        <View key={d} style={{ position: 'absolute', left: (d / 365) * tw, top: 0, width: 0.4, height: 9, backgroundColor: LINE }} />
      ))}
      {children}
    </View>
  );
}

function Bar({ tw, from, to, color, o = 1 }: { tw: number; from: string; to: string; color: string; o?: number }) {
  const a = mdToDoy(from);
  const b = mdToDoy(to);
  const segs: [number, number][] = b >= a ? [[a, b]] : [[a, 364], [0, b]];
  return (
    <>
      {segs.map(([x, y]) => (
        <View key={x} style={{ position: 'absolute', left: (x / 365) * tw, width: Math.max(1.5, ((y - x) / 365) * tw), top: 1.5, height: 6, borderRadius: 3, backgroundColor: color, opacity: o }} />
      ))}
    </>
  );
}

function ZoneSeasons({ z }: { z: Zone }) {
  const LW = 112;
  const tw = C.cw - LW;
  const row = (label: string, body: ReactNode, note: string) => (
    <View key={label} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 3 }}>
      <View style={{ width: LW }}>
        <Text style={{ fontSize: 7, color: INK, fontWeight: 600 }}>{label}</Text>
        <Text style={{ fontFamily: 'GeistMono', fontSize: 5.6, color: MUTED }}>{pt(note)}</Text>
      </View>
      <Track tw={tw}>{body}</Track>
    </View>
  );
  return (
    <View wrap={false}>
      <View style={{ flexDirection: 'row', marginLeft: LW }}>
        {MONTHS.map((m) => (
          <Text key={m} style={{ width: tw / 12, fontFamily: 'GeistMono', fontSize: 5.6, color: FAINT }}>
            {m.toUpperCase()}
          </Text>
        ))}
      </View>
      {row(
        'Frost-free season',
        <>
          <Bar tw={tw} from={z.frost.last} to={z.frost.first} color={z.color} o={0.4} />
          <Bar tw={tw} from={z.frost.lastSafe} to={z.frost.firstEarly} color={z.color} />
        </>,
        `${fmtMd(z.frost.last)} to ${fmtMd(z.frost.first)}`,
      )}
      {row('Soil 50°F and warmer', <Bar tw={tw} from={z.soil.s50} to={z.soil.s50Down} color="#c6a27a" />, `${fmtMd(z.soil.s50)} to ${fmtMd(z.soil.s50Down)}`)}
      {row('Soil 60°F and warmer', <Bar tw={tw} from={z.soil.s60} to={z.soil.s60Down} color="#a0703f" />, `${fmtMd(z.soil.s60)} to ${fmtMd(z.soil.s60Down)}`)}
      {row(
        'Days over 90°F',
        z.heat90 ? <Bar tw={tw} from={z.heat90[0]} to={z.heat90[1]} color="#ff8a5b" /> : null,
        z.heat90 ? `${fmtMd(z.heat90[0])} to ${fmtMd(z.heat90[1])}` : 'Rare here',
      )}
      {row(
        'Days over 95°F',
        z.heat95 ? <Bar tw={tw} from={z.heat95[0]} to={z.heat95[1]} color="#e5484d" /> : null,
        z.heat95 ? `${fmtMd(z.heat95[0])} to ${fmtMd(z.heat95[1])}` : 'Rare here',
      )}
      <Text style={{ fontSize: 6, color: MUTED, marginTop: 3, marginLeft: LW }}>
        Pale ends of the frost bar: frost is possible in 1 year in 10. Leaf fall is around {fmtMd(z.leafFall)}.
      </Text>
    </View>
  );
}

function ZoneClimate({ z }: { z: Zone }) {
  const colW = C.cw / 12;
  const TH = 92;
  const PH = 34;
  const maxP = Math.max(...C.zones.flatMap((x) => x.monthly.map((m) => m.precip)), 4);
  const y = (t: number) => TH - (Math.max(0, Math.min(110, t)) / 110) * TH;
  return (
    <View wrap={false} style={{ flexDirection: 'row', marginTop: 4 }}>
      {z.monthly.map((mo, i) => {
        const top = y(mo.hi);
        const h = Math.max(2, y(mo.lo) - top);
        const ph = (mo.precip / maxP) * (PH - 8);
        return (
          <View key={i} style={{ width: colW, alignItems: 'center' }}>
            <View style={{ width: colW, height: TH, position: 'relative' }}>
              <Text style={{ position: 'absolute', top: top - 9, left: 0, right: 0, textAlign: 'center', fontFamily: 'GeistMono', fontSize: 5.8, color: INK }}>{`${Math.round(mo.hi)}°`}</Text>
              <View style={{ position: 'absolute', top, left: colW / 2 - 6, width: 12, height: h, borderRadius: 6, backgroundColor: z.color }} />
              <Text style={{ position: 'absolute', top: top + h + 2, left: 0, right: 0, textAlign: 'center', fontFamily: 'GeistMono', fontSize: 5.8, color: MUTED }}>{`${Math.round(mo.lo)}°`}</Text>
            </View>
            <View style={{ width: colW, height: PH, justifyContent: 'flex-end', alignItems: 'center', borderTopWidth: 0.4, borderTopColor: LINE }}>
              <Text style={{ fontFamily: 'GeistMono', fontSize: 5.4, color: '#2b7bb9', marginBottom: 1 }}>{mo.precip >= 0.05 ? mo.precip.toFixed(1) : '0'}</Text>
              <View style={{ width: 14, height: Math.max(0.8, ph), backgroundColor: '#9ad8ff', borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
            </View>
            <Text style={{ fontFamily: 'GeistMono', fontSize: 5.8, color: MUTED, marginTop: 3 }}>{MONTHS[i].toUpperCase()}</Text>
          </View>
        );
      })}
    </View>
  );
}

function ZonePage({ z }: { z: Zone }) {
  const tab = tabOf('zones');
  const by = ([3, 2, 1, 0] as Rating[]).map((r) => ({ r, list: C.crops.filter((p) => C.fit[p.id][z.id]?.rating === r) }));
  return (
    <Page size={C.size} style={s.page} bookmark={bm(z.name, `b:z:${z.id}`, 'b:zones')}>
      <Chrome crumb={`The six zones / ${z.name}`} tab={tab} />
      <View wrap={false} style={{ flexDirection: 'row' }}>
        <View style={{ width: 4, borderRadius: 2, backgroundColor: z.color, marginRight: 12 }} />
        <View style={{ flex: 1 }}>
          <Dest k={`zone-${z.id}`} />
          <Text style={[s.eyebrow, { color: GREEN }]}>{`ZONE ${z.idx + 1} OF 6  ·  ${z.elevation.toUpperCase()}  ·  USDA ${z.hardiness.toUpperCase()}`}</Text>
          <Text style={[s.h1, { marginTop: 5 }]}>{z.name}</Text>
          <Text style={{ fontFamily: 'Serif', fontStyle: 'italic', fontSize: 14, color: MUTED, marginTop: 1 }}>{pt(z.tagline)}</Text>
          <Text style={[s.mono, { marginTop: 5, color: MUTED }]}>{pt(z.places)}</Text>
        </View>
      </View>
      <View wrap={false} style={{ flexDirection: 'row', marginTop: 14 }}>
        <View style={{ width: 236 }}>
          <ZoneMap width={236} highlight={z.id} pin={C.g.pin} towns />
        </View>
        <View style={{ flex: 1, paddingLeft: 16 }}>
          <Text style={[s.body, { fontSize: 8.6 }]}>{pt(z.description)}</Text>
          {z.cautions.length > 0 && (
            <View style={{ marginTop: 8 }}>
              <Text style={[s.eyebrow, { marginBottom: 3 }]}>WATCH FOR</Text>
              {z.cautions.map((c) => (
                <View key={c} style={{ flexDirection: 'row', marginBottom: 2.5 }}>
                  <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: z.color, marginTop: 3, marginRight: 6 }} />
                  <Text style={{ flex: 1, fontSize: 7.6, color: BODY }}>{pt(c)}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
      <View wrap={false} style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -2.5, marginTop: 12 }}>
        <Tile label="Last frost" value={fmtMd(z.frost.last)} sub={`1 in 10 years: ${fmtMd(z.frost.lastSafe)}`} />
        <Tile label="First frost" value={fmtMd(z.frost.first)} sub={`1 in 10 years: ${fmtMd(z.frost.firstEarly)}`} />
        <Tile label="Frost-free" value={`${z.frost.frostFreeDays} days`} sub="in a typical year" />
        <Tile label="Coldest night" value={`${z.frost.annMinF}°F`} sub="in a typical winter" />
        <Tile label="Winter chill" value={`${z.chill.median.toLocaleString()} h`} sub={`${z.chill.min}–${z.chill.max} h · ${z.chill.portions} portions`} />
        <Tile label="Summer heat" value={z.gdd50.toLocaleString()} sub="degree-days, base 50°F" />
        <Tile label="July high" value={`${z.heat.julMaxF}°F`} sub={`${Math.round(z.days100Model)} days at 100°F+`} />
        <Tile label="Rain" value={`${z.precipIn} in`} sub={`plants use ${z.et0In} in (ET0)`} />
        <Tile label="Soil hits 60°F" value={fmtMd(z.soil.s60)} sub={`50°F on ${fmtMd(z.soil.s50)}`} />
        <Tile label="Leaf fall" value={fmtMd(z.leafFall)} sub={`USDA zone ${z.hardiness}`} />
      </View>
      <H sub="Typical year">Seasons</H>
      <ZoneSeasons z={z} />
      <H sub="Monthly highs, lows and rain (in)">Climate</H>
      <ZoneClimate z={z} />
      <Text style={[s.small, { fontSize: 6.4, marginTop: 6 }]}>
        {pt(
          `Frost dates: NOAA station ${z.station.name} (${z.station.id}, ${z.station.elevFt.toLocaleString()} ft, ${z.station.years}; ${z.station.where}). Chill, heat, soil and monthly normals: modeled from ERA5-Land, ${z.winters} winters.`,
        )}
      </Text>
      {C.crops.length > 0 && (
        <>
          <H sub={`${C.crops.length} crops rated for ${z.name}`}>What grows here</H>
          {by.map(({ r, list }) => (
            <View key={r} wrap={false} style={{ flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 0.4, borderBottomColor: LINE }}>
              <View style={{ width: 112, flexDirection: 'row', alignItems: 'flex-start' }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: RD[r], marginRight: 6, marginTop: 1 }} />
                <View>
                  <Text style={{ fontSize: 8, fontWeight: 600, color: RC[r] }}>{RATING_LABEL[r]}</Text>
                  <Text style={{ fontFamily: 'GeistMono', fontSize: 6, color: MUTED }}>{`${list.length} CROPS`}</Text>
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <CropNames list={list} size={7.8} />
              </View>
            </View>
          ))}
        </>
      )}
    </Page>
  );
}

// ───────────────────────── crops ─────────────────────────

function Finder() {
  const tab = tabOf('crops');
  return (
    <Page size={C.size} style={[s.page, s.keyed]} bookmark={bm('Crop finder', 'b:finder', 'b:crops')}>
      <Chrome crumb="Crop encyclopedia / Crop finder" tab={tab} />
      <KeyBar to="finder" label="Back to the start of the Crop finder" legendOnlyOnFirst />
      <Title
        k="finder"
        eyebrow={`Section ${secNo('crops')} · Crop finder`}
        title="Every crop,"
        em="every zone"
        intro="How well each crop fits each zone, at a glance. Tap a crop to open its pages; the bar at the top of every crop page brings you back here."
      />
      {C.cats.map((c) => {
        const list = C.plants.filter((p) => p.category === c);
        return (
          <View key={c}>
            <View wrap={false} minPresenceAhead={40} style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 10, paddingBottom: 3, borderBottomWidth: 0.8, borderBottomColor: INK }}>
              <Dest k={`finder-${c}`} />
              <Link src={`#cat-${c}`} style={{ textDecoration: 'none', flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                <PdfIcon icon={CATEGORY_ICON[c]} size={10} color={INK} />
                <Text style={{ fontFamily: 'Serif', fontSize: 13, color: INK, marginLeft: 5 }}>{CATEGORY_LABEL[c]}</Text>
              </Link>
              <ZoneHeads w={44} size={5} />
              <Text style={[s.eyebrow, { width: 26, textAlign: 'right', fontSize: 5.4 }]}>PAGE</Text>
            </View>
            {list.map((p, i) => (
              <CropLink key={p.id} p={p} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 2.6, backgroundColor: i % 2 ? '#ffffff' : SOFT }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', paddingLeft: 4 }}>
                  <Text style={{ fontSize: 7.6, fontWeight: 600, color: INK }}>{pt(p.name)}</Text>
                  <Text style={{ fontSize: 6.4, color: FAINT, marginLeft: 5 }}>{p.perennial ? 'Perennial' : 'Annual'}</Text>
                </View>
                <FitDots p={p} w={44} />
                <PageNo k={`crop-${p.id}`} style={{ fontSize: 6.6 }} />
              </CropLink>
            ))}
          </View>
        );
      })}
    </Page>
  );
}

function CategoryOpener({ c }: { c: Category }) {
  const tab = tabOf('crops');
  const grp = groupOf(c);
  const list = C.plants.filter((p) => p.category === c);
  const vars = list.reduce((n, p) => n + p.varieties.length, 0);
  return (
    <Page size={C.size} style={[s.page, s.keyed]} bookmark={bm(CATEGORY_LABEL[c], `b:c:${c}`, 'b:crops')}>
      <Chrome crumb={`Crop encyclopedia / ${grp.label}`} tab={tab} />
      <GroupKey c={c} />
      <View wrap={false} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 54, height: 54, borderRadius: 15, backgroundColor: grp.color, alignItems: 'center', justifyContent: 'center', marginRight: 16 }}>
          <PdfIcon icon={CATEGORY_ICON[c]} size={28} color={INK} width={1.8} />
        </View>
        <View style={{ flex: 1 }}>
          <Dest k={`cat-${c}`} />
          <Text style={[s.eyebrow, { color: GREEN }]}>{`${grp.label.toUpperCase()}  ·  ${list.length} ${list.length === 1 ? 'CROP' : 'CROPS'}  ·  ${vars} VARIETIES`}</Text>
          <Text style={[s.h1, { marginTop: 4 }]}>{CATEGORY_LABEL[c]}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 18, paddingBottom: 4, borderBottomWidth: 0.8, borderBottomColor: INK }}>
        <Text style={[s.eyebrow, { flex: 1 }]}>CROP</Text>
        {c !== 'basics' && <ZoneHeads w={40} size={4.8} />}
        <Text style={[s.eyebrow, { width: 26, textAlign: 'right', fontSize: 5.4 }]}>PAGE</Text>
      </View>
      {list.map((p) => (
        <CropLink key={p.id} p={p} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 0.4, borderBottomColor: LINE }}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={{ fontFamily: 'Serif', fontSize: 15, color: INK }}>
              {pt(p.name)}
              {p.latin ? <Text style={{ fontStyle: 'italic', fontSize: 9.5, color: MUTED }}>{`   ${pt(p.latin)}`}</Text> : null}
            </Text>
            <Text style={{ fontSize: 7.4, color: MUTED, marginTop: 2 }}>{pt(p.blurb)}</Text>
          </View>
          {c !== 'basics' && <FitDots p={p} w={40} />}
          <PageNo k={`crop-${p.id}`} style={{ fontSize: 8, color: INK }} />
        </CropLink>
      ))}
    </Page>
  );
}

interface TaskRow {
  i: number;
  t: Plant['tasks'][number];
  wins: (Win | null)[];
}

function taskRows(p: Plant): TaskRow[] {
  const per = C.items[p.id];
  return p.tasks
    .map((t, i) => ({ i, t, wins: C.zones.map((z) => per[z.id]?.get(`${p.id}:${i}`)?.win ?? null) }))
    .filter((r) => r.wins.some(Boolean))
    .sort((a, b) => a.wins.find(Boolean)!.start - b.wins.find(Boolean)!.start);
}

function ruleOf(w: When): string {
  if (w.on === 'date') {
    if (w.shift === 'none') return 'Same dates countywide';
    return w.shift === 'frost' ? 'Valley dates, earlier where fall comes early' : 'Valley dates, later where spring comes late';
  }
  const base = ANCHOR_LABEL[w.on];
  if (w.from === 0) return `Starts at ${base}`;
  return w.from > 0 ? `Starts ${w.from} days after ${base}` : `Starts ${-w.from} days before ${base}`;
}

function needs(p: Plant): string[] {
  const out: string[] = [p.perennial ? 'Perennial' : 'Annual'];
  if (p.chill) out.push(`Needs ${p.chill[0]}–${p.chill[1]} chill hours`);
  if (p.minTempF !== undefined) out.push(`Hardy to about ${p.minTempF}°F`);
  if (p.minSeason) out.push(`Needs ${p.minSeason} frost-free days`);
  if (p.minGdd) out.push(`Needs ${p.minGdd.toLocaleString()} degree-days`);
  if (p.earlyBloom) out.push('Blooms early');
  if (p.heatSensitive) out.push('Dislikes extreme heat');
  if (p.coolSeason) out.push('Cool-season crop');
  return out;
}

function zoneTips(p: Plant): string[] {
  const m = new Map<string, string[]>();
  for (const z of C.zones) {
    for (const t of C.fit[p.id][z.id]!.tips) {
      const l = m.get(t) ?? [];
      l.push(z.name);
      m.set(t, l);
    }
  }
  return [...m.entries()].map(([t, names]) => (C.zones.length === 1 ? t : `${names.length === C.zones.length ? 'Every zone' : names.join(', ')}: ${t}`));
}

function Meta({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <View style={{ marginBottom: 6 }}>
      <Text style={[s.eyebrow, { fontSize: 5.6 }]}>{label.toUpperCase()}</Text>
      <Text style={{ fontSize: 7.6, color: INK, marginTop: 1 }}>{pt(value)}</Text>
    </View>
  );
}

function FitCards({ p }: { p: Plant }) {
  const n = C.zones.length;
  const w = n >= 3 ? '33.33%' : n === 2 ? '50%' : '100%';
  return (
    <View wrap={false} style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -2.5 }}>
      {C.zones.map((z) => {
        const r = C.fit[p.id][z.id]!;
        const water = p.kc ? waterNeeds(p, z, 12)?.[6] : null;
        return (
          <View key={z.id} style={{ width: w, padding: 2.5 }}>
            <View style={{ borderWidth: 0.6, borderColor: LINE, borderRadius: 7, padding: 7, minHeight: 62 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <ZoneDot z={z} />
                  <Text style={{ fontSize: 7.4, fontWeight: 600, color: INK, marginLeft: 4 }}>{z.name}</Text>
                </View>
                <Text style={{ fontFamily: 'GeistMono', fontSize: 5.6, color: RC[r.rating], letterSpacing: 0.6 }}>{RATING_LABEL[r.rating].toUpperCase()}</Text>
              </View>
              <View style={{ flexDirection: 'row', marginTop: 4 }}>
                {[1, 2, 3].map((i) => (
                  <View key={i} style={{ flex: 1, height: 2.4, borderRadius: 1.2, marginRight: i < 3 ? 2 : 0, backgroundColor: r.rating >= i ? RD[r.rating] : r.rating === 0 && i === 1 ? RD[0] : LINE }} />
                ))}
              </View>
              <Text style={{ fontSize: 6.7, color: BODY, marginTop: 4 }}>{pt(r.reasons.join(' '))}</Text>
              {water != null && water > 0 ? (
                <Text style={{ fontFamily: 'GeistMono', fontSize: 5.6, color: '#2b7bb9', marginTop: 3 }}>{`JULY WATER: ~${water} GAL/WEEK (12 FT CANOPY)`}</Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function TimingChart({ rows }: { rows: TaskRow[] }) {
  const LW = 150;
  const tw = C.cw - LW;
  const nz = C.zones.length;
  const lane = nz === 1 ? 6 : Math.min(1.8, 10 / nz);
  const gap = nz === 1 ? 0 : 0.55;
  const stack = nz * lane + (nz - 1) * gap;
  const rh = Math.max(12, stack + 5);
  const top = (rh - stack) / 2;
  return (
    <View wrap={rows.length > 24}>
      <View style={{ flexDirection: 'row', marginLeft: LW }}>
        {MONTHS.map((m) => (
          <Text key={m} style={{ width: tw / 12, fontFamily: 'GeistMono', fontSize: 5.6, color: FAINT }}>
            {m.toUpperCase()}
          </Text>
        ))}
      </View>
      {rows.map((r) => (
        <View key={r.i} wrap={false} style={{ flexDirection: 'row', alignItems: 'center', height: rh, borderBottomWidth: 0.4, borderBottomColor: LINE }}>
          <View style={{ width: LW, flexDirection: 'row', alignItems: 'center', paddingRight: 6 }}>
            <View style={{ width: 5, height: 5, borderRadius: 1.5, backgroundColor: KIND[r.t.kind].color, marginRight: 4 }} />
            <Text style={{ fontSize: 6.5, color: BODY }}>{short(pt(r.t.title), 42)}</Text>
          </View>
          <Svg width={tw} height={rh} viewBox={`0 0 ${tw} ${rh}`}>
            {MONTH_START.slice(1).map((d) => (
              <Rect key={d} x={(d / 365) * tw} y={0} width={0.4} height={rh} fill={LINE} />
            ))}
            {r.wins.flatMap((w, zi) =>
              w
                ? segments(w).map(([a, b], j) => (
                    <Rect
                      key={`${zi}-${j}`}
                      x={(a / 365) * tw}
                      y={top + zi * (lane + gap)}
                      width={Math.max(1.4, ((b - a) / 365) * tw)}
                      height={lane}
                      rx={lane / 2}
                      ry={lane / 2}
                      fill={C.zones[zi].color}
                    />
                  ))
                : [],
            )}
          </Svg>
        </View>
      ))}
    </View>
  );
}

function CareTable({ rows }: { rows: TaskRow[] }) {
  const nz = C.zones.length;
  const dw = nz === 1 ? 96 : nz <= 3 ? 66 : 49;
  return (
    <View>
      <View wrap={false} style={{ flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 3, borderBottomWidth: 0.6, borderBottomColor: INK }}>
        <Text style={[s.eyebrow, { flex: 1, fontSize: 5.6 }]}>JOB</Text>
        {C.zones.map((z) => (
          <View key={z.id} style={{ width: dw, paddingLeft: 4 }}>
            <View style={{ height: 2, borderRadius: 1, backgroundColor: z.color, marginBottom: 2 }} />
            <Text style={{ fontFamily: 'GeistMono', fontSize: 5, color: MUTED }}>{ZSHORT[z.id].toUpperCase()}</Text>
          </View>
        ))}
      </View>
      {rows.map((r) => {
        const k = KIND[r.t.kind];
        const src: Source | undefined = r.t.source ? (SOURCES[r.t.source] as Source) : undefined;
        return (
          <View key={r.i} wrap={false} style={{ flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 0.4, borderBottomColor: LINE }}>
            <View style={{ width: 15, height: 15, borderRadius: 4, backgroundColor: k.color, alignItems: 'center', justifyContent: 'center', marginRight: 7, marginTop: 1 }}>
              <PdfIcon icon={k.Icon} size={9} color={INK} width={2.2} />
            </View>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={{ fontFamily: 'GeistMono', fontSize: 5.5, color: MUTED, letterSpacing: 0.8 }}>{k.label.toUpperCase()}</Text>
              <Text style={{ fontSize: 8.2, fontWeight: 600, color: INK, marginTop: 1 }}>{pt(r.t.title)}</Text>
              <Text style={{ fontSize: 7.3, color: BODY, marginTop: 1.5 }}>{pt(r.t.detail)}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 2.5 }}>
                <Text style={{ fontFamily: 'GeistMono', fontSize: 5.6, color: FAINT }}>{pt(ruleOf(r.t.when)).toUpperCase()}</Text>
                {src && (
                  <Link src={src.url} style={[s.link, { marginLeft: 8 }]}>
                    <Text style={{ fontFamily: 'GeistMono', fontSize: 5.6, color: GREEN }}>{`UC IPM GUIDE: ${pt(src.title).toUpperCase()} >`}</Text>
                  </Link>
                )}
              </View>
            </View>
            {r.wins.map((w, zi) => (
              <DateCell key={zi} w={w} width={dw} />
            ))}
          </View>
        );
      })}
    </View>
  );
}

function DateCell({ w, width }: { w: Win | null; width: number }) {
  const st = { fontSize: 6.5, color: INK };
  return (
    <View style={{ width, paddingLeft: 4, marginTop: 7 }}>
      {!w ? (
        <Text style={[st, { color: FAINT }]}>Not here</Text>
      ) : w.len >= 358 || w.len === 0 ? (
        <Text style={st}>{fmtRange(w.start, w.len)}</Text>
      ) : (
        <>
          <Text style={st}>{fmtDoy(w.start)}</Text>
          <Text style={[st, { color: MUTED }]}>{`to ${fmtDoy(w.start + w.len)}`}</Text>
        </>
      )}
    </View>
  );
}

function FitPills({ fit }: { fit?: string[] }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {(['valley', 'foothill', 'mountain'] as const).map((f) => {
        const on = !fit || fit.includes(f);
        return (
          <View
            key={f}
            style={{ width: 10, height: 10, borderRadius: 2.5, marginRight: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#e3f5c4' : '#ffffff', borderWidth: 0.5, borderColor: on ? '#a3d65c' : LINE }}
          >
            <Text style={{ fontFamily: 'GeistMono', fontSize: 5.4, color: on ? GREEN : FAINT }}>{f[0].toUpperCase()}</Text>
          </View>
        );
      })}
    </View>
  );
}

function Varieties({ p }: { p: Plant }) {
  return (
    <View>
      <View wrap={false} style={{ flexDirection: 'row', paddingBottom: 3, borderBottomWidth: 0.6, borderBottomColor: INK }}>
        <Text style={[s.eyebrow, { width: 118, fontSize: 5.6 }]}>VARIETY</Text>
        <Text style={[s.eyebrow, { width: 84, fontSize: 5.6 }]}>FROM</Text>
        <Text style={[s.eyebrow, { width: 40, fontSize: 5.6 }]}>V F M</Text>
        <Text style={[s.eyebrow, { width: 34, fontSize: 5.6 }]}>CHILL</Text>
        <Text style={[s.eyebrow, { flex: 1, fontSize: 5.6 }]}>NOTES</Text>
      </View>
      {p.varieties.map((v, i) => (
        <View key={`${v.name}-${i}`} wrap={false} style={{ flexDirection: 'row', paddingVertical: 3.4, borderBottomWidth: 0.4, borderBottomColor: LINE }}>
          <View style={{ width: 118, paddingRight: 6 }}>
            {v.url ? (
              <Link src={v.url} style={s.link}>
                <Text style={{ fontSize: 7.4, fontWeight: 600, color: GREEN }}>{`${pt(v.name)} >`}</Text>
              </Link>
            ) : (
              <Text style={{ fontSize: 7.4, fontWeight: 600, color: INK }}>{pt(v.name)}</Text>
            )}
          </View>
          <Text style={{ width: 84, paddingRight: 6, fontSize: 6.6, color: MUTED }}>{pt(v.origin ?? '')}</Text>
          <View style={{ width: 40 }}>
            <FitPills fit={v.fit} />
          </View>
          <Text style={{ width: 34, fontFamily: 'GeistMono', fontSize: 6.2, color: v.chill ? INK : FAINT }}>{v.chill ? `${v.chill} h` : '-'}</Text>
          <Text style={{ flex: 1, fontSize: 6.8, color: BODY }}>{pt(v.note)}</Text>
        </View>
      ))}
      <Text style={{ fontSize: 5.8, color: FAINT, marginTop: 3 }}>V F M: suited to valley, foothill and mountain zones. Chill: hours below 45°F each winter the variety needs to fruit well.</Text>
    </View>
  );
}

function Research({ p }: { p: Plant }) {
  const ids = [...new Set(p.tasks.map((t) => t.source).filter((x): x is SourceId => Boolean(x)))];
  return (
    <View>
      {p.refs.map((r) => (
        <Link key={r.url} src={r.url} style={{ textDecoration: 'none', flexDirection: 'row', alignItems: 'center', paddingVertical: 3, borderBottomWidth: 0.4, borderBottomColor: LINE }}>
          <PdfIcon icon={BookOpen} size={8} color={GREEN} />
          <Text style={{ flex: 1, fontSize: 7.6, color: GREEN, marginLeft: 6 }}>{pt(r.title)}</Text>
          <Text style={{ fontFamily: 'GeistMono', fontSize: 5.8, color: MUTED }}>{`${pt(shortOrg(r.org)).toUpperCase()}${r.archived ? '  ·  ARCHIVED COPY' : ''}`}</Text>
        </Link>
      ))}
      {ids.map((id) => {
        const src = SOURCES[id] as Source;
        return (
          <Link key={id} src={src.url} style={{ textDecoration: 'none', flexDirection: 'row', alignItems: 'center', paddingVertical: 3, borderBottomWidth: 0.4, borderBottomColor: LINE }}>
            <PdfIcon icon={Bug} size={8} color={GREEN} />
            <Text style={{ flex: 1, fontSize: 7.6, color: GREEN, marginLeft: 6 }}>{pt(src.title)}</Text>
            <Text style={{ fontFamily: 'GeistMono', fontSize: 5.8, color: MUTED }}>UC IPM PEST NOTES</Text>
          </Link>
        );
      })}
    </View>
  );
}

function CropPage({ p }: { p: Plant }) {
  const tab = tabOf('crops');
  const grp = groupOf(p.category);
  const rows = taskRows(p);
  const tips = p.category === 'basics' ? [] : zoneTips(p);
  const single = C.zones.length === 1;
  return (
    <Page size={C.size} style={[s.page, s.keyed]} bookmark={bm(p.name, `b:p:${p.id}`, `b:c:${p.category}`)}>
      <Chrome crumb={`Crop encyclopedia / ${CATEGORY_LABEL[p.category]}`} tab={tab} />
      <GroupKey c={p.category} />
      <View wrap={false} style={{ flexDirection: 'row' }}>
        <View style={{ flex: 1, paddingRight: 16 }}>
          <Dest k={`crop-${p.id}`} />
          <Link src={`#cat-${p.category}`} style={{ textDecoration: 'none', flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 17, height: 17, borderRadius: 5, backgroundColor: grp.color, alignItems: 'center', justifyContent: 'center', marginRight: 6 }}>
              <PdfIcon icon={CATEGORY_ICON[p.category]} size={10} color={INK} />
            </View>
            <Text style={s.eyebrow}>{`${grp.label.toUpperCase()}  /  ${CATEGORY_LABEL[p.category].toUpperCase()}`}</Text>
          </Link>
          <Text style={{ fontFamily: 'Serif', fontSize: 36, color: INK, marginTop: 8 }}>{pt(p.name)}</Text>
          {p.latin ? <Text style={{ fontFamily: 'Serif', fontStyle: 'italic', fontSize: 13, color: MUTED }}>{pt(p.latin)}</Text> : null}
          <Text style={{ fontSize: 9.6, color: BODY, marginTop: 7 }}>{pt(p.blurb)}</Text>
        </View>
        <View style={{ width: 146, borderLeftWidth: 0.6, borderLeftColor: LINE, paddingLeft: 12, paddingTop: 2 }}>
          <Meta label="Origin" value={p.origin} />
          <Meta label="Family" value={p.family ? familyLabel(p.family) : ''} />
          <Meta label="In this guide" value={`${p.varieties.length} varieties · ${rows.length} care jobs · ${p.refs.length} research links`} />
        </View>
      </View>

      {p.category !== 'basics' && (
        <>
          <H sub={single ? C.zones[0].name : `${C.zones.length} zones`}>Fit by zone</H>
          <FitCards p={p} />
        </>
      )}

      {p.about ? (
        <>
          <H sub={p.origin ? `From ${p.origin}` : undefined}>Background</H>
          <Text style={[s.body, { fontSize: 8.5 }]}>{pt(p.about)}</Text>
        </>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 7 }}>
        {needs(p).map((n) => (
          <View key={n} style={{ borderWidth: 0.5, borderColor: LINE, backgroundColor: SOFT, borderRadius: 8, paddingVertical: 2, paddingHorizontal: 6, marginRight: 4, marginBottom: 4 }}>
            <Text style={{ fontSize: 6.6, color: BODY }}>{pt(n)}</Text>
          </View>
        ))}
      </View>
      {tips.length > 0 && (
        <View wrap={false} style={{ marginTop: 4, backgroundColor: '#f3faea', borderRadius: 7, padding: 8 }}>
          <Text style={[s.eyebrow, { color: GREEN, marginBottom: 3 }]}>GROWER’S NOTES</Text>
          {tips.map((t) => (
            <View key={t} style={{ flexDirection: 'row', marginBottom: 2 }}>
              <View style={{ width: 3.5, height: 3.5, borderRadius: 1.75, backgroundColor: GREEN, marginTop: 3, marginRight: 5 }} />
              <Text style={{ flex: 1, fontSize: 7.2, color: BODY }}>{pt(t)}</Text>
            </View>
          ))}
        </View>
      )}

      {rows.length > 0 && (
        <>
          <H sub={single ? 'Typical year' : 'One line per zone, valley at top'}>{single ? `Timing in ${C.zones[0].name}` : 'Timing across the county'}</H>
          {!single && (
            <View wrap={false} style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 }}>
              {C.zones.map((z) => (
                <View key={z.id} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 10 }}>
                  <View style={{ width: 10, height: 2.4, borderRadius: 1.2, backgroundColor: z.color, marginRight: 3 }} />
                  <Text style={{ fontSize: 6.2, color: MUTED }}>{z.name}</Text>
                </View>
              ))}
            </View>
          )}
          <TimingChart rows={rows} />
          <H sub="Dates for a typical year">Care calendar</H>
          <CareTable rows={rows} />
        </>
      )}

      {p.varieties.length > 0 && (
        <>
          <H sub={`${p.varieties.length} from around the world`}>Varieties</H>
          <Varieties p={p} />
        </>
      )}

      {p.refs.length > 0 && (
        <>
          <H sub="Tap to open">Research and further reading</H>
          <Research p={p} />
        </>
      )}
      <Notes name={`crop_${p.id.replace(/[^a-z0-9]/gi, '_')}`} label={`My ${p.name} notes`} h={64} />
    </Page>
  );
}

// ───────────────────────── grower's year ─────────────────────────

function MonthPage({ z, m }: { z: Zone; m: number }) {
  const tab = tabOf('year');
  const list = C.month[z.id]![m];
  const mo = z.monthly[m];
  const first = m === 0;
  return (
    <Page size={C.size} style={s.page} bookmark={first ? bm(z.name, `b:y:${z.id}`, 'b:year') : bm(MONTHS_LONG[m], `b:y:${z.id}:${m}`, `b:y:${z.id}`)}>
      <Chrome crumb={`Grower’s year / ${z.name}`} tab={tab} />
      {first && <View {...({ bookmark: bm(MONTHS_LONG[0], `b:y:${z.id}:0`, `b:y:${z.id}`) } as object)} />}
      {first && <Dest k={`year-${z.id}`} />}
      <Dest k={`year-${z.id}-${m}`} />
      <View wrap={false} style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <ZoneDot z={z} />
            <Text style={[s.eyebrow, { color: GREEN, marginLeft: 5 }]}>{`GROWER’S YEAR  ·  ${z.name.toUpperCase()}  ·  MONTH ${m + 1} OF 12`}</Text>
          </View>
          <Text style={{ fontFamily: 'Serif', fontSize: 46, color: INK, marginTop: 4 }}>{MONTHS_LONG[m]}</Text>
        </View>
        <View style={{ flexDirection: 'row', borderWidth: 0.6, borderColor: LINE, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 4, marginBottom: 6 }}>
          {(
            [
              ['High', `${Math.round(mo.hi)}°F`],
              ['Low', `${Math.round(mo.lo)}°F`],
              ['Rain', `${mo.precip.toFixed(1)} in`],
              ['ET0', `${mo.et0.toFixed(1)} in`],
            ] as const
          ).map(([l, v]) => (
            <View key={l} style={{ paddingHorizontal: 7 }}>
              <Text style={[s.eyebrow, { fontSize: 5.4 }]}>{l.toUpperCase()}</Text>
              <Text style={{ fontFamily: 'GeistMono', fontSize: 8.4, color: INK, marginTop: 2 }}>{v}</Text>
            </View>
          ))}
        </View>
      </View>
      <View wrap={false} style={{ flexDirection: 'row', marginTop: 4 }}>
        {MONTHS.map((name, i) => (
          <Link
            key={name}
            src={`#year-${z.id}-${i}`}
            style={{
              textDecoration: 'none',
              flex: 1,
              marginRight: i < 11 ? 2 : 0,
              paddingVertical: 3,
              borderRadius: 4,
              alignItems: 'center',
              backgroundColor: i === m ? INK : SOFT,
            }}
          >
            <Text style={{ fontFamily: 'GeistMono', fontSize: 6, color: i === m ? '#ffffff' : MUTED }}>{name.toUpperCase()}</Text>
          </Link>
        ))}
      </View>
      <Text style={[s.small, { marginTop: 8, marginBottom: 4 }]}>
        {list.length === 0
          ? 'No new jobs start this month. It is a good time to plan, order seed and look after your tools.'
          : `${list.length} ${list.length === 1 ? 'job starts' : 'jobs start'} this month. Longer jobs are listed in the month they begin. Tap a box when it’s done.`}
      </Text>
      {list.map((it) => (
        <View key={it.key} wrap={false} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 2.4, borderBottomWidth: 0.4, borderBottomColor: LINE }}>
          <Tick name={`y_${z.idx}_${m}_${it.key.replace(/[^a-z0-9]/gi, '_')}`} />
          <Text style={{ width: 64, fontFamily: 'GeistMono', fontSize: 6.2, color: MUTED }}>{fmtRange(it.win.start, it.win.len)}</Text>
          <CropLink p={it.plant} style={{ width: 98, paddingRight: 6 }}>
            <Text style={{ fontSize: 7.3, fontWeight: 600, color: INK }}>{pt(it.plant.name)}</Text>
          </CropLink>
          <View style={{ width: 6, height: 6, borderRadius: 1.5, backgroundColor: KIND[it.task.kind].color, marginRight: 5 }} />
          <Text style={{ flex: 1, fontSize: 7.3, color: BODY }}>{pt(it.task.title)}</Text>
        </View>
      ))}
      <Notes name={`month_${z.idx}_${m}`} label={`${MONTHS_LONG[m]} notes`} h={62} />
    </Page>
  );
}

// ───────────────────────── planning ─────────────────────────

function Rotation() {
  const tab = tabOf('planning');
  const groups = rotationGroups(C.plants);
  return (
    <Page size={C.size} style={s.page} bookmark={bm('Crop rotation', 'b:rotation', 'b:planning')}>
      <Chrome crumb="Planning tools / Crop rotation" tab={tab} />
      <Title
        k="rotation"
        eyebrow={`Section ${secNo('planning')} · Crop rotation`}
        title="Move the"
        em="families around"
        intro="Crops in the same plant family share pests and diseases that build up in the soil. Grow each family in a different bed every year. Perennials stay put, so they are not listed."
      />
      {groups.length === 0 && <Text style={s.small}>No annual crops in this edition.</Text>}
      {groups.map((g) => (
        <View key={g.family} wrap={false} style={{ flexDirection: 'row', paddingVertical: 8, borderTopWidth: 0.6, borderTopColor: LINE }}>
          <View style={{ width: 150, paddingRight: 10 }}>
            <Text style={{ fontFamily: 'Serif', fontSize: 14, color: INK }}>{pt(g.label.split(' · ')[0])}</Text>
            <Text style={{ fontFamily: 'Serif', fontStyle: 'italic', fontSize: 9, color: MUTED }}>{pt(g.family)}</Text>
            <Text style={{ fontFamily: 'GeistMono', fontSize: 5.8, color: FAINT, marginTop: 2 }}>{`${g.plants.length} ${g.plants.length === 1 ? 'CROP' : 'CROPS'}`}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <CropNames list={g.plants} size={7.8} />
            {g.tip ? <Text style={{ fontSize: 7.2, color: MUTED, marginTop: 4 }}>{pt(g.tip)}</Text> : null}
          </View>
        </View>
      ))}
    </Page>
  );
}

function Pests() {
  const tab = tabOf('planning');
  const merged = new Map<SourceId, { source: Source; plants: Set<string>; starts: Partial<Record<ZoneId, number>> }>();
  for (const z of C.zones) {
    for (const w of pestWatch(C.plants, z)) {
      const e = merged.get(w.id) ?? { source: w.source, plants: new Set<string>(), starts: {} };
      w.plants.forEach((n) => e.plants.add(n));
      e.starts[z.id] = w.start;
      merged.set(w.id, e);
    }
  }
  const first = C.zones[0]?.id;
  const list = [...merged.entries()].sort((a, b) => (a[1].starts[first] ?? 999) - (b[1].starts[first] ?? 999));
  const byName = new Map(C.plants.map((p) => [p.name, p]));
  return (
    <Page size={C.size} style={s.page} bookmark={bm('Pest and disease watch', 'b:pests', 'b:planning')}>
      <Chrome crumb="Planning tools / Pest and disease watch" tab={tab} />
      <Title
        k="pests"
        eyebrow={`Section ${secNo('planning')} · Pest and disease watch`}
        title="Know what’s"
        em="coming"
        intro="Pests and diseases with timed jobs in this guide, in the order they come up in the year, with the month the first job starts in each zone. Tap a name for its UC IPM guide."
      />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 3, borderBottomWidth: 0.8, borderBottomColor: INK }}>
        <Text style={[s.eyebrow, { flex: 1, fontSize: 5.6 }]}>PEST OR DISEASE  ·  CROPS</Text>
        <ZoneHeads w={40} size={4.8} />
      </View>
      {list.map(([id, e], i) => (
        <View key={id} wrap={false} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4, backgroundColor: i % 2 ? '#ffffff' : SOFT }}>
          <View style={{ flex: 1, paddingLeft: 4, paddingRight: 8 }}>
            <Link src={e.source.url} style={s.link}>
              <Text style={{ fontSize: 7.8, fontWeight: 600, color: GREEN }}>{`${pt(e.source.title)} >`}</Text>
            </Link>
            <View style={{ marginTop: 1 }}>
              <CropNames list={[...e.plants].map((n) => byName.get(n)).filter((p): p is Plant => Boolean(p))} size={6.6} />
            </View>
          </View>
          {C.zones.map((z) => (
            <Text key={z.id} style={{ width: 40, textAlign: 'center', fontFamily: 'GeistMono', fontSize: 6.4, color: e.starts[z.id] !== undefined ? INK : FAINT }}>
              {e.starts[z.id] !== undefined ? MONTHS[monthIdx(e.starts[z.id]!)].toUpperCase() : '-'}
            </Text>
          ))}
        </View>
      ))}
      {list.length === 0 && <Text style={s.small}>No pest or disease jobs for the crops in this edition.</Text>}
    </Page>
  );
}

// ───────────────────────── journal ─────────────────────────

function FieldRow({ name, widths, h = 15 }: { name: string; widths: (number | 'flex')[]; h?: number }) {
  return (
    <View style={{ flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: '#cfd4db', height: h }}>
      {widths.map((w, i) => (
        <View key={i} style={[{ height: h, borderRightWidth: i < widths.length - 1 ? 0.4 : 0, borderRightColor: LINE, paddingHorizontal: 2 }, w === 'flex' ? { flex: 1 } : { width: w }]}>
          <TextInput name={`${name}_${i}`} fontSize={7.5} style={{ width: '100%', height: h - 1 }} />
        </View>
      ))}
    </View>
  );
}

function LogPage({ k, title, em, intro, cols, rows, prefix, bookmarkTitle }: { k: string; title: string; em: string; intro: string; cols: [string, number | 'flex'][]; rows: number; prefix: string; bookmarkTitle: string }) {
  const tab = tabOf('journal');
  return (
    <Page size={C.size} style={s.page} bookmark={bm(bookmarkTitle, `b:${k}`, 'b:journal')}>
      <Chrome crumb={`Garden journal / ${bookmarkTitle}`} tab={tab} />
      <Title k={k} eyebrow={`Section ${secNo('journal')} · ${bookmarkTitle}`} title={title} em={em} intro={intro} />
      <View style={{ flexDirection: 'row', paddingBottom: 3, borderBottomWidth: 0.8, borderBottomColor: INK }}>
        {cols.map(([l, w]) => (
          <Text key={l} style={[s.eyebrow, { fontSize: 5.8, paddingHorizontal: 2 }, w === 'flex' ? { flex: 1 } : { width: w }]}>
            {l.toUpperCase()}
          </Text>
        ))}
      </View>
      {Array.from({ length: rows }, (_, r) => (
        <FieldRow key={r} name={`${prefix}_${r}`} widths={cols.map(([, w]) => w)} />
      ))}
    </Page>
  );
}

function SketchPage() {
  const tab = tabOf('journal');
  const gw = C.cw;
  const gh = C.H - 56 - 54 - 150;
  const step = 14.4;
  return (
    <Page size={C.size} style={s.page} bookmark={bm('Garden plan', 'b:sketch', 'b:journal')}>
      <Chrome crumb="Garden journal / Garden plan" tab={tab} />
      <Title k="sketch" eyebrow={`Section ${secNo('journal')} · Garden plan`} title="Sketch your" em="beds and trees" intro="Each square is a fifth of an inch when printed. Pick a scale, such as one square for one foot." />
      <View wrap={false} style={{ flexDirection: 'row', marginBottom: 6 }}>
        <Text style={[s.eyebrow, { width: 40, marginTop: 4 }]}>TITLE</Text>
        <View style={{ flex: 1, height: 15, borderBottomWidth: 0.5, borderBottomColor: '#cfd4db', marginRight: 14 }}>
          <TextInput name="plan_title" fontSize={9} style={{ width: '100%', height: 14 }} />
        </View>
        <Text style={[s.eyebrow, { width: 36, marginTop: 4 }]}>SCALE</Text>
        <View style={{ width: 90, height: 15, borderBottomWidth: 0.5, borderBottomColor: '#cfd4db' }}>
          <TextInput name="plan_scale" fontSize={9} style={{ width: '100%', height: 14 }} />
        </View>
      </View>
      <View wrap={false}>
        <Svg width={gw} height={gh} viewBox={`0 0 ${gw} ${gh}`}>
          {Array.from({ length: Math.floor(gw / step) + 1 }, (_, i) => (
            <Rect key={`x${i}`} x={i * step} y={0} width={i % 5 === 0 ? 0.6 : 0.3} height={gh} fill={i % 5 === 0 ? '#cfd4db' : '#e6e9ee'} />
          ))}
          {Array.from({ length: Math.floor(gh / step) + 1 }, (_, i) => (
            <Rect key={`y${i}`} x={0} y={i * step} width={gw} height={i % 5 === 0 ? 0.6 : 0.3} fill={i % 5 === 0 ? '#cfd4db' : '#e6e9ee'} />
          ))}
        </Svg>
      </View>
    </Page>
  );
}

function NotesPage() {
  const tab = tabOf('journal');
  const h = C.H - 56 - 54 - 120;
  return (
    <Page size={C.size} style={s.page} bookmark={bm('Notes', 'b:notes', 'b:journal')}>
      <Chrome crumb="Garden journal / Notes" tab={tab} />
      <Title k="notes" eyebrow={`Section ${secNo('journal')} · Notes`} title="Notes" em="for the season" />
      <View wrap={false} style={{ height: h, position: 'relative' }}>
        {Array.from({ length: Math.floor(h / 18) }, (_, i) => (
          <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: (i + 1) * 18, height: 0.5, backgroundColor: '#dde1e6' }} />
        ))}
        <TextInput name="notes_page" multiline fontSize={10} style={{ position: 'absolute', top: 2, left: 0, width: '100%', height: h - 4 }} />
      </View>
    </Page>
  );
}

// ───────────────────────── sources & index ─────────────────────────

const METHOD: [string, string][] = [
  [
    'Zones',
    'Tehama County is split into six growing zones drawn from a 90 m terrain model, the course of the Sacramento River and decades of NOAA weather station records, from the valley floor near Corning to the meadows around Mineral.',
  ],
  [
    'Dates',
    'Each care job is tied to an anchor such as the last frost, the soil warming to 60°F or leaf fall. Frost dates come from each zone’s NOAA station. Chill, degree-days, soil temperatures and monthly normals are modeled from ERA5-Land climate data. All dates are for a typical year.',
  ],
  [
    'Ratings',
    'Each crop is rated for each zone by comparing what it needs (winter chill, cold hardiness, summer heat, season length and bloom time) with the zone’s climate.',
  ],
  [
    'Varieties',
    'Heirlooms, landraces and modern varieties from around the world, with where each comes from, the chill it needs where that matters, and which kinds of zones suit it.',
  ],
  [
    'Research',
    'Each crop links to extension and university pages, and pest and disease jobs link to UC IPM Pest Notes. Some UC pages open as Internet Archive copies, marked “archived copy”, so the links keep working.',
  ],
];

function Method() {
  const tab = tabOf('sources');
  const used = new Set(C.plants.flatMap((p) => p.tasks.map((t) => t.source).filter((x): x is SourceId => Boolean(x))));
  const guides = (Object.entries(SOURCES) as [SourceId, Source][]).filter(([id]) => used.has(id));
  const orgs = new Map<string, number>();
  for (const p of C.plants) for (const r of p.refs) orgs.set(shortOrg(r.org), (orgs.get(shortOrg(r.org)) ?? 0) + 1);
  const topOrgs = [...orgs.entries()].sort((a, b) => b[1] - a[1]);
  return (
    <Page size={C.size} style={s.page} bookmark={bm('How this guide was made', 'b:method', 'b:sources')}>
      <Chrome crumb="Sources" tab={tab} />
      <Title k="method" eyebrow={`Section ${secNo('sources')} · Method`} title="How this guide" em="was made" />
      {METHOD.map(([t, b]) => (
        <View key={t} wrap={false} style={{ flexDirection: 'row', paddingVertical: 6, borderTopWidth: 0.6, borderTopColor: LINE }}>
          <Text style={{ width: 92, fontFamily: 'Serif', fontSize: 13, color: INK }}>{t}</Text>
          <Text style={{ flex: 1, fontSize: 8, color: BODY }}>{pt(b)}</Text>
        </View>
      ))}
      <View wrap={false} style={{ marginTop: 10, backgroundColor: '#fff7ed', borderRadius: 8, padding: 10 }}>
        <Text style={{ fontSize: 8.4, fontWeight: 600, color: '#9a3412' }}>Use with care</Text>
        <Text style={{ fontSize: 7.4, color: BODY, marginTop: 2 }}>
          This guide gives general advice for home gardeners. Always read and follow the label before using any spray, and check with your local UC Cooperative Extension office or
          a nursery you trust about anything specific to your site.
        </Text>
      </View>

      <View break>
        <Dest k="data" />
        <H mt={0} sub={`${DATA_SOURCES.length} sources`}>
          Data sources
        </H>
        {DATA_SOURCES.map((d) => (
          <Link key={d.name} src={d.url} style={{ textDecoration: 'none', paddingVertical: 4, borderBottomWidth: 0.4, borderBottomColor: LINE }}>
            <Text style={{ fontSize: 7.8, fontWeight: 600, color: GREEN }}>{`${pt(d.name)} >`}</Text>
            <Text style={{ fontSize: 7, color: BODY, marginTop: 1 }}>{pt(d.use)}</Text>
          </Link>
        ))}
        {guides.length > 0 && (
          <>
            <H sub={`${guides.length} UC IPM Pest Notes`}>Pest and disease guides</H>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {guides.map(([id, g]) => (
                <Link key={id} src={g.url} style={{ textDecoration: 'none', width: '33.33%', paddingVertical: 2.4, paddingRight: 8, flexDirection: 'row', alignItems: 'center' }}>
                  <PdfIcon icon={Bug} size={7} color={GREEN} />
                  <Text style={{ fontSize: 7.2, color: GREEN, marginLeft: 4 }}>{pt(g.title)}</Text>
                </Link>
              ))}
            </View>
          </>
        )}
        {topOrgs.length > 0 && (
          <>
            <H sub="Research links by publisher">Research partners</H>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {topOrgs.map(([o, n]) => (
                <View key={o} style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 0.5, borderColor: LINE, borderRadius: 8, paddingVertical: 2.4, paddingHorizontal: 7, marginRight: 4, marginBottom: 4 }}>
                  <Text style={{ fontSize: 7, color: INK }}>{pt(o)}</Text>
                  <Text style={{ fontFamily: 'GeistMono', fontSize: 6.2, color: MUTED, marginLeft: 5 }}>{n}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    </Page>
  );
}

function Columns<T>({ items, first, rows, render }: { items: T[]; first: number; rows: number; render: (t: T) => ReactNode }) {
  const pages: T[][] = [];
  let i = 0;
  while (i < items.length) {
    const n = (pages.length === 0 ? first : rows) * 3;
    pages.push(items.slice(i, i + n));
    i += n;
  }
  return (
    <>
      {pages.map((chunk, pi) => {
        const per = Math.ceil(chunk.length / 3);
        return (
          <View key={pi} break={pi > 0} wrap={false} style={{ flexDirection: 'row' }}>
            {[0, 1, 2].map((c) => (
              <View key={c} style={{ width: '33.33%', paddingRight: c < 2 ? 12 : 0 }}>
                {chunk.slice(c * per, (c + 1) * per).map(render)}
              </View>
            ))}
          </View>
        );
      })}
    </>
  );
}

const IDX_ROW = 13;
const VAR_ROW = 10.2;

function Indexes() {
  const tab = tabOf('sources');
  const crops = [...C.plants].sort((a, b) => a.name.localeCompare(b.name));
  const vars = C.plants
    .flatMap((p) => p.varieties.map((v) => ({ v: pt(v.name), p })))
    .sort((a, b) => a.v.localeCompare(b.v, 'en', { sensitivity: 'base' }));
  const usable = C.H - 56 - 54 - 8;
  const cropFirst = Math.floor((usable - 80) / IDX_ROW);
  const varFirst = Math.floor((usable - 40) / VAR_ROW);
  const varRows = Math.floor(usable / VAR_ROW);
  return (
    <Page size={C.size} style={s.page} bookmark={bm('Crop index', 'b:index', 'b:sources')}>
      <Chrome crumb="Sources / Index" tab={tab} />
      <Title k="index" eyebrow={`Section ${secNo('sources')} · Index`} title="Crop" em="index" />
      <Columns
        items={crops}
        first={cropFirst}
        rows={Math.floor(usable / IDX_ROW)}
        render={(p) => (
          <CropLink key={p.id} p={p} style={{ height: IDX_ROW, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 0.4, borderBottomColor: LINE }}>
            <Text style={{ fontSize: 7.4, color: INK }}>{short(pt(p.name), 34)}</Text>
            <PageNo k={`crop-${p.id}`} style={{ fontSize: 6.6 }} />
          </CropLink>
        )}
      />
      <View break>
        <View wrap={false} style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: 8 }}>
          <Dest k="variety-index" />
          <Text style={{ fontFamily: 'Serif', fontSize: 22, color: INK }}>
            Variety <Text style={{ fontStyle: 'italic', color: MUTED }}>index</Text>
          </Text>
          <Text style={[s.eyebrow, { marginLeft: 10, marginBottom: 3 }]}>{`${vars.length.toLocaleString()} VARIETIES  ·  TAP ONE TO OPEN ITS CROP`}</Text>
        </View>
        <Columns
          items={vars}
          first={varFirst}
          rows={varRows}
          render={({ v, p }) => (
            <CropLink key={`${p.id}-${v}`} p={p} style={{ height: VAR_ROW, overflow: 'hidden', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 6.2, color: INK, flex: 1 }}>
                {short(v, 24)}
                <Text style={{ color: FAINT }}>{`  ${short(pt(p.name), 14)}`}</Text>
              </Text>
              <PageNo k={`crop-${p.id}`} style={{ fontSize: 5.8, width: 18 }} />
            </CropLink>
          )}
        />
      </View>
    </Page>
  );
}

function BackCover() {
  return (
    <Page size={C.size} style={s.dark}>
      <Glow color="#3dd6b5" color2={LIME} />
      <View style={{ position: 'absolute', left: PX, right: PX, top: C.H * 0.3, alignItems: 'center' }}>
        <PdfLogo size={46} />
        <Text style={{ fontFamily: 'Serif', fontSize: 50, color: '#ffffff', marginTop: 18 }}>Grow more.</Text>
        <Text style={{ fontFamily: 'Serif', fontStyle: 'italic', fontSize: 50, color: LIME, marginTop: -6 }}>Guess less.</Text>
        <Text style={{ fontSize: 9.4, color: '#aab2bf', marginTop: 16, width: 330, textAlign: 'center' }}>
          {`Made with Tehama Grow, a free, open-source planner for Tehama County gardens and orchards. This ${C.edition.toLowerCase()} was built on your own device in ${C.date}. Nothing was uploaded, and no account was needed.`}
        </Text>
      </View>
      <View style={{ position: 'absolute', left: PX + C.cw * 0.2, bottom: 70, opacity: 0.85 }}>
        <ZoneMap width={C.cw * 0.6} dark towns={false} pin={null} />
      </View>
    </Page>
  );
}

// ───────────────────────── document ─────────────────────────

export function FieldGuideDoc({ g }: { g: GuideInput }) {
  C = buildCtx(g);
  const on = (k: SecKey) => C.secs.includes(k);
  return (
    <Document
      title="Tehama County Field Guide"
      author="Tehama Grow"
      subject="Growing zones, crops, varieties and care calendars for Tehama County, California"
      keywords="Tehama County, gardening, orchard, frost dates, chill hours, planting calendar"
      creator="Tehama Grow"
      producer="Tehama Grow"
      language="en-US"
      pageMode="useOutlines"
    >
      <Cover />
      <Contents />
      <HowTo />
      {on('zones') && (
        <>
          <Divider k="zones" />
          <ZoneOverview />
          {C.zones.map((z) => (
            <ZonePage key={z.id} z={z} />
          ))}
        </>
      )}
      {on('crops') && (
        <>
          <Divider k="crops" />
          <Finder />
          {C.cats.map((c) => [
            <CategoryOpener key={`c-${c}`} c={c} />,
            ...C.plants.filter((p) => p.category === c).map((p) => <CropPage key={p.id} p={p} />),
          ])}
        </>
      )}
      {on('year') && (
        <>
          <Divider k="year" />
          {C.zones.flatMap((z) => MONTHS.map((_, m) => <MonthPage key={`${z.id}-${m}`} z={z} m={m} />))}
        </>
      )}
      {on('planning') && (
        <>
          <Divider k="planning" />
          <Rotation />
          <Pests />
        </>
      )}
      {on('journal') && (
        <>
          <Divider k="journal" />
          <LogPage
            k="log"
            bookmarkTitle="Season log"
            title="Season"
            em="log"
            intro="What you planted, pruned, sprayed and picked, and how it went. Next year’s plan starts here."
            prefix="log"
            rows={30}
            cols={[
              ['Date', 58],
              ['Crop or bed', 110],
              ['What I did', 'flex'],
              ['How it went', 120],
            ]}
          />
          <LogPage
            k="harvest"
            bookmarkTitle="Harvest log"
            title="Harvest"
            em="log"
            intro="Weigh or count what you pick to see which crops and varieties earn their space."
            prefix="harvest"
            rows={30}
            cols={[
              ['Date', 58],
              ['Crop', 96],
              ['Variety', 100],
              ['Amount', 60],
              ['Notes', 'flex'],
            ]}
          />
          <SketchPage />
          <NotesPage />
        </>
      )}
      {on('sources') && (
        <>
          <Divider k="sources" />
          <Method />
          {C.g.sections.crops && C.plants.length > 0 && <Indexes />}
        </>
      )}
      <BackCover />
    </Document>
  );
}

/** Builds the booklet on the reader's device. */
export async function renderFieldGuidePdf(g: GuideInput): Promise<Blob> {
  registerFonts();
  return pdf(<FieldGuideDoc g={g} />).toBlob();
}
