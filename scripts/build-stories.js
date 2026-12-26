/**
 * StoryByte daily content pipeline (GitHub Actions or local).
 *
 * Generates one Hindi devotional story per day: the weekday deity's katha
 * (lib/devotional-calendar.js), or a devotional festival's story on those
 * days (occasions.js). Its opening minute is posted as a Short to YouTube,
 * Instagram and Facebook; the full narration goes to the app. Failed
 * stories are retried the next day.
 *
 * Daily stories only. Community stories are owned end-to-end by
 * generate-community-audio.js; this script used to generate their assets too but
 * never flipped their status to 'published', which left them fully generated and
 * permanently invisible.
 *
 * Env: GROQ_API_KEY (req), GROQ_MODEL, FIREBASE_SERVICE_ACCOUNT (JSON, CI) or a
 *      local functions/firebase-service-account.json, STORY_DATE (opt),
 *      MAX_FANOUT_USERS (opt, ceiling on notification recipients).
 */
const admin = require('firebase-admin');
const Groq = require('groq-sdk');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { notifyAndPushAll } = require('./lib/notify');
const { writeStoryPage } = require('./lib/story-page');
const { fetchStoryImage } = require('./lib/scene-image');
const { renderFallbackCover } = require('./lib/fallback-cover');
const { buildCarouselSlides } = require('./lib/carousel-slides');
const { extractJson, callGroqJson } = require('./lib/carousel-copy');
const { buildStoryVideo } = require('./lib/video');
const { buildVideoScenes } = require('./lib/video-scenes');
const { parseSrt, toCaptionLines } = require('./lib/subtitles');
const { bakeInCaptions } = require('./lib/caption-frames');
const { renderKaraokeShort, emphasisWords, karaokeEnabled } = require('./lib/caption-overlay');
const { renderExplainerShort, explainerEnabled } = require('./lib/explainer');
const { REEL_MAX_SEC, clipScenes, clipAudio } = require('./lib/video-clip');
const { postStoryReel, commentOnInstagram } = require('./lib/instagram');
const { postStoryVideo, postReelToFacebook, commentOnFacebook } = require('./lib/facebook');
const { postStoryToTelegram } = require('./lib/telegram');
const { postStoryToYouTube, commentOnYouTube } = require('./lib/youtube');
const { occasionPhrase, getOccasion } = require('./occasions');
const { kathaOfDay, nextKatha, eveKathaOf, festivalPlan, describeKatha, istDate, addDays, GENERAL_HASHTAGS } = require('./lib/devotional-calendar');
const { appendSpokenTeaser, fallbackTeaser, endingCandidates } = require('./lib/teaser');
const { withCloseUps, shortSceneCount } = require('./lib/close-ups');
const { devotionalTrends } = require('./lib/trends');
const { slowOpening, sharpenOpening, hookTextOf, withoutRepeats, sentences, repeatsTitle } = require('./lib/hooks');
const { whatWorks } = require('./lib/what-works');
const { postsShort, nextShortDay, scheduleAt, SHORT_TIME } = require('./lib/posting-plan');
const { qualityGate, checkAndImprove } = require('./lib/quality-check');
const { queueDuePost } = require('./lib/due-posts');
const { nicheHints, searchTermHints } = require('./lib/strategy');
const { scoutDay, scoutEnabled } = require('./lib/trend-scout');
const { renderShortThumbnail } = require('./lib/episode-thumbnail');
const { theme } = require('./lib/genre-theme');
const { iconographyFor } = require('./lib/iconography');
const { styleOfDay, fitShort, devotionalArtStyle, storyArtStyle, shortsStyleKey, shortFormat, AIM_SEC, shortLength, titleStyle } = require('./lib/short-style');
const { mixDevotionalMusic } = require('./lib/devotional-music');
const { synthSarvam } = require('./lib/sarvam-tts');
const { synth } = require('./lib/narrate');
const { synthBackup } = require('./lib/backup-voice');
const { mediaKey } = require('./lib/media-key');
const { FIREBASE_TOOLS } = require('./lib/firebase-cli');

const ROOT = path.resolve(__dirname, '..');
const PUB = path.join(ROOT, 'public');
const PROJECT = process.env.FIREBASE_PROJECT_ID || 'storybyte-76716';
const SITE = process.env.HOSTING_SITE || `https://${PROJECT}.web.app`;
// Model fallback chain (Groq's production models as of Oct 2026; qwen3.6
// and groq/compound were retired on 2026-10-01 and took a day's story down):
// 1. openai/gpt-oss-120b — best writing quality (reasoning model)
// 2. openai/gpt-oss-20b — faster, same JSON handling
// 3. llama-3.3-70b-versatile — non-reasoning; once 404'd for this account,
//    so it sits after the gpt-oss pair where a 404 just costs one call
// 4. qwen/qwen3.8-27b — preview, may be retired at short notice
//
// GROQ_MODEL can be:
//   - comma-separated: "model1,model2,model3"
//   - JSON array string: '["model1","model2"]' or ["model1","model2"]
// --- .env loader (local) ---
(function () {
  try {
    const p = path.join(ROOT, '.env');
    if (!fs.existsSync(p)) return;
    for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch (e) {}
})();

function parseModels(envValue) {
  if (!envValue) return ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile', 'qwen/qwen3.8-27b'];
  const raw = envValue.trim();
  // Try JSON array first (handles ['model1', 'model2'] format)
  if (raw.startsWith('[') || raw.startsWith('(')) {
    try {
      const cleaned = raw.replace(/^\[|^\(|\]$|\)$/g, ''); // Remove brackets
      return cleaned.split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    } catch (e) {
      // Fall through to simple split
    }
  }
  // Simple comma-separated
  return raw.split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
}
const MODELS = parseModels(process.env.GROQ_MODEL);
// The India date: the daily run starts at ~5:17 AM IST, which is still the
// previous day in UTC — a UTC date there put each festival's story a day late.
const DATE = process.env.STORY_DATE || istDate();
// The festival-eve run (~1 PM IST, daily-stories.yml): when tomorrow is a
// festival, it posts that festival's best-known katha this afternoon, a day
// ahead of the people searching for it; on any other day it does nothing.
const EVE = process.env.FESTIVAL_EVE === '1';
const EVE_OF = EVE ? addDays(DATE, 1) : null;
// At most one video a day on the social accounts (lib/posting-plan.js): the
// Short goes out on Short days only (Tue/Thu/Sat); on other days, and in the
// festival-eve run, the story is made for the app alone. FORCE_SOCIAL=1 overrides.
const POST_SOCIAL = (!EVE && postsShort(DATE)) || process.env.FORCE_SOCIAL === '1';
// A Short day before a festival: the Short is that festival's katha.
let MORNING_EVE_OF = null;
// failed_slots / generation_logs doc for this run, kept apart from the
// morning run's so the two never read each other's retries.
const RUN_KEY = EVE ? `${DATE}_eve` : DATE;
const DAILY_COUNT = 1; // Exactly 1 story per day
// TEST_RUN=1 (the Daily Stories workflow's "test run" box): makes a story and
// its Short even when today's already exists, then stops — no Firestore
// writes, no website deploy, no commit, no posts. The video, audio and text
// land in test-output/ (uploaded as the run's artifact).
const TEST_RUN = process.env.TEST_RUN === '1' || process.env.TEST_RUN === 'true';
const MAX_RETRIES = 6; // Retry each slot up to 6 times (trying different models)

// --- credentials: resolve a service-account file path ---
function serviceAccountPath() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const p = path.join(os.tmpdir(), 'sb-sa.json');
    fs.writeFileSync(p, process.env.FIREBASE_SERVICE_ACCOUNT);
    return p;
  }
  const local = path.join(ROOT, 'functions/firebase-service-account.json');
  if (fs.existsSync(local)) return local;
  throw new Error('No Firebase credentials');
}
const SA_PATH = serviceAccountPath();
admin.initializeApp({ credential: admin.credential.cert(require(SA_PATH)) });
const db = admin.firestore();

// --- slots ---
const PROMPTS = {
  romance: 'Write a warm, engaging short romance with emotional depth and a satisfying ending.',
  mystery: 'Write a compelling short mystery with a clever, fair twist at the end.',
  adventure: 'Write a fun, wholesome adventure suitable for children aged 5-9, with a gentle lesson.',
  sleep: 'Write a calm, soothing bedtime story with soft imagery and a slow, relaxing pace.',
  drama: 'Write a heartfelt drama about family, love, or personal growth.',
  motivation: 'Write an inspiring motivational story about overcoming challenges and achieving success.',
  devotional: 'Write a touching devotional story with spiritual wisdom and moral values.',
};
// One Hindi devotional story a day, about the weekday's deity (see
// lib/devotional-calendar.js). This used to be a random pick from 12
// genre/language slots; across Instagram, Facebook and YouTube those drew
// 1-7 views/likes a post while the same accounts' devotional content drew
// 1K-41K (reports/social, Sept 2026).
// edge-tts fallback voice: Madhur, a male voice in the kathavachak
// tradition, slightly slowed for storytelling. SARVAM_API_KEY switches to
// Sarvam's far more natural Bulbul voices (lib/sarvam-tts.js).
const DAILY_SLOT = {
  language: 'hi', genre: 'devotional', vertical: 'hindi',
  // StoryByte's voice everywhere: the Lakshman-Ravan reel's narrator, Madhur
  // (male) at its brisk +30% pace (video-studio/Editing Style).
  voice: process.env.DEVOTIONAL_VOICE || 'hi-IN-MadhurNeural',
  rate: process.env.DEVOTIONAL_RATE || '+30%',
};
const SLOTS = [DAILY_SLOT];

const slug = (s) => (s || 'story').toLowerCase().replace(/[^a-z0-9ऀ-ॿ]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 40);
const hashSeed = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000; return h; };

async function getFailedSlots() {
  // Load failed slots for retry
  const snap = await db.collection('failed_slots').doc(RUN_KEY).get();
  if (snap.exists) return snap.data()?.slots || [];
  return [];
}

