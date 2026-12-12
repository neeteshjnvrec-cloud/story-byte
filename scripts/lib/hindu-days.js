/**
 * The Hindu calendar's monthly vrat days, computed from the Moon and the Sun
 * (astronomy-engine), so they never have to be typed in year by year like
 * the festivals in occasions.js. People search for each one every month:
 * "एकादशी व्रत कथा", "प्रदोष व्रत कथा", "संकष्टी चतुर्थी कथा" — and the
 * evening before is when they look (the daily Short posts at 18:30).
 *
 * A tithi is each 12° the Moon gains on the Sun (1-15 the waxing half,
 * 16-30 the waning one; 30 is Amavasya). A vrat is kept on the day its
 * tithi holds at the moment that matters: sunrise for Amavasya, sunset
 * (pradosh kaal) for Pradosh, moonrise for Sankashti Chaturthi, and for
 * Ekadashi and Purnima the earliest of sunrise, midday and sunset (see
 * MOMENTS) — seen from Ujjain, the calendar's traditional meridian, close
 * enough for all of India.
 *
 * Checked against published panchang dates for Nov–Dec 2025 and the
 * festivals of 2026–2027 in occasions.js: each lands on the day or, for an
 * Ekadashi or Purnima, at most a day early. `node lib/hindu-days.js 2027-01`
 * lists a month.
 */
const Astronomy = require('astronomy-engine');

const UJJAIN = new Astronomy.Observer(23.18, 75.78, 490);
const IST_MS = 5.5 * 3600e3;

/** Tithi 1-30 at `time` (a Date). */
function tithiAt(time) {
  return Math.floor(Astronomy.MoonPhase(time) / 12) + 1;
}

/** Midnight IST of `date` (YYYY-MM-DD) as a Date. */
const istMidnight = (date) => new Date(Date.parse(`${date}T00:00:00Z`) - IST_MS);

function riseSet(body, direction, date) {
  const t = Astronomy.SearchRiseSet(body, UJJAIN, direction, istMidnight(date), 1.2);
  return t ? t.date : null;
}

// The days, the tithis that make them, the moment the tithi is read at, and
// what the daily Short tells for them: the deity (a key of DEITIES in
// devotional-calendar.js) and real kathas connected to that vrat.
const MONTHLY = [
  {
    key: 'ekadashi', name: 'Ekadashi', hindi: 'एकादशी', tithis: [11, 26], at: 'earliest', deity: 'vishnu',
    hashtags: ['#ekadashi', '#ekadashivratkatha', '#vishnu'],
    kathas: [
      'How Ekadashi was born: the goddess Ekadashi emerges from sleeping Vishnu and slays the demon Mura (Padma Purana)',
      'King Ambarisha keeps the Ekadashi vow and Vishnu\'s Sudarshan chakra protects him from Durvasa\'s curse (Bhagavata Purana)',
      'Bhima cannot fast and Vyasa tells him of Nirjala Ekadashi, one fast for all twenty-four (Padma Purana / folk tradition)',
      'King Rukmangada will not break his Ekadashi vow even when Mohini demands his son\'s life (Narada Purana)',
      'King Mandhata\'s kingdom suffers three years of drought until he keeps the Ekadashi fast (Padma Purana)',
      'Why rice is not eaten on Ekadashi: the sweat of Brahma and the demon who lives in grain (folk tradition)',
    ],
  },
  {
    key: 'pradosh', name: 'Pradosh Vrat', hindi: 'प्रदोष व्रत', tithis: [13, 28], at: 'sunset', deity: 'shiva',
    hashtags: ['#pradoshvrat', '#mahadev', '#harharmahadev'],
    kathas: [
      'The first Pradosh: on the evening of Trayodashi, Shiva drinks the halahala poison and dances to calm the gods (Shiva Purana / Skanda Purana)',
      'Chandra, cursed by Daksha to waste away, is saved by Shiva on Pradosh and wears him in his hair (Shiva Purana)',
      'The poor widow and the prince she raises keep the Pradosh vrat and a lost kingdom returns (Skanda Purana, Pradosh vrat katha)',
      'Why Nandi is worshipped first at Pradosh: the evening Shiva and Parvati dance between Nandi\'s horns (Skanda Purana)',
    ],
  },
  {
    key: 'sankashti', name: 'Sankashti Chaturthi', hindi: 'संकष्टी चतुर्थी', tithis: [19], at: 'moonrise', deity: 'ganesh',
    hashtags: ['#sankashtichaturthi', '#ganpatibappamorya', '#ganesha'],
    kathas: [
      'The moon laughs at Ganesha after Kubera\'s feast and is cursed; the moon at Sankashti is the curse lifted (Ganesha Purana)',
      'Parvati keeps the Sankashti fast to bring back Kartikeya, and Ganesha unites the family (Ganesha Purana / Sankashti vrat katha)',
      'King Harishchandra\'s potter and the oven that would not bake until Sankashti was kept (Sankashti vrat katha, folk tradition)',
      'Ganesha swallows the fire-demon Analasura and only durva grass cools him (Ganesha Purana)',
    ],
  },
  {
    key: 'purnima', name: 'Purnima', hindi: 'पूर्णिमा', tithis: [15], at: 'earliest', deity: 'vishnu',
    hashtags: ['#purnima', '#satyanarayan', '#vishnu'],
    kathas: [
      'The Satyanarayan katha: the poor Brahmin, the woodcutter and the merchant who forgot his vow (Skanda Purana, Reva Khanda)',
      'The merchant Sadhu\'s ship turns to leaves and creepers when he lies to the god in disguise (Skanda Purana, Satyanarayan katha)',
      'Why the moon is full on Purnima: Chandra\'s 27 wives and Daksha\'s curse (Shiva Purana)',
      'Guru Purnima: Ved Vyasa, born on a Purnima on an island in the Yamuna, divides the Vedas (Mahabharata / Vishnu Purana)',
    ],
  },
  {
    key: 'amavasya', name: 'Amavasya', hindi: 'अमावस्या', tithis: [30], at: 'sunrise', deity: 'shani',
    hashtags: ['#amavasya', '#shanidev', '#pitru'],
    kathas: [
      'Why lamps are lit for the ancestors on Amavasya: the pitru who wait for their children\'s offering (Garuda Purana)',
      'Shani Amavasya: Hanuman frees Shani Dev from Ravana\'s prison and Shani promises to spare his devotees (folk tradition)',
    ],
  },
];

