/**
 * Splits a katha's narration into explainer beats: which sentences each beat
 * covers, its gold title word, list chips, backdrop and the characters on
 * screen (with who is talking). Asks the story model for the storyboard; any
 * reply that doesn't validate, or no model at all, falls back to a plan
 * built from the text itself (names found in each beat, the deity's usual
 * setting), so a Short always gets beats.
 */
const { CAST, CAST_KEYS, castIn } = require('./characters');
const { BG_KEYS } = require('./backgrounds');
const { PROP_KEYS, propsIn } = require('./props');

const POSES = ['stand', 'talk', 'point', 'namaste', 'bless', 'fallen'];
// Stand-ins for people without a key of their own.
const GENERIC = new Set(['sage', 'king', 'queen', 'devotee', 'devotee_woman', 'child', 'demon', 'silhouette', 'bible_man', 'bible_woman']);
// The daily deity (lib/devotional-calendar.js) -> cast key and usual setting.
const DEITY_CAST = { jesus: 'jesus', ram: 'ram', krishna: 'krishna', shiva: 'shiva', hanuman: 'hanuman', ganesh: 'ganesha', vishnu: 'vishnu', devi: 'durga', shani: 'shani' };
const DEITY_BG = { jesus: 'jerusalem', ram: 'forest', krishna: 'river', shiva: 'kailash', hanuman: 'forest', ganesh: 'temple', vishnu: 'ocean', devi: 'temple', shani: 'night' };
const BG_HINTS = {
  night: 'starry night, mystery', dusk: 'dusk mountains with flags, a camp', battlefield: 'battle, war', palace: 'royal court, throne hall',
  glow: 'dark dramatic glow, a question', sunburst: 'divine reveal, blessing, happy ending', lanka: 'golden Lanka city', kailash: 'Mount Kailash, Shiva',
  forest: 'forest, exile, ashram', river: 'river bank, Yamuna, Ganga, ghat', temple: 'temple, puja', ocean: 'cosmic milk ocean, Vaikuntha',
  heaven: 'heaven, the gods, angels, clouds', jerusalem: 'Jerusalem, the temple, a city', desert: 'desert, the wilderness', sea: 'sea shore, ocean crossing, Ram Setu, Dwarka by the sea', village: 'village, home, Gokul', yamlok: 'Yamlok, death, the underworld',
};

function sentencesOf(text, language = 'hi') {
  const ends = language === 'en' ? /(?<=[.!?]["”’]?)\s+/ : /(?<=[।॥!?]["”’]?)\s+/;
  return String(text || '').replace(/\s+/g, ' ').trim().split(ends).filter(Boolean);
}
const wordsOf = (s) => String(s).split(/\s+/).filter(Boolean);

// Krishna's childhood leelas show him as Bal Krishna (as lib/iconography.js does for the pictures).
const CHILDHOOD = /यशोदा|गोकुल|माखन|कान्हा|बाल\s?कृष्ण|लड्डू गोपाल|पूतना|कालिया|गोवर्धन|नंद बाबा|ऊखल|दामोदर|Yashoda|Gokul|Bal Krishna|butter|Putana|Kaliya|Govardhan|Damodar/i;
function childKrishna(beats, about) {
  if (!CHILDHOOD.test(about)) return beats;
  beats.forEach((b) => b.chars.forEach((c) => { if (c.key === 'krishna') c.key = 'balkrishna'; }));
  return beats;
}

/** Clean a model plan against the sentences; null when it can't be used. */
function validate(raw, sentences) {
  const beats = Array.isArray(raw?.beats) ? raw.beats : null;
  if (!beats?.length) return null;
  const out = [];
  let next = 0;
  for (const b of beats) {
    const from = Number(b.from);
    const to = Number(b.to ?? b.from);
    if (!Number.isInteger(from) || !Number.isInteger(to) || from !== next || to < from || to >= sentences.length) return null;
    next = to + 1;
    const chars = (Array.isArray(b.chars) ? b.chars : [])
      .map((c) => ({ key: String(c.key || c).trim(), pose: POSES.includes(c.pose) ? c.pose : 'stand' }))
      .filter((c) => CAST_KEYS.includes(c.key)).slice(0, 3);
    out.push({
      from, to,
      title: typeof b.title === 'string' ? b.title.trim().slice(0, 24) : '',
      chips: (Array.isArray(b.chips) ? b.chips : []).map((c) => String(c).trim().slice(0, 28)).filter(Boolean).slice(0, 3),
      bg: BG_KEYS.includes(b.bg) ? b.bg : null,
      chars,
      gold: (Array.isArray(b.gold) ? b.gold : []).map((g) => String(g).trim()).filter(Boolean).slice(0, 4),
      props: (Array.isArray(b.props) ? b.props : []).map((p) => String(p).trim()).filter((p) => PROP_KEYS.includes(p)).slice(0, 2),
    });
  }
  if (next !== sentences.length) return null;
  return out;
}

