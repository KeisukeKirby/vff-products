import { useEffect, useState } from 'react';
import SNAPSHOT from '../data/stock.json';

// Stock per colourway and gender: { kv: [EU sizes], pp: [...], ..., online: [...], last: {...} }.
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

/** Stores first, in the order the page lists them, then online orders. */
export const STORE_CH = ['kv', 'pp', 'cl', 'lp', 'sd'];
export const CH = [...STORE_CH, 'online'];

/**
 * Where one colourway can be had in one gender.
 * Only sizes that are on hand right now are listed.
 * @returns {{ sizes: number[], last: Set<number> } & Record<string, number[]>} one size list per channel
 */
export function availability(stock, cw, g) {
  const e = stock.items[`${cw.id}|${g}`] || {};
  const av = {};
  for (const c of CH) av[c] = e[c] || EMPTY;
  av.sizes = [...new Set(CH.flatMap((c) => av[c]))].sort((a, b) => a - b);
  // "Last pair" only when a single channel has the size, and has one pair of it.
  av.last = new Set(
    av.sizes.filter((s) => {
      const where = CH.filter((c) => av[c].includes(s));
      return where.length === 1 && (e.last?.[where[0]] || EMPTY).includes(s);
    }),
  );
  return av;
}

/** Channels one size is available through. */
export function channelsOf(av, size) {
  // 'ns' (not sure of the size): every place that has the colour at all
  if (size === 'ns') return CH.filter((c) => av[c].length);
  return CH.filter((c) => av[c].includes(size));
}

export const inStore = (av) => STORE_CH.some((c) => av[c].length > 0);
