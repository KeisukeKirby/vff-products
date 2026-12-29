import { useState } from 'react';
import { useLang } from '../lib/i18n';

export default function FAQ() {
  const { t } = useLang();
  const [open, setOpen] = useState(0);
  return (
    <section className="section faq" id="faq">
      <div className="container container--narrow">
        <h2 className="h-section h-section--center">{t.faqTitle}</h2>
        <div className="faq__list">
          {t.faq.map(([q, a], i) => {
            const isOpen = open === i;
            return (
              <div className={`faq__item${isOpen ? ' is-open' : ''}`} key={q}>
                <button className="faq__q" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? -1 : i)}>
                  <span>{q}</span>
                  <span className="faq__sign" aria-hidden="true" />
                </button>
                <div className="faq__a">
                  <div className="faq__aInner">
                    <p>{a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
