import { useEffect, useState } from 'react';
import { LANGS, useLang } from '../lib/i18n';
import { NAV, scrollToId } from '../lib/nav';

function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="vf-lang" role="group" aria-label="Language">
      {LANGS.map((l) => (
        <button key={l.id} type="button" aria-pressed={lang === l.id} lang={l.html} onClick={() => setLang(l.id)}>
          {l.label}
        </button>
      ))}
    </div>
  );
}

export default function Header() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');

  useEffect(() => {
    const onScroll = () => {
      const probe = window.scrollY + 160;
      let current = '';
      for (const { id } of NAV) {
        const el = document.getElementById(id);
        if (el && probe >= el.offsetTop) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const go = (e, id) => {
    setOpen(false);
    scrollToId(e, id);
  };

  return (
    <>
      <div className="announce">
        <p>{t.announce}</p>
      </div>

      <header className="header">
        <div className="header__inner">
          <a className="header__brand" href="#top" onClick={(e) => go(e, 'top')}>
            <img className="lockup__mark vf-logo" src="/brand/vff-logo-black.png" alt="Vibram FiveFingers" width="150" height="32" />
            <span className="header__rule" aria-hidden="true" />
            <span className="header__store">
              Barefootinc
              <b>K Village, Bangkok</b>
            </span>
          </a>

          <nav className="header__nav" aria-label="Main">
            {NAV.map(({ id, key }) => (
              <a key={id} href={`#${id}`} className={active === id ? 'is-active' : undefined} onClick={(e) => go(e, id)}>
                {t[key]}
              </a>
            ))}
          </nav>

          <div className="header__actions">
            <LangSwitch />
            <button
              className={`burger${open ? ' is-open' : ''}`}
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <div className={`drawer${open ? ' is-open' : ''}`}>
        <nav aria-label="Mobile">
          {NAV.map(({ id, key }) => (
            <a key={id} href={`#${id}`} onClick={(e) => go(e, id)}>
              {t[key]}
            </a>
          ))}
        </nav>
        <LangSwitch />
      </div>
    </>
  );
}
