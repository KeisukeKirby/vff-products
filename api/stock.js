// Live stock for the product page. Reads the stock board's feed, keeps only
// what a customer should see (sizes per channel, no quantities) and lets the
// CDN hold the answer for five minutes so the board is not hit on every visit.
// The board itself asks Zort and can take 5-10 seconds, hence the long timeout;
// visitors get the cached answer (or the built-in snapshot) meanwhile.
import { reduceStock, STOCK_FEED } from '../shared/stock-core.mjs';

export async function GET() {
  try {
    const res = await fetch(STOCK_FEED, { cache: 'no-store', signal: AbortSignal.timeout(25000) });
    if (!res.ok) throw new Error(`stock feed answered ${res.status}`);
    const body = reduceStock(await res.json());
    return Response.json(body, {
      headers: { 'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600' },
    });
  } catch (err) {
    // The page keeps showing its built-in snapshot when this fails.
    return Response.json({ error: String(err.message || err) }, { status: 502 });
  }
}
