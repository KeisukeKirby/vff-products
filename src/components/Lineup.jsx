import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import DATA from '../data/lineup.json';
import { useLang } from '../lib/i18n';
import { HEADER_OFFSET } from '../lib/nav';
import { NOT_SURE, fmt } from '../lib/order';
import { useOrder } from '../lib/orderStore';
import { CH, STORE_CH, availability, channelsOf, inStore, useStock } from '../lib/stock';
import Modal from './Modal';
import './Lineup.css';

// Same shape as the VIVOBAREFOOT lineup: cards per model, a colour swatch row
// per gender, a detail dialog. What is new here is that the card itself takes
// the order: sizes are tappable and "Order on LINE" opens the order sheet.

const CATS = ['running', 'outdoor', 'training', 'lifestyle'];
// A model can sit in more than one category (V-Soul: Training and Lifestyle).
const inCat = (m, cat) => (m.cats || [m.cat]).includes(cat);
// The model a category opens with, where the owner chose one.
const LEAD = { lifestyle: 'vsoul' };
const byLead = (cat) => (a, b) => (b.m.id === LEAD[cat]) - (a.m.id === LEAD[cat]) || hasWorn(b.items) - hasWorn(a.items);
const GENDER_ROWS = ['M', 'W', 'U'];

const gLabel = (t, g) => (g === 'M' ? t.men : g === 'W' ? t.women : t.unisex);
const gMatch = (g, filter) => filter === 'all' || g === filter || g === 'U';

const STORE_ICON = (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M3.5 9.2 5 4.5h14l1.5 4.7a2.6 2.6 0 0 1-4.9 1.1 2.7 2.7 0 0 1-5.1 0 2.7 2.7 0 0 1-5.1 0 2.6 2.6 0 0 1-1.9-1.1z" />
    <path d="M5 12v7.5h14V12M9.5 19.5v-4.5h5v4.5" />
  </svg>
);
// Phones have no hover, so the "See the details" veil shows by itself: briefly
// when a photo scrolls into view, and again whenever the page has been still
// for a few seconds.
function usePeek(listRef, deps) {
  useEffect(() => {
    const root = listRef.current;
    if (!root || !window.matchMedia('(hover: none)').matches || !('IntersectionObserver' in window)) return undefined;
    const visible = new Set();
    const timers = new Map();
    const peek = (el) => {
      el.classList.add('is-peek');
      clearTimeout(timers.get(el));
      timers.set(el, setTimeout(() => el.classList.remove('is-peek'), 1300));
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            if (!visible.has(e.target)) peek(e.target);
            visible.add(e.target);
          } else visible.delete(e.target);
        }
      },
      { threshold: 0.75 },
    );
    root.querySelectorAll('.lu-photo').forEach((el) => io.observe(el));
    let idle;
    const arm = () => {
      clearTimeout(idle);
      idle = setTimeout(() => {
        if (!document.querySelector('dialog[open]')) visible.forEach(peek);
        arm();
      }, 5000);
    };
    arm();
    window.addEventListener('scroll', arm, { passive: true });
    return () => {
      io.disconnect();
      clearTimeout(idle);
      timers.forEach(clearTimeout);
      window.removeEventListener('scroll', arm);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export const ICON = {
  ...Object.fromEntries(STORE_CH.map((c) => [c, STORE_ICON])),
  online: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 3 20 7.2v9.6L12 21l-8-4.2V7.2z" />
      <path d="M4 7.2 12 11.5l8-4.3M12 11.5V21M8 5.1l8 4.3" />
    </svg>
  ),
};

/** Icons for the channels a colour (or one size of it) is available through. */
export function Channels({ list, t, compact = false }) {
  if (!list.length) return null;
  return (
    <ul className={`vf-ch${compact ? ' vf-ch--compact' : ''}`}>
      {list.map((c) => (
        <li key={c} className={`vf-ch__i vf-ch__i--${c}`}>
          {ICON[c]}
          <span>{t.ch[c]}</span>
        </li>
      ))}
    </ul>
  );
}

