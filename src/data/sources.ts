export interface Source {
  title: string;
  org: string;
  url: string;
}

const ipm = (slug: string, title: string): Source => ({
  title,
  org: 'UC Statewide IPM Program · Pest Notes',
  url: `https://ipm.ucanr.edu/home-and-landscape/${slug}/`,
});

/** UC Statewide IPM pest and disease pages cited by care tasks. Every URL was checked (HTTP 200, December 2026). */
export const SOURCES = {
  'peach-leaf-curl': ipm('peach-leaf-curl', 'Peach Leaf Curl'),
  'brown-rot': ipm('brown-rot', 'Brown Rot'),
  'cytospora-canker': ipm('cytospora-canker', 'Cytospora Canker'),
  'eutypa-dieback': ipm('eutypa-dieback', 'Eutypa Dieback'),
  'codling-moth': ipm('codling-moth', 'Codling Moth'),
  'walnut-husk-fly': ipm('walnut-husk-fly', 'Walnut Husk Fly'),
  'olive-fruit-fly': ipm('olive-fruit-fly', 'Olive Fruit Fly'),
  'olive-knot': ipm('olive-knot', 'Olive Knot'),
  'fire-blight': ipm('fire-blight', 'Fire Blight'),
  'apple-and-pear-scab': ipm('apple-and-pear-scab', 'Apple and Pear Scab'),
  'spotted-wing-drosophila': ipm('spotted-wing-drosophila', 'Spotted-Wing Drosophila'),
  'leaffooted-bug': ipm('leaffooted-bug', 'Leaffooted Bug'),
  scales: ipm('scales', 'Scales'),
  aphids: ipm('aphids', 'Aphids'),
  'asian-citrus-psyllid': ipm('asian-citrus-psyllid-and-huanglongbing-disease', 'Asian Citrus Psyllid and Huanglongbing'),
  'citrus-leafminer': ipm('citrus-leafminer', 'Citrus Leafminer'),
  'pocket-gophers': ipm('pocket-gophers', 'Pocket Gophers'),
  birds: ipm('birds', 'Birds on Tree Fruits and Vines'),
  'squash-bugs': ipm('squash-bugs', 'Squash Bugs'),
  'powdery-mildew-veg': ipm('powdery-mildew-on-vegetables', 'Powdery Mildew on Vegetables'),
  'powdery-mildew-fruit': ipm('powdery-mildew-on-fruits-and-berries', 'Powdery Mildew on Fruits and Berries'),
  'spider-mites': ipm('spider-mites', 'Spider Mites'),
  'snails-and-slugs': ipm('snails-and-slugs', 'Snails and Slugs'),
  earwigs: ipm('earwigs', 'Earwigs'),
  whiteflies: ipm('whiteflies', 'Whiteflies'),
  thrips: ipm('thrips', 'Thrips'),
  solarization: ipm('soil-solarization-for-gardens-landscapes', 'Soil Solarization for Gardens & Landscapes'),
  phytophthora: ipm('phytophthora-root-and-crown-rot', 'Phytophthora Root and Crown Rot'),
  deer: ipm('deer', 'Deer'),
  'ground-squirrel': ipm('ground-squirrel', 'Ground Squirrel'),
  'stink-bug': ipm('brown-marmorated-stink-bug', 'Brown Marmorated Stink Bug'),
  'bagrada-bug': ipm('bagrada-bug', 'Bagrada Bug'),
  'damping-off': ipm('damping-off-diseases-in-the-garden', 'Damping-Off Diseases in the Garden'),
  leafrollers: ipm('leafrollers-on-ornamental-and-fruit-trees', 'Leafrollers on Ornamental and Fruit Trees'),
  nematodes: ipm('nematodes', 'Nematodes'),
  'black-scale': ipm('black-scale', 'Black Scale'),
  rabbits: ipm('rabbits', 'Rabbits'),
  voles: ipm('voles', 'Voles (Meadow Mice)'),
  'flea-beetles': ipm('flea-beetles', 'Flea Beetles'),
  'cucumber-beetles': ipm('cucumber-beetles', 'Cucumber Beetles'),
  cutworms: ipm('cutworms', 'Cutworms'),
  hornworms: ipm('hornworms', 'Hornworms'),
  'blossom-end-rot': ipm('blossom-end-rot', 'Blossom End Rot'),
  'imported-cabbageworm': ipm('imported-cabbageworm', 'Imported Cabbageworm'),
  'cabbage-maggot': ipm('cabbage-maggot', 'Cabbage Maggot'),
  'carrot-rust-fly': ipm('carrot-rust-fly', 'Carrot Rust Fly'),
  'artichoke-plume-moth': ipm('artichoke-plume-moth', 'Artichoke Plume Moth'),
  'root-knot-nematodes': ipm('root-knot-nematodes', 'Root-Knot Nematodes'),
  'verticillium-wilt': ipm('verticillium-wilt', 'Verticillium Wilt'),
  'fusarium-wilt': ipm('fusarium-wilt', 'Fusarium Wilt'),
  'late-blight': ipm('late-blight', 'Late Blight'),
  'downy-mildew': ipm('downy-mildew', 'Downy Mildew'),
  wireworms: ipm('wireworms', 'Wireworms'),
  armyworms: ipm('armyworms', 'Armyworms'),
  loopers: ipm('loopers', 'Loopers'),
  grasshoppers: ipm('grasshoppers', 'Grasshoppers'),
  'tomato-russet-mite': ipm('tomato-russet-mite', 'Tomato Russet Mite'),
  'wild-turkeys': ipm('wild-turkeys', 'Wild Turkeys'),
  'curly-top': {
    title: 'Curly Top',
    org: 'UC Statewide IPM Program',
    url: 'https://ipm.ucanr.edu/PMG/GARDEN/VEGES/DISEASES/curlytop.html',
  },
  'sweet-corn': {
    title: 'Managing Pests in Gardens: Sweet Corn',
    org: 'UC Statewide IPM Program',
    url: 'https://ipm.ucanr.edu/PMG/GARDEN/VEGES/sweetcorn.html',
  },
  tomato: {
    title: 'Managing Pests in Gardens: Tomatoes',
    org: 'UC Statewide IPM Program',
    url: 'https://ipm.ucanr.edu/PMG/GARDEN/VEGES/tomato.html',
  },
} satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;

