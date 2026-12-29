import { createContext, useContext, useEffect, useMemo, useState } from 'react';

// Page languages. Product copy (tagline, description, features, specs) comes
// per language from data/lineup.json; everything else is here.
export const LANGS = [
  { id: 'th', label: 'ไทย', html: 'th' },
  { id: 'en', label: 'EN', html: 'en' },
];

const STR = {
  en: {
    announce: 'Order on LINE — delivery in Thailand or pick up at K Village, Bangkok',
    navLineup: 'Lineup',
    navHow: 'How to order',
    navSize: 'Size guide',
    navStore: 'Store',
    navFaq: 'FAQ',
    heroBadge: 'Official distributor in Thailand',
    heroTitle: 'Find your FiveFingers',
    heroLead:
      'Every model we carry, with live stock by size. Pick your pair here and send the order on LINE — our team takes it from there.',
    heroCta: 'See the lineup',
    heroCta2: 'How to order',
    lineupTitle: 'The lineup',
    stModels: 'models',
    stColours: 'colours',
    stPrice: 'price range',
    stUpdated: 'Stock updated',
    all: 'All',
    men: "Men's",
    women: "Women's",
    unisex: 'Unisex',
    fAll: 'All stock',
    fStore: 'In store',
    fOnline: 'Online',
    fNew: 'New',
    search: 'Search model or colour',
    count: (m, c) => `${m} models / ${c} colours`,
    empty: 'Nothing matches. Try another filter.',
    cat: { new: 'New arrivals', running: 'Running', outdoor: 'Outdoor', training: 'Training', walking: 'Walking' },
    catNote: {
      new: 'New models and colours from the latest shipment',
      running: 'Road and trail',
      outdoor: 'Trek, water and everyday outdoor',
      training: 'Gym, studio, yoga and Pilates',
      walking: 'City and everyday',
    },
    use: {
      road: 'Road running',
      trail: 'Trail running',
      trek: 'Trek / scrambling',
      water: 'Outdoor / water sports',
      casual: 'Casual outdoor',
      gym: 'Training',
      studio: 'Yoga & Pilates',
      walk: 'Walking',
    },
    madeFor: 'Made for',
    badgeNew: 'New',
    chStore: 'K Village store',
    chOnline: 'Online order',
    chStoreShort: 'Store',
    chOnlineShort: 'Online',
    availability: 'Available',
    size: 'Size (EU)',
    pickSize: 'Choose your size',
    lastPair: 'Last pair',
    sizeHelp: 'Not sure about your size?',
    sizeGuide: 'Size guide',
    order: 'Order on LINE',
    addMore: 'Add to order',
    added: 'Added',
    details: 'Details',
    close: 'Close',
    ask: 'Ask about this model on LINE',
    askSize: 'Ask our staff about size on LINE',
    askModel: 'Ask our staff about this model on LINE',
    zoom: 'Enlarge photo',
    prev: 'Previous photo',
    next: 'Next photo',
    noImg: 'Photo coming soon',
    spec: 'Specs',
    specWeight: 'Weight',
    specSole: 'Sole',
    specUpper: 'Upper',
    feats: 'Features',
    sizesByChannel: 'Sizes in stock',
    colours: 'Colours',
    vat: 'VAT included',
    foot: 'Prices are in Thai baht and include VAT. Stock changes through the day — your order is confirmed by our staff on LINE.',
    // order sheet
    oEyebrow: 'LINE @barefootinc.th',
    oTitle: 'Your order',
    oLead: 'Check your pairs, then tap the green button. LINE opens with the order already written — just press send.',
    oReceive: 'How would you like to receive it?',
    oDelivery: 'Delivery',
    oPickup: 'Pick up at K Village',
    oUndecided: 'Decide in chat',
    oTotal: 'Total',
    oPairs: (n) => `${n} pair${n === 1 ? '' : 's'}`,
    oSend: 'Send order on LINE',
    oSendHint: 'LINE opens with your order already written. Tap the send button there to finish.',
    oSentAsk: 'Did you send the message in LINE?',
    oSentYes: 'Yes, sent',
    oSentAgain: 'Open LINE again',
    oSentThanks: 'Thank you. Our staff will reply to you on LINE.',
    oNext: 'What happens next',
    oSteps: ['We confirm stock and your size in chat', 'You choose payment and delivery or pickup', 'We ship, or keep your pair at the store'],
    oCopy: 'Copy the order text',
    oCopied: 'Copied',
    oNoLine: 'LINE did not open? Add @barefootinc.th as a friend, then paste the order.',
    oAddFriend: 'Add friend',
    oKeep: 'Keep shopping',
    oRemove: 'Remove',
    oClear: 'Clear all',
    barSend: 'Send on LINE',
    floatAsk: 'Chat with us on LINE',
    // how to order
    howTitle: 'Order in three steps',
    how: [
      ['Pick your pair', 'Choose a model, colour and size. Every size shown is in stock right now.'],
      ['Send it on LINE', 'One tap opens LINE with your order written out. No forms, no account.'],
      ['We take it from there', 'Our team confirms stock, payment and delivery or pickup in chat.'],
    ],
    // size guide
    sizeTitle: 'Find your size',
    sizeLead:
      'FiveFingers sizes follow the length of your foot, so they often differ from your usual shoe size. Measure from heel to longest toe and check the chart, or send us your foot length on LINE and we will suggest a size.',
    sizeOpen: 'Open the size chart',
    // store
    storeTitle: 'Try them on at K Village',
    storeAddress: 'Address',
    storeHours: 'Opening hours',
    storePhone: 'Phone',
    storeLine: 'LINE official',
    storeRoute: 'Route on Google Maps',
    storeChat: 'Chat on LINE',
    everyDay: 'Every day',
    // faq
    faqTitle: 'Common questions',
    faq: [
      [
        'How do I order?',
        'Pick a model, colour and size on this page and tap Order on LINE. LINE opens with your order already written. Send it, and our team replies to confirm stock, payment and delivery or pickup.',
      ],
      [
        'What do the stock icons mean?',
        'The shop icon means the size is at our K Village store, so you can try it on or pick it up. The box icon means it can be sent to you from our warehouse.',
      ],
      [
        'Which size should I choose?',
        'FiveFingers sizes follow foot length. Measure both feet from heel to longest toe and compare with the size chart. If you are between sizes or unsure, tell us your foot length on LINE and we will suggest a size.',
      ],
      [
        'Can I try them on first?',
        'Yes. Every size marked with the shop icon is on the shelf at our K Village store on Sukhumvit 26. Our staff will help you with the fit.',
      ],
      [
        'I have never worn FiveFingers. Where should I start?',
        'Start with short walks and build up gradually as your feet get used to moving freely. Tell us on LINE what you want to use them for and we will point you to a model.',
      ],
    ],
    footAbout: 'Vibram FiveFingers in Thailand. Barefootinc is the official distributor, with our flagship store at K Village, Sukhumvit 26, Bangkok.',
    footAdd: 'Add us on LINE',
  },
  th: {
    announce: 'สั่งซื้อผ่าน LINE — จัดส่งในประเทศไทย หรือรับที่ K Village กรุงเทพฯ',
    navLineup: 'สินค้า',
    navHow: 'วิธีสั่งซื้อ',
    navSize: 'ตารางไซซ์',
    navStore: 'ร้าน',
    navFaq: 'คำถามที่พบบ่อย',
    heroBadge: 'ตัวแทนจำหน่ายอย่างเป็นทางการในประเทศไทย',
    heroTitle: 'เลือก FiveFingers ของคุณ',
    heroLead: 'ดูทุกรุ่นที่เรามี พร้อมสต็อกจริงแยกตามไซซ์ เลือกคู่ที่ใช่แล้วส่งคำสั่งซื้อทาง LINE ทีมงานดูแลต่อให้ทันที',
    heroCta: 'ดูสินค้า',
    heroCta2: 'วิธีสั่งซื้อ',
    lineupTitle: 'สินค้าทั้งหมด',
    stModels: 'รุ่น',
    stColours: 'สี',
    stPrice: 'ช่วงราคา',
    stUpdated: 'อัปเดตสต็อก',
    all: 'ทั้งหมด',
    men: 'ผู้ชาย',
    women: 'ผู้หญิง',
    unisex: 'ยูนิเซ็กซ์',
    fAll: 'ทั้งหมด',
    fStore: 'มีที่ร้าน',
    fOnline: 'ออนไลน์',
    fNew: 'ใหม่',
    search: 'ค้นหารุ่นหรือสี',
    count: (m, c) => `${m} รุ่น / ${c} สี`,
    empty: 'ไม่พบสินค้า ลองเปลี่ยนตัวกรอง',
    cat: { new: 'สินค้าใหม่', running: 'วิ่ง', outdoor: 'เอาท์ดอร์', training: 'เทรนนิ่ง', walking: 'เดิน' },
    catNote: {
      new: 'รุ่นและสีใหม่จากล็อตล่าสุด',
      running: 'วิ่งถนนและวิ่งเทรล',
      outdoor: 'เดินป่า กิจกรรมทางน้ำ และใส่เที่ยว',
      training: 'ยิม สตูดิโอ โยคะ และพิลาทิส',
      walking: 'เดินในเมืองและใส่ทุกวัน',
    },
    use: {
      road: 'วิ่งถนน',
      trail: 'วิ่งเทรล',
      trek: 'เดินป่า / ปีนป่าย',
      water: 'เอาท์ดอร์ / กิจกรรมทางน้ำ',
      casual: 'ใส่เที่ยว',
      gym: 'เทรนนิ่ง',
      studio: 'โยคะและพิลาทิส',
      walk: 'เดิน',
    },
    madeFor: 'เหมาะกับ',
    badgeNew: 'ใหม่',
    chStore: 'ร้าน K Village',
    chOnline: 'สั่งออนไลน์',
    chStoreShort: 'ร้าน',
    chOnlineShort: 'ออนไลน์',
    availability: 'มีสินค้า',
    size: 'ไซซ์ (EU)',
    pickSize: 'เลือกไซซ์',
    lastPair: 'คู่สุดท้าย',
    sizeHelp: 'ไม่แน่ใจเรื่องไซซ์?',
    sizeGuide: 'ตารางไซซ์',
    order: 'สั่งซื้อทาง LINE',
    addMore: 'เพิ่มในรายการ',
    added: 'เพิ่มแล้ว',
    details: 'รายละเอียด',
    close: 'ปิด',
    ask: 'สอบถามรุ่นนี้ทาง LINE',
    askSize: 'ปรึกษาไซซ์กับพนักงานทาง LINE',
    askModel: 'สอบถามพนักงานเกี่ยวกับรุ่นนี้ทาง LINE',
    zoom: 'ขยายรูป',
    prev: 'รูปก่อนหน้า',
    next: 'รูปถัดไป',
    noImg: 'รูปกำลังมา',
    spec: 'สเปก',
    specWeight: 'น้ำหนัก',
    specSole: 'พื้นรองเท้า',
    specUpper: 'อัปเปอร์',
    feats: 'จุดเด่น',
    sizesByChannel: 'ไซซ์ที่มีสินค้า',
    colours: 'สี',
    vat: 'รวม VAT แล้ว',
    foot: 'ราคาเป็นเงินบาท รวมภาษีมูลค่าเพิ่ม (VAT) แล้ว สต็อกเปลี่ยนแปลงได้ตลอดวัน พนักงานจะยืนยันคำสั่งซื้อของคุณทาง LINE',
    oEyebrow: 'LINE @barefootinc.th',
    oTitle: 'รายการสั่งซื้อ',
    oLead: 'ตรวจสอบรายการ แล้วกดปุ่มสีเขียว LINE จะเปิดพร้อมข้อความสั่งซื้อที่พิมพ์ไว้ให้แล้ว กดส่งได้เลย',
    oReceive: 'ต้องการรับสินค้าแบบไหน?',
    oDelivery: 'จัดส่ง',
    oPickup: 'รับที่ K Village',
    oUndecided: 'ตัดสินใจในแชต',
    oTotal: 'รวม',
    oPairs: (n) => `${n} คู่`,
    oSend: 'ส่งคำสั่งซื้อทาง LINE',
    oSendHint: 'LINE จะเปิดขึ้นพร้อมข้อความคำสั่งซื้อ กดปุ่มส่งใน LINE เพื่อยืนยัน',
    oSentAsk: 'ส่งข้อความใน LINE แล้วหรือยัง?',
    oSentYes: 'ส่งแล้ว',
    oSentAgain: 'เปิด LINE อีกครั้ง',
    oSentThanks: 'ขอบคุณค่ะ พนักงานจะตอบกลับทาง LINE',
    oNext: 'ขั้นตอนต่อไป',
    oSteps: ['เรายืนยันสต็อกและไซซ์ในแชต', 'คุณเลือกวิธีชำระเงิน และจัดส่งหรือรับที่ร้าน', 'เราจัดส่ง หรือเก็บสินค้าไว้ให้ที่ร้าน'],
    oCopy: 'คัดลอกข้อความสั่งซื้อ',
    oCopied: 'คัดลอกแล้ว',
    oNoLine: 'LINE ไม่เปิด? เพิ่มเพื่อน @barefootinc.th แล้ววางข้อความสั่งซื้อ',
    oAddFriend: 'เพิ่มเพื่อน',
    oKeep: 'เลือกสินค้าต่อ',
    oRemove: 'ลบ',
    oClear: 'ล้างทั้งหมด',
    barSend: 'ส่งทาง LINE',
    floatAsk: 'แชตกับเราทาง LINE',
    howTitle: 'สั่งซื้อง่ายๆ 3 ขั้นตอน',
    how: [
      ['เลือกคู่ของคุณ', 'เลือกรุ่น สี และไซซ์ ไซซ์ที่แสดงคือไซซ์ที่มีสินค้าอยู่ตอนนี้'],
      ['ส่งทาง LINE', 'แตะครั้งเดียว LINE จะเปิดพร้อมข้อความสั่งซื้อ ไม่ต้องกรอกฟอร์ม ไม่ต้องสมัครสมาชิก'],
      ['เราดูแลต่อให้', 'ทีมงานยืนยันสต็อก การชำระเงิน และการจัดส่งหรือรับที่ร้านในแชต'],
    ],
    sizeTitle: 'หาไซซ์ของคุณ',
    sizeLead:
      'ไซซ์ของ FiveFingers อ้างอิงจากความยาวเท้า จึงมักไม่ตรงกับไซซ์รองเท้าปกติ วัดจากส้นเท้าถึงปลายนิ้วที่ยาวที่สุดแล้วเทียบกับตาราง หรือส่งความยาวเท้ามาทาง LINE เราจะแนะนำไซซ์ให้',
    sizeOpen: 'เปิดตารางไซซ์',
    storeTitle: 'ลองสวมได้ที่ K Village',
    storeAddress: 'ที่อยู่',
    storeHours: 'เวลาทำการ',
    storePhone: 'โทรศัพท์',
    storeLine: 'LINE official',
    storeRoute: 'เส้นทางใน Google Maps',
    storeChat: 'แชตทาง LINE',
    everyDay: 'ทุกวัน',
    faqTitle: 'คำถามที่พบบ่อย',
    faq: [
      [
        'สั่งซื้ออย่างไร?',
        'เลือกรุ่น สี และไซซ์ในหน้านี้ แล้วแตะ "สั่งซื้อทาง LINE" LINE จะเปิดพร้อมข้อความสั่งซื้อ กดส่ง แล้วทีมงานจะตอบกลับเพื่อยืนยันสต็อก การชำระเงิน และการจัดส่งหรือรับที่ร้าน',
      ],
      [
        'ไอคอนสต็อกหมายถึงอะไร?',
        'ไอคอนร้านค้า หมายถึงไซซ์นั้นมีที่ร้าน K Village สามารถมาลองหรือรับที่ร้านได้ ไอคอนกล่อง หมายถึงจัดส่งจากคลังสินค้าได้',
      ],
      [
        'ควรเลือกไซซ์ไหน?',
        'ไซซ์ของ FiveFingers อ้างอิงจากความยาวเท้า วัดเท้าทั้งสองข้างจากส้นถึงปลายนิ้วที่ยาวที่สุด แล้วเทียบกับตารางไซซ์ หากไม่แน่ใจ ส่งความยาวเท้ามาทาง LINE เราจะแนะนำไซซ์ให้',
      ],
      [
        'ลองสวมก่อนได้ไหม?',
        'ได้ ไซซ์ที่มีไอคอนร้านค้ามีอยู่ที่ร้าน K Village สุขุมวิท 26 พนักงานจะช่วยดูเรื่องความพอดีให้',
      ],
      [
        'ไม่เคยใส่ FiveFingers ควรเริ่มอย่างไร?',
        'เริ่มจากการเดินระยะสั้นๆ แล้วค่อยๆ เพิ่ม ให้เท้าคุ้นกับการเคลื่อนไหวอย่างอิสระ บอกเราทาง LINE ว่าต้องการใช้ทำอะไร เราจะแนะนำรุ่นให้',
      ],
    ],
    footAbout: 'Vibram FiveFingers ในประเทศไทย Barefootinc เป็นตัวแทนจำหน่ายอย่างเป็นทางการ ร้านหลักอยู่ที่ K Village สุขุมวิท 26 กรุงเทพฯ',
    footAdd: 'เพิ่มเพื่อนทาง LINE',
  },
};

const KEY = 'vff-lang';
const Ctx = createContext({ lang: 'en', t: STR.en, setLang: () => {} });

function initial() {
  try {
    const saved = localStorage.getItem(KEY);
    if (LANGS.some((l) => l.id === saved)) return saved;
  } catch {
    /* storage unavailable */
  }
  const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return STR[nav] ? nav : 'en';
}

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(initial);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo(
    () => ({
      lang,
      t: STR[lang],
      setLang: (l) => {
        setLangState(l);
        try {
          localStorage.setItem(KEY, l);
        } catch {
          /* storage unavailable */
        }
      },
    }),
    [lang],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