const addDays = (date, n) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const tithiCache = new Map();
/** The tithi at a day's moment ('sunrise' | 'sunset' | 'moonrise'), or null. */
function tithiOfDay(date, at) {
  const k = `${date}|${at}`;
  if (tithiCache.has(k)) return tithiCache.get(k);
  let time = null;
  if (at === 'sunrise') time = riseSet(Astronomy.Body.Sun, +1, date);
  else if (at === 'sunset') time = riseSet(Astronomy.Body.Sun, -1, date);
  else if (at === 'night') {
    const set = riseSet(Astronomy.Body.Sun, -1, date);
    time = set ? new Date(set.getTime() + 3 * 3600e3) : null;
  } else if (at === 'noon') {
    const rise = riseSet(Astronomy.Body.Sun, +1, date);
    const set = riseSet(Astronomy.Body.Sun, -1, date);
    time = rise && set ? new Date((rise.getTime() + set.getTime()) / 2) : null;
  }
  else if (at === 'moonrise') {
    // The moonrise of that evening/night (Sankashti's moon rises a couple of hours after sunset).
    const sunset = riseSet(Astronomy.Body.Sun, -1, date);
    const t = sunset && Astronomy.SearchRiseSet(Astronomy.Body.Moon, UJJAIN, +1, sunset, 1);
    time = t ? t.date : null;
  }
  const tithi = time ? tithiAt(time) : null;
  tithiCache.set(k, tithi);
  return tithi;
}


// Panchangs place Ekadashi and Purnima with rules (viddha, Smarta and
// Vaishnava) that no single reading moment reproduces: Dev Uthani Ekadashi
// is Nov 1 2025 (the tithi held at midday, not sunrise) but Nov 10 2027
// (held at sunrise, not midday), Guru Purnima 2027 is July 18 (sunrise)
// but Sharad Purnima 2026 is Oct 25 (evening). The Short is told the evening
// before, where a day early still lands in the searches and a day late
// misses them, so these two take the earliest day any reading gives.
// Purnima also by night (3 hours after sunset): Sharad Purnima 2027's tithi
// begins at 18:50 on Oct 14, the night it is kept.
const MOMENTS = { ekadashi: ['sunrise', 'noon', 'sunset'], purnima: ['sunrise', 'noon', 'sunset', 'night'] };

/** The first day near `date` (within 2 days) whose `at` reading is tithi `t`, or null. */
function firstDay(t, at, date) {
  for (let k = -2; k <= 2; k++) {
    const d = addDays(date, k);
    if (tithiOfDay(d, at) === t && tithiOfDay(addDays(d, -1), at) !== t) return d;
  }
  return null;
}

/**
 * The monthly vrat days falling on `date` (YYYY-MM-DD, India), each
 * { key, name, hindi, deity, kathas, hashtags, paksha }. A tithi that holds
 * at two sunrises in a row is kept on the first; one that holds at none
 * (it begins after one sunrise and ends before the next) falls on that day.
 */
function monthlyDaysOn(date) {
  const out = [];
  for (const d of MONTHLY) {
    if (d.at === 'earliest') {
      const hit = d.tithis.find((t) => {
        const days = MOMENTS[d.key].map((m) => firstDay(t, m, date)).filter(Boolean).sort();
        return days[0] === date;
      });
      if (hit) out.push({ ...d, paksha: hit <= 15 ? 'shukla' : 'krishna' });
      continue;
    }
    const today = tithiOfDay(date, d.at);
    const yesterday = tithiOfDay(addDays(date, -1), d.at);
    const hit = d.tithis.find((t) => today === t && yesterday !== t) ||
      // Skipped (kshaya) tithi: yesterday it hadn't begun, today it's already over.
      d.tithis.find((t) => yesterday === t - 1 && today === (t % 30) + 1);
    if (hit) out.push({ ...d, paksha: hit <= 15 ? 'shukla' : 'krishna' });
  }
  return out;
}

/** The first monthly vrat day in [from, from + days), with its date, or null. */
function nextMonthlyDay(from, days = 3) {
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    const found = monthlyDaysOn(date);
    if (found.length) return { date, ...found[0] };
  }
  return null;
}

module.exports = { monthlyDaysOn, nextMonthlyDay, tithiOfDay, MONTHLY };

if (require.main === module) {
  // node lib/hindu-days.js 2026-12 → every monthly day of that month.
  const month = process.argv[2] || new Date(Date.now() + IST_MS).toISOString().slice(0, 7);
  for (let day = 1; day <= 31; day++) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    if (Number.isNaN(Date.parse(`${date}T00:00:00Z`)) || !date.startsWith(month) || new Date(`${date}T00:00:00Z`).getUTCDate() !== day) continue;
    const found = monthlyDaysOn(date);
    if (found.length) console.log(date, found.map((d) => `${d.name} (${d.paksha})`).join(', '));
  }
}
