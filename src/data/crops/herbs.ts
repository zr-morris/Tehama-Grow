/** Perennial vegetables and herbs. */
import { S } from './schedules';
import { BELOW_MTN, R, T, V, WARM, a, coolSeason, crop, d, perennialHerb, withTasks, type Plant, type Schedule } from './kit';

/** A woody Mediterranean herb: fall planting below the mountains, spring planting up high, shear after bloom. */
const woody = (id: string, name: string, latin: string, blurb: string, extra: Partial<Schedule> = {}): Schedule => ({
  id,
  name,
  latin,
  category: 'herb',
  blurb,
  perennial: true,
  tasks: perennialHerb(),
  ...extra,
});

const potMint = T(
  'tend',
  'Divide and replant',
  'Every 2–3 years, dig and divide clumps in early spring or fall and replant the vigorous outer pieces. Discard the woody center.',
  d('02-15', '03-31'),
);

export const HERBS: Plant[] = [
  // ───────────── perennial vegetables ─────────────
  crop(
    {
      id: 'asparagus',
      name: 'Asparagus',
      latin: 'Asparagus officinalis',
      category: 'perennial-veg',
      blurb: 'Plant once, harvest every spring for 15–20 years. California-bred UC 157 is made for hot valleys.',
      perennial: true,
      tasks: [
        T('plant', 'Plant crowns', 'Set 1-year crowns 6 in deep and 12–18 in apart in a trench in well-drained soil, spreading the roots. Cover with 2 in of soil and fill the trench gradually as shoots grow.', a('soil50', -45, 14), {
          source: 'pocket-gophers',
        }),
        T('harvest', 'Harvest spears (from year 2 or 3)', 'Snap spears at ground level when 6–9 in tall. Pick for 2 weeks in year 2, about 6 weeks in year 3, and 8 weeks once established; stop when spears thin to pencil size.', a('soil50', -14, 45)),
        T('tend', 'Let the ferns grow', 'After harvest, let spears grow into ferns: they feed the crowns for next year. Water deeply through summer and keep weeds out.', a('soil50', 45, 200)),
        T('tend', 'Cut down the ferns', 'Cut brown ferns to the ground in winter, remove them (they shelter asparagus beetle eggs), and top-dress with 2 in of compost.', a('firstFrost', 0, 60)),
      ],
    },
    {
      about:
        'Asparagus grows wild along the eastern Mediterranean and in Asia Minor; the Greeks and Romans prized it, and Roman cooks froze it in the Alps. California’s Sacramento–San Joaquin Delta, around Stockton, was once the world’s asparagus capital. UC Riverside and UC Davis breeders released ‘UC 157’ in 1978 for California’s mild winters and hot summers, and it remains a top choice for the valley.',
      origin: 'Eastern Mediterranean and Asia Minor',
      family: 'Asparagaceae',
      refs: [
        R.pmg('asparagus', 'Managing Pests in Gardens: Asparagus'),
        R.vric('asparagus', 'Asparagus'),
        R.ncsu('asparagus-officinalis', 'Asparagus officinalis'),
        R.newcrop('Asparagus', 'Asparagus'),
        R.clemson('asparagus', 'Asparagus'),
      ],
      varieties: [
        V('UC 157', 'University of California (1978)', 'Bred for California heat and mild winters; heavy yields.', 'vf'),
        V('Mary Washington', 'USA (USDA, 1910s)', 'The classic rust-resistant heirloom.', 'vfm'),
        V('Purple Passion', 'California (from Italian Violetto d’Albenga)', 'Sweet purple spears; turn green when cooked.', 'vfm'),
        V('Jersey Knight', 'Rutgers, New Jersey', 'All-male hybrid: more spears, no seedlings.', 'vfm'),
        V('Millennium', 'Ontario, Canada', 'Very cold-hardy all-male type.', 'fm'),
        V('Précoce d’Argenteuil', 'Argenteuil, France (1800s)', 'Historic French variety, often grown white by hilling.', 'vfm'),
        V('Pacific Purple', 'New Zealand', 'Large, tender purple spears.', 'vf'),
      ],
    },
  ),
  crop(
    {
      id: 'artichoke',
      name: 'Artichokes & cardoons',
      latin: 'Cynara cardunculus (Scolymus group)',
      category: 'perennial-veg',
      blurb: 'Big silver perennial thistles. Spring buds in the valley; grow ‘Imperial Star’ as an annual up high.',
      perennial: true,
      minTempF: 15,
      tasks: [
        T('plant', 'Plant divisions or transplants', 'Plant 4–6 ft apart in rich, well-drained soil with full sun. In the valley, afternoon shade helps through July and August.', a('lastFrost', -30, 30)),
        T('harvest', 'Cut buds', 'Cut the main bud with 2–3 in of stem while its scales are tight, then the smaller side buds. Blanch cardoon stalks under a wrap of cardboard for 3–4 weeks before cutting.', d('04-01', '06-15')),
        T('prune', 'Cut plants to the ground', 'After harvest, cut plants to the ground and bury or remove the cuttings. Cutting back once a year breaks the artichoke plume moth cycle, and plants regrow when it cools.', d('06-15', '07-31', 'none'), {
          source: 'artichoke-plume-moth',
        }),
        T('protect', 'Mulch crowns for winter', 'Spread 4–6 in of straw over the crowns before hard frosts; in the foothills, cover with an upturned bushel basket on the coldest nights.', a('firstFrost', -14, 21), { zones: BELOW_MTN }),
      ],
      override: { mountain: { score: 1, why: 'Winters are too cold for the crowns. Grow ‘Imperial Star’ from transplants as an annual: it buds the first summer.' } },
    },
    {
      about:
        'Artichokes were bred from the wild cardoon around the Mediterranean; Italy, where they are grown in dozens of regional forms, remains the world leader. Italian immigrants brought them to California, and Castroville, near Monterey, calls itself the Artichoke Center of the World. Inland, plants rest in the summer heat and bud in spring. Cardoons are grown for their blanched stalks, a winter treat in Piedmont, Provence and Spain.',
      origin: 'Mediterranean',
      family: 'Asteraceae',
      refs: [
        R.pmg('artichokes', 'Managing Pests in Gardens: Artichokes'),
        R.vric('artichoke', 'Artichoke'),
        R.ipm('artichoke-plume-moth', 'Artichoke Plume Moth'),
        R.ncsu('cynara-cardunculus', 'Cynara cardunculus'),
        R.newcrop('Cardoon', 'Cardoon'),
      ],
      varieties: [
        V('Green Globe', 'California', 'The Castroville standard; perennial.', 'vf'),
        V('Imperial Star', 'California (1990s)', 'Buds its first year from seed: the mountain choice.', 'vfm'),
        V('Violetto di Toscana', 'Tuscany, Italy', 'Tender, purple, elongated buds.', 'vf'),
        V('Romanesco (Mammola)', 'Lazio, Italy', 'Round purple-green “Roman” artichoke.', 'vf'),
        V('Gros Vert de Laon', 'Picardy, France', 'Hardy French heirloom with big flat buds.', 'vf'),
        V('Big Heart', 'California', 'Thornless, large buds.', 'vf'),
        V('Gigante di Romagna (cardoon)', 'Emilia-Romagna, Italy', 'Grown for blanched stalks.', 'vf'),
        V('Porto Spineless (cardoon)', 'Portugal', 'Spineless, easy to blanch.', 'vf'),
      ],
    },
  ),
  crop(
    {
      id: 'rhubarb',
      name: 'Rhubarb',
      latin: 'Rheum × hybridum',
      category: 'perennial-veg',
      blurb: 'Tart spring stalks for pies. A foothill and mountain favorite; in the valley, plant low-chill red types with afternoon shade.',
      perennial: true,
      heatSensitive: true,
      tasks: [
        T('plant', 'Plant crowns', 'Plant crowns with the buds 1–2 in below the surface, 3 ft apart, in rich, well-drained soil. In the valley, choose a spot with afternoon shade.', a('soil50', -45, 14)),
        T('harvest', 'Pull stalks', 'From the second year, pull (don’t cut) stalks when 12–18 in long, taking no more than a third at a time. Leaves are poisonous: compost them.', a('soil50', 0, 70)),
        T('tend', 'Remove flower stalks', 'Snap off flower stalks as soon as they appear to keep energy in the crown.', a('soil50', 0, 80)),
        T('protect', 'Shade and water through summer', 'Valley heat sends rhubarb dormant. Mulch deeply and give afternoon shade and regular water.', d('06-01', '09-15', 'none'), { zones: WARM }),
      ],
    },
    {
      about:
        'Rhubarb’s roots were a costly medicine traded from China and Tibet along the Silk Road; in the 1600s it was worth more than opium in Europe. English gardeners began eating the stalks in the 1700s. Most rhubarb needs a cold winter, but California growers selected low-chill types such as ‘Cherry Red’ that keep growing in mild winters.',
      origin: 'China, Tibet and Mongolia',
      family: 'Polygonaceae',
      refs: [R.vric('rhubarb', 'Rhubarb'), R.ncsu('rheum-rhabarbarum', 'Rheum rhabarbarum'), R.newcrop('Rhubarb', 'Rhubarb')],
      varieties: [
        V('Cherry Red (Crimson Red)', 'California', 'Low-chill red stalks for the valley.', 'vf'),
        V('Victoria', 'England (1837)', 'Green-and-red heirloom, productive.', 'fm'),
        V('Canada Red', 'Canada', 'Deep red, sweet, thick stalks.', 'fm'),
        V('Valentine', 'Canada', 'Red through and through.', 'fm'),
        V('Glaskin’s Perpetual', 'England', 'Low in oxalic acid; harvest through summer.', 'vfm'),
      ],
    },
  ),
  crop(
    {
      id: 'horseradish',
      name: 'Horseradish',
      latin: 'Armoracia rusticana',
      category: 'perennial-veg',
      blurb: 'A fiery perennial root, dug in fall and winter. Give it a bed of its own: it spreads.',
      perennial: true,
      tasks: [
        T('plant', 'Plant root cuttings', 'Plant 8 in pieces of root at a 45° angle, the thick end up and 2–3 in below the surface, 18 in apart.', a('soil50', -30, 21)),
        T('harvest', 'Dig roots', 'Dig after frost, when the roots are most pungent. Save pencil-thick side roots to replant.', a('firstFrost', 0, 100)),
      ],
    },
    {
      about:
        'Horseradish is native to southeastern Europe and western Russia and has been grated as a condiment in Central Europe since the Middle Ages; it is one of the bitter herbs of the Passover seder. Most U.S. horseradish grows near Collinsville, Illinois, but Tulelake in far northern California is a major producer too.',
      origin: 'Southeastern Europe and western Russia',
      family: 'Brassicaceae',
      refs: [R.ncsu('armoracia-rusticana', 'Armoracia rusticana')],
      varieties: [
        V('Maliner Kren', 'Bohemia, Czech Republic', 'Heirloom with big white roots.', 'vfm'),
        V('Big Top Western', 'USA', 'Smooth roots, very pungent.', 'vfm'),
        V('Bohemian', 'Central Europe', 'Classic hardy strain.', 'vfm'),
      ],
    },
  ),

  // ───────────── herbs ─────────────
  crop(
    withTasks(
      S.basil,
      T('pest', 'Watch for basil downy mildew', 'Leaves yellowing between the veins with gray-purple fuzz underneath are downy mildew. Pull infected plants, water the soil rather than the leaves, and grow resistant varieties.', d('07-15', '09-30', 'none'), {
        source: 'downy-mildew',
      }),
    ),
    {
      name: 'Basil',
      latin: 'Ocimum basilicum, O. tenuiflorum',
      about:
        'Basil came from tropical Asia, probably India, where holy basil (tulsi) is sacred to Vishnu and grown at Hindu homes and temples. It traveled the spice routes to the Mediterranean, and Genoa’s pesto made sweet basil famous. Thai cooking uses anise-scented horapha and peppery holy basil (kaphrao). Basil loves Tehama’s heat; plant after the soil warms and pinch often.',
      origin: 'India and tropical Asia',
      family: 'Lamiaceae',
      refs: [R.ncsu('ocimum-basilicum', 'Ocimum basilicum'), R.ncsu('ocimum-tenuiflorum', 'Ocimum tenuiflorum'), R.newcrop('Basil', 'Basil'), R.clemson('basil', 'Basil'), R.ipm('downy-mildew', 'Downy Mildew')],
      varieties: [
        V('Genovese', 'Liguria, Italy', 'The classic pesto basil.', 'vfm'),
        V('Napoletano', 'Naples, Italy', 'Big crinkled lettuce-leaf basil.', 'vf'),
        V('Prospera', 'Israel / Cornell', 'Genovese type resistant to downy mildew.', 'vfm'),
        V('Thai (horapha)', 'Thailand', 'Anise-scented, purple stems, very heat-tolerant.', 'v'),
        V('Holy basil (tulsi, kaphrao)', 'India and Thailand', 'Clove-peppery; sacred in India, essential for Thai stir-fries.', 'vf'),
        V('Mrs. Burns’ Lemon', 'New Mexico, USA', 'Intense lemon scent; heat-loving.', 'vf'),
        V('Cinnamon (Mexican)', 'Mexico', 'Spicy cinnamon aroma, pink flowers.', 'vf'),
        V('Greek dwarf (Spicy Globe)', 'Greece', 'Tiny-leaved mound for pots.', 'vfm'),
        V('Dark Opal', 'University of Connecticut (1950s)', 'Deep purple leaves.', 'vf'),
        V('African Blue', 'USA (hybrid)', 'Perennial in mild winters; a bee magnet.', 'v'),
      ],
    },
  ),
  crop(
    {
      id: 'cilantro',
      name: 'Cilantro & coriander',
      latin: 'Coriandrum sativum',
      category: 'herb',
      blurb: 'A cool-season herb that bolts in heat. Grow it fall through spring and let some go to seed for coriander.',
      perennial: false,
      coolSeason: true,
      tasks: [
        ...coolSeason('cilantro', {
          spring: [-28, 30],
          fall: [-80, -20],
          harvest: [20, 70],
          fallHarvest: [-40, 100],
          detail: 'Sow ¼ in deep every 2–3 weeks; cilantro grows fast and bolts fast. Crack the round seed husks first for quicker germination.',
          harvestDetail: 'Cut leaves when plants are 6 in tall. When plants bolt, let a few flower: bees love them, and the green seeds and then dry coriander are worth harvesting.',
        }),
        T('harvest', 'Harvest coriander seed', 'Cut seed heads when most seeds turn tan and dry them in a paper bag.', a('soil50', 70, 110)),
      ],
    },
    {
      about:
        'Coriander is native to the eastern Mediterranean and Middle East; seeds were found in Tutankhamun’s tomb. Its leaves, cilantro, are essential from Mexico to Thailand, India and China. A gene for smell receptors makes the leaves taste like soap to some people. In the Tehama valley, cilantro grows best from fall to spring; papalo and culantro take the summer shift.',
      origin: 'Eastern Mediterranean and Middle East',
      family: 'Apiaceae',
      refs: [R.vric('cilantro', 'Cilantro'), R.ncsu('coriandrum-sativum', 'Coriandrum sativum'), R.newcrop('Coriander', 'Coriander')],
      varieties: [
        V('Santo (Long Standing)', 'Europe', 'Slow to bolt.', 'vfm'),
        V('Calypso', 'USA', 'Very slow to bolt; cut-and-come-again.', 'vfm'),
        V('Moroccan coriander', 'Morocco', 'Grown for its fragrant seed.', 'vfm'),
        V('Indian (Desi) coriander', 'India', 'Small, aromatic seed for garam masala.', 'vf'),
        V('Papalo', 'Mexico (Porophyllum ruderale)', 'Bold cilantro-like summer herb for tacos; thrives in heat.', 'vf'),
        V('Culantro (sawtooth coriander)', 'Caribbean (Eryngium foetidum)', 'Strong cilantro flavor; likes shade and summer heat.', 'v'),
        V('Vietnamese coriander (rau răm)', 'Southeast Asia (Persicaria odorata)', 'Perennial in pots; spicy, for pho and laksa.', 'vf'),
      ],
    },
  ),
  crop(
    {
      id: 'parsley',
      name: 'Parsley & chervil',
      latin: 'Petroselinum crispum, Anthriscus cerefolium',
      category: 'herb',
      blurb: 'Biennial parsley grows nearly year-round in the valley; delicate chervil is a cool-season treat.',
      perennial: false,
      tasks: [
        T('sow', 'Sow or transplant in spring', 'Soak parsley seed overnight; it takes 2–4 weeks to sprout. Chervil sprouts faster but resents transplanting: sow it where it will grow, in light shade.', a('soil50', -21, 30)),
        T('sow', 'Sow or transplant in late summer', 'A late-summer planting grows through the valley winter and bolts the following spring.', a('firstFrost', -100, -50), { zones: BELOW_MTN }),
        T('harvest', 'Cut outer stems', 'Cut stems at the base from the outside in. Parsley flowers its second spring: let one plant bloom for beneficial insects.', a('soil50', 45, 250)),
      ],
    },
    {
      about:
        'Parsley is native to the central Mediterranean; the Greeks crowned athletes with it, and flat-leaf Italian parsley carries the most flavor. Hamburg parsley, grown in Germany and Poland, is raised for its parsnip-like root. Chervil, a fine herbes of French cooking, is mildly anise-scented and grows best in cool shade.',
      origin: 'Central Mediterranean',
      family: 'Apiaceae',
      refs: [R.ncsu('petroselinum-crispum', 'Petroselinum crispum'), R.newcrop('Parsley', 'Parsley'), R.ncsu('anthriscus-cerefolium', 'Anthriscus cerefolium'), R.newcrop('Chervil', 'Chervil')],
      varieties: [
        V('Gigante d’Italia', 'Italy', 'Big flat-leaf parsley with the best flavor.', 'vfm'),
        V('Moss Curled', 'England', 'Tight curly garnish parsley.', 'vfm'),
        V('Hamburg (rooted)', 'Germany', 'Grown for its white root, for soups.', 'vfm'),
        V('Mitsuba', 'Japan (Cryptotaenia japonica)', 'Japanese parsley for soups; takes shade.', 'vfm'),
        V('Chervil (Curled)', 'France', 'Delicate anise flavor; part shade.', 'vfm'),
      ],
    },
  ),
  crop(
    {
      id: 'dill',
      name: 'Dill & Florence fennel',
      latin: 'Anethum graveolens, Foeniculum vulgare',
      category: 'herb',
      blurb: 'Feathery cool-season herbs; fennel also makes a crisp, anise-sweet bulb in fall.',
      perennial: false,
      coolSeason: true,
      tasks: [
        ...coolSeason('dill and fennel', {
          spring: [-14, 35],
          fall: [-100, -45],
          harvest: [35, 90],
          fallHarvest: [-30, 90],
          detail: 'Sow ¼ in deep where they will grow; both dislike transplanting. Thin Florence fennel to 8 in for bulbs.',
          harvestDetail: 'Snip dill fronds as needed and seed heads as they turn brown. Cut fennel bulbs at the base when they are the size of a tennis ball or larger.',
        }),
        T('tend', 'Don’t let fennel seed spread', 'Wild fennel is an invasive weed in California. Cut fennel flower heads before the seeds ripen.', d('06-15', '08-31', 'none')),
      ],
    },
    {
      about:
        'Dill grows wild around the Mediterranean and western Asia and is a staple of Scandinavian, Russian, Persian and Indian kitchens. Fennel is Mediterranean too, and the bulbing Florence fennel (finocchio) is an Italian refinement. Both host swallowtail caterpillars. Wild fennel escaped Italian gardens to become a weed along California roadsides, so keep garden fennel from going to seed.',
      origin: 'Mediterranean and western Asia',
      family: 'Apiaceae',
      refs: [R.ncsu('anethum-graveolens', 'Anethum graveolens'), R.newcrop('Dill', 'Dill'), R.ncsu('foeniculum-vulgare', 'Foeniculum vulgare'), R.newcrop('Fennel', 'Fennel')],
      varieties: [
        V('Bouquet dill', 'USA', 'Compact, early seed heads.', 'vfm'),
        V('Mammoth Long Island dill', 'New York, USA', 'Tall, for pickles.', 'vfm'),
        V('Fernleaf dill', 'USA', 'Dwarf, slow to bolt.', 'vfm'),
        V('Dukat dill', 'Denmark', 'Sweet, leafy Scandinavian dill.', 'vfm'),
        V('Perfection fennel', 'Italy', 'Bolt-resistant Florence fennel.', 'vfm'),
        V('Romanesco fennel', 'Rome, Italy', 'Big, round bulbs.', 'vf'),
        V('Bronze fennel', 'Europe', 'Smoky-purple leaf fennel; perennial.', 'vfm'),
      ],
    },
  ),
  crop(
    {
      id: 'mint',
      name: 'Mint & lemon balm',
      latin: 'Mentha spp., Melissa officinalis',
      category: 'herb',
      blurb: 'Vigorous, spreading perennials. Grow them in pots or a sunken bottomless bucket.',
      perennial: true,
      tasks: [
        T('plant', 'Plant in a container', 'Mint spreads by runners and takes over beds. Plant in a pot, or in a bottomless bucket sunk in the ground, in sun or part shade with steady water.', a('lastFrost', -21, 45)),
        T('prune', 'Cut back by half', 'When plants get leggy or flower in midsummer, cut back by half for a flush of fresh leaves.', d('06-15', '07-31', 'none')),
        T('harvest', 'Harvest sprigs', 'Pick sprigs any time; leaves are most aromatic just before flowering.', a('lastFrost', 30, 200)),
        potMint,
      ],
    },
    {
      about:
        'Mints grow wild across Europe, Asia and Africa and hybridize freely; peppermint is a natural spearmint × water mint cross found in England in the 1600s. Moroccan mint tea, Vietnamese herb plates, Indian chutneys and the American julep all depend on them. Lemon balm, a mint-family Mediterranean herb, was planted by monks for bees and calming teas.',
      origin: 'Europe, Asia and North Africa',
      family: 'Lamiaceae',
      refs: [R.ncsu('mentha-spicata', 'Mentha spicata'), R.ncsu('mentha-x-piperita', 'Mentha × piperita'), R.newcrop('Mint', 'Mint'), R.ncsu('melissa-officinalis', 'Melissa officinalis')],
      varieties: [
        V('Moroccan (Nana) spearmint', 'Morocco', 'Clean, sweet mint for tea.', 'vfm'),
        V('Kentucky Colonel spearmint', 'Kentucky, USA', 'Big leaves for juleps.', 'vfm'),
        V('Black Mitcham peppermint', 'Mitcham, England', 'Strong, classic peppermint.', 'vfm'),
        V('Vietnamese mint (húng lủi)', 'Vietnam', 'Bright, slightly spicy spearmint for herb plates.', 'vf'),
        V('Apple mint', 'Southern Europe', 'Fuzzy, mild, fruity.', 'vfm'),
        V('Corsican mint', 'Corsica and Sardinia', 'Tiny creeping mint between pavers; crème de menthe flavor.', 'vf'),
        V('Lemon balm', 'Mediterranean', 'Lemon-scented tea herb; self-sows.', 'vfm'),
      ],
    },
  ),
  crop(
    woody('rosemary', 'Rosemary', 'Salvia rosmarinus', 'An evergreen, drought-proof shrub made for Tehama’s dry summers.', { minTempF: 10 }),
    {
      about:
        'Rosemary grows wild on the sea cliffs and dry hills of the Mediterranean; the name means “dew of the sea.” It was the herb of remembrance at weddings and funerals in Shakespeare’s England. In Tehama it needs almost no summer water once established. Most varieties are hardy to about 15–20°F; ‘Arp’ and ‘Madeline Hill’ take colder foothill winters.',
      origin: 'Mediterranean',
      family: 'Lamiaceae',
      refs: [R.ncsu('salvia-rosmarinus', 'Salvia rosmarinus'), R.newcrop('Rosemary', 'Rosemary'), R.clemson('herbs', 'Herbs')],
      varieties: [
        V('Tuscan Blue', 'Tuscany, Italy', 'Upright, broad-leaved, deep blue flowers.', 'vf'),
        V('Arp', 'Arp, Texas, USA', 'Among the hardiest, to about −10°F.', 'vfm'),
        V('Madeline Hill (Hill Hardy)', 'USA', 'Very cold-hardy, good flavor.', 'vfm'),
        V('Barbecue', 'California', 'Straight stems for skewers.', 'vf'),
        V('Gorizia', 'Gorizia, Italy', 'Large leaves, gingery scent.', 'vf'),
        V('Spice Islands', 'USA', 'Strongly flavored culinary type.', 'vf'),
        V('Huntington Carpet', 'California (Huntington Library)', 'Trailing groundcover rosemary.', 'vf'),
      ],
    },
  ),
  crop(
    woody('thyme', 'Thyme & savory', 'Thymus spp., Satureja spp.', 'Low, tough, aromatic shrublets for sunny, dry edges.'),
    {
      about:
        'Thymes are low shrubs of the Mediterranean’s rocky hills; ancient Greeks burned them as incense, and medieval knights carried thyme for courage. Summer and winter savory, the “bean herbs” of German and French cooking, come from the same dry hills. In the Middle East, za’atar refers to several wild thyme-like herbs. All want sun and fast-draining soil and need little water.',
      origin: 'Mediterranean',
      family: 'Lamiaceae',
      refs: [R.ncsu('thymus-vulgaris', 'Thymus vulgaris'), R.newcrop('Thyme', 'Thyme'), R.ncsu('satureja-hortensis', 'Satureja hortensis')],
      varieties: [
        V('English thyme', 'Europe', 'The everyday culinary thyme. Hardy everywhere.', 'vfm'),
        V('French thyme', 'Provence, France', 'Narrow gray leaves, sweeter scent.', 'vfm'),
        V('Lemon thyme', 'Europe (hybrid)', 'Bright citrus scent.', 'vfm'),
        V('Caraway thyme', 'Corsica and Sardinia', 'Creeping; caraway-scented, for meats.', 'vfm'),
        V('Za’atar (Thymbra spicata)', 'Levant', 'Pungent Middle Eastern za’atar herb.', 'vf'),
        V('Summer savory', 'Mediterranean', 'Annual “bean herb.”', 'vfm'),
        V('Winter savory', 'Southern Europe', 'Perennial, peppery, very hardy.', 'vfm'),
      ],
    },
  ),
  crop(
    woody('oregano', 'Oregano & marjoram', 'Origanum spp., Lippia graveolens', 'Pizza, pasta and mole herbs from Greece to Mexico. Easy, drought-tolerant perennials.'),
    {
      about:
        'Greek oregano grows wild on the hills of Greece and Turkey; its name means “joy of the mountains.” American soldiers returning from Italy after World War II made it a pizza staple. Sweet marjoram is its milder, tender cousin, and Mexican oregano is an unrelated verbena-family shrub with a citrusy, peppery bite. All thrive in Tehama’s sun.',
      origin: 'Mediterranean; Mexican oregano from Mexico',
      family: 'Lamiaceae',
      refs: [R.ncsu('origanum-vulgare', 'Origanum vulgare'), R.ncsu('origanum-majorana', 'Origanum majorana'), R.ncsu('plectranthus-amboinicus', 'Plectranthus amboinicus (Cuban oregano)')],
      varieties: [
        V('Greek oregano', 'Greece', 'The best flavor; white flowers.', 'vfm'),
        V('Italian oregano', 'Italy (oregano × marjoram)', 'Milder and sweeter.', 'vfm'),
        V('Syrian oregano (za’atar)', 'Levant', 'Silvery, pungent; the true za’atar.', 'vf'),
        V('Hot & Spicy', 'Mediterranean', 'Peppery bite.', 'vfm'),
        V('Sweet marjoram', 'Eastern Mediterranean', 'Delicate, floral; tender to hard frost.', 'vf'),
        V('Mexican oregano', 'Mexico (Lippia graveolens)', 'Citrusy and bold for chile and beans.', 'v'),
        V('Cuban oregano', 'Africa and the Caribbean (Plectranthus)', 'Succulent, pungent leaves; frost-tender.', 'v'),
      ],
    },
  ),
  crop(
    woody('sage', 'Sage', 'Salvia officinalis, S. elegans', 'Silver-leaved culinary sage plus fruity pineapple sage for hummingbirds.'),
    {
      about:
        'Garden sage comes from the Balkans and the Adriatic coast; its name, from Latin salvere, “to be healthy,” reflects centuries of medicinal use. Greek sage grows wild across the Aegean islands. Pineapple sage is a Mexican mountain species whose red fall flowers feed migrating hummingbirds. Sage needs sharp drainage and little summer water.',
      origin: 'Balkans and Mediterranean; pineapple sage from Mexico',
      family: 'Lamiaceae',
      refs: [R.ncsu('salvia-officinalis', 'Salvia officinalis'), R.ncsu('salvia-elegans', 'Salvia elegans'), R.newcrop('Sage', 'Sage')],
      varieties: [
        V('Garden sage', 'Balkans', 'Silver-leaved and hardy.', 'vfm'),
        V('Berggarten', 'Germany', 'Broad leaves, rarely flowers, compact.', 'vfm'),
        V('Purple sage', 'Europe', 'Purple-flushed leaves.', 'vfm'),
        V('Tricolor', 'Europe', 'Cream, pink and green leaves; less hardy.', 'vf'),
        V('Greek sage', 'Aegean (S. fruticosa)', 'Used for faskomilo tea.', 'vf'),
        V('Pineapple sage', 'Mexico (S. elegans)', 'Fruity leaves, red fall flowers for hummingbirds.', 'vf'),
      ],
    },
  ),
  crop(
    woody('lavender', 'Lavender', 'Lavandula spp.', 'Fragrant, drought-tolerant shrubs for sachets, baking and bees.', {
      tasks: [
        ...perennialHerb(),
        T('harvest', 'Cut flower stems', 'Cut stems when the first flowers on each spike open, in the morning after dew dries. Hang bundles upside down somewhere dark and dry.', d('05-15', '07-15')),
      ],
    }),
    {
      about:
        'Lavenders grow wild on the dry limestone hills of the western Mediterranean. Romans scented their baths with it; the name may come from Latin lavare, to wash. Provence’s purple fields are mostly lavandin, a hybrid grown for oil, and English lavender is the sweetest for cooking. Lavender thrives in Tehama’s dry summers but rots in wet clay: plant on a mound.',
      origin: 'Western Mediterranean',
      family: 'Lamiaceae',
      refs: [R.ncsu('lavandula-angustifolia', 'Lavandula angustifolia'), R.ncsu('lavandula-x-intermedia', 'Lavandula × intermedia'), R.ncsu('lavandula-stoechas', 'Lavandula stoechas'), R.newcrop('Lavender', 'Lavender')],
      varieties: [
        V('Munstead (English)', 'England (1916)', 'Compact, sweet, the best culinary lavender.', 'vfm'),
        V('Hidcote (English)', 'England', 'Deep violet, compact.', 'vfm'),
        V('Grosso (lavandin)', 'Provence, France', 'Big, fragrant wands; the oil lavender.', 'vf'),
        V('Provence (lavandin)', 'Provence, France', 'Long stems for drying.', 'vf'),
        V('Spanish lavender', 'Iberia (L. stoechas)', 'Rabbit-ear bracts; heat-proof.', 'vf'),
        V('Royal Velvet (English)', 'Oregon, USA', 'Dark flowers that hold color dried.', 'vfm'),
      ],
    },
  ),
  crop(
    {
      id: 'bay',
      name: 'Bay laurel',
      latin: 'Laurus nobilis, Umbellularia californica',
      category: 'herb',
      blurb: 'A slow evergreen tree or clipped shrub; pick leaves all year.',
      perennial: true,
      minTempF: 15,
      tasks: [
        T('plant', 'Plant', 'Plant in spring in sun or part shade in well-drained soil, or keep in a large pot. Bay can be clipped as a hedge or topiary.', a('lastFrost', 0, 60), { zones: BELOW_MTN }),
        T('prune', 'Shape and pick', 'Shape the tree in late spring, saving the clippings for drying. Pick leaves any time.', d('05-01', '06-30')),
        T('pest', 'Check for scale', 'Bay often gets scale insects: look for bumps on stems and sooty mold on leaves. Wipe off small infestations or spray horticultural oil.', d('05-15', '07-31', 'none'), { source: 'scales' }),
      ],
    },
    {
      about:
        'Bay laurel is a Mediterranean tree whose wreaths crowned Greek victors and Roman generals; “baccalaureate” comes from the laurel berry. California bay (Umbellularia), native to Tehama County’s foothill canyons, is a different, much stronger-flavored tree that local tribes used for food and medicine. Use California bay leaves sparingly.',
      origin: 'Mediterranean; California bay native to Tehama',
      family: 'Lauraceae',
      refs: [R.ncsu('laurus-nobilis', 'Laurus nobilis'), R.ncsu('umbellularia-californica', 'Umbellularia californica'), R.ipm('scales', 'Scales')],
      varieties: [
        V('Sweet bay', 'Mediterranean', 'The culinary bay leaf.', 'vf'),
        V('Saratoga', 'California (hybrid)', 'Sweet bay × California bay; resists psyllids.', 'vf'),
        V('Willow-leaf bay', 'Mediterranean', 'Narrow leaves, compact.', 'vf'),
        V('California bay (native)', 'Tehama County foothills', 'Very pungent; use a fraction of a leaf.', 'vf'),
      ],
    },
  ),
  crop(
    {
      id: 'lemongrass',
      name: 'Lemongrass',
      latin: 'Cymbopogon citratus',
      category: 'herb',
      blurb: 'A tropical grass for Thai and Vietnamese cooking. Grow it as a summer crop or in a pot.',
      perennial: true,
      minSeason: 120,
      tasks: [
        T('plant', 'Plant divisions', 'Plant after nights stay above 50°F in full sun with rich soil and steady water. Store-bought stalks with a bit of base root in a glass of water.', a('soil65', 0, 45)),
        T('harvest', 'Harvest stalks', 'Cut or twist off outer stalks at the base once they are ½ in thick. Leaves make tea.', a('soil65', 60, 200, 'firstFrost')),
        T('protect', 'Bring indoors or mulch for winter', 'Frost kills the tops. Pot up a clump before the first frost and keep it in a bright, cool room, or mulch heavily in the warmest valley sites.', a('firstFrost', -21, 0)),
      ],
    },
    {
      about:
        'Lemongrass comes from South and Southeast Asia and gives tom yum, Vietnamese grilled meats and Indonesian curries their lemon aroma without the acid. Related species yield citronella and palmarosa oils. It grows fast in Tehama’s summer heat but is killed by hard frost, so most gardeners pot a division for winter.',
      origin: 'South and Southeast Asia',
      family: 'Poaceae',
      refs: [R.ncsu('cymbopogon-citratus', 'Cymbopogon citratus')],
      varieties: [
        V('West Indian lemongrass', 'Southeast Asia via the Caribbean', 'The culinary lemongrass with thick stalks.', 'vf'),
        V('East Indian lemongrass', 'India (C. flexuosus)', 'Slimmer, more aromatic; for oil and tea.', 'vf'),
        V('Citronella grass', 'Sri Lanka (C. nardus)', 'For oil, not cooking.', 'v'),
      ],
    },
  ),
  crop(
    {
      id: 'tarragon',
      name: 'French & Mexican tarragon',
      latin: 'Artemisia dracunculus, Tagetes lucida',
      category: 'herb',
      blurb: 'French tarragon for cool zones, and heat-loving Mexican tarragon for the valley floor.',
      perennial: true,
      tasks: [
        T('plant', 'Plant divisions', 'French tarragon rarely sets seed, so buy plants or divisions. Give sun, light afternoon shade in the valley, and sharp drainage.', a('lastFrost', -14, 45)),
        T('harvest', 'Harvest sprigs', 'Snip sprigs from late spring; flavor is best before flowering. Mexican tarragon peaks in summer heat.', a('lastFrost', 30, 180)),
        T('prune', 'Cut back and divide', 'Cut stems to a few inches after frost. Divide French tarragon every 3 years to keep it vigorous.', a('firstFrost', 0, 45)),
      ],
    },
    {
      about:
        'French tarragon is a sterile selection of a wild Eurasian and western American plant, prized in béarnaise and fines herbes; it sulks in valley heat. Mexican tarragon (Tagetes lucida), a marigold used by the Aztecs in ceremonial drinks and called pericón, has the same anise flavor and loves summer heat. Grow both and you have tarragon in every Tehama season.',
      origin: 'Eurasia (French) and Mexico (Mexican)',
      family: 'Asteraceae',
      refs: [R.ncsu('artemisia-dracunculus', 'Artemisia dracunculus'), R.newcrop('Tarragon', 'Tarragon'), R.ncsu('tagetes-lucida', 'Tagetes lucida')],
      varieties: [
        V('French tarragon', 'France (sterile clone)', 'True tarragon flavor; best in foothills or with afternoon shade.', 'fm'),
        V('Mexican tarragon (pericón)', 'Mexico', 'Heat-loving, golden fall flowers, anise flavor.', 'vf'),
        V('Russian tarragon', 'Siberia', 'Hardy and vigorous but weakly flavored.', 'fm'),
      ],
    },
  ),
  crop(
    {
      id: 'shiso',
      name: 'Shiso & perilla',
      latin: 'Perilla frutescens',
      category: 'herb',
      blurb: 'Japanese and Korean summer herbs with minty, cumin-like leaves.',
      perennial: false,
      minSeason: 100,
      tasks: [
        T('sow', 'Sow or transplant', 'Sow on the surface (seed needs light) in warm soil, or set out transplants. Pinch tips for bushy plants.', a('soil65', -14, 30)),
        T('harvest', 'Pick leaves', 'Pick leaves as needed through summer. Let a plant or two go to seed: shiso self-sows reliably.', a('soil65', 40, 200, 'firstFrost')),
      ],
    },
    {
      about:
        'Perilla was domesticated in China and is central to Japanese (shiso) and Korean (kkaennip) cooking. Green shiso wraps sushi and sashimi; red shiso colors umeboshi pickled plums; Korean perilla leaves are pickled in soy or wrapped around grilled meat. It thrives in Tehama’s heat and self-sows.',
      origin: 'China, Japan and Korea',
      family: 'Lamiaceae',
      refs: [R.ncsu('perilla-frutescens', 'Perilla frutescens')],
      varieties: [
        V('Green shiso (aojiso)', 'Japan', 'Bright, minty-citrus leaves for sushi.', 'vf'),
        V('Red shiso (akajiso)', 'Japan', 'Purple leaves for umeboshi and juice.', 'vf'),
        V('Korean perilla (kkaennip)', 'Korea', 'Big, sesame-scented leaves for ssam.', 'vf'),
        V('Britton', 'Japan', 'Green above, red below.', 'vf'),
      ],
    },
  ),
  crop(
    {
      id: 'saffron',
      name: 'Saffron crocus',
      latin: 'Crocus sativus',
      category: 'herb',
      blurb: 'Fall-blooming crocus whose red stigmas are the world’s priciest spice. Tehama’s dry summers suit it.',
      perennial: true,
      tasks: [
        T('plant', 'Plant corms', 'Plant corms 4 in deep and 4 in apart in late summer in a sunny, well-drained bed. About 50 corms give a tablespoon of saffron.', d('08-01', '09-15', 'none')),
        T('harvest', 'Pick stigmas', 'Flowers open in October and November. Pick them the morning they open, pull out the three red stigmas and dry them on paper.', d('10-10', '11-20', 'none')),
        T('tend', 'Let leaves ripen; keep summer dry', 'Grassy leaves grow through winter and die back in May. Don’t cut them early, and keep the bed dry through summer dormancy.', d('05-01', '07-31', 'none')),
      ],
    },
    {
      about:
        'Saffron crocus is a sterile triploid descended from a wild Greek crocus and has been propagated only by hand, corm by corm, for more than 3,500 years; Minoan frescoes on Santorini show saffron gatherers. Iran grows most of the world’s crop, followed by Kashmir and Spain’s La Mancha. A Mediterranean climate like Tehama’s, wet winters and bone-dry summers, is exactly what it needs.',
      origin: 'Greece and Iran',
      family: 'Iridaceae',
      refs: [R.ncsu('crocus-sativus', 'Crocus sativus')],
      varieties: [
        V('Crocus sativus', 'Iran and the Mediterranean', 'All saffron is one clone; corms vary only in size and source.', 'vfm'),
        V('Kashmiri stock', 'Kashmir, India', 'Prized for deep color.', 'vf'),
        V('La Mancha stock', 'Castilla-La Mancha, Spain', 'Europe’s protected-origin saffron.', 'vf'),
      ],
    },
  ),
  crop(
    {
      id: 'tea-herbs',
      name: 'Tea & edible-flower herbs',
      latin: 'Matricaria, Calendula, Aloysia, Agastache, Borago',
      category: 'herb',
      blurb: 'Chamomile, calendula, lemon verbena, anise hyssop and borage for tea, salads and bees.',
      perennial: false,
      tasks: [
        T('sow', 'Sow annual flowers in fall', 'In the valley, sow chamomile, calendula and borage in fall; they bloom from late winter into spring before the heat.', a('firstFrost', -45, 0), { zones: WARM }),
        T('sow', 'Sow annual flowers in spring', 'Sow chamomile on the surface (it needs light) and calendula and borage ½ in deep.', a('soil50', -21, 21)),
        T('plant', 'Plant lemon verbena and anise hyssop', 'Set out perennial tea herbs after frost in full sun. Lemon verbena drops its leaves in winter and is late to wake up.', a('lastFrost', 0, 45)),
        T('harvest', 'Pick flowers and leaves', 'Pick chamomile flowers when fully open, calendula petals and borage flowers for salads, and lemon verbena leaves any time. Dry them in the shade.', a('soil50', 30, 150)),
      ],
    },
    {
      about:
        'German chamomile is a European meadow annual; Peter Rabbit’s mother gave him chamomile tea. Calendula, the “pot marigold,” colored medieval stews and butter. Lemon verbena came from Chile and Argentina with Spanish explorers in the 1600s; anise hyssop is a North American prairie mint; and borage, with star-shaped blue flowers, was said to bring courage. All feed bees.',
      origin: 'Europe, the Americas and the Mediterranean',
      family: 'Asteraceae, Verbenaceae, Lamiaceae, Boraginaceae',
      refs: [
        R.ncsu('matricaria-chamomilla', 'Matricaria chamomilla'),
        R.ncsu('calendula-officinalis', 'Calendula officinalis'),
        R.ncsu('aloysia-citriodora', 'Aloysia citriodora (lemon verbena)'),
        R.ncsu('agastache-foeniculum', 'Agastache foeniculum'),
        R.ncsu('borago-officinalis', 'Borago officinalis'),
        R.newcrop('Borage', 'Borage'),
      ],
      varieties: [
        V('German chamomile', 'Europe', 'Annual; apple-scented tea flowers.', 'vfm'),
        V('Roman chamomile', 'Western Europe (Chamaemelum nobile)', 'Perennial groundcover chamomile.', 'vfm'),
        V('Calendula Resina', 'Europe', 'Resin-rich flowers for salves.', 'vfm'),
        V('Lemon verbena', 'Chile and Argentina', 'Intense lemon tea herb; frost-tender shrub.', 'vf'),
        V('Anise hyssop', 'North American prairies', 'Licorice-mint tea; long purple bloom.', 'vfm'),
        V('Borage', 'Mediterranean', 'Cucumber-flavored blue flowers; self-sows.', 'vfm'),
        V('Stevia', 'Paraguay', 'Sweet leaves for tea; tender perennial.', 'vf'),
      ],
    },
  ),
  crop(
    {
      id: 'chives',
      name: 'Chives & garlic chives',
      latin: 'Allium schoenoprasum, A. tuberosum',
      category: 'allium',
      blurb: 'Easy perennial clumps for snipping all season, with edible flowers.',
      perennial: true,
      tasks: [
        T('plant', 'Plant clumps', 'Plant divisions or transplants 8–12 in apart in sun. Garlic chives take valley heat better than common chives.', a('lastFrost', -30, 45)),
        T('harvest', 'Snip leaves', 'Cut leaves 2 in above the soil; plants regrow in weeks. The flowers are edible.', a('lastFrost', 14, 200)),
        T('tend', 'Deadhead garlic chives', 'Garlic chives self-sow aggressively: cut the white flower heads before seeds blacken.', d('08-15', '09-30', 'none')),
        potMint,
      ],
    },
    {
      about:
        'Chives grow wild across Europe, Asia and North America, including in Tehama’s mountain meadows. Garlic chives (Chinese chives, gau choy) have been cultivated in China for 3,000 years and go into dumplings and stir-fries; Korea uses them in kimchi as buchu. Both are easy, long-lived clumps.',
      origin: 'Europe and Asia; garlic chives from China',
      family: 'Amaryllidaceae',
      refs: [R.ncsu('allium-schoenoprasum', 'Allium schoenoprasum'), R.ncsu('allium-tuberosum', 'Allium tuberosum'), R.newcrop('Chives', 'Chives')],
      varieties: [
        V('Common chives', 'Europe and Asia', 'Purple pompom flowers.', 'vfm'),
        V('Staro', 'Europe', 'Thick leaves for cutting.', 'vfm'),
        V('Garlic chives (gau choy)', 'China', 'Flat, garlicky leaves; white flowers.', 'vfm'),
        V('Yellow chives (gau wong)', 'China', 'Blanched garlic chives grown under covers.', 'vf'),
        V('Siberian chives', 'Siberia (A. nutans)', 'Blue-gray leaves, very hardy.', 'fm'),
      ],
    },
  ),
];