// Place words in a beat that pick its backdrop in the text-only plan.
const PLACE_BG = [
  [/रणभूमि|युद्ध|लड़ाई|रण\b/, 'battlefield'], [/लंका/, 'lanka'], [/महल|राजसभा|दरबार|सिंहासन|राजमहल/, 'palace'],
  [/कैलाश/, 'kailash'], [/वन|जंगल|आश्रम|वनवास/, 'forest'], [/नदी|गंगा|यमुना|घाट|सरयू/, 'river'], [/मंदिर|पूजा|आरती/, 'temple'],
  [/स्वर्ग|देवलोक|इंद्रलोक/, 'heaven'], [/गाँव|गांव|गोकुल|घर/, 'village'], [/यमलोक|मृत्यु|मौत|नरक/, 'yamlok'],
  [/क्षीरसागर|वैकुंठ/, 'ocean'], [/समुद्र|सागर|सेतु|द्वारका|तट|किनारे/, 'sea'], [/रात|अँधेरे|अंधेरे/, 'night'],
  // English narration (the Life of Jesus).
  [/\b(Jerusalem|temple|city)\b/i, 'jerusalem'], [/\b(desert|wilderness)\b/i, 'desert'], [/\b(Galilee|sea|lake|boat|storm)\b/i, 'sea'],
  [/\b(Jordan|river)\b/i, 'river'], [/\b(garden|Gethsemane|olive)\b/i, 'forest'], [/\b(heaven|angels?)\b/i, 'heaven'],
  [/\b(night|dark|star)\b/i, 'night'], [/\b(mountain|hill|Mount|Golgotha|Calvary)\b/i, 'desert'], [/\b(village|Nazareth|Bethany|Bethlehem|house)\b/i, 'village'],
];
// Backdrops for an English (Life of Jesus) series: the others carry Indian
// details (flags, bunting, a Hindu temple, Kailash, Lanka). Any other pick is
// swapped for the nearest fitting one.
const EN_BGS = ['night', 'glow', 'sunburst', 'forest', 'river', 'heaven', 'village', 'sea', 'jerusalem', 'desert'];
// An English (Gospel) story never shows the Hindu generic figures (tilak,
// saree, mukut): the Life of Jesus Short's first test drew Nain's widow as one.
const EN_PEOPLE = { devotee: 'bible_man', devotee_woman: 'bible_woman', sage: 'pharisee', king: 'bible_man', queen: 'bible_woman', demon: 'satan' };
const EN_SWAP = { palace: 'jerusalem', temple: 'jerusalem', lanka: 'jerusalem', dusk: 'desert', kailash: 'desert', battlefield: 'desert', ocean: 'sea', yamlok: 'night' };
const placeBg = (text) => (PLACE_BG.find(([re]) => re.test(text)) || [])[1] || null;

