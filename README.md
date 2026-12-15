# Tehama Grow

**Live site: [tehamagrow.com](https://tehamagrow.com)**

A free garden and orchard planner for **Tehama County, California**. Drop a pin (or search a town, ZIP code or address) and get:

- **Your growing zone**: one of six zones drawn from a 90 m terrain model, the Sacramento River and the county line. Each zone has its own frost dates, winter chill, summer heat and soil-warming dates.
- **Live conditions at your pin**: 10-day forecast, soil temperature, this winter's chill hours and Chill Portions so far, National Weather Service alerts, and the USDA-mapped soil (drainage, texture, pH, restrictive layers).
- **Plain advice from the forecast**: frost and hard-freeze warnings, heat waves, rain versus water use, and spray windows when a spray task is due.
- **A planner for 111 crops and 837 varieties** (fruit trees, nuts, citrus, vines and berries, vegetables, herbs), each rated for your zone, with heirloom and world varieties checked against your chill and linked to the research behind them.
- **A care calendar**: planting, pruning, spraying, pest watch, thinning, harvest and watering, timed to your zone's dates and linked to UC IPM pest notes.
- **Tree watering tables**: gallons per week by month (FAO-56 method), adjustable for canopy width.
- **A PDF plan built in your browser**: cover page, year-at-a-glance timeline, monthly checklists, plant guides, watering tables and sources.
- **The Field Guide**: an interactive PDF booklet of the whole site (about 500 pages for the complete edition) with clickable contents, bookmarks, tick boxes and type-in notes. Download the complete edition, which is the same for everyone, or trim it to your zones, crops and sections. It's built in your browser in a background worker.

No accounts, cookies, analytics or server. The plan lives in the page address (the `#` part, which browsers never send to a server), so bookmarking or sharing the link saves it.

## How it's built

- Static site: React 19 + Vite + Tailwind CSS 4, MapLibre GL 6 (OpenFreeMap dark basemap, AWS Terrain Tiles for 3D terrain and hillshade), TanStack Query, `@react-pdf/renderer` for the PDF.
- No backend. The visitor's browser calls free public APIs that allow cross-origin requests: Open-Meteo (forecast, historical forecast), api.weather.gov (alerts), USDA Soil Data Access (soil), Photon by komoot (address search).
- Zone climate data is precomputed and bundled (`src/data/climate.generated.ts`, `src/data/zones.ts`). Sources are NOAA GHCN-Daily station records, NOAA 1991–2020 normals and ERA5 reanalysis through the Open-Meteo historical API. The scripts that produced it are in `scripts/`.
- Crop timing and pest guidance: `src/data/crops/` (one file per crop group, combined in `src/data/plants.ts`), with sources in `src/data/sources.ts` (UC Statewide IPM Program pages and university extension research).

```
src/
  data/        zones, plants, sources, places, bundled zone/elevation grids
  lib/         engine (zone lookup, calendar, ratings, water), live APIs, chill model
  components/  map, search, zone, now, plan, calendar, guides, PDF plan and Field Guide dialogs
  pdf/         PDF plan and Field Guide (rendered in the browser; the guide in a Web Worker)
public/data/   zone polygons (GeoJSON) for the map
public/        icons, web app manifest and og-image.png (the picture shown when the site is shared)
```

## Run it locally

Requires [Bun](https://bun.sh).

```sh
bun install
bun run dev        # http://localhost:5173
bun run typecheck
bun run test       # unit and PDF render tests
bun run build      # static site in dist/
```

## Deploy free on Cloudflare

The site is static assets only (no Worker script). On Cloudflare, static asset requests are free and unlimited, so hosting costs $0.

**Option A: from your computer**

```sh
bunx wrangler login   # opens a browser to sign in to your Cloudflare account
bun run deploy        # builds, then uploads dist/ (settings in wrangler.jsonc)
```

The live site at [tehamagrow.com](https://tehamagrow.com) runs exactly this way. `wrangler.jsonc` turns the free `workers.dev` address and per-version preview links off (`"workers_dev": false`, `"preview_urls": false`), because the live site uses its own domain. If you deploy your own copy without a domain, delete those two lines (or set them to `true`) and Wrangler prints the site address (`https://tehama-grow.<your-subdomain>.workers.dev`). To use your own domain, add it under **Workers & Pages → tehama-grow → Settings → Domains & Routes** in the Cloudflare dashboard.

**Option B: automatic deploys from GitHub**

1. Fork this repository (or push your copy of it) to your GitHub account.
2. In the Cloudflare dashboard: **Workers & Pages → Create → Import a repository**, and pick the repo.
3. Build command: `bun run build`. Deploy command: `npx wrangler deploy`.

After that, every push to the main branch redeploys. If you fork it, set `REPO_URL` in `src/config.ts` to your repository so the footer's "Source code" link points to it.

## Updating the climate data

The bundled climate data covers 2006–2025 (hourly chill data from Nov 2014 to Oct 2025). The scripts in `scripts/` re-download and recompute it (Python 3, needs internet access). Re-run them every few years if you want, but the site works indefinitely without updates.

The zone map comes from `scripts/build-zones.py`, which rebuilds it from the inputs in `scripts/data/` (county line and river from OpenStreetMap, elevation from the Open-Meteo elevation API): `uv run --with shapely python scripts/build-zones.py`.

## Accuracy

These are planning estimates from long-term averages. Your own yard may differ: low spots frost more, slopes less. Always follow the product label for any spray. Not affiliated with UC, USDA or NOAA.

## License

MIT. See `LICENSE`. Map data © OpenStreetMap contributors. Basemap by OpenFreeMap / OpenMapTiles.