function Img({ src, alt = '', t, eager = false }) {
  return src ? (
    <img src={`/${src}`} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
  ) : (
    <span className="lu-ph">{t.noImg}</span>
  );
}

const hasWorn = (items) => (items.some((it) => it.cw.worn > 0) ? 1 : 0);

function SwatchRows({ rows, cur, onSelect, t }) {
  return (
    <div className="lu-rows">
      {rows.map((r) => (
        <div key={r.g} className="lu-row">
          <span className="lu-row__label">{gLabel(t, r.g)}</span>
          <div className="lu-swatches" role="group" aria-label={`${gLabel(t, r.g)} ${t.colours}`}>
            {r.items.map((it) => (
              <button
                key={it.cw.id}
                className="lu-sw"
                aria-pressed={it.cw.id === cur.cw.id && it.g === cur.g}
                title={`${it.cw.colour} · ${gLabel(t, it.g)}`}
                onClick={() => onSelect(it)}
              >
                <Img src={it.cw.side} alt={`${it.cw.colour} ${gLabel(t, it.g)}`} t={t} />
                {it.cw.isNew && <i className="lu-sw__new" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The chip after the largest size, for customers who want help choosing. */
function NotSure({ size, onSize, t }) {
  return (
    <button className="vf-chip vf-chip--ns" aria-pressed={size === NOT_SURE} onClick={() => onSize(size === NOT_SURE ? null : NOT_SURE)}>
      {t.notSure}
    </button>
  );
}

function Sizes({ item, size, onSize, t, nudge }) {
  const av = item.av;
  // Pointing at a size previews where it is; a tap (the chosen size) keeps it shown.
  const [hover, setHover] = useState(null);
  const shown = hover ?? size;
  return (
    <div className={`vf-sizes${nudge ? ' is-nudge' : ''}`}>
      <p className="vf-sizes__label">
        {t.size}
        {nudge && !size && <b> — {t.pickSize}</b>}
      </p>
      <div className="vf-chips" role="group" aria-label={t.size} onMouseLeave={() => setHover(null)}>
        {av.sizes.map((s) => (
          <button
            key={s}
            className="vf-chip"
            aria-pressed={size === s}
            onMouseEnter={() => setHover(s)}
            onFocus={() => setHover(s)}
            onBlur={() => setHover(null)}
            onClick={() => onSize(size === s ? null : s)}
          >
            {s}
          </button>
        ))}
        <NotSure size={size} onSize={onSize} t={t} />
      </div>
      <div className="vf-sizes__where" aria-live="polite">
        {shown === NOT_SURE ? (
          <span className="vf-sizes__hint">{t.notSureHint}</span>
        ) : shown && av.sizes.includes(shown) ? (
          <>
            <span className="vf-sizes__eu">EU {shown}</span>
            <Channels list={channelsOf(av, shown)} t={t} compact />
            {av.last.has(shown) && <span className="vf-last">{t.lastPair}</span>}
          </>
        ) : (
          <span className="vf-sizes__hint">{t.sizeHint}</span>
        )}
      </div>
    </div>
  );
}

function OrderButton({ m, item, size, onMissing, afterAdd, wide = false, t }) {
  const { add, has, setOpen } = useOrder();
  const line = size && {
    id: item.cw.id,
    model: m.name,
    colour: item.cw.colour,
    g: item.g,
    size,
    price: m.price,
    img: item.cw.side,
    channels: channelsOf(item.av, size),
  };
  const added = line && has(line);
  return (
    <button
      type="button"
      className={`vf-order${wide ? ' vf-order--wide' : ''}${added ? ' is-added' : ''}`}
      onClick={() => {
        if (!size) {
          onMissing();
          return;
        }
        if (!added) {
          add(line);
          track('order_add', { model: m.name, colour: item.cw.colour, size: String(size) });
        }
        afterAdd?.();
        setOpen(true);
      }}
    >
      <LineGlyph />
      {t.order}
    </button>
  );
}

// The LINE mark: a speech bubble with the word LINE cut out of it, so it reads
// as LINE on a green button (white bubble) and on a white one (green bubble).
export const LineGlyph = () => (
  <svg className="vf-line" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      fillRule="evenodd"
      d="M12 2.6C6.2 2.6 1.5 6.4 1.5 11.1c0 4.2 3.7 7.7 8.8 8.4.35.07.8.23.92.52.1.26.07.68.03.95l-.15.9c-.04.26-.2 1.03.9.56 1.12-.47 6.02-3.54 8.2-6.07 1.52-1.66 2.3-3.36 2.3-5.26 0-4.7-4.7-8.5-10.5-8.5zM5.3 8.5h1.25v3.75H8.5v1.2H5.3zM9.4 8.5h1.25v4.95H9.4zM11.75 8.5h1.2l1.75 2.75V8.5h1.25v4.95h-1.2L13 10.7v2.75h-1.25zM16.95 8.5h2.85v1.15h-1.6v.75h1.5v1.1h-1.5v.8h1.6v1.15h-2.85z"
    />
  </svg>
);

function Card({ m, rows, item, size, onSelect, onSize, onOpen, t, lang }) {
  const [nudge, setNudge] = useState(false);
  const copy = m.copy[lang];
  return (
    <article className="lu-card" data-m={m.id}>
      <button className="lu-photo" onClick={onOpen} aria-label={`${m.name} — ${t.details}`}>
        <Img src={item.cw.side} alt={`${m.name} ${item.cw.colour}`} t={t} />
        {item.cw.isNew && <span className="vf-badge">{t.badgeNew}</span>}
        <span className="vf-peek" aria-hidden="true">
          {t.seeDetails}
        </span>
      </button>
      <div className="lu-body">
        <div className="vf-head">
          <h3 className="lu-name">{m.name}</h3>
          <span className="vf-use">{t.use[m.use]}</span>
        </div>
        <p className="lu-tag">{copy.tagline}</p>
        <SwatchRows rows={rows} cur={item} onSelect={onSelect} t={t} />
        <div className="lu-cwname">
          <b>{item.cw.colour}</b>
          <span className="lu-gpill">{gLabel(t, item.g)}</span>
        </div>
        <div className="lu-price">
          <span className="lu-now">฿{fmt(m.price)}</span>
          <span className="vf-vat">{t.vat}</span>
          <button type="button" className="vf-seedetails" onClick={onOpen}>
            {t.seeDetails}
          </button>
        </div>
        <Sizes
          item={item}
          size={size}
          t={t}
          nudge={nudge}
          onSize={(s) => {
            setNudge(false);
            onSize(s);
            if (s) track('size_select', { model: m.name, size: String(s) });
          }}
        />
        <div className="lu-actions">
          <OrderButton m={m} item={item} size={size} t={t} onMissing={onOpen} />
          <button className="lu-more" onClick={onOpen}>
            {t.details}
          </button>
        </div>
      </div>
    </article>
  );
}

/** [38, 39, 40, 42] -> "38–40, 42" */
function ranges(sizes) {
  const runs = [];
  for (const s of sizes) {
    const last = runs[runs.length - 1];
    if (last && s === last[1] + 1) last[1] = s;
    else runs.push([s, s]);
  }
  return runs.map(([a, b]) => (a === b ? `${a}` : b === a + 1 ? `${a}, ${b}` : `${a}–${b}`)).join(', ');
}

/**
 * Detail view: pick a size from one row of chips, then read where it is.
 * Below, one line per place with the sizes it has; once a size is chosen the
 * places that have it get a tick and the others fade back.
 */
function SizeTable({ av, size, onSize, t }) {
  const places = CH.filter((c) => av[c].length);
  return (
    <div className="vf-where">
      <div className="vf-chips" role="group" aria-label={t.size}>
        {av.sizes.map((s) => (
          <button key={s} className="vf-chip" aria-pressed={size === s} onClick={() => onSize(size === s ? null : s)}>
            {s}
          </button>
        ))}
        <NotSure size={size} onSize={onSize} t={t} />
      </div>
      {size === NOT_SURE && <span className="vf-sizes__hint">{t.notSureHint}</span>}
      {size && av.last.has(size) && <span className="vf-last">{t.lastPair}</span>}
      <ul className="vf-where__list">
        {places.map((c) => {
          const picked = size && size !== NOT_SURE;
          const has = picked ? av[c].includes(size) : true;
          return (
            <li key={c} className={has ? undefined : 'is-off'}>
              <span className={`vf-ch__i vf-ch__i--${c}`}>
                {ICON[c]}
                <span>{t.ch[c]}</span>
              </span>
              <span className="vf-where__sizes">{ranges(av[c])}</span>
              {picked && <span className="vf-where__mark">{has ? '✓' : '–'}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Detail({ m, rows, item, size, onSelect, onSize, onClose, onChart, t, lang }) {
  const ref = useRef(null);
  const [img, setImg] = useState(0);
  const [nudge, setNudge] = useState(false);
  const [zoom, setZoom] = useState(false);
  const copy = m.copy[lang];
  const cw = item.cw;
  const imgs = [cw.side, ...cw.gallery].filter(Boolean);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  useEffect(() => setImg(0), [cw.id]);

  const close = () => {
    if (ref.current?.open) ref.current.close();
    onClose();
  };
  const specs = [
    [t.specWeight, copy.specs.weight],
    [t.specSole, copy.specs.sole],
    [t.specUpper, copy.specs.upper],
  ].filter((s) => s[1]);

  return (
    <dialog
      ref={ref}
      className="lu-dialog"
      aria-label={m.name}
      onClose={onClose}
      onCancel={(e) => {
        // Escape closes the enlarged photo first, then the dialog.
        if (zoom) {
          e.preventDefault();
          setZoom(false);
        } else onClose();
      }}
      onClick={(e) => e.target === ref.current && close()}
    >
      <button type="button" className="vf-x" onClick={close} aria-label={t.close}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
      <div className="lu-dlg">
        <div className="lu-gal">
          <button
            type="button"
            className="lu-main"
            aria-label={t.zoom}
            onClick={() => {
              if (!imgs.length) return;
              setZoom(true);
              track('photo_zoom', { model: m.name });
            }}
          >
            <Img src={imgs[img]} alt={`${m.name} ${cw.colour}`} t={t} eager />
            {imgs.length > 0 && (
              <span className="vf-zoomhint" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="m15.5 15.5 5 5M10.5 7.8v5.4M7.8 10.5h5.4" />
                </svg>
              </span>
            )}
          </button>
          {imgs.length > 1 && (
            <div className="lu-thumbs">
              {imgs.map((s, i) => (
                <button key={s} aria-pressed={i === img} aria-label={String(i + 1)} onClick={() => setImg(i)}>
                  <img src={`/${s}`} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
          <SwatchRows rows={rows} cur={item} onSelect={onSelect} t={t} />
          <div className="lu-cwname lu-cwname--dark">
            <b>{cw.colour}</b>
            <span className="lu-gpill">{gLabel(t, item.g)}</span>
          </div>
        </div>

        <div className="lu-info">
          <div>
            <div className="lu-eyebrow">
              {t.cat[m.cat]} · {t.use[m.use]}
            </div>
            <h3>{m.name}</h3>
          </div>
          <div className="lu-price">
            <span className="lu-now">฿{fmt(m.price)}</span>
            <span className="vf-vat">{t.vat}</span>
            {cw.isNew && <span className="vf-badge vf-badge--inline">{t.badgeNew}</span>}
          </div>

          <div className={`vf-buy${nudge ? ' is-nudge' : ''}`}>
            <div className="vf-buy__head">
              <p className="lu-sec">
                {t.sizesByChannel}
                {nudge && !size && <b> — {t.pickSize}</b>}
              </p>
              <button type="button" className="vf-guide" onClick={onChart}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 8h18v8H3zM7 8v3M11 8v4M15 8v3M19 8v4" />
                </svg>
                {t.sizeGuide}
              </button>
            </div>
            <SizeTable
              av={item.av}
              size={size}
              t={t}
              onSize={(s) => {
                setNudge(false);
                onSize(s);
              }}
            />
            <OrderButton m={m} item={item} size={size} t={t} wide onMissing={() => setNudge(true)} afterAdd={close} />
          </div>

          {copy.tagline && (
            <p className="lu-lead">
              <b>{copy.tagline}</b>
            </p>
          )}
          {copy.intro && <p className="lu-lead">{copy.intro}</p>}
          {specs.length > 0 && (
            <div>
              <p className="lu-sec">{t.spec}</p>
              <dl className="vf-specs">
                {specs.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {copy.feats.length > 0 && (
            <div>
              <p className="lu-sec">{t.feats}</p>
              <ul className="lu-feats">
                {copy.feats.map((f, i) => (
                  <li key={i}>
                    {f.t && <b>{f.t}</b>}
                    {f.d}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {zoom && imgs[img] && (
        <div className="vf-zoom" role="dialog" aria-modal="true" aria-label={t.zoom} onClick={() => setZoom(false)}>
          <img src={`/${imgs[img]}`} alt={`${m.name} ${cw.colour}`} />
          <button type="button" className="vf-zoom__close" aria-label={t.close}>
            ×
          </button>
          {imgs.length > 1 && (
            <>
              <button
                type="button"
                className="vf-zoom__nav vf-zoom__nav--prev"
                aria-label={t.prev}
                onClick={(e) => {
                  e.stopPropagation();
                  setImg((img - 1 + imgs.length) % imgs.length);
                }}
              >
                ‹
              </button>
              <button
                type="button"
                className="vf-zoom__nav vf-zoom__nav--next"
                aria-label={t.next}
                onClick={(e) => {
                  e.stopPropagation();
                  setImg((img + 1) % imgs.length);
                }}
              >
                ›
              </button>
              <span className="vf-zoom__count">
                {img + 1} / {imgs.length}
              </span>
            </>
          )}
        </div>
      )}
    </dialog>
  );
}

export default function Lineup() {
  const { t, lang } = useLang();
  const stock = useStock();
  const [g, setG] = useState('all');
  const [ch, setCh] = useState('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState({}); // model id -> { id: colourway, g }
  const [size, setSize] = useState({}); // model id -> EU size
  const [openId, setOpenId] = useState(null);
  const [chart, setChart] = useState(false);
  const [backTo, setBackTo] = useState(null);
  const [stuck, setStuck] = useState(false); // the filter bar has reached the header
  const [here, setHere] = useState(null); // type whose models are on screen
  const [more, setMore] = useState(false); // phone: stock filter and search, behind the Filter button
  const closeChart = () => {
    setChart(false);
    if (backTo) setOpenId(backTo);
    setBackTo(null);
  };
  const listRef = useRef(null);
  const place = useRef(null); // what to keep in place across a Men's / Women's change

  // Header plus whatever is pinned under it: on computers the type tiles and
  // the filter bar, on phones the filter bar and the row of types below it.
  const pinned = () => {
    const header = document.querySelector('.header');
    const wrap = document.querySelector('.vf-stick');
    const bar = document.querySelector('.lu-bar');
    const h = header ? header.offsetHeight : HEADER_OFFSET;
    if (wrap && getComputedStyle(wrap).position === 'sticky') return h + wrap.offsetHeight;
    return h + (bar ? bar.offsetHeight : 0) + 46;
  };

  // Which type is on screen, and whether the bar is pinned yet.
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const header = document.querySelector('.header');
      const h = header ? header.offsetHeight : HEADER_OFFSET;
      const bar = document.querySelector('.lu-bar');
      setStuck(!!bar && Math.floor(bar.getBoundingClientRect().top) <= h);
      const line = pinned() + 60;
      let cur = null;
      for (const c of CATS) {
        const el = document.getElementById(`lineup-${c}`);
        if (el && el.getBoundingClientRect().top <= line) cur = c;
      }
      const list = listRef.current;
      setHere(list && list.getBoundingClientRect().bottom > line ? cur : null);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      cancelAnimationFrame(raf);
    };
  }, []);

  // The filter bar sticks right under the header, whatever height the header has.
  useEffect(() => {
    const header = document.querySelector('.header');
    if (!header) return undefined;
    const set = () => document.documentElement.style.setProperty('--vf-hdr', `${Math.round(header.getBoundingClientRect().height)}px`);
    set();
    window.addEventListener('resize', set);
    return () => window.removeEventListener('resize', set);
  }, []);

  // Every colourway with something to sell, per gender, with its stock attached.
  const models = useMemo(
    () =>
      DATA.models
        .map((m) => ({
          m,
          items: m.cw.flatMap((cw) =>
            cw.genders.map((gg) => ({ cw, g: gg, av: availability(stock, cw, gg) })).filter((it) => it.av.sizes.length),
          ),
        }))
        .filter((x) => x.items.length),
    [stock],
  );

  const stats = useMemo(() => {
    const prices = models.map((x) => x.m.price);
    return {
      m: models.length,
      c: new Set(models.flatMap((x) => x.items.map((it) => it.cw.id))).size,
      lo: Math.min(...prices),
      hi: Math.max(...prices),
    };
  }, [models]);

  const groups = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const keep = (m, it) => {
      if (!gMatch(it.g, g)) return false;
      if (ch === 'kv' && !inStore(it.av)) return false;
      if (ch === 'online' && !it.av.online.length) return false;
      if (ch === 'new' && !it.cw.isNew) return false;
      if (!words.length) return true;
      const hay = `${m.name} ${it.cw.colour} ${t.use[m.use]} ${t.cat[m.cat]} ${gLabel(t, it.g)}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    };
    return CATS.map((cat) => ({
      cat,
      list: models
        .filter((x) => inCat(x.m, cat))
        .map((x) => ({ m: x.m, items: x.items.filter((it) => keep(x.m, it)) }))
        .filter((x) => x.items.length)
        // The category's lead model, then models that have photos of the shoe being worn.
        .sort(byLead(cat)),
    })).filter((x) => x.list.length);
  }, [models, g, ch, q, t]);

  usePeek(listRef, [groups]);

  const rowsOf = (items) =>
    GENDER_ROWS.map((gg) => ({ g: gg, items: items.filter((it) => it.g === gg) })).filter((r) => r.items.length);
  const pickItem = (m, items) => {
    const s = sel[m.id];
    return (s && items.find((it) => it.cw.id === s.id && it.g === s.g)) || (s && items.find((it) => it.cw.id === s.id)) || items[0];
  };
  const sizeOf = (m, item) => (size[m.id] === NOT_SURE || item.av.sizes.includes(size[m.id]) ? size[m.id] : null);
  const select = (m, it) => setSel((s) => ({ ...s, [m.id]: { id: it.cw.id, g: it.g } }));
  const chooseSize = (m, s) => setSize((x) => ({ ...x, [m.id]: s }));

  // Filtering while scrolled down leaves the viewport on similar-looking cards,
  // so bring the top of the filtered list up under the sticky filter bar.
  const refocus = () =>
    requestAnimationFrame(() => {
      const list = listRef.current;
      const bar = document.querySelector('.lu-bar');
      if (!list || !bar) return;
      const barBottom = pinned();
      const top = list.getBoundingClientRect().top;
      if (top < barBottom) window.scrollTo({ top: top + window.scrollY - barBottom - 8, behavior: 'smooth' });
    });

  // Men's / Women's changes the list in place: the model being looked at stays
  // where it is on screen. If that model has no pairs for the choice, its
  // category does; if the category is gone too, the list starts under the bar.
  const keepPlace = (v) => {
    const line = pinned();
    const list = listRef.current;
    if (!list || list.getBoundingClientRect().top >= line) {
      setG(v);
      return;
    }
    // The model being looked at: the first card that reaches a good way below the pinned bar.
    const mark = line + (window.innerHeight - line) * 0.35;
    const cards = [...list.querySelectorAll('.lu-card')];
    const at = cards.findIndex((c) => c.getBoundingClientRect().bottom > mark);
    const top = at < 0 ? null : cards[at].getBoundingClientRect().top;
    // It, then the models after it, in case it has no pairs for the new choice.
    const next = at < 0 ? [] : cards.slice(at).map((c) => [c.closest('.lu-cat').id, c.dataset.m]);
    place.current = { next, top, line };
    setG(v);
  };
  // Runs with the new list in the page and before it is painted, so nothing is seen to move.
  useLayoutEffect(() => {
    const p = place.current;
    place.current = null;
    const list = listRef.current;
    if (!p || !list) return;
    for (const [cat, m] of p.next) {
      const el = document.querySelector(`#${cat} .lu-card[data-m="${m}"]`);
      if (el) {
        window.scrollBy({ top: el.getBoundingClientRect().top - p.top, behavior: 'instant' });
        return;
      }
    }
    window.scrollBy({ top: list.getBoundingClientRect().top - p.line - 12, behavior: 'instant' });
  }, [g]);

  // The categories at the top of the page follow Men's / Women's: their photo,
  // their count and whether they are there at all. Stock filter and search do not change them.
  const index = useMemo(
    () =>
      CATS.map((cat) => ({
        cat,
        list: models
          .filter((x) => inCat(x.m, cat))
          .map((x) => ({ m: x.m, items: x.items.filter((it) => gMatch(it.g, g)) }))
          .filter((x) => x.items.length)
          .sort(byLead(cat)),
      })).filter((x) => x.list.length),
    [models, g],
  );
  // Jumping to a category keeps Men's / Women's and clears the rest, so the target is on the page.
  const jump = (id) => {
    setCh('all');
    setQ('');
    track('index_jump', { to: id });
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (!el) return;
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - pinned() - 12, behavior: 'smooth' });
      }),
    );
  };

  const nM = groups.reduce((a, x) => a + x.list.length, 0);
  const nC = groups.reduce((a, x) => a + x.list.reduce((b, i) => b + new Set(i.items.map((it) => it.cw.id)).size, 0), 0);
  const open = openId && models.find((x) => x.m.id === openId);
  const updated = new Date(stock.asOf).toLocaleString(lang === 'th' ? 'th-TH' : 'en-GB', {
    timeZone: 'Asia/Bangkok',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const GENDERS = [
    ['all', t.all],
    ['M', t.men],
    ['W', t.women],
  ];
  const CHANNELS = [
    ['all', t.fAll, null],
    ['kv', t.fStore, ICON.kv],
    ['online', t.fOnline, ICON.online],
    // "New" only appears once a new-season colour is actually in stock.
    ...(models.some((x) => x.items.some((it) => it.cw.isNew)) ? [['new', t.fNew, null]] : []),
  ];

  return (
    <section className="section lu" id="lineup">
      <div className="container">
        <nav className="vf-idx" aria-label={t.idxTitle}>
          <div className="vf-idx__top">
            <h2 className="h-section">{t.idxTitle}</h2>
            <p>
              {stats.m} {t.stModels} · {stats.c} {t.stColours} · ฿{fmt(stats.lo)}–{fmt(stats.hi)}
            </p>
          </div>
        </nav>
        <div className="vf-stick">
          <div className="vf-idx__cats">
            {index.map(({ cat, list }) => (
              <button key={cat} type="button" className="vf-idx__cat" aria-current={here === cat ? 'true' : undefined} onClick={() => jump(`lineup-${cat}`)}>
                <span className="vf-idx__catimg">
                  <Img src={list[0].items[0].cw.side} t={t} eager />
                </span>
                <b>{t.cat[cat]}</b>
                <small>{t.catNote[cat]}</small>
                <i>{t.idxModels(list.length)}</i>
              </button>
            ))}
          </div>

        <div className={`lu-bar${stuck ? ' is-stuck' : ''}${more ? ' is-more' : ''}`} role="toolbar">
          <div className="lu-seg lu-seg--g">
            {GENDERS.map(([v, label]) => (
              <button
                key={v}
                aria-pressed={g === v}
                onClick={() => keepPlace(v)}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="vf-fbtn" aria-expanded={more} onClick={() => setMore((v) => !v)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h16M7 12h10M10 17h4" />
            </svg>
            {t.filters}
            {(ch !== 'all' || q) && <i aria-hidden="true" />}
          </button>
          <div className="lu-seg lu-seg--ch">
            {CHANNELS.map(([v, label, icon]) => (
              <button
                key={v}
                aria-pressed={ch === v}
                onClick={() => {
                  setCh(v);
                  refocus();
                }}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>
          <label className="lu-search">
            <input type="search" value={q} placeholder={t.search} aria-label={t.search} onChange={(e) => setQ(e.target.value)} />
          </label>
          <span className="lu-count">{t.count(nM, nC)}</span>
          <div className="vf-types">
            {index.map(({ cat }) => (
              <button key={cat} type="button" aria-pressed={here === cat} onClick={() => jump(`lineup-${cat}`)}>
                {t.cat[cat]}
              </button>
            ))}
          </div>
        </div>
        </div>

        <ul className="vf-legend" aria-label={t.availability}>
          <li className="vf-ch__i vf-ch__i--kv">
            {ICON.kv}
            <span>{t.legStore}</span>
          </li>
          <li className="vf-ch__i vf-ch__i--online">
            {ICON.online}
            <span>{t.ch.online}</span>
          </li>
        </ul>

        <div ref={listRef}>
          {groups.length ? (
            groups.map(({ cat, list }) => (
              <div className="lu-cat" key={cat} id={`lineup-${cat}`}>
                <h3 className="lu-cath">
                  <b>{t.cat[cat]}</b>
                  <small>{t.catNote[cat]}</small>
                  <i>{t.idxModels(list.length)}</i>
                </h3>
                <div className="lu-grid">
                  {list.map(({ m, items }) => {
                    const item = pickItem(m, items);
                    return (
                      <Card
                        key={m.id}
                        m={m}
                        rows={rowsOf(items)}
                        item={item}
                        size={sizeOf(m, item)}
                        // A colour only changes the card; the details open from the photo or the buttons.
                        onSelect={(it) => select(m, it)}
                        onSize={(s) => chooseSize(m, s)}
                        onOpen={() => {
                          setOpenId(m.id);
                          track('detail_open', { model: m.name });
                        }}
                        t={t}
                        lang={lang}
                      />
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <p className="lu-empty">{t.empty}</p>
          )}
        </div>

        <p className="lu-foot">
          {t.foot}
          <span className="vf-legend__time">
            {t.stUpdated}: {updated}
          </span>
        </p>
      </div>

      {open &&
        (() => {
          const item = pickItem(open.m, open.items);
          return (
            <Detail
              m={open.m}
              rows={rowsOf(open.items)}
              item={item}
              size={sizeOf(open.m, item)}
              onSelect={(it) => select(open.m, it)}
              onSize={(s) => chooseSize(open.m, s)}
              onClose={() => setOpenId(null)}
              onChart={() => {
                // The chart cannot sit above the details dialog, so the details
                // step aside and come back when the chart is closed.
                setBackTo(open.m.id);
                setOpenId(null);
                setChart(true);
              }}
              t={t}
              lang={lang}
            />
          );
        })()}

      <Modal open={chart} onClose={closeChart} label={t.sizeGuide} wide image>
        <img className="modal__image" src="/img/size-chart.jpg" alt={t.sizeGuide} />
      </Modal>
    </section>
  );
}
