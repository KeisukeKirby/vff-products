import { useState } from 'react';
import { track } from '@vercel/analytics';
import { useLang } from '../lib/i18n';
import { askMessage, lineCopy, lineUrl } from '../lib/order';
import { LineGlyph } from './Lineup';
import Modal from './Modal';
import DATA from '../data/lineup.json';

const SHOE = DATA.models.find((m) => m.id === 'vrun')?.cw[0]?.side;

// One small picture per step, drawn like the page itself: the size chips, the
// green LINE button, the chat. The words under them are only a caption.
const ART = [
  () => (
    <>
      {SHOE && <img src={`/${SHOE}`} alt="" loading="lazy" />}
      <span className="vf-how__chips">
        <i>40</i>
        <i className="is-on">41</i>
        <i>42</i>
      </span>
    </>
  ),
  () => (
    <>
      <span className="vf-how__msg">
        <i />
        <i />
        <i />
      </span>
      <span className="vf-how__btn">
        <LineGlyph />
        LINE
      </span>
    </>
  ),
  () => (
    <>
      <span className="vf-how__reply">
        <svg viewBox="0 0 24 24">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
        <i />
      </span>
      <span className="vf-how__ways">
        <svg viewBox="0 0 24 24">
          <path d="M2.5 6.5h11v10h-11zM13.5 10h4l3 3v3.5h-7M7 19a1.8 1.8 0 1 0 0-3.6A1.8 1.8 0 0 0 7 19zM17 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z" />
        </svg>
        <svg viewBox="0 0 24 24">
          <path d="M3.5 9.2 5 4.5h14l1.5 4.7a2.6 2.6 0 0 1-4.9 1.1 2.7 2.7 0 0 1-5.1 0 2.7 2.7 0 0 1-5.1 0 2.6 2.6 0 0 1-1.9-1.1zM5 12v7.5h14V12M9.5 19.5v-4.5h5v4.5" />
        </svg>
      </span>
    </>
  ),
];

/** "Order in three steps", then the size guide: the two things a first-time buyer needs. */
export default function HowTo({ part }) {
  const { t, lang } = useLang();
  const [chart, setChart] = useState(false);
  return (
    <>
      {part === 'how' && (
      <section className="section vf-how" id="how">
        <div className="container">
          <h2 className="h-section">{t.howTitle}</h2>
          <ol className="vf-how__steps">
            {t.how.map(([title, body], i) => (
              <li key={title}>
                <div className={`vf-how__art vf-how__art--${i + 1}`} aria-hidden="true">
                  {ART[i](t)}
                </div>
                <span className="vf-how__n">{i + 1}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      )}

      {part === 'size' && (
      <section className="section vf-size" id="size">
        <div className="container vf-size__grid">
          <div>
            <h2 className="h-section">{t.sizeTitle}</h2>
            <p className="vf-size__lead">{t.sizeLead}</p>
            <div className="vf-size__cta">
              <button type="button" className="btn btn--dark" onClick={() => setChart(true)}>
                {t.sizeOpen}
              </button>
              <a
                className="btn btn--outline vf-btn-line"
                href={lineUrl(askMessage({ lang, topic: 'Size advice' }))}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  lineCopy(askMessage({ lang, topic: 'Size advice' }), lang);
                  track('line_ask', { from: 'size' });
                }}
              >
                <LineGlyph />
                {t.askSize}
              </a>
            </div>
          </div>
          <button type="button" className="vf-size__thumb" onClick={() => setChart(true)} aria-label={t.sizeOpen}>
            <img src="/img/size-chart.jpg" alt="" loading="lazy" />
          </button>
        </div>
      </section>
      )}

      <Modal open={chart} onClose={() => setChart(false)} label={t.sizeGuide} wide image>
        <img className="modal__image" src="/img/size-chart.jpg" alt={t.sizeGuide} />
      </Modal>
    </>
  );
}
