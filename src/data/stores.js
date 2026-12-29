// The Barefootinc store shown on this page (K Village only, for now).
// `id` matches the per-store keys in data/stock.js.

export const CONTACT = {
  line: '@barefootinc.th',
  // Opens the chat with the account in `line` (the short lin.ee link pointed at another account id)
  lineUrl: 'https://line.me/R/ti/p/%40barefootinc.th',
  instagram: 'https://www.instagram.com/barefootinc.th/',
  facebook: 'https://www.facebook.com/barefootincthailand',
  shopUrl: 'https://barefootinc.jp',
};

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * Collapse a store's per-day hours into the runs a sign would show:
 * "Every day" when all seven match, else "Monday - Thursday" and so on.
 * The data stays per-day so the opening-hours schema keeps every day.
 */
export function hourRuns(hours) {
  const time = Object.fromEntries(hours.map((h) => [h.day, h.time]));
  const runs = [];
  for (const day of WEEK.filter((d) => time[d])) {
    const last = runs[runs.length - 1];
    if (last && last.time === time[day]) last.days.push(day);
    else runs.push({ time: time[day], days: [day] });
  }
  if (runs.length === 1) return [{ label: 'Every day', time: runs[0].time }];
  return runs.map((r) => ({
    label: r.days.length === 1 ? r.days[0] : `${r.days[0]} \u2013 ${r.days[r.days.length - 1]}`,
    time: r.time,
  }));
}

export const STORES = [
  {
    id: 'kv',
    name: 'K Village',
    label: 'K Village',
    short: 'K Village',
    full: 'Barefootinc Flagship Store',
    area: 'Sukhumvit 26',
    address:
      'K Village, Room 09 / 1st Floor, Building B, Sukhumvit 26, Khlong Tan, Khlong Toei, Bangkok 10110',
    access:
      'K Village is between Sukhumvit 26 and Rama 4 Road. By train, get off at BTS Phrom Phong (Exit 4) and take a bike taxi — about 1km.',
    phone: '088-984-2485',
    phoneHref: 'tel:+66889842485',
    maps: 'https://maps.app.goo.gl/QDGiLmfQCXt3Z2nM6',
    mapEmbed:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3875.9869622544525!2d100.5695848!3d13.7208242!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x30e29f8ec5f3541b%3A0x42529edbca4748fa!2sBarefootinc%20Flagship%20Store%20(Official%20distributor%20of%20Vibram%20FiveFingers)!5e0!3m2!1sen!2sth!4v1714459820000!5m2!1sen!2sth',
    // Sunday first, as displayed in store
    hours: [
      { day: 'Sunday', time: '10:00 – 21:00' },
      { day: 'Monday', time: '11:00 – 20:00' },
      { day: 'Tuesday', time: '11:00 – 20:00' },
      { day: 'Wednesday', time: '11:00 – 20:00' },
      { day: 'Thursday', time: '11:00 – 20:00' },
      { day: 'Friday', time: '10:00 – 21:00' },
      { day: 'Saturday', time: '10:00 – 21:00' },
    ],
    photos: [
      {
        key: 'front',
        src: '/img/store-front.jpg',
        label: 'Store front',
        ratio: 1023 / 1364,
        alt: 'Our store front at K Village, Bangkok',
      },
      {
        key: 'map',
        src: '/img/store-map.jpg',
        label: 'Floor map',
        ratio: 1800 / 1044,
        alt: 'K Village floor plan showing our store on the 1st floor of Building B',
      },
    ],
  },
  {
    id: 'pp',
    name: 'Barefoot Park (Paradise Park)',
    label: 'Barefoot Park',
    short: 'Barefoot Park',
    full: 'Behind the Paradise Park mall, Srinagarindra Road',
    area: 'Srinagarindra',
    address:
      'Barefoot Park, Paradise Side Walk, behind the Paradise Park mall, Srinagarindra Road, Nong Bon, Prawet, Bangkok 10250',
    access:
      'We are behind the mall, not inside it. By train, take the MRT Yellow Line to Suan Luang Rama 9 (Exit 2) and follow the walkway in front of Paradise Place to Paradise Side Walk.',
    phone: '088-984-2485',
    phoneHref: 'tel:+66889842485',
    maps: 'https://maps.app.goo.gl/6R91KmEHJQj4gvQ96',
    mapEmbed:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15508.834415842839!2d100.6485811!3d13.689194!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x311d61f862538141%3A0xfdd063321a965f9!2sBarefoot%20Park%20(Paradise%20Park)!5e0!3m2!1sen!2sth!4v1713340000000!5m2!1sen!2sth',
    hours: [
      { day: 'Sunday', time: '10:00 – 19:00' },
      { day: 'Monday', time: '10:00 – 19:00' },
      { day: 'Tuesday', time: '10:00 – 19:00' },
      { day: 'Wednesday', time: '10:00 – 19:00' },
      { day: 'Thursday', time: '10:00 – 19:00' },
      { day: 'Friday', time: '10:00 – 19:00' },
      { day: 'Saturday', time: '10:00 – 19:00' },
    ],
    photos: [
      {
        key: 'front',
        src: '/img/pp/store-front.jpg',
        label: 'Store front',
        ratio: 1108 / 1477,
        alt: 'The Barefoot Park store front on Paradise Side Walk, Bangkok',
      },
      {
        key: 'map',
        src: '/img/pp/location-map.jpg',
        label: 'Location map',
        ratio: 1920 / 1080,
        alt: 'Map from MRT Suan Luang Rama 9 past Paradise Place to Barefoot Park behind Paradise Park',
      },
    ],
  },
];

// Counters inside department stores: listed small under the two stores above.
export const COUNTERS = [
  {
    id: 'cl',
    name: 'Central Chidlom',
    where: 'Central Chidlom department store, Phloen Chit Road, Pathum Wan',
    access: 'BTS Chit Lom',
    hours: 'Every day 10:00 – 22:00',
    maps: 'https://maps.app.goo.gl/mMzfDovCCQjzD6h19',
  },
  {
    id: 'lp',
    name: 'Central Ladprao',
    where: '3rd floor, Central Ladprao, Phahonyothin Road, Chatuchak',
    access: 'MRT Phahon Yothin / BTS Ha Yaek Lat Phrao',
    hours: 'Every day 10:00 – 21:30',
    maps: 'https://maps.app.goo.gl/WGSpFUVMjzHQmjv57',
  },
  {
    id: 'sd',
    name: 'Siam Discovery',
    where: '1st floor, Siam Discovery, Phaya Thai Road, Pathum Wan',
    access: 'BTS Siam / National Stadium',
    hours: 'Every day 10:00 – 22:00',
    maps: 'https://maps.app.goo.gl/zbc2yHStg9e9kLfT7',
  },
];

export const DEFAULT_STORE = STORES[0].id;

export function storeById(id) {
  return STORES.find((s) => s.id === id) || STORES[0];
}
