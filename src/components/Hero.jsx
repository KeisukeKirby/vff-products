import { useLang } from '../lib/i18n';
import { scrollToId } from '../lib/nav';

// Two photos side by side, like the VIVOBAREFOOT page. Each entry is
// [left, right] with the focal point of each photo (CSS object-position).
// ?hero=b / c / d previews the other pairs.
const SETS = {
  a: [['a-l', '50% 80%'], ['a-r', '50% 78%']], // V-Run | Trailope
  b: [['b-l', '50% 75%'], ['b-r', '50% 80%']], // V-Soul | Groundsplay LS
  c: [['c-l', '50% 45%'], ['c-r', '50% 60%']], // Spidrwalk | Scramkey
  d: [['d-l', '12% 85%'], ['d-r', '50% 45%']], // Graspifier | KSO EVO
};

function pick() {
  const k = new URLSearchParams(window.location.search).get('hero');
  return SETS[k] || SETS.a;
}

export default function Hero() {
  const { t } = useLang();
  const set = pick();
  return (
    <section className="hero vf-hero" id="top">
      <div className="vf-hero__split" aria-hidden="true">
        {set.map(([name, pos], i) => (
          <img key={name} src={`/img/hero/${name}.jpg`} alt="" style={{ objectPosition: pos }} fetchPriority={i ? 'auto' : 'high'} />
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
    </section>
  );
}
