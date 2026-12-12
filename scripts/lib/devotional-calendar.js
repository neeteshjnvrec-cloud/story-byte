/**
 * What the daily story is about: one well-known katha of the deity
 * traditionally worshipped on that weekday (Monday Shiva, Tuesday Hanuman,
 * …). The accounts this posts to were built on devotional content — Bal
 * Krishna reels and murti Shorts pull 1K-41K views while generic romance /
 * mystery / sleep stories drew 1-7 (reports/social, Sept 2026) — so every
 * daily story is now a retelling of a story that audience already loves,
 * not an invented "story with a moral".
 *
 * Each deity has a list of kathas; the week number picks one, so a given
 * weekday cycles through its whole list before repeating (8 kathas = 8
 * weeks). Devotional festivals (occasions.js) take priority over this.
 */

const DEITIES = {
  // Sunday is Surya's day by custom; Krishna leads here instead because the
  // Facebook page and Instagram account are Krishna-branded and Bal Krishna
  // reels were their best posts.
  0: {
    key: 'krishna', name: 'Krishna', hindi: 'श्री कृष्ण',
    visual: 'little Bal Krishna with a peacock feather crown and flute, blue skin, Vrindavan, Gokul',
    hashtags: ['#krishna', '#radhekrishna', '#jaishreekrishna', '#balkrishna'],
    kathas: [
      'Makhan chor — baby Krishna stealing butter and Yashoda catching him',
      'Yashoda sees the whole universe inside little Krishna\'s mouth',
      'Krishna lifts Govardhan hill on his little finger to shelter Vrindavan from Indra\'s storm',
      'Kaliya Daman — Krishna dances on the hood of the serpent Kaliya in the Yamuna',
      'Krishna and his poor friend Sudama — the handful of rice',
      'Yashoda ties Krishna to the grinding mortar (Damodar leela) and the two trees are freed',
      'Krishna protects Draupadi\'s honour with an endless sari',
      'The demoness Putana comes as a nurse and baby Krishna defeats her',
    ],
    // Authentic but seldom told, each with its source (folk traditions say so):
    // the trend scout (lib/trend-scout.js) chooses among these and `kathas`.
    lesserKnown: [
      'Brahma hides the cowherd boys and calves for a year, and Krishna becomes every one of them (Bhagavata Purana)',
      'The Syamantaka jewel: Krishna, accused of theft, fights Jambavan for 28 days to clear his name (Bhagavata Purana)',
      'Mucukunda, who slept for ages, wakes and his gaze burns the invader Kalayavana whom Krishna led into the cave (Bhagavata Purana)',
      'Narada visits Dwaraka and finds Krishna in every one of his 16,108 palaces at once (Bhagavata Purana)',
      'The old fruit seller gives grain to little Krishna and her basket fills with jewels (Bhagavata Purana)',
      'Krishna eats one leaf of spinach from Draupadi\'s empty pot and Durvasa\'s ten thousand disciples feel full (Mahabharata, Vana Parva tradition)',
      'Barbarik offers his head before the war and watches all of Kurukshetra from a hilltop: Khatu Shyam (Skanda Purana / folk tradition)',
      'Krishna fights Shiva himself to free his grandson Aniruddha from Banasura (Bhagavata Purana)',
      'Why Govardhan hill is believed to shrink a little every day: Sage Pulastya\'s curse (Garga Samhita / folk tradition)',
      'Why Jagannath\'s wooden forms are replaced every twelve years and the sacred \'Brahma padartha\' is moved in darkness (Nabakalebara, Jagannath temple tradition)',
      'Why Krishna ate Vidura\'s simple meal and left Duryodhana\'s royal feast (Mahabharata, Udyoga Parva tradition)',
    ],
  },
  1: {
    key: 'shiva', name: 'Shiva', hindi: 'महादेव',
    visual: 'Lord Shiva with blue throat, crescent moon, Ganga in his matted hair, trishul and damru, Mount Kailash',
    hashtags: ['#mahadev', '#harharmahadev', '#shiva', '#bholenath'],
    kathas: [
      'Neelkanth — Shiva drinks the halahala poison during the churning of the ocean',
      'Shiva catches the descending Ganga in his hair to save the earth',
      'Markandeya clings to the Shivling and Shiva defeats Yama to save him',
      'Parvati\'s tapasya to win Shiva as her husband',
      'The hunter who unknowingly worshipped Shiva all night on Maha Shivratri',
      'Shiva appears as an endless pillar of light before Brahma and Vishnu (Jyotirlinga)',
      'Ravana tries to lift Kailash and Shiva presses it down with his toe',
      'Nandi\'s devotion — how Nandi became Shiva\'s vahana and gatekeeper',
    ],
    // Authentic but seldom told, each with its source (folk traditions say so):
    // the trend scout (lib/trend-scout.js) chooses among these and `kathas`.
    lesserKnown: [
      'Shiva wanders as Bhikshatana, the beggar, to humble the proud sages of the Daruka forest (Shiva Purana / Kurma Purana)',
      'Shiva comes as a hunter (Kirata) and fights Arjuna over a boar before giving him the Pashupata weapon (Mahabharata, Vana Parva)',
      'Kamadeva shoots his arrow at meditating Shiva and is burned to ash by the third eye (Shiva Purana)',
      'Tripurantaka: Shiva destroys the three flying cities of the demons with a single arrow (Shiva Purana / Mahabharata)',
      'The boy Upamanyu asks for milk, and Shiva tests his devotion as Indra before giving him an ocean of milk (Mahabharata, Anushasana Parva)',
      'The hunter Kannappa offers his own eyes to stop the Shivling\'s eyes from bleeding (Periya Puranam)',
      'Shiva grants Bhasmasura the boon to burn anyone he touches, and Vishnu as Mohini saves him (Puranic and folk tradition)',
      'Why Shiva wears the crescent moon: Chandra, cursed by Daksha to waste away, is saved by Shiva (Shiva Purana)',
      'Why Nandi always sits facing the Shivling and devotees whisper their wishes in his ear (temple tradition / Shiva Purana)',
      'Why no one has ever climbed Mount Kailash, Shiva\'s abode (living belief / folk tradition)',
    ],
  },
  2: {
    key: 'hanuman', name: 'Hanuman', hindi: 'हनुमान जी',
    visual: 'Lord Hanuman, strong and devoted, saffron, carrying his mace, flying across the sky',
    hashtags: ['#hanuman', '#jaishreeram', '#bajrangbali', '#hanumanji'],
    kathas: [
      'Baby Hanuman leaps to swallow the sun, thinking it is a fruit',
      'Hanuman leaps across the ocean to Lanka to find Sita',
      'Hanuman carries the whole Sanjeevani mountain to save Lakshmana',
      'Hanuman tears open his chest to show Ram and Sita in his heart',
      'Hanuman\'s burning tail sets Lanka ablaze',
      'Hanuman is reminded of his forgotten powers by Jambavan',
      'Hanuman humbles Bhima as an old monkey whose tail Bhima cannot lift',
      'Hanuman meets Ram for the first time in the forest of Kishkindha',
    ],
    // Authentic but seldom told, each with its source (folk traditions say so):
    // the trend scout (lib/trend-scout.js) chooses among these and `kathas`.
    lesserKnown: [
      'Panchmukhi Hanuman: Hanuman takes five faces to blow out five lamps and kill Ahiravan in Patal (Ramayana regional tradition / folk tradition)',
      'Hanuman meets his son Makardhwaj guarding the gates of Patal (folk tradition)',
      'The sages\' curse: why child Hanuman forgot his own powers until Jambavan reminded him (Valmiki Ramayana, Uttara Kanda)',
      'Hanuman passes the serpent-mother Surasa by growing huge and then becoming tiny (Valmiki Ramayana, Sundara Kanda)',
      'Kalanemi disguises himself as a sage to stop Hanuman on the way to the Sanjeevani (Adhyatma Ramayana / Ramcharitmanas)',
      'Why Hanuman covers himself in sindoor: he sees Sita\'s sindoor and wants Ram to live forever (folk tradition)',
      'Hanuman breaks Sita\'s pearl necklace looking for Ram inside each pearl (folk tradition)',
      'Hanuman writes his own Ramayana on rocks and throws it into the sea so Valmiki\'s stays first (folk tradition)',
      'Sampati, Jatayu\'s elder brother, burned his wings shielding Jatayu from the sun and later finds Sita for the vanaras (Valmiki Ramayana, Kishkindha Kanda)',
      'Why Urmila slept through Lakshmana\'s fourteen years of exile (folk tradition)',
      'Bharat vows to enter the fire if Ram does not return on the very day the fourteen years end, and Hanuman races to tell him (Valmiki Ramayana, Yuddha Kanda / Ramcharitmanas)',
      'Shanta, Ram\'s elder sister, and the sage Rishyashringa whose yagna brought the four princes (Valmiki Ramayana, Bala Kanda)',
      'Why Hanuman is believed to be alive even today, one of the chiranjeevis (Mahabharata / folk tradition)',
    ],
  },
  3: {
    key: 'ganesh', name: 'Ganesh', hindi: 'गणपति बप्पा',
    visual: 'Lord Ganesha with elephant head, modak, his mouse vahana, golden ornaments',
    hashtags: ['#ganpatibappamorya', '#ganesha', '#ganpati', '#vighnaharta'],
    kathas: [
      'Parvati creates Ganesha and he guards her door against Shiva — how he got the elephant head',
      'Ganesha circles his parents to win the race around the world against Kartikeya',
      'Ganesha writes the Mahabharata as Ved Vyasa dictates, breaking his tusk as a pen',
      'The moon laughs at Ganesha and is cursed — why the moon is not seen on Ganesh Chaturthi',
      'Kubera\'s feast — little Ganesha eats everything and is satisfied by one grain from Shiva',
      'How the mouse Mooshak became Ganesha\'s vahana',
      'Ganesha and the old woman\'s simple devotion',
      'Ganesha humbles the proud river Kaveri and Sage Agastya\'s pot',
    ],
    // Authentic but seldom told, each with its source (folk traditions say so):
    // the trend scout (lib/trend-scout.js) chooses among these and `kathas`.
    lesserKnown: [
      'Ganesha swallows the fire-demon Analasura and only durva grass cools him: why durva is offered (Ganesha Purana)',
      'Why Tulsi is never offered to Ganesha: the curse Tulsi and Ganesha gave each other (Brahma Vaivarta Purana)',
      'Ravana carries Shiva\'s Atmalinga, and Ganesha as a cowherd boy sets it down at Gokarna (Shiva Purana / folk tradition)',
      'Ganesha as Vakratunda defeats the demon of jealousy, Matsarasura (Mudgala Purana)',
      'Parashurama\'s axe breaks Ganesha\'s tusk at Kailash and he becomes Ekadanta (Brahmanda Purana)',
      'Ganesha\'s marriage to Riddhi and Siddhi, and why he kept stopping everyone else\'s weddings (Shiva Purana / folk tradition)',
      'The demon Gajamukhasura, struck by Ganesha\'s broken tusk, becomes his mouse Mooshak (Ganesha Purana)',
      'Ganesha and Kartikeya: the fruit of knowledge and why Kartikeya left for the south (Skanda Purana / folk tradition)',
      'Why Ganesha\'s idol is immersed in water after Ganesh Chaturthi (Ganesha Purana / living tradition)',
    ],
  },
  // Thursday: Vishnu. His avatar Shorts (Matsya, Kalki, Kurma) are among the
  // channel's most-viewed.
  4: {
    key: 'vishnu', name: 'Vishnu', hindi: 'भगवान विष्णु',
    visual: 'Lord Vishnu with four arms holding conch, chakra, mace and lotus, resting on Sheshnaag in the cosmic ocean',
    hashtags: ['#vishnu', '#narayan', '#harinarayan', '#dashavatar'],
    kathas: [
      'Matsya avatar — Vishnu as a giant fish saves Manu and the Vedas from the great flood',
      'Kurma avatar — Vishnu becomes a tortoise to hold Mount Mandara during the ocean churning',
      'Narasimha avatar — Vishnu bursts from a pillar to protect the child devotee Prahlad',
      'Vamana avatar — the dwarf who measured the three worlds in three steps from King Bali',
      'Varaha avatar — Vishnu as a boar lifts Mother Earth from the cosmic ocean',
      'Dhruva\'s tapasya — the little boy who became the Pole Star',
      'Gajendra Moksha — Vishnu saves the elephant king from the crocodile',
      'Kalki avatar — the prophecy of Vishnu\'s final avatar on a white horse',
    ],
    // Authentic but seldom told, each with its source (folk traditions say so):
    // the trend scout (lib/trend-scout.js) chooses among these and `kathas`.
    lesserKnown: [
      'Durvasa curses King Ambarisha and Vishnu\'s Sudarshan chakra chases the sage across the three worlds (Bhagavata Purana)',
      'Jaya and Vijaya, Vishnu\'s gatekeepers, are cursed by the four Kumaras and choose three lives as his enemies (Bhagavata Purana)',
      'Sage Bhrigu kicks Vishnu in the chest and Vishnu asks if his foot was hurt (Bhagavata Purana / Padma Purana)',
      'Ajamila calls his son Narayana as he dies and Vishnu\'s messengers stop Yama\'s (Bhagavata Purana)',
      'Vishnu offers his own lotus eye to Shiva to complete a thousand lotuses and receives the Sudarshan chakra (Shiva Purana)',
      'Hayagriva: Vishnu with a horse\'s head brings the stolen Vedas back from the demons Madhu and Kaitabha (Mahabharata / Devi Bhagavata)',
      'Vrinda\'s devotion protects her husband Jalandhara, and why Tulsi is married to Vishnu as Shaligram (Padma Purana / Shiva Purana)',
      'Vishnu becomes Mohini and the demons willingly hand over the nectar (Bhagavata Purana)',
      'Why Vishnu sleeps four months each year, from Devshayani to Dev Uthani Ekadashi (Bhagavata Purana / Padma Purana)',
      'Why we cannot see Sheshnag, on whom the earth is said to rest (Vishnu Purana / Bhagavata Purana)',
    ],
  },
  5: {
    key: 'devi', name: 'Maa Durga and Maa Lakshmi', hindi: 'माँ दुर्गा',
    visual: 'Goddess Durga riding a lion with many arms and weapons, or Goddess Lakshmi on a lotus with gold coins',
    hashtags: ['#maadurga', '#jaimatadi', '#maalakshmi', '#navratri'],
    kathas: [
      'Maa Durga is born from the combined light of the gods and slays Mahishasura',
      'Goddess Lakshmi rises from the churning of the ocean',
      'Maa Kali\'s fierce form and the demon Raktabeej',
      'Sati\'s sacrifice and the Shakti Peethas',
      'Maa Lakshmi visits the home of a poor but honest devotee on Diwali night',
      'Shailaputri — Parvati is reborn as the daughter of the Himalaya',
      'Maa Vaishno Devi and Bhairavnath',
      'Why Lakshmi chose Vishnu at the ocean churning',
    ],
    // Authentic but seldom told, each with its source (folk traditions say so):
    // the trend scout (lib/trend-scout.js) chooses among these and `kathas`.
    lesserKnown: [
      'Kaushiki emerges from Parvati\'s body to destroy the demon brothers Shumbha and Nishumbha (Devi Mahatmya)',
      'Chamunda kills the demon generals Chanda and Munda and gets her name (Devi Mahatmya)',
      'Shakambhari: the goddess sheds tears for a hundred years to end a famine and feeds the world with vegetables (Devi Bhagavata Purana)',
      'Bhramari Devi becomes a swarm of bees to kill the demon Arunasura, whom no two- or four-legged creature could kill (Devi Bhagavata Purana)',
      'Durvasa\'s garland falls from Indra\'s elephant and Lakshmi leaves the heavens (Vishnu Purana)',
      'Annapurna: Shiva calls food an illusion, Parvati disappears, and the world starves until Shiva begs from her (folk tradition / Annapurna katha)',
      'Kamakhya: where Sati\'s body fell, and why the temple closes for three days a year (Kalika Purana / folk tradition)',
      'The goddess Lakshmi is cursed to be born as a mare and finds Vishnu again as Hayagriva (Devi Bhagavata Purana)',
    ],
  },
  // Saturday: Shani Dev, whose best-known kathas are with Hanuman.
  6: {
    key: 'shani', name: 'Shani Dev', hindi: 'शनि देव',
    visual: 'Shani Dev in dark blue robes riding a crow, solemn and just, with Lord Hanuman',
    hashtags: ['#shanidev', '#jaishanidev', '#hanuman', '#bhakti'],
    kathas: [
      'Hanuman frees Shani Dev from Ravana\'s prison and Shani promises to spare his devotees',
      'King Vikramaditya\'s test by Shani Dev',
      'Why oil is offered to Shani Dev — Hanuman heals his wounds',
      'Shani Dev\'s gaze falls on baby Ganesha',
      'Shani Dev tests the honest woodcutter',
      'Shani Dev\'s birth — son of Surya and Chhaya',
      'Raja Harishchandra\'s trials of truth',
      'Pippalada and Shani Dev — the sage who questioned the planets',
    ],
    // Authentic but seldom told, each with its source (folk traditions say so):
    // the trend scout (lib/trend-scout.js) chooses among these and `kathas`.
    lesserKnown: [
      'King Dasharatha confronts Shani Dev in the sky and wins his promise with the Shani stotra (Padma Purana)',
      'Why Shani Dev limps: the quarrel with Yama and Chhaya\'s curse (Brahma Vaivarta Purana / folk tradition)',
      'Shani Dev\'s gaze makes even Shiva hide as an elephant for a day (folk tradition)',
      'How Shani came to Shingnapur, the village with no doors (folk tradition)',
      'King Vikramaditya, cursed by Shani, loses everything and serves at an oil press (folk tradition, Shani Mahatmya)',
      'Pippalada\'s anger turns on Shani for his father\'s death, and Shiva makes peace between them (Shiva Purana / folk tradition)',
    ],
  },
};

