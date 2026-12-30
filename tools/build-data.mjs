// Writes src/data/lineup.json — every model and colourway the page can show.
//
// Inputs (all in data/):
//   colours_needed.json     the colourways: on hand at K Village / online, plus the incoming shipment
//   legacy_lineup_data.json product copy and specs in en / ja / th (from the earlier lineup page)
//   images.json             side PNG + gallery per colourway (tools/build_images.py)
//   ../src/data/stock.json  run tools/build-stock.mjs first
//   packing_CN27002C.tsv    the incoming shipment, exported from the supplier's packing list
//
// Prices: "Vibram_CATEGORY_SEP_2026_new_price" poster first; models not on the
// poster take the list price given for them (Vi-B X, TieraLite).
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { colourId, slug } from '../shared/stock-core.mjs';

const root = new URL('../', import.meta.url);
const json = async (p) => JSON.parse(await readFile(new URL(p, root), 'utf8'));

// --- price list -----------------------------------------------------------
const PRICE = {
  // Vibram_CATEGORY_SEP_2026_new_price
  'V-Run': 6280,
  Trailope: 6400,
  'Trailope WP': 7980,
  Scramkey: 6400,
  'V-Trek': 5980,
  Breezandal: 5980,
  'V-Alpha': 5980,
  Spidrwalk: 5980,
  'V-Soul': 5480,
  Graspifier: 4900,
  'Groundsplay LS': 5980,
  Groundsplay: 6200,
  'KSO EVO': 5200,
  'V-Train 2.0': 6200,
  // new models, list price as instructed
  'Vi-B X': 5400,
  TieraLite: 6400,
};

// --- how each model is presented -------------------------------------------
// Category and "made for" line follow the headings of the category poster.
const CATS = ['new', 'running', 'outdoor', 'training', 'lifestyle'];
const MODELS = [
  { name: 'TieraLite', cat: 'lifestyle', use: 'walk' },
  { name: 'Vi-B X', cat: 'lifestyle', use: 'walk' },
  { name: 'V-Run', cat: 'running', use: 'road' },
  { name: 'Trailope', cat: 'running', use: 'trail' },
  { name: 'Trailope WP', cat: 'running', use: 'trail' },
  { name: 'Scramkey', cat: 'outdoor', use: 'trek' },
  { name: 'V-Trek', cat: 'outdoor', use: 'trek' },
  { name: 'Spidrwalk', cat: 'outdoor', use: 'water' },
  { name: 'Breezandal', cat: 'outdoor', also: ['lifestyle'], use: 'casual' },
  { name: 'V-Alpha', cat: 'outdoor', also: ['lifestyle'], use: 'casual' },
  { name: 'Groundsplay LS', cat: 'training', use: 'gym' },
  { name: 'Groundsplay', cat: 'training', use: 'gym' },
  { name: 'KSO EVO', cat: 'training', use: 'gym' },
  { name: 'V-Train 2.0', cat: 'training', use: 'gym' },
  // `also`: a model listed under a second category as well.
  { name: 'V-Soul', cat: 'training', also: ['lifestyle'], use: 'studio' },
  { name: 'Graspifier', cat: 'training', use: 'studio' },
];

// Colour names as the customer should read them (Zort spellings vary).
const COLOUR_LABEL = {
  'Fig/A Green': 'Fig / A.Green',
  'Black Lime/Black': 'Black / Lime / Black',
  'Brown Ivory/Black': 'Brown / Ivory / Black',
};
// Copy that does not fit what we actually carry. Vi-B X arrives in women's sizes only.
const TAGLINE = {
  'Vi-B X': { en: 'The most breathable FiveFingers', ja: 'FiveFingers で最も通気性の高いモデル', th: 'FiveFingers ที่ระบายอากาศได้ดีที่สุด' },
};
const label = (c) => COLOUR_LABEL[c] || c.replace(/\s*\/\s*/g, ' / ');

// --- incoming shipment -----------------------------------------------------
// One block per style/colour: "Style:", "Style#:", "Color:", a header row whose
// next row holds the EU sizes, carton rows, then a TOTAL row with pairs per size.
function parsePacking(tsv) {
  const rows = tsv.split(/\r?\n/).map((l) => l.split('\t').map((c) => c.trim()));
  const after = (row, key) => {
    const i = row.findIndex((c) => c.replace(/\s/g, '') === key);
    return i < 0 ? null : row.slice(i + 1).find((c) => c) || '';
  };
  const out = [];
  let cur = null;
  let sizeCols = null;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const style = after(row, 'Style:');
    if (style !== null) {
      cur = { style, sizes: {} };
      sizeCols = null;
      continue;
    }
    if (!cur) continue;
    const no = after(row, 'Style#:');
    if (no !== null) cur.styleNo = no;
    const colour = after(row, 'Color:');
    if (colour !== null) cur.colour = colour;
    if (row.some((c) => /^CARTON#$/.test(c))) {
      const next = rows[r + 1] || [];
      sizeCols = next.map((c, i) => (/^\d{2}$/.test(c) && +c >= 34 && +c <= 50 ? [i, +c] : null)).filter(Boolean);
      continue;
    }
    if (sizeCols && /^TOTAL$/i.test(row.find((c) => c) || '')) {
      for (const [i, size] of sizeCols) {
        const q = parseFloat(row[i]);
        if (q > 0) cur.sizes[size] = q;
      }
      out.push(cur);
      cur = null;
    }
  }
  return out;
}

