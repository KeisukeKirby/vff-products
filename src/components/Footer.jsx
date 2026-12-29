import { useLang } from '../lib/i18n';
import { NAV, STORE, scrollToId } from '../lib/nav';

export default function Footer() {
  const { t } = useLang();
  return (
    <footer className="footer vf-footer">
      <div className="container">
        <div className="footer__top">
          <div className="footer__brand">
            <div className="footer__lockup">
              <img className="vf-footer__logo" src="/brand/vff-logo-white.png" alt="Vibram FiveFingers" width="210" height="45" loading="lazy" />
            </div>
            <p>{t.footAbout}</p>
            <a className="btn btn--ghost btn--sm" href={STORE.lineUrl} target="_blank" rel="noopener noreferrer">
              {t.footAdd}
            </a>
            <ul className="footer__social">
              <li>
                <a href={STORE.instagram} target="_blank" rel="noopener noreferrer" aria-label="Barefootinc Thailand on Instagram">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <rect x="2.5" y="2.5" width="19" height="19" rx="5.4" />
                    <circle cx="12" cy="12" r="4.6" />
                    <circle className="dot" cx="17.6" cy="6.4" r="1.25" />
                  </svg>
                </a>
              </li>
              <li>
                <a href={STORE.facebook} target="_blank" rel="noopener noreferrer" aria-label="Barefootinc Thailand on Facebook">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path
                      className="solid"
                      d="M13.5 21.9V13.5h2.83l.42-3.29H13.5V8.11c0-.95.27-1.6 1.63-1.6h1.74V3.57a23.6 23.6 0 0 0-2.54-.13c-2.51 0-4.23 1.53-4.23 4.35v2.42H7.26v3.29h2.84v8.4z"
                    />
                  </svg>
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer__bottom">
          <nav className="footer__mini" aria-label="Sections">
            {NAV.map(({ id, key }) => (
              <a key={id} href={`#${id}`} onClick={(e) => scrollToId(e, id)}>
                {t[key]}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