const GENERAL_HASHTAGS = ['#bhakti', '#sanatandharma', '#hindu', '#storybyte'];

/** Weekday in India (IST): the daily job runs in the small hours of the
 *  morning IST, which is still the previous day in UTC. */
function istWeekday(now = new Date()) {
  return new Date(now.getTime() + 5.5 * 3600 * 1000).getUTCDay();
}

/** `dateStr` (YYYY-MM-DD) plus `n` days. */
function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * Weekdays whose deity is replaced, from what the Shorts' views say
 * (reports/social, Nov 2026, average views per Short: Hanuman 201, Ganesh 157,
 * Vishnu 116, Shiva 77, Durga 66, Shani 22, Krishna 16). Saturday is
 * Hanuman's day by custom too; Sunday goes to Ganesh. Krishna still leads
 * the Mahabharat every Monday. DEITY_DAYS (repo variable) overrides:
 * "6:hanuman,0:ganesh"; "none" keeps every weekday's own deity.
 */
const DEITY_DAYS = String(process.env.DEITY_DAYS || '6:hanuman,0:ganesh').trim() === 'none' ? {}
  : Object.fromEntries(String(process.env.DEITY_DAYS || '6:hanuman,0:ganesh').split(',')
    .map((x) => x.trim().split(':')).filter(([d, k]) => /^[0-6]$/.test(d) && k).map(([d, k]) => [Number(d), k.trim()]));

