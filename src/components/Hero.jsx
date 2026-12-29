import { useState } from 'react';
import SETS from '../data/hero.json';
import { useLang } from '../lib/i18n';
import { scrollToId } from '../lib/nav';

// Two photos side by side, like the VIVOBAREFOOT page. The pairs come from
// tools/build_hero.py: [file, focal point (CSS object-position), model shown,
// optional { pos, zoom } for phone widths, where each half is a tall narrow strip].
// Opening the page with ?hero=<letter> shows that pair plus a row of letters
// to flip through them (g1, g2, … keep the left photo of g and vary the right); visitors without the parameter get DEFAULT.
const DEFAULT = 'main';

export default function Hero() {
  const { t } = useLang();
  const asked = new URLSearchParams(window.location.search).get('hero');
  const [key, setKey] = useState(SETS[asked] ? asked : DEFAULT);
  const set = SETS[key];
  return (
    <section className="hero vf-hero" id="top">
      <div className="vf-hero__split" aria-hidden="true">
        {set.map(([name, pos, , mobile], i) => (
          <div key={name} className="vf-hero__half" style={{ '--pos': pos, '--mpos': mobile?.pos || pos, '--mzoom': mobile?.zoom || 1, '--morigin': mobile?.origin || mobile?.pos || pos, '--mshift': mobile?.shift || '0px', '--mbg': mobile?.bg || 'none', '--mfade': mobile?.fade || '0px', '--mh': mobile?.h || '100%', '--mfadeb': mobile?.fadeb || '0px' }}>
            <img src={`/img/hero/${name}.jpg`} alt="" fetchPriority={i ? 'auto' : 'high'} />
          </div>
        ))}
      </div>
      <div className="hero__scrim" aria-hidden="true" />
      <div className="hero__inner container">
        <img className="hero__logo vf-hero__logo" src="/brand/vff-logo-white.png" alt="Vibram FiveFingers" width="300" />
        <p className="hero__badge">
          <span className="hero__badgeDot" aria-hidden="true" />
          {t.heroBadge}
        </p>
        <h1 className="hero__title">{t.heroTitle}</h1>
        <p className="hero__store">{t.heroLead}</p>
        <div className="hero__cta">
          <a className="btn btn--light" href="#lineup" onClick={(e) => scrollToId(e, 'lineup')}>
            {t.heroCta}
          </a>
          <a className="btn btn--ghost" href="#how" onClick={(e) => scrollToId(e, 'how')}>
            {t.heroCta2}
          </a>
        </div>
      </div>
      {asked !== null && (
        <div className="vf-heropick">
          <div className="vf-heropick__row">
            {Object.keys(SETS).filter((k) => k !== 'main' && /\d/.test(k) === /\d/.test(key)).map((k) => (
              <button key={k} type="button" aria-pressed={k === key} onClick={() => setKey(k)}>
                {k.toUpperCase()}
              </button>
            ))}
          </div>
          <p>
            {key.toUpperCase()}: {set[0][2]} | {set[1][2]}
          </p>
        </div>
      )}
    </section>
  );
}
