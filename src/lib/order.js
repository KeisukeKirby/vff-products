import { CONTACT } from '../data/stores';

// LINE order: the customer builds the order on the page and we open the
// official account's chat with the whole message already typed in.
// https://developers.line.biz/en/docs/messaging-api/using-line-url-scheme/#sending-text-messages

export const fmt = (n) => n.toLocaleString('en-US');

/** The size value for a customer who wants staff to help choose. */
export const NOT_SURE = 'ns';

// The message stays in English so every staff member can read it; the first
// line is in the customer's language so staff know which language to reply in.
const HELLO = {
  en: 'Hello, I would like to order:',
  th: 'สวัสดีค่ะ/ครับ ต้องการสั่งซื้อสินค้าตามนี้',
};
const ASK = {
  en: 'Hello, I have a question about',
  th: 'สวัสดีค่ะ/ครับ ขอสอบถามเกี่ยวกับ',
};
const G = { M: "Men's", W: "Women's", U: 'Unisex' };
const CHANNEL = {
  kv: 'K Village',
  pp: 'Paradise Park',
  cl: 'Central Chidlom',
  lp: 'Central Ladprao',
  sd: 'Siam Discovery',
  online: 'Online',
};
export const RECEIVE = {
  delivery: 'Delivery',
  pickup: 'Pick up at a store',
  undecided: 'To decide in chat',
  ask: 'I have a question first',
};
// For customers who want to ask before ordering: staff see at once it is not an order yet.
const HELLO_ASK = {
  en: 'Hello, I have a question before ordering:',
  th: 'สวัสดีค่ะ/ครับ ขอสอบถามก่อนสั่งซื้อสินค้าตามนี้',
};

export function orderMessage(items, { receive = 'undecided', lang = 'en' } = {}) {
  const ask = receive === 'ask';
  const hello = ask ? HELLO_ASK : HELLO;
  const lines = [`[${ask ? 'QUESTION' : 'ORDER'}] Vibram FiveFingers`, hello[lang] || hello.en, ''];
  items.forEach((it, i) => {
    if (i) lines.push('');
    lines.push(`${i + 1}) ${it.model} - ${it.colour}`);
    lines.push(`   ${G[it.g]} ${it.size === NOT_SURE ? 'size: not sure, please advise' : `EU ${it.size}`} / THB ${fmt(it.price)}`);
    if (it.channels?.length) lines.push(`   Stock: ${it.channels.map((c) => CHANNEL[c]).join(', ')}`);
  });
  const total = items.reduce((a, it) => a + it.price, 0);
  lines.push('');
  lines.push(`Total: THB ${fmt(total)} (${items.length} pair${items.length === 1 ? '' : 's'}, VAT included)`);
  lines.push('');
  lines.push(`Receive: ${RECEIVE[receive]}`);
  lines.push('(sent from the product page)');
  return lines.join('\n');
}

export function askMessage({ model, colour, g, lang = 'en', topic = '' } = {}) {
  const what = model ? `Vibram FiveFingers ${model}${colour ? ` - ${colour}` : ''}${g ? ` (${G[g]})` : ''}` : 'Vibram FiveFingers';
  return [`${ASK[lang] || ASK.en} ${what}`, topic && `Topic: ${topic}`, '(sent from the product page)'].filter(Boolean).join('\n');
}

// LINE's prefilled-message link only works inside the LINE app on a phone; on a
// computer it lands on LINE's home page. There we open the account page (QR code
// and "open in LINE") and put the message on the clipboard instead.
const UA = typeof navigator === 'undefined' ? '' : navigator.userAgent;
export const ON_PHONE = /Android|iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);

/** The phone link: opens the chat with `text` typed in. Also what the order QR code holds. */
export function lineMessageUrl(text) {
  return `https://line.me/R/oaMessage/${encodeURIComponent(CONTACT.line)}/?${encodeURIComponent(text)}`;
}

export function lineUrl(text) {
  // Straight to the account's own page (QR code and Chat button), not through line.me's redirect
  if (!ON_PHONE) return `https://page.line.me/${CONTACT.line.replace('@', '')}?openQrModal=true`;
  return lineMessageUrl(text);
}

const COPIED = {
  en: 'Message copied. Scan the QR code with your phone, or paste the message into the LINE chat.',
  th: 'คัดลอกข้อความแล้ว สแกน QR ด้วยมือถือ หรือวางข้อความในแชต LINE ได้เลย',
};

/** Call from the link's onClick: on a computer, copies the message and says so. */
export function lineCopy(text, lang = 'en') {
  if (ON_PHONE || typeof document === 'undefined') return;
  navigator.clipboard?.writeText(text).catch(() => {});
  const host = document.querySelector('dialog[open]') || document.body;
  const el = document.createElement('div');
  el.className = 'vf-toast';
  el.setAttribute('role', 'status');
  el.textContent = COPIED[lang] || COPIED.en;
  host.appendChild(el);
  setTimeout(() => el.remove(), 9000);
}
