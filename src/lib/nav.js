import { CONTACT, STORES } from '../data/stores';

// Section ids, in page order. Labels come from lib/i18n (nav* keys).
export const NAV = [
  { id: 'lineup', key: 'navLineup' },
  { id: 'size', key: 'navSize' },
  { id: 'visit', key: 'navStore' },
  { id: 'how', key: 'navHow' },
  { id: 'faq', key: 'navFaq' },
];

export const STORE = { ...STORES[0], ...CONTACT };
export const HOURS = STORES[0].hours;

export const HEADER_OFFSET = 92; // announcement bar + header

export function scrollToId(e, id) {
  if (e) e.preventDefault();
  if (id === 'top') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const el = document.getElementById(id);
  if (!el) return;
  const header = document.querySelector('.header');
  const y = el.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight + 8 : HEADER_OFFSET);
  window.scrollTo({ top: y, behavior: 'smooth' });
}
