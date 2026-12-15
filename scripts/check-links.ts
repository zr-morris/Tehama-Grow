/**
 * Checks every research link in the crop library and every cited source for HTTP 200.
 * Run: bun scripts/check-links.ts   (takes a few minutes; Internet Archive links are slow)
 */
import { PLANTS } from '../src/data/plants';
import { DATA_SOURCES, SOURCES } from '../src/data/sources';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';
const urls = new Map<string, string>();
for (const p of PLANTS) {
  for (const r of p.refs) urls.set(r.url, `${p.id} · ${r.title}`);
  for (const v of p.varieties) if (v.url) urls.set(v.url, `${p.id} · ${v.name}`);
}
for (const [k, s] of Object.entries(SOURCES)) urls.set(s.url, `source ${k}`);
for (const s of DATA_SOURCES) urls.set(s.url, `data ${s.name}`);

const ids = PLANTS.map((p) => p.id);
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dupes.length) console.log('DUPLICATE IDS', dupes);

async function check(url: string): Promise<number> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
      if (r.status === 200) return 200;
      if (r.status === 404 || r.status === 410) return r.status;
    } catch {}
    await new Promise((res) => setTimeout(res, 1500 * (attempt + 1)));
  }
  return 0;
}

const list = [...urls.keys()];
const bad: string[] = [];
let i = 0;
await Promise.all(
  Array.from({ length: 10 }, async () => {
    while (i < list.length) {
      const u = list[i++];
      const s = await check(u);
      if (s !== 200) bad.push(`${s} ${urls.get(u)} ${u}`);
    }
  }),
);
console.log(`${PLANTS.length} crops, ${PLANTS.reduce((n, p) => n + p.varieties.length, 0)} varieties, ${list.length} unique links checked, ${bad.length} not OK`);
for (const b of bad.sort()) console.log(b);
