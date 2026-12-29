import { useEffect, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import Modal from './Modal';
import { CONTACT } from '../data/stores';
import { useLang } from '../lib/i18n';
import { NOT_SURE, ON_PHONE, askMessage, fmt, lineCopy, lineMessageUrl, lineUrl, orderMessage } from '../lib/order';
import QrCode from './QrCode';
import { lineKey, useOrder } from '../lib/orderStore';
import { ICON, LineGlyph } from './Lineup';

// The three things that happen after the message is sent, drawn rather than written out.
const NEXT_ICON = [
  <svg key="a" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M8 10h32a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H22l-9 7v-7H8a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z" />
    <path d="m16 22 6 6 11-11" />
  </svg>,
  <svg key="b" viewBox="0 0 48 48" aria-hidden="true">
    <rect x="5" y="11" width="38" height="26" rx="3" />
    <path d="M5 19h38M11 29h9M30 29h7" />
  </svg>,
  <svg key="c" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M4 13h24v20H4zM28 20h9l7 7v6H28z" />
    <circle cx="13" cy="35" r="4" />
    <circle cx="35" cy="35" r="4" />
  </svg>,
];

const gLabel = (t, g) => (g === 'M' ? t.men : g === 'W' ? t.women : t.unisex);

/** The order sheet: review the pairs, choose delivery or pickup, open LINE. */
export function OrderSheet() {
  const { t, lang } = useLang();
  const { items, remove, clear, open, setOpen } = useOrder();
  const [receive, setReceive] = useState('undecided');
  const [copied, setCopied] = useState(false);
  const [help, setHelp] = useState(false);
  const helpRef = useRef(null);
  // Opening the by-hand steps brings all three into view.
  useEffect(() => {
    if (help) helpRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [help]);
  const close = () => setOpen(false);
  // LINE only fills in the message; the customer still has to tap send there.
  // When they come back to this page after opening LINE, ask whether it went out.
  const [sent, setSent] = useState('idle'); // idle | ask | thanks
  const wentToLine = useRef(false);
  useEffect(() => {
    const back = () => {
      if (document.visibilityState === 'visible' && wentToLine.current) {
        wentToLine.current = false;
        setSent('ask');
      }
    };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, []);

  useEffect(() => {
    if (open) track('order_sheet_open', { pairs: items.length });
    // Only the opening matters, not every change to the list while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Pickup only makes sense when every pair is (or will be) at the store.
  const total = items.reduce((a, it) => a + it.price, 0);
  const text = orderMessage(items, { receive, lang });
  const toLine = (again) => {
    wentToLine.current = true;
    lineCopy(text, lang);
    track(again ? 'line_send_again' : 'line_send', { pairs: items.length, total, receive });
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      track('order_copy', { pairs: items.length });
    } catch {
      /* clipboard blocked: the customer can still use the LINE button */
    }
  };

  return (
    <Modal open={open && items.length > 0} onClose={close} label={t.oTitle}>
      <div className="iq vf-sheet">
        <p className="iq-eyebrow">{t.oEyebrow}</p>
        <h3 className="iq-title">{t.oTitle}</h3>

        <ul className="iq-list">
          {items.map((it) => (
            <li key={lineKey(it)} className="iq-item">
              <div className="iq-item__head">
                {it.img ? <img src={`/${it.img}`} alt="" /> : <span className="iq-noimg" />}
                <div>
                  <b>{it.model}</b>
                  <span>
                    {it.colour} · {gLabel(t, it.g)} · {it.size === NOT_SURE ? `${t.size}: ${t.notSure}` : `EU ${it.size}`}
                  </span>
                  <ul className="vf-ch vf-ch--compact">
                    {it.channels.map((c) => (
                      <li key={c} className={`vf-ch__i vf-ch__i--${c}`}>
                        {ICON[c]}
                        <span>{t.ch[c]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="vf-sheet__price">
                  <b>฿{fmt(it.price)}</b>
                  <button type="button" className="iq-remove" onClick={() => remove(lineKey(it))}>
                    {t.oRemove}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <p className="iq-label">{t.oReceive}</p>
        <div className="iq-chips" role="group" aria-label={t.oReceive}>
          {[
            ['delivery', t.oDelivery],
            ['pickup', t.oPickup],
            ['undecided', t.oUndecided],
            ['ask', t.oAskFirst],
          ].map(([v, label]) => (
            <button key={v} type="button" aria-pressed={receive === v} onClick={() => setReceive(v)}>
              {label}
            </button>
          ))}
        </div>

        <div className="vf-total">
          <span>
            {t.oTotal} · {t.oPairs(items.length)} · {t.vat}
          </span>
          <b>฿{fmt(total)}</b>
        </div>

        {sent === 'ask' && (
          <div className="vf-sentask" role="status">
            <b>{t.oSentAsk}</b>
            <div>
              <button
                type="button"
                onClick={() => {
                  setSent('thanks');
                  track('line_sent_yes', { pairs: items.length });
                }}
              >
                {t.oSentYes}
              </button>
              <a href={lineUrl(text)} target="_blank" rel="noopener noreferrer" onClick={() => toLine(true)}>
                {t.oSentAgain}
              </a>
            </div>
          </div>
        )}
        {sent === 'thanks' && (
          <p className="vf-sentask vf-sentask--ok" role="status">
            ✓ {t.oSentThanks}
          </p>
        )}

        {!ON_PHONE && (
          <div className="vf-qrbox">
            <QrCode text={lineMessageUrl(text)} label={t.oQrAlt} />
            <div>
              <b>{t.oQrTitle}</b>
              <p>{t.oQrLead}</p>
            </div>
          </div>
        )}

        <a
          className={ON_PHONE ? 'iq-send vf-send' : 'iq-send vf-send vf-send--pc'}
          href={lineUrl(text)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => toLine(false)}
        >
          <LineGlyph />
          {!ON_PHONE ? t.oSendPc : receive === 'ask' ? t.oSendAsk : t.oSend}
        </a>
        {ON_PHONE && <p className="vf-sendhint">{t.oSendHint}</p>}

        <ol className="vf-next" aria-label={t.oNext}>
          {t.oSteps.map((s, i) => (
            <li key={s}>
              <span className="vf-next__icon">
                {NEXT_ICON[i]}
                <i>{i + 1}</i>
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>

        <div className="iq-foot vf-sheet__foot">
          <button
            type="button"
            className="vf-nohelp"
            aria-expanded={help}
            onClick={() => {
              setHelp((v) => !v);
              if (!help) track('line_help_open');
            }}
          >
            {t.oNoLine}
          </button>
          {help && (
            <ol className="vf-helpsteps" ref={helpRef}>
              <li>
                <i>1</i>
                <button type="button" onClick={copy}>
                  {copied ? `✓ ${t.oCopied}` : t.oHelpCopy}
                </button>
              </li>
              <li>
                <i>2</i>
                <a href={CONTACT.lineUrl} target="_blank" rel="noopener noreferrer">
                  {t.oHelpAdd}
                </a>
              </li>
              <li>
                <i>3</i>
                <span>{t.oHelpPaste}</span>
              </li>
            </ol>
          )}
          <div className="vf-sheet__links">
            <button type="button" className="vf-link" onClick={close}>
              {t.oKeep}
            </button>
            <button type="button" className="iq-clear" onClick={clear}>
              {t.oClear}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/**
 * Bottom-right LINE button. With an empty order it opens a chat with a short
 * question already typed; once pairs are added it becomes the order bar with
 * the pair count and total, and opens the order sheet.
 */
export default function OrderBar() {
  const { t, lang } = useLang();
  const { items, open, setOpen } = useOrder();
  const ref = useRef(null);
  const total = items.reduce((a, it) => a + it.price, 0);

  // A small bump whenever a pair is added, so the bar is noticed.
  useEffect(() => {
    const el = ref.current;
    if (!el || !items.length) return;
    el.classList.remove('is-bump');
    void el.offsetWidth;
    el.classList.add('is-bump');
  }, [items.length]);

  return (
    <>
      {items.length > 0 ? (
        !open && (
          <button type="button" ref={ref} className="vf-bar" onClick={() => setOpen(true)}>
            <span className="vf-bar__sum">
              <b>{t.oPairs(items.length)}</b>
              <span>฿{fmt(total)}</span>
            </span>
            <span className="vf-bar__cta">
              <LineGlyph />
              {t.barSend}
            </span>
          </button>
        )
      ) : (
        <a
          className="line-float vf-float"
          href={lineUrl(askMessage({ lang }))}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.floatAsk}
          onClick={() => {
            lineCopy(askMessage({ lang }), lang);
            track('line_ask', { from: 'float' });
          }}
        >
          <LineGlyph />
          <span className="vf-float__text">{t.floatAsk}</span>
        </a>
      )}
      <OrderSheet />
    </>
  );
}