/** A plan from the text alone: ~20 words a beat, the people named in it. */
function fallbackPlan(sentences, { deityKey, title } = {}) {
  const lead = DEITY_CAST[deityKey] || null;
  const home = DEITY_BG[deityKey] || 'night';
  const beats = [];
  let cur = null;
  sentences.forEach((s, i) => {
    if (!cur) cur = { from: i, to: i, words: 0 };
    cur.to = i;
    cur.words += wordsOf(s).length;
    if (cur.words >= 18 || i === sentences.length - 1) {
      beats.push(cur);
      cur = null;
    }
  });
  // The story's own setting carries over between beats until a new place is named.
  let setting = placeBg(`${title} ${sentences.join(' ')}`) || home;
  return beats.map((b, i) => {
    const text = sentences.slice(b.from, b.to + 1).join(' ');
    const named = castIn(text);
    let keys = named.filter((k) => !['devotee', 'devotee_woman', 'child'].includes(k) || named.length === 1).slice(0, 2);
    if (!keys.length && lead) keys = [lead];
    const speaking = /["“]/.test(text);
    const last = i === beats.length - 1;
    setting = placeBg(text) || setting;
    return {
      from: b.from, to: b.to,
      title: '',
      chips: [],
      bg: last ? 'sunburst' : i === 0 ? 'glow' : setting,
      chars: keys.map((key, j) => ({ key, pose: last ? 'bless' : speaking && j === 0 ? 'talk' : 'stand' })),
      gold: [],
      props: propsIn(text),
    };
  });
}

function prompt(sentences, { title, context, first = true, last = true, cast: castList, language = 'hi' }) {
  const lang = language === 'en' ? 'English' : 'Hindi';
  const cast = CAST_KEYS.filter((k) => k !== 'silhouette').map((k) => `${k}${CAST[k].hi.length ? ` (${CAST[k].hi.slice(0, 2).join('/')})` : ''}`).join(', ');
  const bgs = BG_KEYS.filter((k) => language !== 'en' || EN_BGS.includes(k)).map((k) => `${k} = ${BG_HINTS[k]}`).join('; ');
  return {
    sys: `You storyboard ${lang} devotional story videos in a flat 2D explainer-animation style. Reply with JSON only.`,
    user: [
      `Katha: ${title}${context ? ` (${context})` : ''}`,
      'Narration, numbered by sentence:',
      ...sentences.map((s, i) => `${i}. ${s}`),
      '',
      'Group the sentences, in order, into beats of 1-2 sentences (about 4-7 seconds each). Every sentence belongs to exactly one beat.',
      'Krishna as a child (Gokul, Yashoda, makhan, Kanha, Putana, Kaliya, Govardhan) is balkrishna, not krishna.',
      'For each beat give:',
      '- "from", "to": its first and last sentence numbers;',
      `- "title": 0-3 ${lang} words drawn big and gold mid-screen, naming the idea of the beat (a name, place, number or key word from the narration), or "" — about every second beat;`,
      `- "chips": 0-3 very short ${lang} labels (max 4 words each) only when the beat lists things (lessons, boons, rules, steps), else [];`,
      `- "bg": one of: ${bgs};`,
      '- "chars": 0-3 characters on screen, each {"key","pose"}; pose is talk (speaking in this beat), stand, point, namaste (praying, bowing), bless (a deity granting a boon) or fallen (lying down, dead, defeated);',
      '- "gold": 1-3 key words exactly as they appear in the beat\'s sentences (names, numbers, places);',
      `- "props": 0-2 story objects on screen when the beat is about them, from: ${PROP_KEYS.join(', ')} (govardhan = the hill Krishna lifts, ganga = only the river Ganga descending from the sky to earth (Bhagiratha, Shiva's hair) — never when Ganga appears as a woman, fire = yagna/havan/pyre, amrit = the pot of nectar, brahmand = the whole universe shown, e.g. inside Krishna's mouth or in a vishwaroop), else [].`,
      `Character keys (use only these): ${cast}.`,
      language === 'en'
        ? 'Use the generic keys (bible_man, bible_woman, child, shepherd, roman_soldier, pharisee) only for people without their own key — a named character always keeps their own key in every beat, so they look the same throughout. Never the Indian figures (sage, king, queen, devotee, devotee_woman, demon).'
        : 'Use the generic keys (sage, king, queen, devotee, devotee_woman, child, demon) only for people without their own key — a named character always keeps their own key in every beat, so they look the same throughout.',
      ...(first ? ['The first beat is the curiosity teaser (the first one or two sentences): show the story\'s CLIMAX there — the ' +
        'characters, pose and props of its most astonishing later moment, not its beginning — on a dramatic backdrop (glow or ' +
        'night), with a 2-4 word gold title naming the mystery. The story itself starts in the next beat.'] : ['These sentences continue a longer story; keep its setting and characters consistent.']),
      'The story is told as a mystery: the beat where its opening question is finally answered gets a gold title naming the answer, and a turn in the story (लेकिन तभी…) gets a new backdrop or pose, so the picture changes with the story.',
      ...(last ? ['The last beat ends warm (sunburst or heaven).'] : []),
      ...(castList ? [`This story's own characters, in order of preference: ${castList}.`] : []),
      'JSON: {"beats":[{"from":0,"to":0,"title":"","chips":[],"bg":"glow","chars":[{"key":"shiva","pose":"talk"}],"gold":["शिव"],"props":[]}]}',
    ].join('\n'),
  };
}

/**
 * Plans the beats for `text`. `ask(sys, user)` returns the model's JSON text
 * (or throws); pass null to skip the model. Returns { sentences, beats, source }.
 */
// A long episode is storyboarded ~20 sentences at a time: one reply for 300
// sentences runs past what the models return in one go, and in Mahabharat
// episode 1's first full run 2 of 5 thirty-sentence pieces came back cut off
// or invalid. A piece that still fails is split in half and tried again.
const CHUNK = 20;

async function planChunk(sentences, ask, opts) {
  const { sys, user } = prompt(sentences, opts);
  const raw = await ask(sys, user);
  const parsed = typeof raw === 'string' ? JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)) : raw;
  return validate(parsed, sentences);
}

