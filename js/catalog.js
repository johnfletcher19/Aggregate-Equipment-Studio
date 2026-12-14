// Public product evidence, checked 2026-12-13. Unknown prices remain null.
// Lengths are feet; widths are inches. Viewer geometry is a schematic, not CAD.
const CHECKED = '2026-12-13';

export const SOURCES = [
  {
    id: 'mellott-radial', title: 'Mellott MC Radial Conveyor Kits',
    url: 'https://mellottcompany.com/product/mellott-mc-36x-80-otr-radial-conveyor/', checked: CHECKED,
    note: 'Published dimensions and options; Mellott requests a quote for equipment and option prices.'
  },
  {
    id: 'mellott-stackable', title: 'Mellott MC Stackable Conveyors',
    url: 'https://mellottcompany.com/product/mellott-company-mc3060-stackable-conveyor/', checked: CHECKED,
    note: 'Specifications describe 20–60 ft stackable conveyors. The product title conflicts with those dimensions; the MC product brochure confirms 20–60 ft. All prices require a quote.'
  },
  {
    id: 'mellott-line', title: 'Mellott MC Product Line brochure',
    url: 'https://mellottcompany.com/wp-content/uploads/2025/05/MC-Product-Line-1.pdf', checked: CHECKED, published: '2025',
    note: 'Official equipment families and design ranges. Capacity is application dependent.'
  },
  {
    id: 'mellott-otr', title: 'Mellott MC Over-the-Road Conveyor Kits',
    url: 'https://mellottcompany.com/product/mellott-mc-36x100-otr-radial-conveyor/', checked: CHECKED,
    note: 'Official OTR conveyor specifications and optional equipment; prices require a quote.'
  },
  {
    id: 'mellott-mc120p', title: 'Mellott MC120P Jaw Plant',
    url: 'https://mellottcompany.com/product/mc120p-wheeled-jaw-plant/', checked: CHECKED,
    note: 'C120 jaw plant specifications and factory options; no public equipment or option prices.'
  },
  {
    id: 'mellott-mc200hps', title: 'Mellott MC200HPS-CC Cone Plant',
    url: 'https://mellottcompany.com/wp-content/uploads/2025/05/MC200HPS-CC-1.pdf', checked: CHECKED, published: '2025',
    note: 'Official 2025 brochure takes precedence over conflicting conveyor dimensions on the product webpage. Prices require a quote.'
  },
  {
    id: 'mellott-np13', title: 'Mellott Metso NP13 Impact Crusher',
    url: 'https://mellottcompany.com/product/new-metso-nordberg-np13-horizontal-shaft-impact-crusher/', checked: CHECKED,
    note: 'Secondary/tertiary impact crusher with a 14 in maximum feed size. Throughput depends on material and crusher settings. Price requires a quote.'
  },
  {
    id: 'metso-handbook', title: 'Metso Basics in Minerals Processing handbook',
    url: 'https://www.metso.com/globalassets/insights/ebooks/mo-basics-in-mineral-processing-handbook_lowres.pdf?r=3', checked: CHECKED,
    note: 'NP13 housing dimensions on printed page 45. The rendered support frame and conveyors are illustrative.'
  },
  {
    id: 'ironcity-radial', title: 'Iron City Supply radial stacker listings',
    url: 'https://ironcitysupply.com/collections/all-conveyors-for-sale?page=3', checked: CHECKED,
    note: 'Public USD starting prices for exact listed dimensions. These are Iron City Supply reference products, not Mellott quotations. Stock statements may conflict; confirm availability, freight, tax, and final specification with the seller.'
  },
  {
    id: 'ironcity-electric', title: 'Iron City Supply 36 × 60 electric radial stacker',
    url: 'https://ironcitysupply.com/products/iron-city-supply-new-36x60-radial-stacker', checked: CHECKED,
    note: 'Advertised starting price $28,950; 15 HP electric drive. The page requests option pricing. These prices do not apply to Mellott equipment.'
  },
  ...[[30, 60], [30, 80], [30, 100], [36, 80], [36, 100]].map(([width, length]) => ({
    id: `ironcity-${width}-${length}`, title: `Iron City Supply ${width} × ${length} electric radial stacker`,
    url: `https://ironcitysupply.com/products/iron-city-supply-new-${width}x${length}-radial-stacker`, checked: CHECKED,
    note: 'Exact manufacturer-listed size and advertised USD starting price. Options, freight, tax, and availability require confirmation. This is not a Mellott quotation.'
  })),
  {
    id: 'ironcity-diesel', title: 'Iron City Supply 36 × 60 diesel hydraulic radial stacker',
    url: 'https://ironcitysupply.com/products/36x60-diesel-hydraulic-radial-stacker', checked: CHECKED,
    note: 'Advertised USD starting price $54,300, optional power travel $4,320, optional belt scraper $970. Listed engine: Perkins 403-11. These prices apply only to this exact Iron City Supply configuration.'
  },
];

