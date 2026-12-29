// Writes src/data/stock.json — the stock snapshot the page shows until (or if)
// the live feed answers. Run before every build: `npm run stock`.
//   node tools/build-stock.mjs            fetch the stock board now
//   node tools/build-stock.mjs --offline  reuse data/zort_snapshot.json
import { readFile, writeFile } from 'node:fs/promises';
import { reduceStock, STOCK_FEED } from '../shared/stock-core.mjs';

const root = new URL('../', import.meta.url);
const offline = process.argv.includes('--offline');

let feed;
if (offline) {
  feed = JSON.parse(await readFile(new URL('data/zort_snapshot.json', root), 'utf8'));
} else {
  const res = await fetch(STOCK_FEED, { cache: 'no-store' });
  if (!res.ok) throw new Error(`stock feed answered ${res.status}`);
  feed = await res.json();
  await writeFile(new URL('data/zort_snapshot.json', root), JSON.stringify(feed));
}

const stock = reduceStock(feed);
await writeFile(new URL('src/data/stock.json', root), JSON.stringify(stock, null, 1));
const keys = Object.keys(stock.items);
console.log(`stock.json: ${keys.length} colour/gender rows, as of ${stock.asOf}`);