async function planBeats(text, { ask, title = '', context = '', deityKey, cast, language = 'hi' } = {}) {
  const sentences = sentencesOf(text, language);
  const about = `${title} ${context} ${text}`;
  const lead = DEITY_CAST[deityKey];
  const finish = (beats) => {
    beats.forEach((b) => {
      if (language === 'en' && b.bg && !EN_BGS.includes(b.bg)) b.bg = EN_SWAP[b.bg] || 'desert';
      if (language === 'en') b.chars.forEach((c) => { c.key = EN_PEOPLE[c.key] || c.key; });
      const said = sentences.slice(b.from, b.to + 1).join(' ');
      // A named character drawn as a generic one (Shantanu as "king") would
      // look like two different people: swap in the character the beat names.
      const named = castIn(said).filter((k) => !GENERIC.has(k));
      b.chars.forEach((c) => {
        if (!GENERIC.has(c.key)) return;
        const swap = named.find((k) => !b.chars.some((o) => o.key === k));
        if (swap) c.key = swap;
      });
      // The descending-Ganga waterfall only when Ganga comes down from the
      // sky, never when Ganga stands in the scene as a woman.
      if (b.props?.includes('ganga') && (b.chars.some((c) => c.key === 'ganga') || !/अवतरण|उतर|धरती पर|जटा|स्वर्ग से|आकाश से/.test(said))) {
        b.props = b.props.filter((k) => k !== 'ganga');
      }
    });
    // A beat with nobody on screen gets the katha's deity.
    beats.forEach((b) => { if (!b.bg) b.bg = DEITY_BG[deityKey] || 'night'; });
    if (lead) beats.forEach((b, i) => { if (!b.chars.length && i > 0 && b.bg !== 'lanka' && !b.props?.length) b.chars = [{ key: lead, pose: 'stand' }]; });
    return childKrishna(beats, about);
  };
  if (ask) {
    const chunks = [];
    for (let i = 0; i < sentences.length; i += CHUNK) chunks.push([i, sentences.slice(i, i + CHUNK)]);
    // A last chunk of a few sentences joins the one before.
    if (chunks.length > 1 && chunks[chunks.length - 1][1].length < 8) {
      const [, tail] = chunks.pop();
      chunks[chunks.length - 1][1].push(...tail);
    }
    const beats = [];
    let fromModel = 0;
    for (const [k, [offset, part]] of chunks.entries()) {
      const opts = { title, context, first: k === 0, last: k === chunks.length - 1, cast, language };
      const attempt = async (sents) => {
        try {
          return await planChunk(sents, ask, opts);
        } catch (e) {
          console.warn(`  ⚠️  Explainer plan for ${sents.length} sentences failed (${e.message.slice(0, 80)})`);
          return null;
        }
      };
      let planned = await attempt(part);
      if (!planned && part.length > 4) {
        // Half the size, each half on its own.
        const mid = Math.ceil(part.length / 2);
        const [a, b] = [await attempt(part.slice(0, mid)), await attempt(part.slice(mid))];
        if (a && b) planned = [...a, ...b.map((x) => ({ ...x, from: x.from + mid, to: x.to + mid }))];
      }
      if (planned) fromModel++;
      else console.warn(`  ⚠️  Explainer plan for sentences ${offset}-${offset + part.length - 1}: using the text-only plan there`);
      const local = planned || fallbackPlan(part, { deityKey, title });
      beats.push(...local.map((b) => ({ ...b, from: b.from + offset, to: b.to + offset })));
    }
    if (fromModel) return { sentences, beats: finish(beats), source: fromModel === chunks.length ? 'model' : `model ${fromModel}/${chunks.length}` };
  }
  return { sentences, beats: finish(fallbackPlan(sentences, { deityKey, title })), source: 'fallback' };
}

module.exports = { planBeats, sentencesOf, fallbackPlan, validate, DEITY_CAST };