export const FAMILIES = {
  stacker: {
    label: 'Radial stacker', eyebrow: 'STOCKPILE & LOAD OUT',
    description: 'Configure reach, belt width, and visible accessories for a stockpiling solution.'
  },
  conveyor: {
    label: 'Transfer conveyor', eyebrow: 'CONNECT YOUR PROCESS',
    description: 'Build a transfer conveyor around your layout and material handling needs.'
  },
  crusher: {
    label: 'Crushing plant', eyebrow: 'SIZE REDUCTION',
    description: 'Explore jaw, cone, and impact equipment with a schematic of the selected process.'
  },
};

export const MODELS = [
  {
    id: 'mellott-radial', family: 'stacker', label: 'Radial Stacker', manufacturer: 'Mellott',
    description: 'Portable radial conveyor with a truss frame, pivot plate, and adjustable front boom.',
    length: 80, width: 36, angle: 14, lengths: [60, 80, 100], widths: [30, 36, 42], angles: [4.5, 18],
    specs: [{label:'Drive range',value:'20–30 HP'}, {label:'Belt speed',value:'350 FPM'}, {label:'Frame',value:'24–42 in truss'}, {label:'Standard belt',value:'2-ply · 220 PIW'}],
    sourceIds: ['mellott-radial', 'mellott-line'],
    pricingNote: 'Platform dimensions and options follow the cited equipment reference. A current base and option quotation is required.'
  },
  {
    id: 'ironcity-radial', family: 'stacker', label: 'Electric Radial Stacker · price reference', manufacturer: 'Iron City Supply',
    description: 'Electric radial stacker platform with published prices tied to exact supplier-listed sizes.',
    length: 60, width: 36, angle: 14, lengths: [60, 80, 100], widths: [30, 36], angles: [4.5, 18],
    specs: [{label:'Pricing',value:'Published starting prices'}, {label:'36 × 60 drive',value:'15 HP electric'}, {label:'36 × 60 belt',value:'2-ply · 220 PIW'}, {label:'Reference basis',value:'Exact supplier listing'}],
    sourceIds: ['ironcity-electric', 'ironcity-30-60', 'ironcity-30-80', 'ironcity-30-100', 'ironcity-36-80', 'ironcity-36-100'],
    pricingNote: 'Prices apply only to the exact supplier-listed reference sizes. Options, availability, freight, and tax require seller confirmation; custom equipment requires its own quotation.'
  },
  {
    id: 'ironcity-diesel', family: 'stacker', label: 'Diesel Hydraulic Stacker · price reference', manufacturer: 'Iron City Supply',
    description: '36 in × 60 ft diesel hydraulic radial stacker reference with an exact advertised power-travel option price.',
    length: 60, width: 36, angle: 14, lengths: [60], widths: [36], angles: [4.5, 18],
    specs: [{label:'Drive type',value:'Diesel hydraulic'}, {label:'Hydraulics',value:'10 GPM @ 1,600 PSI'}, {label:'Belt',value:'3-ply · 330 PIW'}, {label:'Truss depth',value:'36 in'}],
    sourceIds: ['ironcity-diesel'],
    pricingNote: 'Published starting price for the exact cited 36 in × 60 ft reference. Power travel is a published $4,320 option for that listing only. Confirm final price and availability with the seller.'
  },
  {
    id: 'mellott-stackable', family: 'conveyor', label: 'Stackable Transfer Conveyor', manufacturer: 'Mellott',
    description: 'Open-top stackable transfer conveyor with a low-profile loading hopper and truss construction.',
    length: 60, width: 36, angle: 10, lengths: [20, 40, 60], widths: [30, 36], angles: [4.5, 18],
    specs: [{label:'Drive',value:'20 HP / 30 in · 25 HP / 36 in'}, {label:'Belt speed',value:'378 FPM'}, {label:'Frame',value:'24 in deep truss'}, {label:'Reference capacity',value:'300–400 STPH*'}],
    sourceIds: ['mellott-stackable', 'mellott-line'],
    pricingNote: 'Supplier quotation required. *Reference capacity depends on material, inclination, and operating conditions.'
  },
  {
    id: 'mellott-otr', family: 'conveyor', label: 'Road-Portable Conveyor', manufacturer: 'Mellott',
    description: 'Long-reach OTR conveyor with tubular axle support, swivel wheels, and a tail pivot.',
    length: 80, width: 36, angle: 12, lengths: [80, 100], widths: [30, 36, 42], angles: [8, 18],
    specs: [{label:'36 in standard drive',value:'30 HP'}, {label:'Belt speed',value:'350 FPM'}, {label:'Frame',value:'42 in deep truss'}, {label:'Belt',value:'3-ply · 330 PIW'}],
    sourceIds: ['mellott-otr', 'mellott-line'],
    pricingNote: 'Supplier quotation required. Published 30 HP specification applies to the cited standard 36 in conveyor reference.'
  },
  {
    id: 'mellott-mc120p', family: 'crusher', label: 'Primary Jaw Plant', manufacturer: 'Mellott', crusherType: 'jaw',
    description: 'Wheeled primary jaw plant with a vibrating grizzly feeder and an under-crusher conveyor.',
    length: 55.7917, width: 48, angle: 12, lengths: [55.7917], widths: [48], angles: [12, 12],
    specs: [{label:'Crusher drive',value:'200 HP'}, {label:'Feed opening',value:'47 × 34 in'}, {label:'Maximum feed',value:'27 in'}, {label:'Maximum plant capacity',value:'600 STPH*'}],
    sourceIds: ['mellott-mc120p'],
    pricingNote: 'Complete plant and options require a supplier quote. *Published reference maximum; actual output is application dependent.'
  },
  {
    id: 'mellott-mc200hps', family: 'crusher', label: 'Closed-Circuit Cone Plant', manufacturer: 'Mellott', crusherType: 'cone',
    description: 'Closed-circuit wheeled cone plant with a 6 × 16 ft three-deck screen and four conveyors.',
    length: 59.625, width: 36, angle: 12, lengths: [59.625], widths: [36], angles: [12, 12],
    specs: [{label:'Crusher drive',value:'200 HP'}, {label:'Screen',value:'6 × 16 ft · 3 deck'}, {label:'Overall length',value:'59 ft 7½ in'}, {label:'Unit weight',value:'115,000 lb'}],
    sourceIds: ['mellott-mc200hps'],
    pricingNote: 'Complete plant, starter panel, hydraulic leveling, and application capacity require a supplier quote.'
  },
  {
    id: 'metso-np13', family: 'crusher', label: 'Secondary Impact Crusher', manufacturer: 'Metso · offered by Mellott', crusherType: 'impact',
    description: 'Secondary/tertiary horizontal-shaft impact crusher. Support frame and material conveyors in the viewer are illustrative.',
    length: 13.0381, width: 52, angle: 12, lengths: [13.0381], widths: [52], angles: [12, 12],
    specs: [{label:'Maximum installed power',value:'400 HP'}, {label:'Feed opening',value:'52 × 22 in'}, {label:'Maximum feed',value:'14 in'}, {label:'Crushing stage',value:'Secondary / tertiary'}],
    sourceIds: ['mellott-np13', 'metso-handbook'],
    pricingNote: 'Crusher and any support structure, feeders, or conveyors require a project-specific quote. Geometry is conceptual.'
  },
];

