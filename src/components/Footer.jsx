import { useLang } from '../lib/i18n';
import { NAV, STORE, scrollToId } from '../lib/nav';
import { LineGlyph } from './Lineup';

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
            <a className="btn btn--ghost btn--sm vf-footer__line" href={STORE.lineUrl} target="_blank" rel="noopener noreferrer">
              <LineGlyph />
              {t.footAdd}
            </a>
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