/** A date's deity and katha. Everything keys off the run's India date
 *  (YYYY-MM-DD), so the katha is stable across retries of the same day and
 *  tomorrow's is simply date + 1. */
function deityOfDay(dateStr) {
  const weekday = new Date(`${dateStr}T00:00:00Z`).getUTCDay();
  const swapped = DEITY_DAYS[weekday];
  const deity = swapped ? Object.values(DEITIES).find((d) => d.key === swapped) || DEITIES[weekday] : DEITIES[weekday];
  const week = Math.floor(Date.parse(`${dateStr}T00:00:00Z`) / (7 * 86400000));
  // A deity's second day in the week tells a katha from the other half of
  // its list, so the two days never tell the same one.
  const offset = swapped && deity !== DEITIES[weekday] ? Math.floor(deity.kathas.length / 2) : 0;
  return { ...deity, katha: deity.kathas[(week + offset) % deity.kathas.length] };
}

/** Today's date in India (YYYY-MM-DD) — see istWeekday. */
function istDate(now = new Date()) {
  return new Date(now.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

// Navratri: each of the nine days is devoted to one of the nine forms of
// Durga (Navadurga), and that day's form is what devotees search for
// ("मां शैलपुत्री की कथा" tops YouTube's suggestions on day 1). Chaitra
// (spring) and Sharad (autumn) Navratri both follow it.
const NAVADURGA = [
  ['Shailputri', 'माँ शैलपुत्री', 'daughter of the mountain king Himavan, riding the bull Nandi, trident and lotus in her hands', 'how Sati was reborn as Shailputri, daughter of the Himalaya, after her sacrifice at Daksha\'s yagna'],
  ['Brahmacharini', 'माँ ब्रह्मचारिणी', 'barefoot ascetic goddess in white, rosary and water pot, deep in meditation in a forest', 'Parvati\'s thousands of years of tapasya as Brahmacharini to win Shiva'],
  ['Chandraghanta', 'माँ चंद्रघंटा', 'golden goddess riding a tiger, a half-moon shaped like a bell on her forehead, ten arms with weapons', 'how Chandraghanta\'s bell-like roar terrified the demons and calmed Shiva\'s wedding procession'],
  ['Kushmanda', 'माँ कूष्मांडा', 'radiant eight-armed goddess on a lion, glowing like the sun, creating the cosmos with her smile', 'how Kushmanda created the universe with her smile when there was only darkness'],
  ['Skandamata', 'माँ स्कंदमाता', 'mother goddess on a lion holding baby Kartikeya (Skanda) in her lap, lotus flowers', 'Skandamata, mother of Kartikeya, and how her son defeated the demon Tarakasura'],
  ['Katyayani', 'माँ कात्यायनी', 'fierce warrior goddess on a lion, sword raised, born in Sage Katyayan\'s ashram', 'how Katyayani was born to Sage Katyayan and slew Mahishasura'],
  ['Kalaratri', 'माँ कालरात्रि', 'dark fierce goddess riding a donkey, flowing hair, fiery breath, protecting her devotees', 'how Kalaratri destroyed the demon Raktabeej, whose every drop of blood spawned a new demon'],
  ['Mahagauri', 'माँ महागौरी', 'serene goddess in pure white riding a white bull, glowing like the moon', 'how Parvati\'s tapasya-darkened skin was washed in the Ganga by Shiva and she became radiant Mahagauri'],
  ['Siddhidatri', 'माँ सिद्धिदात्री', 'goddess seated on a lotus granting the eight siddhis, devotees and gods bowing before her', 'how Siddhidatri granted Shiva the eight siddhis, making him Ardhanarishvara'],
];

// Each Navratri's first day (Drik Panchang). Refresh yearly alongside
// occasions.js.
const NAVRATRIS = [
  { start: '2026-10-11', name: 'Navratri', hashtag: '#navratri' },
  { start: '2027-04-07', name: 'Chaitra Navratri', hashtag: '#chaitranavratri' },
  { start: '2027-09-30', name: 'Navratri', hashtag: '#navratri' },
];

/** That date's Navadurga form (as a deity-of-the-day) during a Navratri, else null. */
function navratriDeity(dateIst) {
  for (const n of NAVRATRIS) {
    const day = Math.round((Date.parse(`${dateIst}T00:00:00Z`) - Date.parse(`${n.start}T00:00:00Z`)) / 86400000);
    if (day < 0 || day > 8) continue;
    const [name, hindi, visual, katha] = NAVADURGA[day];
    return {
      key: 'devi', name: `Maa ${name} (${n.name} day ${day + 1})`, hindi, visual, katha,
      hashtags: [n.hashtag, '#jaimatadi', `#maa${name.toLowerCase()}`, '#maadurga'],
    };
  }
  return null;
}

/**
 * A festival day's katha (occasions.js) in the shape of a deity-of-the-day,
 * so the writer, cover and video treat it like any other katha. `eve` picks
 * the festival's best-known katha, posted the afternoon before.
 */
function festivalDeity(occasion, eve = false) {
  const katha = eve ? occasion.eveKatha : occasion.katha;
  if (!katha) return null;
  return {
    key: occasion.deity || 'festival', name: occasion.name, hindi: occasion.hindi || occasion.name,
    visual: occasion.visual, katha, hashtags: occasion.hashtags || [occasion.hashtag].filter(Boolean),
  };
}

// A festival's katha goes out BEFORE it: a new Short takes a day or three to
// be picked up, so a katha posted the evening before was still warming up
// when people searched on the day. One katha Short per festival: the
// best-known (eveKatha, else katha) two days before, on the first free Short
// day in its order of preference (days before the festival). The day before
// is an ordinary day (Dec 2026: one festival Short is enough). The year's biggest
// festivals (`top`) claim their days first; a cluster (Dhanteras, Diwali,
// Govardhan, Bhai Dooj) then spreads back over the days before it.
// The year's biggest festivals (`top`) also get a "why" Short about a week
// ahead (the niche's top channel posted Dhanteras 8 days early: 8M views),
// once every festival's two kathas have their days.
const FESTIVAL_LEAD = { eve: [2, 3, 1], why: [7, 6, 8, 5] };

const DEITY_ALIASES = { ganesha: 'ganesh', lakshmi: 'devi', parvati: 'devi', saraswati: 'devi', durga: 'devi' };
/** A deity of DEITIES by key (or a festival's alias: ganesha, lakshmi…), or null. */
function deityByKey(key) {
  const k = DEITY_ALIASES[key] || key;
  return Object.values(DEITIES).find((d) => d.key === k) || null;
}

/**
 * Which festival katha is told on which day, around `date`:
 * Map(date → { deity, occasion, festivalOn, lead: 'eve' | 'katha' }).
 * `isShortDay(date)`: days a Short goes out (lib/posting-plan.js postsShort);
 * a lead post only takes those. Navratri days are its own forms'.
 */
function festivalPlan(date, { isShortDay = () => true } = {}) {
  const { OCCASIONS } = require('../occasions');
  const near = (d) => { const k = (Date.parse(`${d}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / 86400000; return k >= -5 && k <= 20; };
  const festivals = OCCASIONS.filter((o) => o.genre === 'devotional' && (o.eveKatha || o.katha) && near(o.date))
    .sort((a, b) => Number(Boolean(b.top)) - Number(Boolean(a.top)) || a.date.localeCompare(b.date));
  const plan = new Map();
  const claim = (o, lead) => {
    const day = FESTIVAL_LEAD[lead].map((n) => addDays(o.date, -n))
      .find((d) => !plan.has(d) && isShortDay(d) && !navratriDeity(d));
    if (day) plan.set(day, { deity: festivalDeity(o, Boolean(o.eveKatha)), occasion: o, festivalOn: o.date, lead, ...(lead === 'why' && { format: 'fact' }) });
  };
  for (const o of festivals) claim(o, 'eve');
  for (const o of festivals.filter((f) => f.top && (f.eveKatha || f.katha))) claim(o, 'why');
  return plan;
}

/**
 * What a day's devotional story is about (`date`: the run's India date):
 *  1. a festival's katha on its lead day (festivalPlan): two days before it
 *     (and the biggest festivals' "why" Short about a week before);
 *  2. during Navratri, that day's form of Durga;
 *  3. a festival day whose katha wasn't told ahead (no Short day free): its
 *     katha today;
 *  4. the festival day itself, its kathas already out: a seldom-told katha
 *     of the festival's deity (`festivalToday`, the scout picks it);
 *  5. the eve of a monthly vrat (lib/hindu-days.js: Ekadashi, Pradosh,
 *     Sankashti, Purnima, Amavasya tomorrow): a katha of that vrat;
 *  6. otherwise the weekday's deity and this week's katha.
 * The deity is always the calendar's, so tomorrow's teaser can name it; the
 * trend scout (lib/trend-scout.js) only picks which of its kathas to tell.
 */
function kathaOfDay(date, { isShortDay } = {}) {
  const { getOccasion } = require('../occasions');
  const occasion = getOccasion(date);
  const devotional = occasion?.genre === 'devotional' ? occasion : undefined;
  const plan = festivalPlan(date, { isShortDay });
  const lead = plan.get(date);
  if (lead) return lead;
  const navratri = navratriDeity(date);
  if (navratri) return { deity: navratri, occasion: devotional };
  if (devotional) {
    const toldAhead = [...plan.values()].some((p) => p.occasion === devotional && p.lead === 'eve');
    const festival = festivalDeity(devotional);
    if (festival && !toldAhead) return { deity: festival, occasion: devotional };
    const own = deityByKey(devotional.deity);
    if (own) {
      const pool = own.lesserKnown?.length ? own.lesserKnown : own.kathas;
      const week = Math.floor(Date.parse(`${date}T00:00:00Z`) / (7 * 86400000));
      return { deity: { ...own, katha: pool[week % pool.length] }, festivalToday: devotional };
    }
    if (!festival) return { occasion: devotional };
  }
  const vrat = monthlyEve(date);
  if (vrat) return vrat;
  return { deity: deityOfDay(date) };
}

/** The eve of a monthly vrat (tomorrow is Ekadashi…), as a katha slot, or null. */
function monthlyEve(date) {
  let found;
  try {
    found = require('./hindu-days').monthlyDaysOn(addDays(date, 1))[0];
  } catch {
    return null; // no astronomy-engine: the weekday deity as before
  }
  const base = found && deityByKey(found.deity);
  if (!base) return null;
  const week = Math.floor(Date.parse(`${date}T00:00:00Z`) / (7 * 86400000));
  return {
    deity: { ...base, katha: found.kathas[week % found.kathas.length], kathas: found.kathas,
      hashtags: [...found.hashtags, ...base.hashtags].slice(0, 4) },
    vrat: { key: found.key, name: found.name, hindi: found.hindi, date: addDays(date, 1), paksha: found.paksha },
  };
}

/** Tomorrow's katha, as tomorrow's daily run will choose it. */
function nextKatha(date, opts) {
  return kathaOfDay(addDays(date, 1), opts);
}

/**
 * The katha for the afternoon before `festivalDate`, or null when no
 * festival with an eve katha falls on that date. The festival-eve run
 * (FESTIVAL_EVE) posts it, a day ahead of the people searching for it.
 */
function eveKathaOf(festivalDate) {
  const { OCCASIONS } = require('../occasions');
  const occasion = OCCASIONS.find((o) => o.date === festivalDate && o.genre === 'devotional' && o.eveKatha);
  return occasion ? { deity: festivalDeity(occasion, true), occasion } : null;
}

/**
 * The festival a Sunday long video should tell, from that Sunday and the
 * six days after it (a long video takes days to be found in search): one of
 * the year's biggest if the week has one, else the nearest. Returns
 * { deity, katha } with the festival's best-known katha, or null.
 */
function festivalOfWeek(sundayDate) {
  const week = [0, 1, 2, 3, 4, 5, 6].map((i) => eveKathaOf(addDays(sundayDate, i))).filter(Boolean);
  // One of the year's biggest (`top`) wins the week; else the nearest.
  const eve = week.find((e) => e.occasion.top) || week[0];
  return eve ? { deity: eve.deity, katha: eve.deity.katha } : null;
}

/** One line describing a katha slot, for prompts. `chosenLater`: the trend
 *  scout picks the katha on the day, so only the deity (or the vrat) is named. */
function describeKatha({ deity, occasion, vrat, lead }, { chosenLater = false } = {}) {
  if (deity && chosenLater && !lead && !occasion) {
    return vrat ? `${vrat.hindi} की कथा (${deity.hindi})` : `${deity.name} (${deity.hindi}): a seldom-told katha`;
  }
  if (deity) return `${deity.name} (${deity.hindi}): ${deity.katha}`;
  return occasion ? `the festival ${occasion.name}` : '';
}

module.exports = {
  DEITIES, GENERAL_HASHTAGS, istWeekday, istDate, addDays, deityOfDay, deityByKey, navratriDeity, festivalDeity, festivalPlan,
  kathaOfDay, nextKatha, monthlyEve, eveKathaOf, festivalOfWeek, describeKatha,
};
