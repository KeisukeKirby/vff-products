import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

// The order being put together (one line per pair: colourway + gender + size).
// Kept in sessionStorage so it survives a reload in the same tab but every new
// visit starts empty. Storage can be unavailable, so every access is guarded.
const KEY = 'vff-order-v1';
const Ctx = createContext(null);

function load() {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export const lineKey = (it) => `${it.id}|${it.g}|${it.size}`;

export function OrderProvider({ children }) {
  const [items, setItems] = useState(load);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable: the order just won't persist */
    }
  }, [items]);

  useEffect(() => {
    if (!items.length) setOpen(false);
  }, [items.length]);

  const has = useCallback((it) => items.some((i) => lineKey(i) === lineKey(it)), [items]);
  const add = useCallback(
    (it) => setItems((xs) => (xs.some((i) => lineKey(i) === lineKey(it)) ? xs : [...xs, it])),
    [],
  );
  const remove = useCallback((key) => setItems((xs) => xs.filter((i) => lineKey(i) !== key)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, has, add, remove, clear, open, setOpen }),
    [items, has, add, remove, clear, open],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useOrder = () => useContext(Ctx);
