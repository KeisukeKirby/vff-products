import { useState } from 'react';
import { CONTACT, COUNTERS, hourRuns, STORES } from '../data/stores';
import { useLang } from '../lib/i18n';
import Modal from './Modal';

function StoreBlock({ store, onPhoto, t }) {
  const photos = store.photos || [];
  const map = photos.find((p) => p.key === 'map');

  return (
    <div className="store__block">
      <div className="store__name">
        <h3>{store.name}</h3>
        <p className="store__full">{store.full}</p>
      </div>

      <div className="store__grid">
        <div className="store__copy">
          <dl className="store__details">
            <div className="store__detail">
              <dt>{t.storeAddress}</dt>
              <dd>
                {store.address}
                <p className="store__access">{store.access}</p>
                {map && (
                  <button className="store__maplink" onClick={() => onPhoto(map)}>
                    {map.label}
                  </button>
                )}
              </dd>
            </div>

            <div className="store__detail">
              <dt>{t.storeHours}</dt>
              <dd>
                <ul className="store__hours">
                  {hourRuns(store.hours).map((h) => (
                    <li key={h.label}>
                      <span>{h.label === 'Every day' ? t.everyDay : h.label}</span>
                      <span>{h.time}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>

            <div className="store__detail">
              <dt>{t.storePhone}</dt>
              <dd>
                <a href={store.phoneHref}>{store.phone}</a>
              </dd>
            </div>

            <div className="store__detail">
              <dt>{t.storeLine}</dt>
              <dd>
                <a href={CONTACT.lineUrl} target="_blank" rel="noopener noreferrer">
                  {CONTACT.line}
                </a>
              </dd>
            </div>
          </dl>

          <div className="store__cta">
            <a className="btn btn--dark" href={store.maps} target="_blank" rel="noopener noreferrer">
              {t.storeRoute}
            </a>
            <a
              className="btn btn--outline"
              href={CONTACT.lineUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.storeChat}
            </a>
          </div>
        </div>

        <div className="store__photos">
          <div className="store__map">
            <iframe
              src={store.mapEmbed}
              title={`Our store at ${store.name}, Bangkok`}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          {photos.length > 0 && (
            <div className="store__tiles">
              {photos.map((p) => (
                <button
                  key={p.key}
                  className="store__tile"
                  style={{ '--ar': p.ratio }}
                  onClick={() => onPhoto(p)}
                  aria-label={`Enlarge ${p.label.toLowerCase()} for ${store.name}`}
                >
                  <img src={p.src} alt={p.alt} loading="lazy" />
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Store() {
  const { t } = useLang();
  const [shown, setShown] = useState(null);

  return (
    <section className="section store" id="visit">
      <div className="container">
        <div className="store__head">
          <h2 className="h-section">{t.storeTitle}</h2>
        </div>

        {STORES.map((s) => (
          <StoreBlock key={s.id} store={s} onPhoto={setShown} t={t} />
        ))}

        <div className="vf-counters">
          <h3>{t.storeAlso}</h3>
          <ul>
            {COUNTERS.map((c) => (
              <li key={c.id}>
                <b>{c.name}</b>
                <span>{c.where}</span>
                <span>{c.access}</span>
                <span className="vf-counters__hours">{c.hours.replace('Every day', t.everyDay)}</span>
                <a href={c.maps} target="_blank" rel="noopener noreferrer">
                  {t.storeMap}
                </a>
              </li>
            ))}
          </ul>
          <p>{t.storeAlsoNote}</p>
        </div>
      </div>

      <Modal open={!!shown} onClose={() => setShown(null)} label={shown ? shown.label : ''} wide image>
        {shown && <img className="modal__image" src={shown.src} alt={shown.alt} />}
      </Modal>
    </section>
  );
}
