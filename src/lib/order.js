import { CONTACT } from '../data/stores';

// LINE order: the customer builds the order on the page and we open the
// official account's chat with the whole message already typed in.
// https://developers.line.biz/en/docs/messaging-api/using-line-url-scheme/#sending-text-messages

export const fmt = (n) => n.toLocaleString('en-US');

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
const CHANNEL = { kv: 'K Village store', online: 'Online' };
export const RECEIVE = { delivery: 'Delivery', pickup: 'Pick up at K Village', undecided: 'To decide in chat' };

export function orderMessage(items, { receive = 'undecided', lang = 'en' } = {}) {
  const lines = ['[ORDER] Vibram FiveFingers', HELLO[lang] || HELLO.en, ''];
  items.forEach((it, i) => {
    lines.push(`${i + 1}) ${it.model} - ${it.colour}`);
    lines.push(`   ${G[it.g]} EU ${it.size} / THB ${fmt(it.price)}`);
    if (it.channels?.length) lines.push(`   Stock: ${it.channels.map((c) => CHANNEL[c]).join(', ')}`);
  });
  const total = items.reduce((a, it) => a + it.price, 0);
  lines.push('');
  lines.push(`Total: THB ${fmt(total)} (${items.length} pair${items.length === 1 ? '' : 's'}, VAT included)`);
  lines.push(`Receive: ${RECEIVE[receive]}`);
  lines.push('(sent from the product page)');
  return lines.join('\n');
}

export function askMessage({ model, colour, g, lang = 'en', topic = '' } = {}) {
  const what = model ? `Vibram FiveFingers ${model}${colour ? ` - ${colour}` : ''}${g ? ` (${G[g]})` : ''}` : 'Vibram FiveFingers';
  return [`${ASK[lang] || ASK.en} ${what}`, topic && `Topic: ${topic}`, '(sent from the product page)'].filter(Boolean).join('\n');
}

export function lineUrl(text) {
  return `https://line.me/R/oaMessage/${encodeURIComponent(CONTACT.line)}/?${encodeURIComponent(text)}`;
}