// --- build -----------------------------------------------------------------
const needed = await json('data/colours_needed.json');
const LEAD_COLOUR = { trailope: 'trailope_deeplake', valpha: 'valpha_limegreenblack', ksoevo: 'ksoevo_deeplakeblack' };
const legacy = await json('data/legacy_lineup_data.json');
// Image files are named by position (model_colour_3.webp) and browsers keep them for a week, so a
// reordered gallery would show old pictures in new slots. A content stamp makes each change a new URL.
const stamp = (p) => {
  if (!p) return p;
  const f = new URL(`public/${p}`, root);
  return existsSync(f) ? `${p}?v=${createHash('sha1').update(readFileSync(f)).digest('hex').slice(0, 8)}` : p;
};
const images = existsSync(new URL('data/images.json', root)) ? await json('data/images.json') : {};
const stock = (await json('src/data/stock.json')).items;
// The packing list is only a cross-check (every incoming style must map to a colourway);
// it is kept out of the repository, so the build also runs without it.
const packingFile = new URL('data/packing_CN27002C.tsv', root);
const packing = existsSync(packingFile) ? parsePacking(await readFile(packingFile, 'utf8')) : [];

// Incoming sizes per `${colourId}|${gender}`.
const incoming = {};
let incomingPairs = 0;
for (const b of packing) {
  const g = /^\d{2}([MW])/.exec(b.styleNo || '')?.[1];
  if (!g) throw new Error(`packing list: no gender in style number "${b.styleNo}"`);
  const key = `${colourId(b.style, b.colour)}|${g}`;
  incoming[key] = Object.keys(b.sizes).map(Number).sort((a, b2) => a - b2);
  incomingPairs += Object.values(b.sizes).reduce((a, q) => a + q, 0);
}

const LANGS = ['en', 'th'];
const missing = [];
const lineup = MODELS.map((def) => {
  const src = legacy.find((m) => slug(m.name) === slug(def.name));
  if (!src) throw new Error(`no product copy for ${def.name}`);
  if (!(def.name in PRICE)) throw new Error(`no price for ${def.name}`);
  const copy = {};
  for (const lang of LANGS) {
    const t = src.i18n?.[lang] || {};
    const specs = src.i18n?.specs || {};
    copy[lang] = {
      tagline: TAGLINE[def.name]?.[lang] || t.tagline || '',
      intro: t.intro || '',
      feats: t.feats || [],
      specs: Object.fromEntries(
        ['weight', 'sole', 'upper'].filter((k) => specs[k]?.[lang]).map((k) => [k, specs[k][lang]]),
      ),
    };
  }
  const cw = needed
    .filter((c) => slug(c.model) === slug(def.name))
    .map((c) => {
      const id = colourId(c.model, c.colour);
      const img = images[id] || {};
      if (!img.side) missing.push(id);
      const genders = c.genders === 'U' ? ['U'] : c.genders.split('');
      return {
        id,
        colour: label(c.colour),
        genders,
        // No true side-on packshot yet: show the 3/4 fallback until one arrives.
        side: stamp(img.side || img.fallback || null),
        sideIsFallback: !img.side && !!img.fallback,
        gallery: (img.gallery || []).map(stamp),
        // The last `worn` gallery photos show the shoe on a foot.
        worn: img.worn || 0,
        // New = a model or colour that first came with the SS27 shipment. The page only
        // lists it once the stock board shows pairs on hand.
        // Graspifier Total Black is flagged new for its women's sizes only; the colour itself is a restock.
        isNew: !!c.new && id !== 'graspifier_totalblack',
      };
    });
  // Owner's pick for the colour a card opens on (shown first when it is in stock).
  const lead = LEAD_COLOUR[slug(def.name)];
  if (lead) cw.sort((x, y) => (y.id === lead) - (x.id === lead));
  if (!cw.length) throw new Error(`no colourways for ${def.name}`);
  return {
    id: slug(def.name),
    name: def.name,
    cat: def.cat,
    cats: [def.cat, ...(def.also || [])],
    use: def.use,
    price: PRICE[def.name],
    isNew: cw.every((c) => c.isNew),
    copy,
    cw,
  };
});

// Every packing-list block must have landed on a colourway.
const known = new Set(lineup.flatMap((m) => m.cw.flatMap((c) => c.genders.map((g) => `${c.id}|${g}`))));
const stray = Object.keys(incoming).filter((k) => !known.has(k));
if (stray.length) throw new Error(`packing list rows without a colourway: ${stray.join(', ')}`);

await writeFile(new URL('src/data/lineup.json', root), JSON.stringify({ cats: CATS, models: lineup }, null, 1));
console.log(
  `lineup.json: ${lineup.length} models, ${lineup.reduce((a, m) => a + m.cw.length, 0)} colourways; ` +
    `incoming ${Object.keys(incoming).length} style/colour rows, ${incomingPairs} pairs`,
);
if (missing.length) console.log(`no side image yet: ${missing.join(', ')}`);