async function saveFailedSlots(slots) {
  await db.collection('failed_slots').doc(RUN_KEY).set({
    slots, date: DATE, updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
}

async function markSlotSuccess(slot) {
  const docRef = db.collection('failed_slots').doc(RUN_KEY);
  const doc = await docRef.get();
  if (doc.exists) {
    const slots = (doc.data()?.slots || []).filter(s => s.language !== slot.language || s.genre !== slot.genre);
    await docRef.set({ slots, date: DATE, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  }
}

/**
 * The Short's narration and titles, proofread before they're spoken: wrong or
 * misspelled Hindi words (a test said "कालीया के घोंघे", snails, for the
 * hood: फन), stray Latin words inside Hindi ("श Shiva"), doubled words
 * ("फिर फिर") and repeated sentences — a viewer wrote "there are some
 * repetition of words". Meaning, facts and length stay the same; a rewrite
 * that changes the length by more than 15% is not used.
 */
async function proofread(groq, slot, content) {
  if (slot.genre !== 'devotional' || slot.language !== 'hi' || !content?.text) return content;
  let text = withoutRepeats(content.text).text;
  try {
    const sys = 'You proofread Hindi devotional narration that will be spoken aloud. Reply with JSON only.';
    // The first frame's hook is a second hook only when it says what the
    // title and the spoken first line don't (lib/hooks.js repeatsTitle).
    const rehook = repeatsTitle(content.hookText, content.socialTitle || content.title, sentences(text)[0]);
    const user = 'Fix only: wrong or misspelled Hindi words (use the right word for what is meant, e.g. a serpent\'s hood is फन), ' +
      'English or Latin words inside the Hindi (write them in Hindi), words said twice in a row, a sentence or phrase said ' +
      'twice, and broken grammar. Do not change the meaning, the facts, the order or the length; do not add anything. Also ' +
      'fix the same in the title and socialTitle. ' +
      (rehook ? 'hookText (the big text on the first frame) repeats the title or the first sentence: rewrite it, at most 30 ' +
        'characters, no emoji, as a second hook in different words — the startling image or claim of this katha (e.g. ' +
        '"सूरज को फल समझकर निगल गए!") when the title asks the question, a question when the title states the claim. ' : '') +
      `JSON: {"text": string, "title": string, "socialTitle": string, ${rehook ? '"hookText": string, ' : ''}"fixes": [string]}\n\n` +
      JSON.stringify({ title: content.title, socialTitle: content.socialTitle || '', ...(rehook && { hookText: content.hookText }), text });
    const r = extractJson(await callGroqJson(groq, MODELS, { sys, user, temperature: 0.1, maxTokens: 7000 }));
    const fixed = String(r.text || '').trim();
    const ratio = fixed.length / Math.max(1, text.length);
    if (fixed && ratio > 0.85 && ratio < 1.15) {
      text = withoutRepeats(fixed).text;
      if ((r.fixes || []).length) console.log(`  ✏️  Proofread: ${r.fixes.slice(0, 6).join(' · ')}`);
      const title = String(r.title || '').trim() || content.title;
      const socialTitle = String(r.socialTitle || '').trim() || content.socialTitle;
      let hookText = content.hookText;
      const newHook = rehook && String(r.hookText || '').replace(/^["']|["']$/g, '').trim().slice(0, 60);
      if (newHook && !repeatsTitle(newHook, socialTitle || title, sentences(text)[0])) {
        console.log(`  🪝 First-frame hook: "${content.hookText}" → "${newHook}" (it repeated the title)`);
        hookText = newHook;
      }
      return { ...content, text, title, socialTitle, hookText };
    }
    console.warn(`  ⚠️  Proofread changed the length too much (${Math.round(ratio * 100)}%) — kept the original`);
  } catch (e) {
    console.warn(`  ⚠️  Proofread failed (${String(e.message).slice(0, 100)}) — kept the original`);
  }
  return { ...content, text };
}

/** Whether tomorrow's topic is left to tomorrow's trend scout (it picks the deity and the katha). */
function nextChosenLater() {
  return scoutEnabled();
}

// The three title styles (lib/short-style.js titleStyle; YouTube Studio, Dec
// 2026: the niche's outliers pair a specific number or an untold angle with
// the curiosity gap).
const TITLE_STYLE_SPEC = {
  question: 'a क्यों/कैसे question about the most surprising, specific thing in this story (e.g. \\"भगवान विष्णु को क्यों लगाना पड़ा घोड़े का सिर?\\")',
  untold: 'an untold or skipped angle: the part of this story people never hear (e.g. \\"रावण के जन्म का वह रहस्य जो कोई नहीं बताता\\")',
  number: 'a specific number, age or measure from this katha with its surprise (e.g. \\"60,000 साल के जटायु ने तोड़ा रावण का रथ\\"), only a number the katha really has; if it has none, its most surprising specific detail',
};

/** The kathas the daily stories told in the last `days` days, for the scout not to repeat. */
async function recentKathas(db, date, days = 60) {
  try {
    const snap = await db.collection('stories').where('generatedDate', '>=', addDays(date, -days)).get();
    return snap.docs.map((d) => d.get('katha')).filter(Boolean);
  } catch (e) {
    console.warn(`  ⚠️  Recent kathas not read: ${e.message}`);
    return [];
  }
}

/** `text` cut to at most `max` characters at a word boundary. */
function capAtWord(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), Math.floor(max * 0.6))).trim();
}

async function generateText(groq, slot) {
  const langInstruction = slot.language === 'hi' ? 'Hindi (Devanagari).' : 'English.';
  // Compact system prompt to avoid "Request Entity Too Large" (413) errors
  const occasionInstruction = slot.occasion
    ? ` ${occasionPhrase(slot.occasion, DATE)} — write a story that genuinely centers this occasion ` +
      `(${slot.occasion.visual}), not a generic ${slot.genre} story with the festival mentioned in passing. ` +
      'Each day in this festival season should read as a different story, not a retelling of the same one.'
    : '';
  // A known katha, retold — the audience already loves these stories, so
  // the job is to tell them vividly and faithfully, not invent new ones.
  // The fact day: one lesser-known fact, ritual or "why" about the katha's
  // deity, explained in ~70s the way the Antarman Katha reels do it.
  const factInstruction = slot.deity && slot.format === 'fact'
    ? ` Today is not a full retelling: make a ~70-second explainer of ONE lesser-known, true fact, ritual or "why" about ` +
      `${slot.deity.name} (${slot.deity.hindi}) from the scriptures or living tradition — e.g. why a certain offering is ` +
      'forbidden, a rule broken only once a year, what a symbol really means, what happens on a certain day — drawn from or ' +
      `around this katha: "${slot.deity.katha}". Shape: (1) open with the surprising fact as a paradox or a क्यों question; ` +
      "(2) the scripture's story that explains it, briefly; (3) where people still see it today — a temple, ritual or " +
      'festival — only if that genuinely exists, never invented; (4) the answer and its meaning in one or two lines.' +
      (slot.soon ? ` ${occasionPhrase(slot.soon, DATE)}: tie the fact to it if it genuinely connects, saying when it is.` : '')
    : '';
  const kathaInstruction = slot.deity && slot.format !== 'fact'
    ? ` Retell this ${slot.brief?.lesserKnown ? 'seldom-told but authentic' : 'well-known'} katha of ${slot.deity.name} (${slot.deity.hindi}): "${slot.deity.katha}". Stay faithful ` +
      'to the traditional version from the Puranas / Ramayana / Mahabharata — no invented characters or modern ' +
      'settings — but tell it vividly, with emotion, dialogue and devotion.' +
      (slot.brief?.folk ? ' It is a folk tradition, not scripture: say so once, naturally (लोक मान्यता के अनुसार…).' : '')
    : '';
  // The trend scout's brief (lib/trend-scout.js): why this katha today, the
  // angle to open on and the words searchers use for it.
  const briefInstruction = slot.brief && slot.genre === 'devotional'
    ? (slot.brief.angle ? ` Open on this angle: "${slot.brief.angle}".` : '') +
      (slot.brief.titleWords?.length ? ` People searching for this story use: ${slot.brief.titleWords.map((w) => `"${w}"`).join(', ')} — ` +
        'use the one that truly fits in socialTitle and searchTags.' : '') +
      ' The title names the deity people know first; the story itself is what they have not heard.' +
      (slot.festivalToday ? ` Today is ${slot.festivalToday.name}: mention it in one line if this katha genuinely connects, never force it.` : '') +
      (slot.vrat ? ` Tomorrow (${slot.vrat.date}) is ${slot.vrat.name} (${slot.vrat.hindi}): this is its katha; say so in the description.` : '')
    : slot.vrat && slot.genre === 'devotional'
    ? ` Tomorrow (${slot.vrat.date}) is ${slot.vrat.name} (${slot.vrat.hindi}): this is its katha; say so in the description.`
    : '';
  // The whole katha is the Short, so it has to grip from the first line and
  // be complete — a real run posted only its first minute, cut off mid-story.
  const hookInstruction = slot.genre === 'devotional'
    // A curiosity teaser before the story (Dec 2026): the climax first, then
    // the question, then the story from its beginning.
    ? ' Open with a curiosity teaser of exactly two sentences, before the story itself: (1) the most astonishing moment of ' +
      'this katha — its climax or its strangest detail — told as if it is happening right now, at most 10 words (e.g. ' +
      '"हनुमान जी ने पूरा पर्वत ही उखाड़ लिया!"); (2) the question it raises, with a promise of the answer (e.g. "पर क्यों? ' +
      'आख़िर ऐसा क्या हुआ था? जानिए इस कथा में।"). Then the third sentence starts the story from its beginning (e.g. "यह ' +
      'कहानी शुरू होती है…"). Never open with slow scene-setting (एक समय की बात है, बहुत समय पहले, एक बार…). ' +
      `The teaser's style: ${slot.look?.hook || 'the most astonishing moment or question of the story'}.` +
      // Viewers stay through a katha Short when it is a mystery they need
      // solved, and leave halfway through a famous story told straight
      // (reports/social: 80-100% watched vs 50-60%).
      ' Build it as a mystery around ONE "why" (क्यों / कैसे) question: the very first sentence asks it — the same question ' +
      'as socialTitle, about the most surprising thing in this story — and the Short answers it only in its last ' +
      'few sentences; never give the answer away early, and never end without answering it. Every 3-4 sentences, a turn: a new obstacle, a ' +
      'surprise, higher stakes (लेकिन तभी…, किसी को अंदाज़ा नहीं था कि…, और फिर हुआ कुछ ऐसा…); no sentence just ' +
      'summarises. If the katha is famous, open with its least-known detail or the question people never ask, not the ' +
      'part everyone knows. After the reveal, one closing line of its lesson or blessing that loops back to the opening: it ' +
      'echoes the teaser\'s first image or words (e.g. opened on "हनुमान जी ने पूरा पर्वत ही उखाड़ लिया!", it ends "…और इसीलिए ' +
      'उस रात हनुमान जी को पूरा पर्वत उठाना पड़ा।"), so a viewer whose Short replays hears the story begin again naturally.' + whatWorks() + nicheHints() + searchTermHints()
    : '';
  const socialTitleSpec = slot.genre === 'devotional'
    ? `,"socialTitle":"Hindi curiosity hook for YouTube Shorts/Reels, at most 60 characters, no hashtags: the deity\'s name (the word people search) and ${TITLE_STYLE_SPEC[slot.titleStyle] || TITLE_STYLE_SPEC.question}, ending with one fitting emoji; never a generic \\"…का रहस्य\\" or \\"अद्भुत कथा\\", never a number or claim the katha doesn\'t have",` +
      '"commentQuestion":"one warm Hindi question inviting viewers to reply in the comments about this katha, max 120 chars, ' +
      'ending with 🙏 — e.g. which moment moved them, or which katha they want next",' +
      '"hookText":"the on-screen hook drawn big over the first 3 seconds: Hindi, at most 30 characters, no emoji, a second ' +
      'hook in DIFFERENT words from socialTitle and from the first sentence (viewers read it while they hear the first ' +
      'sentence and see the title, so repeating either wastes it) — the startling image or claim when the title asks the ' +
      'question (e.g. \\"सूरज को फल समझकर निगल गए!\\"), a question when the title states the claim",' +
      '"searchTags":["8-12 short YouTube search tags for this katha, Hindi and Hinglish, e.g. the deity\'s name + कथा"]' +
      // The next Short is on the next Short day (Tue/Sat), not always tomorrow.
      (slot.next ? `,"nextTeaser":"one Hindi line, max 90 chars, starting with ${slot.nextWhen.hi} सुनिए, that makes viewers want to come back ` +
        `${slot.nextWhen.en} for the next katha${slot.nextWhen.tomorrow ? ` — ${describeKatha(slot.next, { chosenLater: scoutEnabled() }).replace(/"/g, "'")}` : ''} — a curiosity hook, no spoilers` +
        // The next katha is chosen that day by the trend scout: promising a
        // particular event could be broken (a test teased "a sadhu who shook the earth").
        (nextChosenLater() || !slot.nextWhen.tomorrow ? '. The next katha is chosen on its day from what is trending, so promise only "एक और अनसुनी कथा" — never a deity, event, person or place' : '') + '"' : '')
    : '';
  // Devotional: the complete katha is the Short, in one of two lengths
  // tested side by side (lib/short-style.js shortLength): 'long' ~2-2.5
  // minutes (our 2-2.6-minute kathas held 74-84%; the niche's top channel
  // makes 2-3-minute Shorts) or 'short' ~40-60s (YouTube Studio, Dec 2026:
  // the niche's biggest outliers are 30-60s). Madhur at +30% speaks ~2.9 words
  // a second, and the models write ~85% of what they're asked (a test asked
  // 300-350 got ~270: 94s): long asks 380-440 (katha) / 340-400 (fact), short
  // 150-190 / 140-175. slot.maxWords tightens it for the one rewrite when a
  // story runs long.
  const short = slot.length === 'short';
  const words = slot.maxWords ? `${slot.maxWords - 40}-${slot.maxWords}`
    : short ? (slot.format === 'fact' ? '140-175' : '150-190') : (slot.format === 'fact' ? '340-400' : '380-440');
  const span = short ? 'under a minute' : 'about two minutes';
  const textSpec = slot.genre === 'devotional' && slot.format === 'fact'
    ? `${words} words, spoken style, no markdown — the complete explainer in ${span}: the why question, the scripture's story that answers it, ${short ? '' : 'where it is still seen today (only if true), '}the answer and one line of its meaning. Every sentence earns its place${short ? '; no setup at all, start on the hook' : ''}`
    : slot.genre === 'devotional'
    ? `${words} words, spoken style, no markdown — the COMPLETE katha in ${span}${short ? ', starting directly on the hook with no setup' : ''}, with a clear beginning, middle ` +
      'and ending: only the moments that matter (no scene-setting, no repeating), tell the resolution fully, then close ' +
      'with one line of its lesson for life today — the lesson is what viewers share. Never stop mid-story'
    : '450-800 words, spoken style, no markdown';
  // Viewers' own search words in the title/description/tags is how a new
  // Short gets found beyond the subscriber feed.
  const searches = slot.trends?.searches || [];
  const trending = slot.trends?.trending || [];
  const trendInstruction = slot.genre === 'devotional' && (searches.length || trending.length)
    ? (searches.length ? ` Right now people in India are searching YouTube for: ${searches.map((q) => `"${q}"`).join(', ')}. ` +
        'Use the one or two of these exact phrases that truly describe this katha naturally in socialTitle and description, ' +
        'so the video is found in search, and draw searchTags from them — never phrases about songs, aarti, drawings or photos it is ' +
        'not, and never other singers\', channels\' or regions\' names.' : '') +
      (trending.length ? ` Trending in India today: ${trending.join(', ')} — if one genuinely connects to this katha, ` +
        'reference it in the description.' : '')
    : '';
  const sys = `You are a storyteller for an audio app. ${PROMPTS[slot.genre] || PROMPTS.drama}${occasionInstruction}${factInstruction}${kathaInstruction}${briefInstruction}${hookInstruction}${trendInstruction} Write in ${langInstruction} ` +
    `JSON only: {"title":"max 60 chars","description":"one sentence","text":"${textSpec}","tags":["genre"]${socialTitleSpec}}.`;
  const userPrompt = slot.deity && slot.format === 'fact' ? `Explain one surprising fact or "why" about ${slot.deity.name}, around this katha: ${slot.deity.katha}.`
    : slot.deity ? `Tell the katha: ${slot.deity.katha}.`
    : slot.occasion ? `Write a story for ${slot.occasion.name}.` : `Write a ${slot.genre} story.`;

  // Try each model in the fallback chain until one succeeds. The token
  // budget leaves room for reasoning models (gpt-oss), which think before
  // answering, while staying under the free tier's 8K tokens-per-minute
  // cap (prompt + max_tokens counts against it): at 2048, a Hindi story plus that thinking got cut off
  // mid-JSON and Groq rejected it ("Failed to validate JSON") — on the day
  // the first model in the chain was retired, that failed the whole story.
  // A JSON-validation failure gets one more try on the same model without
  // strict JSON mode, with the object pulled out of the reply.
  const errors = [];
  const ask = (model, strict) => groq.chat.completions.create({
    model, temperature: 0.85, max_tokens: 6500, top_p: 0.95,
    ...(strict ? { response_format: { type: 'json_object' } } : {}),
    messages: [{ role: 'system', content: sys }, { role: 'user', content: userPrompt }],
  });
  for (const model of MODELS) {
    for (const strict of [true, false]) {
      try {
        const c = await ask(model, strict);
        const d = extractJson(c.choices[0].message.content || '');
        if (!d.title || !d.text || d.text.trim().length < 50) throw new Error('incomplete/empty text');
        // Log which model succeeded (useful for debugging)
        console.log(`  ✅ Model: ${model}${strict ? '' : ' (relaxed JSON)'}`);
        return {
          title: String(d.title).replace(/^["']|["']$/g, '').slice(0, 70),
          description: String(d.description || `A ${slot.genre} story`).slice(0, 160),
          text: String(d.text).trim(),
          tags: Array.isArray(d.tags) ? d.tags.slice(0, 6) : [slot.genre],
          socialTitle: d.socialTitle ? capAtWord(String(d.socialTitle).replace(/^["']|["']$/g, '').trim(), 70) : null,
          nextTeaser: d.nextTeaser ? capAtWord(String(d.nextTeaser).replace(/^["']|["']$/g, '').trim(), 120) : null,
          commentQuestion: d.commentQuestion ? String(d.commentQuestion).trim().slice(0, 200) : null,
          hookText: d.hookText ? String(d.hookText).replace(/^["']|["']$/g, '').trim().slice(0, 60) : null,
        searchTags: Array.isArray(d.searchTags) ? d.searchTags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12) : [],
        };
      } catch (e) {
        errors.push({ model, error: e.message });
        console.log(`  ✗ ${model}${strict ? '' : ' (relaxed)'}: ${e.message.slice(0, 80)}`);
        // A bad key fails every model the same way — stop early. A retired
        // model (404) just moves on to the next one.
        if (e.message.includes('authentication') || e.message.includes('Invalid API Key')) {
          throw new Error(`Model ${model} failed permanently: ${e.message}`);
        }
        if (!strict || !/json_validate_failed|Failed to (validate|generate) JSON|no JSON|Unexpected token|JSON/i.test(e.message)) break;
      }
    }
  }
  // All models exhausted
  const modelSummaries = errors.map(e => `${e.model}(${e.error.slice(0, 30)})`).join(' | ');
  throw new Error(`All models failed: ${modelSummaries}`);
}

/** One JSON reply from the first model in the chain that gives one. */
async function askJson(groq, system, user) {
  let last;
  for (const model of MODELS) {
    try {
      const c = await groq.chat.completions.create({
        model, temperature: 0.7, max_tokens: 2500, response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      });
      return extractJson(c.choices[0].message.content || '');
    } catch (e) {
      last = e;
    }
  }
  throw last || new Error('no model answered');
}

/**
 * A devotional katha whose opening is slow scene-setting gets its first two
 * sentences rewritten into a hook (lib/hooks.js) before it's narrated: the
 * Short's first seconds decide whether a viewer stays.
 */
async function withSharpHook(groq, slot, content) {
  if (slot.genre !== 'devotional') return content;
  const slow = slowOpening(content.text);
  if (!slow) return content;
  try {
    const text = await sharpenOpening((sys, user) => askJson(groq, sys, user),
      { title: content.title, text: content.text, hookStyle: slot.look?.hook });
    if (text) {
      console.log(`  🪝 Slow opening (${slow}) — rewritten: ${text.split(/(?<=[।!?.])\s+/)[0]}`);
      return { ...content, text };
    }
    console.warn(`  ⚠️  Slow opening (${slow}); the rewrite didn't hook either, keeping it`);
  } catch (e) {
    console.warn(`  ⚠️  Slow opening (${slow}); rewrite failed, keeping it: ${e.message.slice(0, 120)}`);
  }
  return content;
}

function coverPrompt(slotOrStory, content) {
  // Support both slot objects (daily) and story objects (community)
  const genre = slotOrStory.genre || content?.genre;
  const mood = (slotOrStory.isSleep || (content && content.isSleep)) ? 'calm dreamy nighttime, soft moonlight' :
    (slotOrStory.isKids || (content && content.isKids)) ? 'bright cheerful playful cartoon' :
    genre === 'mystery' ? 'moody atmospheric, muted tones' :
    genre === 'romance' ? 'warm golden tender' :
    genre === 'devotional' ? 'divine and serene, Indian mythology art style, temple and nature imagery, soft golden glow' :
    genre === 'motivation' ? 'bright, uplifting, golden hour light' :
    genre === 'adventure' ? 'sweeping, sunlit, epic vistas' :
    genre === 'drama' ? 'warm cinematic, earthy tones' : 'warm cinematic';
  // Devotional stories are often about a specific deity/figure named in the
  // title (e.g. "Krishna") — prefer that over the description, which is
  // often too abstract ("a story about faith and love") for the image model
  // to draw anything devotional-looking from.
  const subject = genre === 'devotional'
    ? (content?.title || slotOrStory.title || content?.description || slotOrStory.description || '')
    : (content?.description || content?.title || slotOrStory.description || slotOrStory.title || '');
  // An occasion-themed story gets its festival's own visual cues instead —
  // otherwise "warm golden tender" romance mood etc. has nothing to do with
  // the actual festival the story is about.
  const occasion = slotOrStory.occasion || content?.occasion;
  const deity = slotOrStory.deity;
  // A Navratri day has both — its own goddess is the better picture.
  // A deity's traditional look (lib/iconography.js), so the cover shows the
  // Hanuman or Ganesha devotees recognise, not the model's own invention.
  const looks = deity ? iconographyFor(`${deity.name} ${deity.katha}`, { context: deity.katha, max: 2 }).map((f) => f.look).join('. ') : '';
  const finalSubject = deity ? `${deity.katha}. ${looks || deity.visual}`
    : occasion ? `${occasion.visual}, ${occasion.name} celebration` : subject;
  // A devotional cover matches its video's art style (DEVOTIONAL_STYLE).
  if (genre === 'devotional') return `${finalSubject}. ${mood}, ${devotionalArtStyle()}`;
  return `${finalSubject}. ${mood}, ${storyArtStyle(genre, { orientation: 'square' })}`;
}

// Facebook Page Reels must be 3-90 seconds (Meta's Reels Publishing API),
// and Facebook shows Reels to non-followers far more than page videos (ours
// drew 0-2 reactions). So the 2-2.5-minute Short gets its own ~80s Reel,
// which Instagram gets too (Reels that short are processed reliably):
// the same why, retold compact, in the same voice and look. Over this, the
// Reel isn't made and Facebook gets the full Short as a page video.
const FB_REEL_MAX_SEC = 88;

/**
 * The daily Short retold in ~80 seconds for a Facebook Reel: the same first
 * sentence (the why question) and the same answer, voiced, scored and
 * rendered like the Short. Returns the mp4 path, or null on any failure.
 */
async function makeFacebookReel({ groq, slot, content, narrateText, workDir, outDir, render }) {
  try {
    const sys = 'You condense the narration of a Hindi devotional YouTube Short for an ~80-second Facebook Reel. Reply with JSON only: {"text": string}.';
    const user = `Narration (keep its very first sentence exactly as it is: it is the why question; keep the answer at the end ` +
      'and the key turns; the same facts only, nothing new; spoken Hindi, no markdown; 180-215 words; end on the answer and one ' +
      `line of its meaning — no "subscribe", no app):\n${content.text}`;
    // Reasoning models think before answering: a 3,000-token budget came back
    // cut off (no JSON) in a test, so more room and a second try.
    let text = '';
    let words = 0;
    for (let attempt = 1; attempt <= 2 && !text; attempt++) {
      try {
        const reply = extractJson(await callGroqJson(groq, MODELS, { sys, user, temperature: 0.3, maxTokens: 7000 }));
        const t = String(reply.text || '').replace(/\s+/g, ' ').trim();
        words = t.split(' ').length;
        if (words >= 120 && words <= 260) text = t;
        else console.warn(`  Facebook Reel text attempt ${attempt}: ${words} words`);
      } catch (e) {
        console.warn(`  Facebook Reel text attempt ${attempt}: ${String(e.message).slice(0, 100)}`);
      }
    }
    if (!text) throw new Error('no ~80s retelling written');
    const mp3 = path.join(workDir, 'fb-reel.mp3');
    const srt = path.join(workDir, 'fb-reel.srt');
    const res = await narrateText(text, mp3, srt);
    const dur = exactDuration(mp3);
    // A little over is sped up (pitch kept), at most 12%.
    const tempo = Math.max(1, dur / (FB_REEL_MAX_SEC - 2));
    if (!dur || tempo > 1.12) throw new Error(`${Math.round(dur)}s of narration is too long for a Reel`);
    const cuesRaw = res?.subtitlesPath && fs.existsSync(res.subtitlesPath) ? parseSrt(fs.readFileSync(res.subtitlesPath, 'utf8')) : [];
    if (!cuesRaw.length) throw new Error('no word timings');
    const cues = cuesRaw.map((c) => ({ ...c, start: c.start / tempo, end: c.end / tempo }));
    const spoken = dur / tempo;
    const audio = mixDevotionalMusic(mp3, path.join(workDir, 'fb-reel-audio.mp3'), { variant: slot.look?.seed || 0, tempo, tailSec: 1.5 });
    if (!audio) throw new Error('no audio mix');
    const out = await render({ text, cues, audioPath: audio, totalSec: spoken + 1.5, spokenEndSec: spoken, outPath: path.join(outDir, 'fb-reel.mp4') });
    if (!out) throw new Error('render failed');
    const len = exactDuration(out);
    const q = checkAndImprove(out, { kind: 'reel' });
    if (!q.ok || len > 90 || len < 3) throw new Error(`quality: ${[...q.problems, len > 90 ? `${Math.round(len)}s` : ''].filter(Boolean).join('; ')}`);
    console.log(`  🎞️  Facebook Reel made: ${Math.round(len)}s (${words} words)`);
    return out;
  } catch (e) {
    console.warn(`  ⚠️  No Facebook Reel (${String(e.message).slice(0, 160)}) — Facebook gets the full Short as a video`);
    return null;
  }
}

function exactDuration(file) {
  try { return parseFloat(execFileSync('ffprobe', ['-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim()) || 0; }
  catch (e) { return 0; }
}

function durationSec(file) {
  try { return Math.round(parseFloat(execFileSync('ffprobe', ['-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim())) || 0; }
  catch (e) { return 0; }
}

// The daily run starts at 1 AM; nobody wants a push then. Before 6 AM IST the
// notification waits for NOTIFY_TIME (default 07:00) in the due-posts queue
// (lib/due-posts.js, posted by scheduled-posts.yml); later runs notify now.
const NOTIFY_TIME = String(process.env.NOTIFY_TIME || '07:00').trim();

function notificationOf(story) {
  return [
    {
      type: 'new_story',
      title: `New ${story.genre} story`,
      body: story.title,
      storyId: story.storyId,
      genre: story.genre,
      coverImage: story.coverImage,
    },
    {
      title: `New ${story.genre} story`,
      body: story.title,
      data: { storyId: story.storyId, type: 'new_story', navigateTo: 'StoryDetail' },
    },
  ];
}

async function createNotification(story) {
  // One doc per user under users/{uid}/notifications — the only path the app
  // reads. This previously wrote a single doc to a top-level `notifications`
  // collection that nothing subscribed to.
  const [inApp, push] = notificationOf(story);
  const istHour = new Date(Date.now() + 5.5 * 3600e3).getUTCHours();
  const at = !EVE && istHour < 6 ? scheduleAt(DATE, NOTIFY_TIME) : null;
  if (at && queueDuePost({ date: DATE, kind: 'notify', post: { publishAt: at, inApp, push } })) {
    console.log(`  🔔 Notification at ${NOTIFY_TIME} IST`);
    return;
  }
  await notifyAndPushAll(db, inApp, push);
}

// --- utils ---
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function run() {
  if (!process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY is not set');
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  fs.mkdirSync(path.join(PUB, 'audio'), { recursive: true });
  fs.mkdirSync(path.join(PUB, 'covers'), { recursive: true });
  // Shareable story pages. Staged here with the other assets so the single
  // hosting deploy below picks them up.
  fs.mkdirSync(path.join(PUB, 's'), { recursive: true });
  if (!fs.existsSync(path.join(PUB, 'index.html'))) {
    fs.writeFileSync(path.join(PUB, 'index.html'), '<!doctype html><title>StoryByte CDN</title><h1>StoryByte content</h1>');
  }

  // Get today's failed slots for retry
  const failedSlots = await getFailedSlots();
  console.log(`\n📅 Today: ${DATE}${EVE ? ` (festival-eve run for ${EVE_OF})` : ''}`);
  console.log(`❌ Failed slots to retry: ${failedSlots.length}`);

  const eve = EVE ? eveKathaOf(EVE_OF) : null;
  if (EVE && !eve) {
    console.log(`✓ No festival tomorrow (${EVE_OF}) — nothing to post this afternoon.`);
    process.exit(0);
  }
  // A festival's kathas now go out two days and one day before it, in the
  // morning runs (devotional-calendar.js festivalPlan): this afternoon run
  // only steps in for a festival none of those days could take.
  if (EVE && [...festivalPlan(DATE, { isShortDay: postsShort }).entries()].some(([d, p]) => p.festivalOn === EVE_OF && d <= DATE)) {
    console.log(`✓ ${EVE_OF}'s festival kathas were already told ahead — nothing to post this afternoon.`);
    process.exit(0);
  }

  // Select slots: prioritize failed slots for retry, then random
  let available = [...SLOTS];

  // Filter out slots that already have stories today. The festival-eve story
  // is posted on the same date as the morning one, so each run only counts
  // its own kind: the eve run its eveOf story, the morning run the rest.
  for (const slot of TEST_RUN ? [] : SLOTS) {
    const q = EVE
      ? db.collection('stories').where('eveOf', '==', EVE_OF)
      : db.collection('stories')
        .where('generatedDate', '==', DATE)
        .where('language', '==', slot.language)
        .where('genre', '==', slot.genre);
    const snap = await q.get();
    if (snap.docs.some((d) => EVE || !d.get('eveOf'))) {
      available = available.filter(s => !(s.language === slot.language && s.genre === slot.genre));
    }
  }

  if (available.length === 0) {
    console.log(`✓ ${EVE ? `The eve story for ${EVE_OF}` : `Today's story (${DATE})`} already exists — nothing to do.`);
    process.exit(0);
  }

  // During Navratri each day is that day's form of Durga (what everyone is
  // searching for that day); otherwise a devotional festival (occasions.js)
  // takes the day, or else it's the weekday's deity and this week's katha.
  // Non-devotional occasions (e.g. Gandhi Jayanti, Karva Chauth) no longer
  // replace the devotional story.
  // The day's katha (lib/devotional-calendar.js kathaOfDay): a festival's
  // kathas two days and one day before it, Navratri's forms, the eve of a
  // monthly vrat (Ekadashi, Pradosh…), else the weekday's deity.
  const slot = { ...DAILY_SLOT, ...(eve || kathaOfDay(DATE, { isShortDay: postsShort })) };
  if (slot.lead) MORNING_EVE_OF = slot.festivalOn;
  console.log(POST_SOCIAL ? `📣 A Short day: today's story is posted to YouTube, Instagram, Facebook and Telegram`
    : '📵 Not a Short day (one video a day: long videos Mon/Wed/Fri/Sun): today\'s story is for the app only');
  const occasion = slot.occasion;
  // Tomorrow's katha, teased at the end of today's Short (lib/teaser.js).
  slot.next = nextKatha(DATE, { isShortDay: postsShort });
  // When that next Short comes: on a Short day the next one is days away
  // (Tue → Sat, Sat → Tue); on an app-only day the app's story is tomorrow.
  slot.nextWhen = postsShort(DATE) ? nextShortDay(DATE) : { hi: 'कल', en: 'tomorrow', tomorrow: true };
  // The day's look: camera moves, colour grade, captions, hook style, music.
  slot.look = styleOfDay(DATE);
  // Full katha one day, a ~70s "why / surprising fact" explainer the next
  // (lib/short-style.js shortFormat). The festival-eve post stays a katha.
  // A big festival's "why" Short a week ahead is a fact explainer.
  slot.format = EVE ? 'katha' : slot.format || shortFormat(DATE);
  // Two lengths and three title styles, tested side by side (lib/short-style.js).
  slot.length = EVE ? 'long' : shortLength(DATE);
  slot.titleStyle = titleStyle(DATE);
  console.log(`📏 Length: ${slot.length} · title style: ${slot.titleStyle}`);
  // A festival in the next three days, for the fact explainer to tie into.
  slot.soon = [0, 1, 2, 3].map((k) => getOccasion(addDays(DATE, k))).find((o) => o && o.devotional !== false) || null;
  console.log(`📐 Format: ${slot.format === 'fact' ? 'why / surprising fact (~70s)' : 'complete katha'}`);
  if (slot.deity) console.log(`🙏 Today's katha: ${slot.deity.name} — ${slot.deity.katha}`);
  if (slot.occasion) console.log(`🎉 ${EVE ? 'Tomorrow' : 'Today'}'s occasion: ${occasion.name}`);
  console.log(`🔔 Next (${slot.nextWhen.en}): ${slot.nextWhen.tomorrow ? describeKatha(slot.next, { chosenLater: scoutEnabled() }) : 'एक और अनसुनी कथा'}`);
  // What India is searching for about today's deity/festival right now, so
  // the title, hook and tags use viewers' own words (lib/trends.js).
  // Hindi seeds only: an English deity name autocompletes to unrelated
  // creators' channel names ("shivani kumari official").
  slot.trends = await devotionalTrends([
    slot.deity && `${slot.deity.hindi} की कथा`, slot.deity?.hindi, slot.occasion?.name,
  ]);
  console.log(`📈 Searches: ${slot.trends.searches.join(' | ') || 'none'}`);
  if (slot.trends.trending.length) console.log(`📈 Trending today: ${slot.trends.trending.join(' | ')}`);
  // Which of the deity's kathas to tell, from what is rising right now
  // (lib/trend-scout.js); the calendar's katha if it can't choose.
  // The day's topic — deity AND katha — from what is rising now
  // (lib/trend-scout.js scoutDay): the calendar's festivals and vrats are
  // bonuses in its score, not rules. The calendar's choice if it can't choose.
  if (slot.genre === 'devotional' && !EVE) {
    const recent = await recentKathas(db, DATE);
    const scouted = await scoutDay({
      date: DATE, calendar: slot, isShortDay: postsShort, recent, trends: slot.trends,
      ask: (sys, user) => callGroqJson(groq, MODELS, { sys, user, temperature: 0.2, maxTokens: 6000 }),
    }).catch((e) => { console.warn(`  ⚠️  Scout failed (${e.message}) — the calendar's katha`); return null; });
    if (scouted) {
      const { brief } = scouted;
      // The winner's slot replaces the calendar's deity/occasion/vrat/lead.
      for (const k of ['deity', 'occasion', 'vrat', 'lead', 'festivalOn', 'festivalToday']) delete slot[k];
      Object.assign(slot, scouted.slot);
      slot.format = scouted.slot.format || shortFormat(DATE);
      MORNING_EVE_OF = slot.lead ? slot.festivalOn : null;
      slot.brief = brief;
      console.log(`🔭 Scout: ${brief.deityName} — ${brief.katha}${brief.lesserKnown ? ' (seldom told)' : ''}`);
      console.log(`   ${brief.why.join(' · ')} · trending: ${brief.trendingDeities.join(', ') || '—'}`);
      if (brief.errors.length) console.warn(`  ⚠️  Scout signals missing: ${brief.errors.join(' · ')}`);
      // Search suggestions for the chosen deity, for the title and tags.
      if (slot.deity) slot.trends = await devotionalTrends([`${slot.deity.hindi} की कथा`, slot.deity.hindi, slot.occasion?.name]);
    }
  }
  const pendingSlots = [{ ...slot, retry: failedSlots.length > 0 }];

  console.log(`🎯 Selected ${pendingSlots.length} slots for today\n`);

  // Generate stories with dynamic replacement
  const pending = [];
  const failedToday = [];
  const usedSlots = new Set(); // Track which slots we've already tried today

  for (let i = 0; i < DAILY_COUNT; i++) {
    const slotInfo = pendingSlots[i];
    let generated = null;
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts && !generated) {
      attempts++;
      const slot = slotInfo.slot || slotInfo;
      const isRetry = slotInfo.retry || attempts > 1;

      // Check if we've already tried this exact slot today
      const slotKey = `${slot.language}_${slot.genre}`;
      if (usedSlots.has(slotKey) && !isRetry) {
        // Pick a different random slot from available
        const remaining = available.filter(s => !usedSlots.has(`${s.language}_${s.genre}`));
        if (remaining.length === 0) {
          console.log(`⚠️  No more available slots for attempt ${attempts}`);
          break;
        }
        const replacement = remaining[Math.floor(Math.random() * remaining.length)];
        console.log(`🔄 Swapping ${slot.language}/${slot.genre} → ${replacement.language}/${replacement.genre}`);
        Object.assign(slot, replacement);
      }

      console.log(`${isRetry ? '🔄 RETRY' : '🆕 NEW'} ${slot.language}/${slot.genre} (attempt ${attempts}/${maxAttempts})`);
      if (slot.genre === 'devotional' && attempts === 1) {
        console.log(`  🎨 Art style: ${shortsStyleKey()}${process.env.DEVOTIONAL_STYLE ? '' : ' (default; the DEVOTIONAL_STYLE repository variable changes it)'}`);
      }

      try {
        // Step 1: Generate text
        let content = await proofread(groq, slot, await withSharpHook(groq, slot, await generateText(groq, slot)));
        if (slot.next && !content.nextTeaser) content.nextTeaser = scoutEnabled() ? `${slot.nextWhen.hi} सुनिए — एक और अनसुनी कथा 🙏` : fallbackTeaser(slot.next, slot.nextWhen.hi);
        const id = `${DATE}_${slot.language}_${slot.genre}_${EVE ? 'eve_' : ''}${slug(content.title)}`;
        const existing = await db.collection('stories').doc(id).get();
        if (!TEST_RUN && existing.exists && existing.data().audioUrl) {
          console.log('skip (exists):', id);
          generated = { id, slot, content, duration: existing.data().duration, skip: true };
          continue;
        }

        // Step 2: Generate cover — Cloudflare Workers AI across every
        // configured account (lib/scene-image.js), falling back to a local
        // themed gradient card (no network call, can't fail) only if every
        // account fails: an image outage must never abort a story whose
        // text and audio are fine.
        const cover = path.join(PUB, 'covers', `${id}.jpg`);
        let coverBuf;
        try {
          coverBuf = await fetchStoryImage(coverPrompt(slot, content), hashSeed(id), { width: 768, height: 768 });
        } catch (e) {
          console.warn(`  ⚠️  Cover fetch failed for ${id}, using a themed fallback: ${e.message}`);
          coverBuf = await renderFallbackCover(slot.genre);
        }
        fs.writeFileSync(cover, coverBuf);

        // Step 3: Generate audio
        const audio = path.join(PUB, 'audio', `${id}.mp3`);
        const subsPath = path.join(os.tmpdir(), `${id}.srt`);
        // Sarvam (premium, if a key is set) > Microsoft's free edge-tts voice
        // (with retries) > the backup voices, Gemini then Google Cloud TTS,
        // for when Microsoft refuses for hours (lib/backup-voice.js).
        const narrateText = async (text, out, subsOut) => {
          // StoryByte's voice is the Lakshman-Ravan reel's: edge-tts Madhur (male)
          // at +30%, not Sarvam's (SARVAM_PRIMARY=1 brings Sarvam back first).
          // The backups below are male voices too.
          if (slot.genre === 'devotional' && process.env.SARVAM_PRIMARY === '1') {
            const premium = await synthSarvam(text, { out, subsOut, language: slot.language });
            if (premium) return premium;
          }
          try {
            return synth(text, slot, out, subsOut);
          } catch (e) {
            console.warn(`  ⚠️  ${e.message.split('\n')[0].slice(0, 160)} — trying the backup voices`);
            const backup = await synthBackup(text, { out, subsOut, edgeVoice: slot.voice });
            if (backup) return backup;
            throw e;
          }
        };
        const narrate = () => narrateText(content.text, audio, subsPath);
        let synthResult = await narrate();
        // A devotional katha too long to fit a Short even sped up is
        // rewritten shorter once — a 3:01 upload is filed as a regular
        // video and gets a fraction of a Short's views. Same katha and
        // title; only the text changes.
        const aim = AIM_SEC[slot.length] || AIM_SEC.long;
        if (slot.genre === 'devotional' && (!fitShort(exactDuration(audio)).fits || exactDuration(audio) > aim)) {
          console.log(`  ✂️  ${Math.round(exactDuration(audio))}s is longer than today's ${slot.length} Short (${aim}s) — rewriting it shorter`);
          try {
            const shorter = await proofread(groq, slot, await withSharpHook(groq, slot, await generateText(groq, { ...slot, maxWords: slot.length === 'short' ? (slot.format === 'fact' ? 160 : 175) : (slot.format === 'fact' ? 360 : 400) })));
            content = { ...content, text: shorter.text };
            synthResult = await narrate();
          } catch (e) {
            console.warn(`  ⚠️  Shorter rewrite failed, keeping the original: ${e.message}`);
          }
        }
        const dur = durationSec(audio) || Math.max(60, Math.round(content.text.split(/\s+/).length / 2.5));

        console.log(`✅ generated ${id} (${dur}s)${content.socialTitle ? ` — "${content.socialTitle}"` : ''}`);

        // Step 4: Render Instagram carousel slides (cover + story-arc quote
        // cards + CTA). Written alongside the audio/cover so the single
        // deploy below carries them too; the actual IG post happens after
        // the story is written to Firestore as published.
        let igSlideUrls = [];
        let igHook = null;
        let igPlainSceneFiles = [];
        // ASCII-only folder: Instagram can't fetch media from a Devanagari path.
        const media = mediaKey(id);
        // This story's Short will be posted (or looked at, in a test run).
        const willPost = POST_SOCIAL || TEST_RUN;
        const outDir = path.join(PUB, 'instagram', media);
        // Slides and the Short only on a Short day (or a test run): with no
        // slides, the video step below is skipped and nothing is posted.
        if (POST_SOCIAL || TEST_RUN) try {
          const built = await buildCarouselSlides({
            storyId: id, title: content.title, text: content.text, genre: slot.genre, description: content.description,
            coverPath: cover, outDir, siteUrl: SITE,
          });
          igSlideUrls = built.urls;
          igHook = built.hook;
          igPlainSceneFiles = built.plainSceneFiles;
        } catch (e) {
          console.warn(`  ⚠️  Carousel render failed for ${id}: ${e.message}`);
        }

        // Step 5: Render the narrated video (real story-content scenes,
        // timed to the actual narration, + burned-in captions) for a Reel/
        // video post — the only way the narration plays (with captions) on
        // Instagram/Facebook, since the carousel above is silent and static.
        let videoUrl = null;
        let reelVideoUrl = null;
        let shortPath = null;
        let fbReelPath = null;
        let thumbPath = null;
        let videoSec = 0;
        if (igSlideUrls.length) {
          try {
            // Real-content, narration-timed scenes (lib/video-scenes.js) —
            // walks the actual story with art that tracks what's being
            // said, not the carousel's spoiler-free teaser slides at equal
            // intervals. Falls back to the carousel's own PLAIN backgrounds
            // (no wordmark/page-counter/teaser text — see plainSceneFiles in
            // lib/carousel-slides.js) at even timing if Groq/subtitles
            // aren't available, so the video post is never blocked by this
            // — and never shows carousel UI baked into a video frame.
            let scenes = null;
            let cues = null;
            if (synthResult.subtitlesPath) {
              try {
                const parsed = parseSrt(fs.readFileSync(synthResult.subtitlesPath, 'utf8'));
                if (parsed.length) cues = parsed;
              } catch (e) {
                console.warn(`  ⚠️  Subtitle parsing failed for ${id}: ${e.message}`);
              }
            }
            // A devotional story's video is the whole katha. One that runs a
            // little over the Shorts limit is sped up slightly (pitch kept) —
            // so its captions and scenes are timed on that faster clock.
            const devotional = slot.genre === 'devotional';
            // The video's narration: the katha, then (devotional) tomorrow's
            // teaser and where to find the app, in the same voice. If that
            // would push it past the Shorts limit, the teaser alone, and
            // failing that the katha alone.
            let narration = audio;
            const teaserDir = devotional ? fs.mkdtempSync(path.join(os.tmpdir(), 'sb-teaser-')) : null;
            if (devotional && cues) {
              for (const ending of endingCandidates(content.nextTeaser)) {
                const withTeaser = await appendSpokenTeaser({ audio, cues, teaser: ending, narrate: narrateText, workDir: teaserDir });
                if (withTeaser && fitShort(exactDuration(withTeaser.audioPath)).fits) {
                  narration = withTeaser.audioPath;
                  cues = withTeaser.cues;
                  console.log(`  🔔 Ending: ${ending}`);
                  break;
                }
              }
            }
            // Exact length (durationSec rounds to whole seconds) so the video
            // timeline lands on the audio's real end.
            const exactDur = exactDuration(narration) || dur;
            const { tempo, tailSec } = devotional ? fitShort(exactDur) : { tempo: 1, tailSec: 0 };
            const videoDur = exactDur / tempo;
            if (cues && tempo !== 1) cues = cues.map((c) => ({ ...c, start: c.start / tempo, end: c.end / tempo }));
            // Devotional scene art and caption frames are render inputs only
            // (~25MB a day of 1080x1920 frames) — keep them out of the
            // public/instagram folder the daily commit carries.
            const workDir = devotional ? fs.mkdtempSync(path.join(os.tmpdir(), 'sb-short-')) : outDir;
            // The explainer Short (lib/explainer/): code-drawn characters, gold
            // titles and karaoke captions in the reference reels' style
            // (video-studio/). On success the picture Short below isn't made
            // at all (no scene pictures drawn); on any failure, or with
            // SHORTS_STYLE=pictures, it is made exactly as before.
            let explainerPath = null;
            if (devotional && cues && explainerEnabled()) {
              const explainerAudio = mixDevotionalMusic(narration, path.join(workDir, 'explainer-audio.mp3'),
                { variant: slot.look.seed, tempo, tailSec });
              if (explainerAudio) {
                const renderIt = () => renderExplainerShort({
                  text: content.text, title: content.title,
                  context: [slot.deity?.katha, slot.occasion?.name].filter(Boolean).join(' '),
                  deityKey: slot.deity?.key, hookText: hookTextOf(content), cues,
                  audioPath: explainerAudio, totalSec: videoDur + tailSec, spokenEndSec: videoDur,
                  outPath: path.join(outDir, 'story.mp4'),
                  ask: (sys, user) => callGroqJson(groq, MODELS, { sys, user, temperature: 0.4, maxTokens: 8000 }),
                  goldWords: [slot.deity?.hindi, slot.occasion?.name],
                });
                explainerPath = await renderIt();
                // A Short that's going out must pass the quality check
                // (lib/quality-check.js, which repairs the sound first). If it
                // doesn't, render it again (a new storyboard); if that fails
                // too, the picture Short below is made instead.
                if (explainerPath && willPost) {
                  let q = checkAndImprove(explainerPath, { kind: 'short' });
                  if (!q.ok) {
                    console.warn(`  🔁 Explainer Short failed the quality check (${q.problems.join('; ')}) — rendering it again`);
                    explainerPath = await renderIt();
                    q = explainerPath ? checkAndImprove(explainerPath, { kind: 'short' }) : q;
                  }
                  if (!q.ok) {
                    console.warn(`  🔁 Still failing (${q.problems.join('; ')}) — making the picture Short instead`);
                    explainerPath = null;
                  }
                }
              }
            }
            if (explainerPath) {
              // The YouTube thumbnail: an early frame under the hook line.
              try {
                const frame = path.join(workDir, 'thumb-art.jpg');
                execFileSync('ffmpeg', ['-y', '-ss', '1.2', '-i', explainerPath, '-frames:v', '1', '-q:v', '2', frame], { stdio: 'pipe' });
                thumbPath = path.join(os.tmpdir(), `sb-thumb-${id}.jpg`);
                fs.writeFileSync(thumbPath, await renderShortThumbnail({
                  art: fs.readFileSync(frame), title: hookTextOf(content) || content.title, accent: theme(slot.genre).accent,
                }));
              } catch (e) {
                thumbPath = null;
                console.warn(`  ⚠️  Thumbnail failed for ${id}: ${e.message}`);
              }
              // Facebook's own ~80s Reel of the same why (FB Reels: 3-90s).
              // A short-length Short (under 90s) is already a Reel: Facebook and Instagram get it as it is.
              if (willPost && process.env.FB_REEL !== 'off' && exactDuration(explainerPath) <= FB_REEL_MAX_SEC) {
                fbReelPath = explainerPath;
                console.log(`  🎞️  The Short (${Math.round(exactDuration(explainerPath))}s) is the Facebook and Instagram Reel too`);
              } else if (willPost && process.env.FB_REEL !== 'off') {
                fbReelPath = await makeFacebookReel({
                  groq, slot, content, narrateText, workDir, outDir,
                  render: (o) => renderExplainerShort({
                    title: content.title, context: [slot.deity?.katha, slot.occasion?.name].filter(Boolean).join(' '),
                    deityKey: slot.deity?.key, hookText: hookTextOf(content),
                    ask: (sys, user) => callGroqJson(groq, MODELS, { sys, user, temperature: 0.4, maxTokens: 8000 }),
                    goldWords: [slot.deity?.hindi, slot.occasion?.name], ...o,
                  }),
                });
              }
              fs.rmSync(workDir, { recursive: true, force: true });
              fs.rmSync(teaserDir, { recursive: true, force: true });
              videoUrl = `${SITE}/instagram/${media}/story.mp4`;
              reelVideoUrl = videoUrl;
              shortPath = explainerPath;
              videoSec = durationSec(explainerPath);
            } else {
              if (cues) {
                try {
                  scenes = await buildVideoScenes({
                    storyId: id, title: content.title, text: content.text, genre: slot.genre,
                    description: content.description, cues, audioDurSec: videoDur, outDir: workDir,
                    // A new picture about every 8s, each also cut into a
                    // close-up below, so the view changes every ~4s.
                    sceneCount: devotional ? shortSceneCount(videoDur) : undefined,
                    // Which katha this is — e.g. Govardhan means Krishna is drawn as a child.
                    context: [slot.deity?.katha, slot.occasion?.name].filter(Boolean).join(' '),
                  });
                } catch (e) {
                  console.warn(`  ⚠️  Narration-synced scenes failed for ${id}, using plain backgrounds: ${e.message}`);
                }
              }
              if (!scenes) {
                scenes = igPlainSceneFiles.map((file) => ({ file }));
              }
              // clipScenes below needs a real per-scene duration regardless of
              // which path produced `scenes` — the plain-background fallback
              // has none (buildStoryVideo splits the audio evenly on its own),
              // so backfill the same even split explicitly here. Must happen
              // before bakeInCaptions, which needs every scene's duration to
              // know which background is on screen at a given caption's time.
              if (scenes.some((s) => !s.duration)) {
                const per = Math.max(2, videoDur / scenes.length);
                scenes = scenes.map((s) => ({ file: s.file, duration: s.duration || per }));
              }
              // The YouTube thumbnail: the opening picture (before captions are
              // drawn on it) under the hook line. A render input only, so it
              // stays out of the committed public/ folder.
              try {
                thumbPath = path.join(os.tmpdir(), `sb-thumb-${id}.jpg`);
                fs.writeFileSync(thumbPath, await renderShortThumbnail({
                  art: fs.readFileSync(scenes[0].file), title: hookTextOf(content) || content.title,
                  accent: theme(slot.genre).accent,
                }));
              } catch (e) {
                thumbPath = null;
                console.warn(`  ⚠️  Thumbnail failed for ${id}: ${e.message}`);
              }
              if (devotional) {
                // The whole katha, full-screen 9:16 in the day's look, over a
                // soft devotional music bed that carries on for a moment after
                // the last word and fades — posted to YouTube (as a Short when
                // it fits), Instagram and Facebook. The app's own mp3 stays
                // plain narration.
                const look = slot.look;
                const mixed = mixDevotionalMusic(narration, path.join(outDir, 'video-audio.mp3'),
                  { variant: look.seed, tempo, tailSec });
                const total = videoDur + tailSec;
                // The last picture holds through the music's closing seconds.
                scenes[scenes.length - 1] = { ...scenes[scenes.length - 1], duration: scenes[scenes.length - 1].duration + tailSec };
                // Each picture as a wide shot, then a close-up of part of it
                // (lib/close-ups.js), before the captions are drawn on.
                scenes = await withCloseUps(scenes, { outDir: workDir });
                const storyMp4 = path.join(outDir, 'story.mp4');
                // Karaoke captions in the reference reels' style (lib/caption-overlay.js);
                // on any failure, or with SHORTS_CAPTIONS=classic, the captions baked
                // into the frames as before.
                let videoPath = mixed && cues && karaokeEnabled()
                  ? await renderKaraokeShort({
                    scenes, audioPath: mixed, outPath: storyMp4, look, cues, totalSec: total,
                    hookText: hookTextOf(content),
                    gold: emphasisWords(content.title, hookTextOf(content), slot.deity?.hindi, slot.occasion?.name),
                  })
                  : null;
                if (!videoPath && mixed) {
                  if (cues) {
                    scenes = await bakeInCaptions(scenes, toCaptionLines(cues), workDir, total,
                      { format: 'short', look, hookText: hookTextOf(content) });
                  }
                  videoPath = buildStoryVideo({ scenes, audioPath: mixed, outPath: storyMp4, format: 'short', look });
                }
                // Intermediates — don't let the daily commit carry them.
                if (mixed) fs.rmSync(mixed, { force: true });
                fs.rmSync(workDir, { recursive: true, force: true });
                fs.rmSync(teaserDir, { recursive: true, force: true });
                if (videoPath) {
                  videoUrl = `${SITE}/instagram/${media}/story.mp4`;
                  reelVideoUrl = videoUrl;
                  shortPath = videoPath;
                  videoSec = durationSec(videoPath);
                }
              } else {
                // Captions track the real narration regardless of which path
                // produced the backgrounds above — skipping this on the plain-
                // background fallback previously meant a fallback video played
                // the full narration with no on-screen text at all past
                // whatever the first background happened to be.
                if (cues) {
                  const captionLines = toCaptionLines(cues);
                  scenes = await bakeInCaptions(scenes, captionLines, outDir, dur);
                }
                const videoPath = buildStoryVideo({ scenes, audioPath: audio, outPath: path.join(outDir, 'story.mp4') });
                if (videoPath) videoUrl = `${SITE}/instagram/${media}/story.mp4`;
                reelVideoUrl = videoUrl;

                // Instagram Reels only reliably process clips up to ~90s — a
                // long narration that publishes fine as a Facebook video
                // consistently fails Reels' async processing if sent in full.
                // Facebook keeps the full-length video; Instagram gets a short
                // clipped one instead.
                if (videoPath && dur > REEL_MAX_SEC) {
                  try {
                    const clippedAudio = clipAudio(audio, REEL_MAX_SEC, path.join(outDir, 'reel-audio.mp3'));
                    if (clippedAudio) {
                      const clippedScenes = clipScenes(scenes, REEL_MAX_SEC);
                      const reelPath = buildStoryVideo({ scenes: clippedScenes, audioPath: clippedAudio, outPath: path.join(outDir, 'story-reel.mp4') });
                      if (reelPath) reelVideoUrl = `${SITE}/instagram/${media}/story-reel.mp4`;
                    }
                  } catch (e) {
                    console.warn(`  ⚠️  Reel clip failed for ${id}, Instagram will use the full video: ${e.message}`);
                  }
                }
              }
            }
          } catch (e) {
            console.warn(`  ⚠️  Video render failed for ${id}: ${e.message}`);
          }
        }

        // The last check before the story is kept: a Short that's going out
        // and still fails the quality check (after the repairs and re-renders
        // above) means the story is written again from scratch — new words,
        // voice and video. On the last attempt the story is kept for the app
        // and only its social posts are skipped (the gate at posting time).
        if (willPost && attempts < maxAttempts) {
          const finalVideo = shortPath || (videoUrl && path.join(outDir, 'story.mp4'));
          const q = finalVideo && fs.existsSync(finalVideo) ? checkAndImprove(finalVideo, { kind: 'short' }) : { ok: false, problems: ['no video was made'] };
          if (!q.ok) {
            for (const f of [audio, cover, thumbPath]) if (f) fs.rmSync(f, { force: true });
            fs.rmSync(outDir, { recursive: true, force: true });
            throw new Error(`the Short failed the quality check (${q.problems.join('; ')}) — writing the story again`);
          }
        }

        generated = { id, slot, content, duration: dur, igSlideUrls, igHook, videoUrl, reelVideoUrl, shortPath, fbReelPath, thumbPath, videoSec };
        if (!TEST_RUN) await markSlotSuccess(slot);
        usedSlots.add(slotKey);
      } catch (e) {
        console.error(`✗ attempt ${attempts}:`, e.message);
        // Exponential backoff: 2s, 4s, 8s — avoids rate limits (429)
        if (attempts < maxAttempts) {
          const waitMs = Math.min(2000 * Math.pow(2, attempts - 1), 10000);
          console.log(`  ⏳ Waiting ${waitMs/1000}s before retry...`);
          await sleep(waitMs);
        }
        if (attempts >= maxAttempts) {
          failedToday.push({ language: slot.language, genre: slot.genre });
        }
      }
    }

    if (generated && !generated.skip) {
      pending.push(generated);
    } else if (!generated) {
      // Slot failed completely, pick a replacement for next iteration
      const remaining = available.filter(s => !usedSlots.has(`${s.language}_${s.genre}`));
      if (remaining.length > 0 && pending.length < DAILY_COUNT) {
        const replacement = remaining[Math.floor(Math.random() * remaining.length)];
        console.log(`🔀 Adding replacement: ${replacement.language}/${replacement.genre}`);
        pendingSlots.push({ ...replacement, retry: false });
      }
    }
  }

  if (TEST_RUN) {
    const testDir = path.join(ROOT, 'test-output');
    fs.mkdirSync(testDir, { recursive: true });
    for (const p of pending) {
      const video = p.shortPath || path.join(PUB, 'instagram', mediaKey(p.id), 'story.mp4');
      if (fs.existsSync(video)) fs.copyFileSync(video, path.join(testDir, 'short.mp4'));
      const audioFile = path.join(PUB, 'audio', `${p.id}.mp3`);
      if (fs.existsSync(audioFile)) fs.copyFileSync(audioFile, path.join(testDir, 'audio.mp3'));
      if (p.thumbPath && fs.existsSync(p.thumbPath)) fs.copyFileSync(p.thumbPath, path.join(testDir, 'thumbnail.jpg'));
      fs.writeFileSync(path.join(testDir, 'story.txt'), [p.content.socialTitle || p.content.title, '', p.content.text].join('\n'));
      console.log(`\n🧪 Test run: ${p.id} (${p.videoSec || 0}s) → test-output/ — nothing saved or posted.`);
      qualityGate(`Test Short (${p.id})`, video, { kind: 'short', title: p.content.socialTitle || p.content.title, description: p.content.description, language: p.slot.language });
    }
    if (!pending.length) console.log('\n🧪 Test run: no story was made (see the errors above).');
    process.exit(pending.length ? 0 : 1);
  }

  // Save failed slots for retry tomorrow
  if (failedToday.length > 0) {
    await saveFailedSlots(failedToday);
    console.log(`\n⚠️  ${failedToday.length} slots failed — will retry tomorrow`);
  }

  // Community stories are NOT handled here — generate-community-audio.js owns
  // their whole lifecycle, including the status flip to 'published' and the
  // author/broadcast notifications. This script used to generate their assets in
  // parallel without flipping status, which stranded them as invisible.

  if (pending.length === 0) {
    console.log('❌ No stories to deploy.');
    process.exit(0);
  }

  // Render each story's shareable page. Done before the deploy so the page ships
  // in the same push as its audio and cover — a page that referenced assets not
  // yet uploaded would render broken for anyone who opened the link early.
  for (const p of pending) {
    const { pageUrl } = writeStoryPage(PUB, {
      storyId: p.id,
      title: p.content.title,
      description: p.content.description,
      text: p.content.text,
      genre: p.slot.genre,
      language: p.slot.language,
      duration: p.duration,
      author: 'StoryByte AI',
      audioUrl: `${SITE}/audio/${p.id}.mp3`,
      coverImage: `${SITE}/covers/${p.id}.jpg`,
    }, { site: SITE });
    p.pageUrl = pageUrl;
    console.log('✓ page', pageUrl);
  }

  // Deploy all staged files to Firebase Hosting once
  console.log(`\n🚀 Deploying ${pending.length} daily story(ies) to Firebase Hosting...`);
  execFileSync('npx', ['--yes', FIREBASE_TOOLS, 'deploy', '--only', 'hosting', '--project', PROJECT, '--non-interactive'],
    { cwd: ROOT, stdio: 'inherit', env: { ...process.env, GOOGLE_APPLICATION_CREDENTIALS: SA_PATH } });

  // Write daily story docs to Firestore
  for (const p of pending) {
    const storyData = {
      storyId: p.id, title: p.content.title, description: p.content.description,
      genre: p.slot.genre, language: p.slot.language, verticalId: p.slot.vertical,
      isKids: !!p.slot.isKids, isSleep: !!p.slot.isSleep, episode: 1,
      text: p.content.text,
      audioUrl: `${SITE}/audio/${p.id}.mp3`, coverImage: `${SITE}/covers/${p.id}.jpg`,
      // The page the share sheet hands out. Written only now, after the deploy
      // succeeded, so a shared link never points at a page that isn't up.
      pageUrl: p.pageUrl,
      duration: p.duration, isPremium: false, isDaily: true,
      // One lifecycle shared with community stories: 'published' means visible,
      // and isCommunityStory is the only thing that decides which feed.
      status: 'published', isCommunityStory: false,
      // Every aggregate present from birth so the metrics store never has to
      // fall back for a fresh story.
      plays: 0, likesCount: 0, rating: 0, ratingSum: 0, ratingCount: 0, sharesCount: 0,
      generatedDate: DATE, voice: p.slot.voice, ttsEngine: 'edge-tts', author: 'StoryByte AI',
      tags: p.slot.occasion ? [...p.content.tags, p.slot.occasion.name] : p.content.tags,
      occasion: p.slot.occasion?.name || null,
      // The festival this afternoon post is the eve of (festival-eve run).
      eveOf: EVE_OF,
      // The festival this morning story was told ahead of (two days or one
      // day before it). Not eveOf: the morning run's "already made today?"
      // check skips eveOf stories as the afternoon run's.
      festivalLead: MORNING_EVE_OF,
      // What the social posts were titled, so reports/social can tie each
      // YouTube/Instagram/Facebook post back to its story.
      socialTitle: p.content.socialTitle || null,
      hookText: p.content.hookText || null,
      deity: p.slot.deity?.key || null,
      // 'katha' or 'fact' (lib/short-style.js shortFormat), for reports/social's comparison.
      shortFormat: p.slot.format || null,
      // 'short' | 'long' and 'question' | 'untold' | 'number' (lib/short-style.js), for reports/social.
      shortLength: p.slot.length || null,
      titleStyle: p.slot.titleStyle || null,
      // The katha told (the scout won't repeat it for 60 days) and, when the
      // trend scout chose it, its score and evidence, for reports/social to
      // compare scout-picked Shorts with the rest.
      katha: p.slot.deity?.katha || null,
      scout: p.slot.brief ? { score: p.slot.brief.score, lesserKnown: p.slot.brief.lesserKnown,
        signals: p.slot.brief.candidates?.[0]?.signals || [], vrat: p.slot.vrat?.key || null } : null,
      createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await db.collection('stories').doc(p.id).set(storyData, { merge: true });
    console.log('✓ daily doc', p.id);
    await createNotification({
      storyId: p.id, title: p.content.title, genre: p.slot.genre,
      coverImage: `${SITE}/covers/${p.id}.jpg`,
    });

    // Instagram + Facebook — best-effort, never blocks the daily batch (see
    // lib/instagram.js and lib/facebook.js: both no-op until their secrets
    // are configured; see INSTAGRAM-SETUP.md to set those up).
    if (POST_SOCIAL && p.igSlideUrls?.length) {
      // Devotional stories post their complete katha video everywhere, under
      // the Hindi hook title and deity hashtags the channel's best Shorts use
      // — tagged #shorts on YouTube when it's within the 3-minute limit.
      const devotional = p.slot.genre === 'devotional';
      const deityTags = p.slot.deity?.hashtags || [];
      const socialStory = {
        title: (devotional && p.content.socialTitle) || p.content.title,
        text: p.content.text, description: p.igHook || p.content.description,
        genre: p.slot.genre, pageUrl: p.pageUrl, occasionHashtag: p.slot.occasion?.hashtag,
        nextTeaser: devotional ? p.content.nextTeaser : null,
        hashtags: devotional ? [...new Set([...deityTags, ...GENERAL_HASHTAGS, p.slot.occasion?.hashtag].filter(Boolean))] : null,
        isShort: devotional && p.videoSec > 0 && p.videoSec <= 180,
        // The Reel caption's own parts (lib/instagram.js shortCaption).
        deityHashtags: devotional ? deityTags : null,
        commentQuestion: devotional ? p.content.commentQuestion || null : null,
        // What people search (lib/trends.js via the writer): two become hashtags (lib/hashtags.js).
        searchTags: devotional ? (p.content.searchTags || []) : [],
        // Search tags come from the writer, who picked them from what people
        // are typing into YouTube today (lib/trends.js). The raw suggestions
        // aren't used as tags directly: some name other singers or channels,
        // and tagging a video with those is misleading metadata.
        tagWords: devotional ? [...new Set([...(p.content.searchTags || []),
          p.slot.deity?.name.split(' (')[0], 'bhakti', 'hindi story', 'katha', p.slot.occasion?.name].filter(Boolean))] : null,
      };

      // The video files on disk: what YouTube and Telegram upload, and what
      // Instagram's Reel URL serves (the ~85s clip for long non-devotional ones).
      const ytVideo = p.shortPath || (p.videoUrl && path.join(PUB, 'instagram', mediaKey(p.id), 'story.mp4'));
      const localOf = (url) => (url && url.startsWith(`${SITE}/`) ? path.join(PUB, url.slice(SITE.length + 1)) : null);
      const reelPath = localOf(p.reelVideoUrl);

      // A question as the first comment on each Short, to start the replies
      // Shorts/Reels ranking weighs heavily. Each needs its own permission
      // (see the setup docs) and just logs when it's missing. None of the
      // APIs can pin a comment — pin it by hand if wanted.
      const deityName = p.slot.deity?.hindi || p.slot.occasion?.name || 'भगवान';
      const question = devotional ? [p.content.commentQuestion || `🙏 ${deityName} की कौन सी कथा आप अगली बार सुनना चाहेंगे? कमेंट में लिखिए 🙏`,
        p.content.nextTeaser && `🔔 ${p.content.nextTeaser}`].filter(Boolean).join('\n\n') : '';

      // Nothing goes out that fails the quality check (lib/quality-check.js):
      // the story stays in the app, the run's summary says what was wrong.
      const gate = { kind: 'short', title: socialStory.title, description: socialStory.description, language: p.slot.language };
      let passed = Boolean(ytVideo) && qualityGate(`Short ${DATE} (${p.id})`, ytVideo, gate);
      if (passed && reelPath && reelPath !== ytVideo) passed = qualityGate(`Reel clip ${DATE} (${p.id})`, reelPath, { ...gate, kind: 'reel' });
      if (!passed) {
        console.log(`  ⛔ ${p.id}: not posted to social media (quality check)`);
      } else {
        // Made in the morning, published at the evening peak (SHORT_TIME,
        // lib/posting-plan.js): YouTube and Facebook take the time now;
        // Instagram, Telegram and the comments are queued for the Scheduled
        // Posts workflow. A run too late for that posts right away.
        const publishAt = TEST_RUN ? null : scheduleAt(DATE, SHORT_TIME);

        // Video only: the silent carousel and photo posts that used to stand in
        // for a failed video got a median of 7 views on Instagram against 117
        // for Reels (reports/social, Nov 2026), and a weak post costs the
        // account reach. A failed video post just logs.
        // A Facebook Reel when one was made (scheduled like the Short), else
        // the full Short as a page video, as before.
        let fbVideo = p.fbReelPath ? await postReelToFacebook(socialStory, p.fbReelPath, { publishAt }) : { posted: false };
        if (!fbVideo.posted && p.videoUrl) fbVideo = await postStoryVideo(socialStory, p.videoUrl, { publishAt });

        // Independent of whether Facebook succeeded, so one platform's failure
        // never costs another. Reads straight off local disk.
        const ytPost = await postStoryToYouTube(socialStory, ytVideo, { thumbnailPath: p.thumbPath, publishAt });

        const coverPath = path.join(PUB, 'covers', `${p.id}.jpg`);
        const queued = publishAt && queueDuePost({
          date: DATE, kind: 'short',
          post: {
            publishAt, storyId: p.id, story: socialStory, comment: question,
            youtubeId: ytPost.posted ? ytPost.videoId : null,
            facebookVideoId: fbVideo.posted ? fbVideo.videoId : null,
          },
          files: { 'story.mp4': reelPath || ytVideo, 'full.mp4': reelPath && reelPath !== ytVideo ? ytVideo : null, 'cover.jpg': coverPath,
            // The ~80s Reel: Instagram's (and Facebook's) version (post-reel.js).
            'reel-short.mp4': p.fbReelPath || null },
        });

        if (!queued) {
          // Instagram gets reelVideoUrl: for devotional stories the complete
          // katha video, otherwise the ~85s clip (falling back to the full
          // video when no clipping was needed).
          // Instagram gets the same ~80s Reel as Facebook; the full Short
          // only when there's no short one, or Instagram refuses it.
          let igReel = p.fbReelPath ? await postStoryReel(socialStory, `${SITE}/instagram/${mediaKey(p.id)}/fb-reel.mp4`) : { posted: false };
          if (!igReel.posted && p.reelVideoUrl) {
            if (p.fbReelPath) console.log('  🔁 The ~80s Reel failed on Instagram — posting the full Short');
            igReel = await postStoryReel(socialStory, p.reelVideoUrl);
          }
          // The story's page in the app plays its Short too (StoryDetailScreen).
          if (ytPost.posted && ytPost.videoId) {
            await db.collection('stories').doc(p.id).update({ youtubeId: ytPost.videoId, youtubeKind: 'short' })
              .catch((e) => console.warn(`  ⚠️  Short id not saved on ${p.id}: ${e.message}`));
          }
          // The Telegram channel (lib/telegram.js; skips until it's set up).
          await postStoryToTelegram(socialStory, { videoPath: ytVideo, coverPath });
          if (question) {
            if (ytPost.posted) await commentOnYouTube(ytPost.videoId, question);
            if (fbVideo.posted && fbVideo.videoId) await commentOnFacebook(fbVideo.videoId, question);
            // The Reel's caption already asks the question.
            if (igReel.posted && igReel.mediaId && !socialStory.commentQuestion) await commentOnInstagram(igReel.mediaId, question);
          }
        }
      }
    }
  }

  // Log generation
  await db.collection('generation_logs').doc(RUN_KEY).set({
    date: DATE, count: pending.length, expected: DAILY_COUNT, failed: failedToday.length,
    at: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });

  console.log(`\n✅ Done. Published ${pending.length}/${DAILY_COUNT} stories for ${DATE}.`);
  process.exit(0);
}

run().catch((e) => { console.error('FATAL', e); process.exit(1); });
