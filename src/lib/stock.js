import { useEffect, useState } from 'react';
import SNAPSHOT from '../data/stock.json';

// Stock per colourway and gender: { kv: [EU sizes], online: [...], last: {...} }.
// The page starts from the snapshot built in with it, then swaps in the live
// answer from /api/stock (which reads the stock board) when that arrives.
let live = null;
let pending = null;

function fetchLive() {
  if (!pending) {
    pending = fetch('/api/stock')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j && j.items ? (live = j) : null))
      .catch(() => null);
  }
  return pending;
}

export function useStock() {
  const [stock, setStock] = useState(live || SNAPSHOT);
  useEffect(() => {
    let on = true;
    fetchLive().then((j) => on && j && setStock(j));
    return () => {
      on = false;
    };
  }, []);
  return stock;
}

const EMPTY = [];

/**
 * Where one colourway can be had in one gender.
 * Only sizes that are on hand right now are listed.
 * @returns {{ kv: number[], online: number[], sizes: number[], last: Set<number> }}
 */
export function availability(stock, cw, g) {
  const e = stock.items[`${cw.id}|${g}`] || {};
  const kv = e.kv || EMPTY;
  const online = e.online || EMPTY;
  const sizes = [...new Set([...kv, ...online])].sort((a, b) => a - b);
  // "Last pair" only when no channel has more than one.
  const lastKv = new Set(e.last?.kv || EMPTY);
  const lastOn = new Set(e.last?.online || EMPTY);
  const last = new Set(
    sizes.filter((s) => {
      const inKv = kv.includes(s);
      const inOn = online.includes(s);
      return (inKv || inOn) && !(inKv && inOn) && (inKv ? lastKv.has(s) : lastOn.has(s));
    }),
  );
  return { kv, online, sizes, last };
}

/** Channels one size is available through: 'kv' | 'online'. */
export function channelsOf(av, size) {
  return [av.kv.includes(size) && 'kv', av.online.includes(size) && 'online'].filter(Boolean);
}