export const OPTIONS = [
  {id:'powerTravel',label:'Power travel',description:'Powered radial movement. The published $4,320 option applies only to the exact cited 36 in × 60 ft diesel reference; other equipment needs a quote.',families:['stacker'],sourceId:'ironcity-diesel',price:4320,modelIds:['ironcity-diesel']},
  {id:'catwalk',label:'Maintenance catwalk',description:'A visible access walkway and handrails. Final access and guarding design requires supplier confirmation.',families:['stacker','conveyor'],sourceId:'mellott-radial'},
  {id:'dust',label:'Dust control package',description:'Conceptual spray bar and water line. Water requirements, guarding, and final scope require a project quote.',families:['stacker','conveyor','crusher'],sourceId:'mellott-otr'},
  {id:'magnet',label:'Suspended magnet',description:'Conceptual tramp-metal separation above the conveyor. Magnet sizing and integration require application review and a quote.',families:['conveyor','crusher']},
  {id:'hopper',label:'Enlarged feed hopper',description:'Larger receiving hopper shown on the model. Final capacity, lining, and support structure require a quote.',families:['stacker','conveyor','crusher'],sourceId:'mellott-radial'},
];

const DEFAULT_IDS = {stacker:'mellott-radial',conveyor:'mellott-stackable',crusher:'mellott-mc120p'};
const RADIAL_PRICES = {
  '30:60':24200, '30:80':35300, '30:100':45600,
  '36:60':28950, '36:80':36900, '36:100':43700,
};
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function finiteNumber(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function nearest(value, allowed, fallback) {
  const numeric = finiteNumber(value);
  if (numeric === null) return fallback;
  return allowed.reduce((best, item) => Math.abs(item - numeric) < Math.abs(best - numeric) ? item : best, allowed[0]);
}

export function defaultConfig(family = 'stacker') {
  const validFamily = typeof family === 'string' && own(FAMILIES, family) ? family : 'stacker';
  const model = MODELS.find(item => item.id === DEFAULT_IDS[validFamily]);
  return {
    family: validFamily, modelId: model.id, length: model.length, width: model.width, angle: model.angle,
    crusherType: model.crusherType || 'jaw', modelLabel: model.label, color: '#e3aa22',
    options: Object.fromEntries(OPTIONS.map(option => [option.id, false])),
  };
}

export function normalizeConfig(raw) {
  const input = record(raw) ? raw : {};
  const validFamily = typeof input.family === 'string' && own(FAMILIES, input.family) ? input.family : 'stacker';
  const fallback = defaultConfig(validFamily);
  const model = MODELS.find(item => item.id === input.modelId && item.family === validFamily)
    || MODELS.find(item => item.id === fallback.modelId);
  const numericAngle = finiteNumber(input.angle);
  const options = record(input.options) ? input.options : {};
  return {
    family: validFamily,
    modelId: model.id,
    length: nearest(input.length, model.lengths, model.length),
    width: nearest(input.width, model.widths, model.width),
    angle: numericAngle === null ? model.angle : Math.round(Math.min(model.angles[1], Math.max(model.angles[0], numericAngle)) * 10) / 10,
    crusherType: model.crusherType || 'jaw',
    modelLabel: model.label,
    color: typeof input.color === 'string' && /^#[\da-f]{6}$/i.test(input.color) ? input.color.toLowerCase() : '#e3aa22',
    options: Object.fromEntries(OPTIONS.map(option => [option.id, option.families.includes(validFamily) && own(options, option.id) && options[option.id] === true])),
  };
}

export function getModel(config) {
  const normalized = normalizeConfig(config);
  return MODELS.find(item => item.id === normalized.modelId);
}

export function priceConfiguration(raw) {
  const config = normalizeConfig(raw);
  const model = getModel(config);
  let base = null;
  let sourceId = model.sourceIds[0];
  if (model.id === 'ironcity-radial') {
    base = RADIAL_PRICES[`${config.width}:${config.length}`] ?? null;
    sourceId = config.width === 36 && config.length === 60 ? 'ironcity-electric' : `ironcity-${config.width}-${config.length}`;
  } else if (model.id === 'ironcity-diesel' && config.width === 36 && config.length === 60) {
    base = 54300;
    sourceId = 'ironcity-diesel';
  }
  const quoteItems = base === null ? ['Base equipment'] : [];
  const lines = OPTIONS.filter(option => config.options[option.id]).map(option => {
    const applicablePublishedPrice = option.modelIds?.includes(model.id) && Number.isFinite(option.price);
    const amount = applicablePublishedPrice ? option.price * (option.perFoot ? config.length : 1) : null;
    if (amount === null) quoteItems.push(option.label);
    return {
      label: option.label, amount,
      sourceId: applicablePublishedPrice ? option.sourceId : undefined,
      basis: applicablePublishedPrice ? 'Exact model option price advertised by Iron City Supply in USD.' : 'Supplier quotation required; no verified public price for this equipment.',
    };
  });
  return {
    base, sourceId, lines,
    knownTotal: (base ?? 0) + lines.reduce((sum, line) => sum + (line.amount ?? 0), 0),
    quoteRequired: quoteItems.length > 0,
    quoteItems,
    basis: base === null
      ? 'Supplier quotation required. Unknown prices are excluded from the priced subtotal.'
      : 'Iron City Supply advertised USD starting price for the exact cited listing and size, checked December 13, 2026. This reference price does not price generic or custom equipment. Selected unpriced options are excluded. Freight, tax, installation, and availability require confirmation.',
  };
}
