import { useState } from 'react';
import { track } from '@vercel/analytics';
import { useLang } from '../lib/i18n';
import { askMessage, lineCopy, lineUrl } from '../lib/order';
import { LineGlyph } from './Lineup';
import Modal from './Modal';

/** "Order in three steps", then the size guide: the two things a first-time buyer needs. */
export default function HowTo() {
  const { t, lang } = useLang();
  const [chart, setChart] = useState(false);
  return (
    <>
      <section className="section vf-how" id="how">
        <div className="container">
          <h2 className="h-section">{t.howTitle}</h2>
          <ol className="vf-how__steps">
            {t.how.map(([title, body], i) => (
              <li key={title}>
                <span className="vf-how__n">{i + 1}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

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

      <Modal open={chart} onClose={() => setChart(false)} label={t.sizeGuide} wide image>
        <img className="modal__image" src="/img/size-chart.jpg" alt={t.sizeGuide} />
      </Modal>
    </>
  );
}