export interface DataSource {
  name: string;
  use: string;
  url: string;
}

export const DATA_SOURCES: DataSource[] = [
  {
    name: 'NOAA NCEI · GHCN-Daily station records',
    use: 'Frost dates and their 1-in-10-year risk, temperature extremes, rainfall (Red Bluff Airport, Orland, Chico University Farm, Stony Gorge, Volta Powerhouse, Mineral).',
    url: 'https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily',
  },
  {
    name: 'NOAA 1991–2020 U.S. Climate Normals',
    use: 'Frost probabilities and degree-days for Red Bluff Municipal Airport.',
    url: 'https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals',
  },
  {
    name: 'Open-Meteo Historical Weather API (ERA5 / ERA5-Land reanalysis, Copernicus/ECMWF)',
    use: 'Winter chill hours and Chill Portions, growing degree-days, soil-temperature dates, monthly normals and reference evapotranspiration (ET0) for each zone.',
    url: 'https://open-meteo.com/en/docs/historical-weather-api',
  },
  {
    name: 'Open-Meteo Forecast & Elevation APIs',
    use: 'Live 7-day forecast, soil temperature and this winter’s chill at your pin; terrain elevation used to draw the zones.',
    url: 'https://open-meteo.com/en/docs',
  },
  {
    name: 'National Weather Service API',
    use: 'Active watches, warnings and advisories (freeze, heat, wind, fire weather) at your pin.',
    url: 'https://www.weather.gov/documentation/services-web-api',
  },
  {
    name: 'USDA NRCS Soil Data Access (SSURGO)',
    use: 'The mapped soil under your pin: drainage, texture, pH, water-holding capacity, restrictive layers.',
    url: 'https://sdmdataaccess.sc.egov.usda.gov/',
  },
  {
    name: 'USDA Plant Hardiness Zone Map (2023)',
    use: 'Hardiness zone by ZIP code.',
    url: 'https://planthardiness.ars.usda.gov/',
  },
  {
    name: 'UC Statewide IPM Program',
    use: 'Pest and disease timing and management for every spray, trap and sanitation task.',
    url: 'https://ipm.ucanr.edu/',
  },
  {
    name: 'Chill Portions: the Dynamic Model (Fishman, Erez & Couvillon, Journal of Theoretical Biology 124, 1987)',
    use: 'Chill model favored by California fruit and nut researchers; computed from hourly temperatures. Links to the original paper.',
    url: 'https://doi.org/10.1016/S0022-5193(87)80221-7',
  },
  {
    name: 'FAO Irrigation & Drainage Paper 56 (Allen et al., 1998)',
    use: 'Crop-coefficient method behind the tree watering estimates (water use = ET0 × crop coefficient × canopy area).',
    url: 'https://www.fao.org/4/x0490e/x0490e00.htm',
  },
  {
    name: 'OpenStreetMap contributors',
    use: 'Tehama County boundary and the Sacramento River.',
    url: 'https://www.openstreetmap.org/copyright',
  },
  {
    name: 'OpenFreeMap · Terrain Tiles on AWS · Photon by komoot',
    use: 'Basemap, 3D terrain and address search.',
    url: 'https://openfreemap.org/',
  },
];
