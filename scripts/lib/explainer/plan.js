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

const POSES = ['stand', 'talk', 'point', 'namaste', 'bless', 'fallen'];
// The daily deity (lib/devotional-calendar.js) -> cast key and usual setting.
const DEITY_CAST = { krishna: 'krishna', shiva: 'shiva', hanuman: 'hanuman', ganesh: 'ganesha', vishnu: 'vishnu', devi: 'durga', shani: 'shani' };
const DEITY_BG = { krishna: 'river', shiva: 'kailash', hanuman: 'forest', ganesh: 'temple', vishnu: 'ocean', devi: 'temple', shani: 'night' };
const BG_HINTS = {
  night: 'starry night, mystery', dusk: 'dusk mountains with flags, a camp', battlefield: 'battle, war', palace: 'royal court, throne hall',
  glow: 'dark dramatic glow, a question', sunburst: 'divine reveal, blessing, happy ending', lanka: 'golden Lanka city', kailash: 'Mount Kailash, Shiva',
  forest: 'forest, exile, ashram', river: 'river bank, Yamuna, Ganga, ghat', temple: 'temple, puja', ocean: 'cosmic milk ocean, Vaikuntha',
  heaven: 'heaven, the gods, clouds', village: 'village, home, Gokul', yamlok: 'Yamlok, death, the underworld',
};

function sentencesOf(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().split(/(?<=[।॥!?]["”’]?)\s+/).filter(Boolean);
}
const wordsOf = (s) => String(s).split(/\s+/).filter(Boolean);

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
  [/क्षीरसागर|वैकुंठ|समुद्र|सागर/, 'ocean'], [/रात|अँधेरे|अंधेरे/, 'night'],
];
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
    };
  });
}

function prompt(sentences, { title, context }) {
  const cast = CAST_KEYS.filter((k) => k !== 'silhouette').map((k) => `${k}${CAST[k].hi.length ? ` (${CAST[k].hi.slice(0, 2).join('/')})` : ''}`).join(', ');
  const bgs = BG_KEYS.map((k) => `${k} = ${BG_HINTS[k]}`).join('; ');
  return {
    sys: 'You storyboard short Hindi devotional katha videos in a flat 2D explainer-animation style. Reply with JSON only.',
    user: [
      `Katha: ${title}${context ? ` (${context})` : ''}`,
      'Narration, numbered by sentence:',
      ...sentences.map((s, i) => `${i}. ${s}`),
      '',
      'Group the sentences, in order, into beats of 1-2 sentences (about 5-9 seconds each). Every sentence belongs to exactly one beat.',
      'For each beat give:',
      '- "from", "to": its first and last sentence numbers;',
      '- "title": 0-3 Hindi words drawn big and gold mid-screen, naming the idea of the beat (a name, place, number or key word from the narration), or "" — about every second beat;',
      '- "chips": 0-3 very short Hindi labels (max 4 words each) only when the beat lists things (lessons, boons, rules, steps), else [];',
      `- "bg": one of: ${bgs};`,
      '- "chars": 0-3 characters on screen, each {"key","pose"}; pose is talk (speaking in this beat), stand, point, namaste (praying, bowing), bless (a deity granting a boon) or fallen (lying down, dead, defeated);',
      '- "gold": 1-3 key words exactly as they appear in the beat\'s sentences (names, numbers, places).',
      `Character keys (use only these): ${cast}.`,
      'Use the generic keys (sage, king, queen, devotee, devotee_woman, child, demon) for people without their own key.',
      'The first beat is the hook: a dramatic backdrop (glow or night). The last beat ends warm (sunburst or heaven).',
      'JSON: {"beats":[{"from":0,"to":0,"title":"","chips":[],"bg":"glow","chars":[{"key":"shiva","pose":"talk"}],"gold":["शिव"]}]}',
    ].join('\n'),
  };
}

/**
 * Plans the beats for `text`. `ask(sys, user)` returns the model's JSON text
 * (or throws); pass null to skip the model. Returns { sentences, beats, source }.
 */
async function planBeats(text, { ask, title = '', context = '', deityKey } = {}) {
  const sentences = sentencesOf(text);
  if (ask) {
    try {
      const { sys, user } = prompt(sentences, { title, context });
      const raw = await ask(sys, user);
      const parsed = typeof raw === 'string' ? JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)) : raw;
      const beats = validate(parsed, sentences);
      if (beats) {
        // A beat with nobody on screen gets the katha's deity.
        const lead = DEITY_CAST[deityKey];
        beats.forEach((b) => { if (!b.bg) b.bg = DEITY_BG[deityKey] || 'night'; });
        if (lead) beats.forEach((b, i) => { if (!b.chars.length && i > 0 && b.bg !== 'lanka') b.chars = [{ key: lead, pose: 'stand' }]; });
        return { sentences, beats, source: 'model' };
      }
      console.warn('  ⚠️  Explainer plan from the model did not validate; using the text-only plan');
    } catch (e) {
      console.warn(`  ⚠️  Explainer plan failed (${e.message}); using the text-only plan`);
    }
  }
  return { sentences, beats: fallbackPlan(sentences, { deityKey, title }), source: 'fallback' };
}

module.exports = { planBeats, sentencesOf, fallbackPlan, validate, DEITY_CAST };
