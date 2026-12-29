// Turns the stock board's raw feed (bft-stock.vercel.app/api/zort) into what the
// product page needs: for every colourway and gender, the EU sizes on hand at
// each store and for online orders. Quantities are never passed on,
// only which sizes exist and which of them are down to the last pair.
//
// Used by api/stock.js (live, on every visit) and tools/build-stock.mjs (the
// snapshot the page falls back to), so both always agree.

export const STOCK_FEED = 'https://bft-stock.vercel.app/api/zort';

// Zort account + warehouse -> channel on the page.
// K Village and Central Ladprao are read from the EDV account, as on the stock
// board; the other stores from BFT. Online orders ship from the head office, so
// Office and the small Online warehouse are one channel.
const CHANNELS = [
  { account: 'EDV', warehouse: /^kvillage$/, channel: 'kv' },
  { account: 'BFT', warehouse: /^paradisepark$/, channel: 'pp' },
  { account: 'BFT', warehouse: /^centralcl$/, channel: 'cl' },
  { account: 'EDV', warehouse: /^coollabocenlp3f$/, channel: 'lp' },
  { account: 'BFT', warehouse: /^siamdiscovery$/, channel: 'sd' },
  { account: 'BFT', warehouse: /^(office|online)$/, channel: 'online' },
];

const norm = (s) => String(s || '').toLowerCase().replace(/[\s._\-/()]/g, '');
export const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

// "VFF0022(IV/GN,M41)" — some old SKUs lack the closing bracket.
const SKU = /^(VFF\d+)\(([^,]+),\s*([A-Z])(\d+)\)?$/;
// "VFF Breezandal(M41, Ivory/Green)"
const NAME = /^(.*)\((\w+),\s*(.+)\)\s*$/;
const NOT_SHOES = /sock|shirt/i;

// Spelling differences between Zort and the page's own model / colour names.
const MODEL_ALIAS = { vibx: 'vibx', vib: 'vibx', tiera: 'tieralite' };
const COLOUR_ALIAS = { 'triple/brown': 'triplebrown' };

export function colourId(model, colour) {
  const m = slug(model.replace(/^VFF\s+/i, ''));
  const c = COLOUR_ALIAS[String(colour).toLowerCase().trim()] || slug(colour);
  return `${MODEL_ALIAS[m] || m}_${c}`;
}

function channelOf(account, warehouse) {
  const w = norm(warehouse);
  const hit = CHANNELS.find((c) => c.account === String(account).toUpperCase() && c.warehouse.test(w));
  return hit ? hit.channel : null;
}

// Most SKUs carry a readable product name; a few old ones only have a Thai
// listing title. Model and colour are therefore read per model code / colour
// code from the names that do parse, and applied to every SKU with that code.
function dictionaries(names) {
  const model = {};
  const colour = {};
  const vote = (map, key, value) => {
    const votes = (map[key] = map[key] || {});
    votes[value] = (votes[value] || 0) + 1;
  };
  for (const [sku, name] of Object.entries(names || {})) {
    const s = SKU.exec(sku.trim());
    const n = NAME.exec(name || '');
    if (!s || !n || NOT_SHOES.test(name)) continue;
    vote(model, s[1], n[1].trim().replace(/^VFF\s+/i, ''));
    vote(colour, `${s[1]}|${s[2].replace(/\s/g, '')}`, n[3].trim());
  }
  const top = (votes) => Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
  return {
    model: Object.fromEntries(Object.entries(model).map(([k, v]) => [k, top(v)])),
    colour: Object.fromEntries(Object.entries(colour).map(([k, v]) => [k, top(v)])),
  };
}

/**
 * @returns {{ asOf: string, items: Record<string, { [channel: string]: number[], last?: Record<string, number[]> }> }}
 *   channels: kv, pp, cl, lp, sd (stores) and online
 *   keyed by `${colourId}|${gender}` (gender: M, W or U for unisex)
 */
export function reduceStock(feed) {
  if (!feed || !Array.isArray(feed.stores)) throw new Error('stock feed has no stores');
  const dict = dictionaries(feed.names);
  const qty = {}; // key -> channel -> size -> pairs

  for (const store of feed.stores) {
    for (const wh of store.warehouses || []) {
      const channel = channelOf(store.store, wh.name);
      if (!channel) continue;
      for (const [sku, q] of Object.entries(wh.stock || {})) {
        if (!(q > 0) || !sku.startsWith('VFF')) continue;
        if (NOT_SHOES.test(feed.names?.[sku] || '')) continue;
        const s = SKU.exec(sku.trim());
        if (!s || !dict.model[s[1]]) continue;
        const colour = dict.colour[`${s[1]}|${s[2].replace(/\s/g, '')}`] || s[2];
        const key = `${colourId(dict.model[s[1]], colour)}|${s[3]}`;
        const sizes = ((qty[key] = qty[key] || {})[channel] = qty[key][channel] || {});
        sizes[s[4]] = (sizes[s[4]] || 0) + q;
      }
    }
  }

  const items = {};
  for (const [key, channels] of Object.entries(qty)) {
    const entry = {};
    for (const [channel, sizes] of Object.entries(channels)) {
      const list = Object.keys(sizes).map(Number).sort((a, b) => a - b);
      entry[channel] = list;
      const last = list.filter((size) => sizes[size] === 1);
      if (last.length) (entry.last = entry.last || {})[channel] = last;
    }
    items[key] = entry;
  }
  return { asOf: feed.fetchedAt || new Date().toISOString(), items };
}
