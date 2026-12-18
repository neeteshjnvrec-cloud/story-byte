/**
 * Long-form (~15 min) 1920x1080 serialized episodes — a separate pipeline
 * from the daily vertical Reels (build-stories.js); nothing here is shared
 * with or triggered by the daily cron jobs.
 *
 * Per episode: plan (outline + chapters) -> write in parts -> narrate ->
 * scenes planned from the narration -> render with burned-in captions ->
 * thumbnail -> optionally publish to YouTube + Facebook (EPISODE_PUBLISH).
 *
 * Episodes live in public/episodes/<series>/season-<S>/episode-<E>/.
 *
 * Continuity lives in public/episodes/<series>/series.json — the series
 * bible: every recurring character's fixed name (and native-script
 * spelling) and look, the setting, and each episode's summary. Every
 * episode is planned and illustrated from it, so names and faces don't
 * drift from one episode to the next.
 *
 * Katha mode (EPISODE_KATHA set, run weekly by weekly-katha.js): instead of
 * a serialized episode, one complete, faithful retelling of a traditional
 * katha under the Hindi title people search for ("शिव जी की कथा: …") —
 * long-form videos are what YouTube search ranks and what builds watch
 * hours, which Shorts mostly don't. Standalone: no bible, no cliffhanger.
 *
 * Epic mode (EPISODE_EPIC set, run Mon/Wed/Fri by epic-episode.js): a
 * series that retells an epic in order from a fixed plan (scripts/epics/,
 * e.g. ramayan.js). Each episode tells exactly its planned events with the
 * plan's cast, so nothing is invented or skipped, ends on the epic's own
 * turning point with a teaser of the next episode, and goes into one
 * YouTube playlist. A plan with `storybyte: false` (the Life of Jesus, on
 * its own YouTube channel) leaves out the StoryByte app and channels, and
 * its episodes stay out of the app and the website.
 */
const Groq = require('groq-sdk');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { fetchSceneImage, fetchStoryImage, fillMissingImages, hashSeed } = require('./lib/scene-image');
const { drawChecked, checkSummary } = require('./lib/image-check');
const { renderLandscapeVideo, WIDTH, HEIGHT } = require('./lib/video-landscape');
const { callGroqJson, extractJson } = require('./lib/carousel-copy');
const { parseSrt } = require('./lib/subtitles');
const { toCaptionChunks, captionFont } = require('./lib/landscape-captions');
const { renderFallbackCover } = require('./lib/fallback-cover');
const { GENRE_THEME, theme } = require('./lib/genre-theme');
const { artStyleFor, styleKey, shortsStyleKey } = require('./lib/short-style');
const { iconographyFor } = require('./lib/iconography');
const { renderEpisodeThumbnail, THUMB_WIDTH, THUMB_HEIGHT } = require('./lib/episode-thumbnail');
const { uploadEpisodeToYouTube, addToYouTubePlaylist } = require('./lib/youtube');
const { uploadEpisodeToFacebook } = require('./lib/facebook');
const { postEpisodeToTelegram } = require('./lib/telegram');
const { qualityGate, checkText, QUALITY_EXIT } = require('./lib/quality-check');
const { queueDuePost } = require('./lib/due-posts');
const { pause, RETRY_WAITS_SEC } = require('./lib/narrate');
const { synthSarvam } = require('./lib/sarvam-tts');
const { synthBackup } = require('./lib/backup-voice');
const { slowOpening, sharpenOpening, withoutRepeats } = require('./lib/hooks');
const { deityReference } = require('./lib/video-scenes');
const { renderExplainerEpisode, longExplainerEnabled } = require('./lib/explainer');
const { hashtagsFor, titleWithHashtags } = require('./lib/hashtags');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');

const title = process.env.EPISODE_TITLE || 'Alien Is My Girlfriend';
const episode = String(process.env.EPISODE_NUMBER || '1');
const season = String(process.env.EPISODE_SEASON || '1');
const language = process.env.EPISODE_LANGUAGE || 'en';
const genre = process.env.EPISODE_GENRE || 'science fiction romance';
const publish = process.env.EPISODE_PUBLISH === 'true';

// Katha mode (see the header). EPISODE_DEITY is the deity's Hindi name,
// EPISODE_SEARCHES what people search for it on YouTube (one per line),
// EPISODE_HASHTAGS the deity's hashtags.
const KATHA = String(process.env.EPISODE_KATHA || '').trim();
const KATHA_DEITY = String(process.env.EPISODE_DEITY || '').trim();
const KATHA_SEARCHES = String(process.env.EPISODE_SEARCHES || '').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 8);
const KATHA_HASHTAGS = String(process.env.EPISODE_HASHTAGS || '').split(/\s+/).filter((t) => t.startsWith('#'));
// The weekly long video's "why" (weekly-katha.js, from the trend scout): the
// क्यों / कैसे question its title and first sentence ask and its end answers.
const KATHA_HOOK = String(process.env.EPISODE_HOOK || '').trim();
const KATHA_TITLE_WORDS = String(process.env.EPISODE_TITLE_WORDS || '').split('\n').map((s) => s.trim()).filter(Boolean);
const KATHA_FOLK = process.env.EPISODE_FOLK === '1';

// Epic mode (see the header): the plan, and this episode's entry in it.
// EPISODE_PUBLISH_AT schedules the YouTube video (an ISO time).
const EPIC = process.env.EPISODE_EPIC ? require(`./epics/${process.env.EPISODE_EPIC}`) : null;
const EPIC_EP = EPIC && EPIC.episodes[Number(episode) - 1];
// The part of the epic an episode belongs to: the Ramayan's and the Life of
// Jesus's plans call it `kand`, the Mahabharat's `parva`. (Reading only `kand`
// put "(undefined)" in Mahabharat episode 2's description, and the quality
// check rightly blocked its upload, twice.)
const EPIC_PART = EPIC_EP ? String(EPIC_EP.kand || EPIC_EP.parva || '').trim() : '';
if (EPIC && !EPIC_EP) throw new Error(`${EPIC.name} has no episode ${episode} (its plan has ${EPIC.episodes.length})`);
const EPIC_NEXT = EPIC && EPIC.episodes[Number(episode)];
const PUBLISH_AT = String(process.env.EPISODE_PUBLISH_AT || '').trim() || undefined;

const { appLink } = require('./lib/app-link');
// Tagged for YouTube; the Facebook upload swaps in its own (see publish below).
const APP_CAMPAIGN = KATHA ? 'weekly_katha' : EPIC ? `${EPIC.key}_series` : 'long_episode';
const APP_LINK = appLink('youtube', APP_CAMPAIGN);

// Explainer episodes (lib/explainer/): the weekly katha and the Ramayan, in
// the Lakshman-Ravan reel's style and voice. Not the Life of Jesus (its own
// channel and look) nor other series. LONG_STYLE=pictures turns it off.
const EXPLAINER = (language === 'hi' && Boolean(KATHA || (EPIC && EPIC.storybyte !== false)) || EPIC?.explainer === true) &&
  longExplainerEnabled();

// StoryByte's voice everywhere: the Lakshman-Ravan reel's narrator, Madhur
// (male) at +30%, for every Hindi episode. English keeps its own voices
// (the Life of Jesus names one in its plan).
const voice = process.env.EPISODE_VOICE || (language === 'hi'
  ? 'hi-IN-MadhurNeural'
  : 'en-US-AriaNeural');
const VOICE_RATE = process.env.EPISODE_RATE || (language === 'hi' ? '+30%' : '');

// ~15 minutes of narration: edge-tts runs ~140-160 words/minute depending on
// voice and language (a real Hindi render measured 142 wpm).
// English narration is faster: the Life of Jesus's first episode measured
// 175 wpm (1,987 words in 11.4 minutes), so it needs more words.
// Hindi is narrated ~30% faster (the reel's pace), so it needs ~30% more
// words for the same ~15 minutes.
// A real Mahabharat run asked for 2,800 got 2,417 words (12.5 minutes): the
// models write ~85% of the budget, so Hindi asks for more.
// (English: the Life of Jesus's episodes came out ~11.4 minutes at 2,600 asked.)
// The weekly "why" video (katha mode) is ~10 minutes (LONG_MINUTES): the
// niche's long videos that do get watched are 5-11 minutes, and ours at 15
// were watched 4-16% of the way.
const LONG_MINUTES = KATHA ? Number(process.env.LONG_MINUTES) || 10 : 15;
const TARGET_WORDS = Math.round((language === 'en' ? 3000 : 3200) * LONG_MINUTES / 15);
// One model call asked for the whole 2,000-2,500 words came back with 1,292
// in a real run (a 9-minute "15-minute" episode) — long-form output is
// exactly what these models cut short. Planning an outline first and then
// writing it in parts keeps each call to a length they reliably deliver.
const PARTS = 3;
const WORDS_PER_PART = Math.round(TARGET_WORDS / PARTS);
// Flux-schnell's maximum — sharper, more detailed art than the default 4.
// Used only when the FLUX.2 render below fails (e.g. the free daily
// allocation runs out).
const IMAGE_STEPS = 8;
// FLUX.2 [klein] at 16:9: 1344x768 is 6 of its 512px tiles (~160 of the
// free 10,000 neurons a day per image; ~30 scenes an episode).
const HQ_LANDSCAPE = { width: 1344, height: 768 };

function parseModels(value) {
  // Keep only models known to be available in the current test.
  const fallback = [
    'openai/gpt-oss-20b',
    'openai/gpt-oss-120b',
  ];

  if (!value || !String(value).trim()) {
    return fallback;
  }

  const raw = String(value).trim();

  // Supports JSON arrays:
  // ["openai/gpt-oss-20b", "openai/gpt-oss-120b"]
  try {
    const parsed = JSON.parse(raw);

    if (Array.isArray(parsed)) {
      const models = parsed
        .map((model) => String(model).trim())
        .filter(Boolean);

      if (models.length > 0) {
        return models;
      }
    }
  } catch {
    // Continue with tolerant parsing.
  }

  // Supports:
  // ['model-a', 'model-b']
  // ["model-a", "model-b"]
  // model-a,model-b
  const models = raw
    .replace(/^\s*\[\s*/, '')
    .replace(/\s*\]\s*$/, '')
    .split(',')
    .map((model) => model.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);

  return models.length > 0 ? models : fallback;
}

const models = parseModels(process.env.GROQ_MODEL);

console.log(`Using Groq models: ${models.join(', ')}`);

// The genre input is free text ("science fiction romance"); pick the first
// known theme it names so scene mood and fallback cards still match it.
const themeKey = Object.keys(GENRE_THEME).find((key) => key !== 'default' && genre.toLowerCase().includes(key)) || 'default';
const { mood, accent } = theme(themeKey);

function slug(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'series';
}

const seriesDirectory = path.join(PUBLIC, 'episodes', slug(title));

// Episodes order by season, then episode — S2E1 comes after S1E12.
const orderKey = (s, e) => Number(s || 1) * 1000 + Number(e);
const currentKey = orderKey(season, episode);
const isEarlier = (x) => orderKey(x.season, x.episode) < currentKey;
const byOrder = (a, b) => orderKey(a.season, a.episode) - orderKey(b.season, b.episode);
const seasonEpisode = `Season ${season} Episode ${episode}`;
const biblePath = path.join(seriesDirectory, 'series.json');

function shell(command, args) {
  return execFileSync(command, args, {
    stdio: 'pipe',
  }).toString().trim();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function countWords(text) {
  return String(text || '').split(/\s+/).filter(Boolean).length;
}

function getDuration(file) {
  try {
    return Number(
      shell('ffprobe', [
        '-v',
        'quiet',
        '-show_entries',
        'format=duration',
        '-of',
        'csv=p=0',
        file,
      ])
    ) || 0;
  } catch {
    return 0;
  }
}

/** Plain-text completion across the model fallback chain. */
async function callGroqText(groq, { system, user, maxTokens }) {
  const errors = [];
  for (const model of models) {
    try {
      const response = await groq.chat.completions.create({
        model,
        temperature: 0.85,
        max_tokens: maxTokens,
        top_p: 0.95,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      });
      const text = response.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error('empty response');
      return text;
    } catch (error) {
      errors.push(`${model}: ${error?.message || error}`);
    }
  }
  throw new Error(`all models failed: ${errors.join(' | ')}`);
}

async function groqJson(groq, system, user, maxTokens) {
  return extractJson(await callGroqJson(groq, models, { sys: system, user, temperature: 0.8, maxTokens, topP: 0.95 }));
}

/** Retries a whole generation step with backoff — free-tier Groq rate limits
 *  (per-minute token caps) are the usual reason a step fails outright, and
 *  those clear by waiting rather than by trying the same second again. */
async function withRetries(label, attempt) {
  const waits = [20000, 45000];
  for (let i = 0; ; i += 1) {
    try {
      return await attempt();
    } catch (error) {
      if (i >= waits.length) throw error;
      console.warn(`${label} failed (${error.message}); retrying in ${waits[i] / 1000}s`);
      await sleep(waits[i]);
    }
  }
}

function languageName() {
  return language === 'hi' ? 'Hindi using Devanagari script' : 'English';
}

// ---------------------------------------------------------------------------
// Series bible
// ---------------------------------------------------------------------------

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/** story.json of every earlier episode already rendered for this series, in
 *  season/episode order. A bare episode-N folder (from before seasons
 *  existed) counts as season 1. */
function previousEpisodes() {
  if (!fs.existsSync(seriesDirectory)) return [];
  const dirs = [];
  for (const name of fs.readdirSync(seriesDirectory)) {
    const full = path.join(seriesDirectory, name);
    if (/^season-\d+$/.test(name)) dirs.push(...fs.readdirSync(full).map((e) => path.join(full, e)));
    else if (/^episode-/.test(name)) dirs.push(full);
  }
  return dirs
    .map((dir) => readJson(path.join(dir, 'story.json')))
    .filter(Boolean)
    .map((s) => ({ ...s, season: String(s.season || '1') }))
    .filter(isEarlier)
    .sort(byOrder);
}

function cleanCharacters(list) {
  return (Array.isArray(list) ? list : [])
    .map((c) => ({
      name: String(c?.name || '').trim(),
      nativeName: String(c?.nativeName || c?.name || '').trim(),
      role: String(c?.role || '').trim(),
      look: String(c?.look || '').trim(),
    }))
    .filter((c) => c.name && c.look);
}

/**
 * A series whose earlier episodes predate the bible (or whose bible was
 * lost) gets one reconstructed from the latest earlier episode's actual
 * text, so episode N keeps episode N-1's names instead of inventing new ones.
 */
async function bootstrapBible(groq, previous) {
  const latest = previous[previous.length - 1];
  const reply = await groqJson(
    groq,
    'You are the continuity editor of a serialized fiction series. From the episode text, reply with JSON only: ' +
      '{"characters": [{"name": string, "nativeName": string, "role": string, "look": string}], "setting": string}. ' +
      '"name" is the character\'s name in English letters; "nativeName" is exactly how the text spells it; "look" is an ' +
      'English description of a fixed, drawable appearance (age, face, hair, clothing) consistent with the text; ' +
      '"setting" is one English sentence. Include every recurring named character.',
    String(latest.text || '').slice(0, 9000),
    4000
  );
  return {
    seriesTitle: title,
    genre,
    language,
    characters: cleanCharacters(reply.characters),
    setting: String(reply.setting || '').trim(),
    episodes: previous.map((s) => ({ season: s.season, episode: String(s.episode), title: s.generatedTitle, description: s.description, summary: (s.outline || []).join(' ') || s.description })),
  };
}

/**
 * An epic episode's cast: the plan's characters its events name, each with
 * the plan's look or else their traditional one (lib/iconography.js). Only
 * these are offered to the writer, so nobody turns up where they weren't
 * (Sita isn't in the cast of Tataka's killing).
 */
function epicCast() {
  // Longest names first, each taking its words out of the text, so "Joseph of
  // Arimathea" doesn't also bring in Joseph the carpenter.
  let text = EPIC_EP.events;
  const named = new Set();
  for (const c of [...EPIC.cast].sort((a, b) => b.name.length - a.name.length)) {
    const re = new RegExp(`\\b${c.name}\\b`, 'g');
    if (re.test(text)) named.add(c.name);
    text = text.replace(re, ' ');
  }
  return EPIC.cast
    .filter((c) => named.has(c.name))
    .map((c) => ({ name: c.name, nativeName: c.nativeName, role: c.role, look: c.look || iconographyFor(c.name)[0]?.look || '' }))
    .filter((c) => c.look);
}

async function loadBible(groq) {
  // Each katha stands alone — no characters or "story so far" carried over.
  if (KATHA) return null;
  // An epic's cast comes from its plan every time, so fixing a look there
  // fixes it from the next episode on; the bible keeps the episode summaries,
  // the art style and the playlist.
  if (EPIC) {
    const saved = readJson(biblePath) || { seriesTitle: title, genre, language, episodes: [] };
    return { ...saved, characters: epicCast(), setting: EPIC.setting };
  }
  const existing = readJson(biblePath);
  if (existing?.characters?.length) return existing;
  const previous = previousEpisodes();
  if (!previous.length) return null;
  const latest = previous[previous.length - 1];
  console.log(`No series bible yet — reconstructing it from season ${latest.season} episode ${latest.episode}`);
  const bible = await withRetries('Series bible', () => bootstrapBible(groq, previous));
  return bible.characters.length ? bible : null;
}

function characterBlock(bible) {
  return bible.characters
    .map((c) => `- ${c.name}${c.nativeName && c.nativeName !== c.name ? ` (written "${c.nativeName}")` : ''}: ${c.role}. Looks: ${c.look}`)
    .join('\n');
}

function storySoFarBlock(bible) {
  const eps = (bible?.episodes || []).filter(isEarlier).sort(byOrder).slice(-4);
  return eps.length ? `Story so far:\n${eps.map((e) => `Season ${e.season || 1} Episode ${e.episode}: ${e.summary}`).join('\n')}` : '';
}

// ---------------------------------------------------------------------------
// Story
// ---------------------------------------------------------------------------

function kathaPlanPrompt() {
  const searches = KATHA_SEARCHES.length
    ? ` People in India are searching YouTube for: ${KATHA_SEARCHES.map((q) => `"${q}"`).join(', ')} — if one of these exact ` +
      'phrases truly describes this katha, use it in the title.'
    : '';
  return 'You plan a long narrated devotional video: a faithful retelling of the traditional katha ' +
    `"${KATHA}" of ${KATHA_DEITY || 'the deity'}, as told in the Puranas / Ramayana / Mahabharata — no invented ` +
    'characters, no modern settings. Reply with JSON only: {"title": string, "description": string, "chapters": [string, ...], ' +
    '"parts": [string, ...], "characters": [{"name": string, "nativeName": string, "role": string, "look": string}], "setting": string}. ' +
    `"title" is the YouTube title in ${languageName()}, at most 70 characters: the why question this video answers, ` +
    'with the deity\'s name people search, then the katha\'s name — e.g. "भगवान विष्णु को क्यों लगाना पड़ा घोड़े का सिर? | ' +
    'हयग्रीव अवतार की कथा".' + (KATHA_HOOK ? ` The question is: "${KATHA_HOOK}" (keep its meaning).` : '') +
    (KATHA_TITLE_WORDS.length ? ` Searchers use: ${KATHA_TITLE_WORDS.map((w) => `"${w}"`).join(', ')}; use the one that truly fits.` : '') +
    `${searches} "description" is 1-2 enticing sentences and "chapters" exactly ${PARTS} short chapter titles, both in ` +
    `${languageName()}. "parts" has exactly ${PARTS} English entries, in order, each a 3-5 sentence summary: part 1 opens ` +
    'with a strong hook, the middle tells the heart of the katha with its emotional turns, the last reaches the ' +
    'resolution and closes with the katha\'s lesson and a blessing — one complete story, never a cliffhanger. ' +
    '"characters" are the 2-6 figures who appear: "name" in English letters, "nativeName" exactly as the story text ' +
    'will spell it, "look" a fixed drawable English description — for gods and epic figures, their exact traditional ' +
    'iconography (e.g. Hanuman: monkey face, red-orange skin, golden crown, mace, no wings). "setting" one English sentence. ' +
    'Refer to characters by name in the parts.';
}

function epicPlanPrompt(bible) {
  const n = Number(episode);
  const previous = EPIC.episodes[n - 2];
  return `You plan episode ${n} of ${EPIC.episodes.length} of "${EPIC.seriesName}", a narrated YouTube series in ${languageName()} that ` +
    `retells the ${EPIC.name} faithfully and in order, as told in ${EPIC.source}. ` +
    `This episode (${[EPIC_PART, `"${EPIC_EP.title}"`].filter(Boolean).join(', ')}) tells exactly these events, from start to end, and nothing else: ` +
    `${EPIC_EP.events}\n` +
    (previous ? `The previous episode told: ${previous.events}\n` : 'This is the first episode of the series.\n') +
    (EPIC_NEXT ? `The next episode will tell: ${EPIC_NEXT.events} Tell none of it in this episode.\n` : 'This is the last episode of the series.\n') +
    'Never invent characters, objects, powers or events, and nobody appears who isn\'t in these events: add only the ' +
    'dialogue, feeling and detail of the traditional telling.\n' +
    `Characters (use exactly these names):\n${characterBlock(bible)}\n${storySoFarBlock(bible)}\n\n` +
    'Reply with JSON only: {"description": string, "chapters": [string, ...], "parts": [string, ...], ' +
    '"newCharacters": [{"name": string, "nativeName": string, "role": string, "look": string}]' +
    (EPIC.questionTitle ? ', "hookTitle": string' : '') + '}. ' +
    (EPIC.questionTitle ? `"hookTitle" is the episode's mystery question in ${languageName()}, at most 60 characters, ending with "?": a why/how ` +
      'question about the most surprising true detail of these events that a viewer wants answered (e.g. "Why Did Jesus Make a ' +
      'Samaritan the Hero?"), never a lie or an event that isn\'t in them. ' : '') +
    `"description" is 1-2 enticing sentences and "chapters" exactly ${PARTS} short chapter titles, both in ${languageName()}. ` +
    `"parts" has exactly ${PARTS} English entries, in order, each a 3-5 sentence summary; together they tell these events ` +
    'from start to end, and the last part ends where these events end. "newCharacters" lists any other figure of the ' +
    'traditional story who appears in these events (usually none), "look" their traditional appearance in English.';
}

async function planEpisode(groq, bible) {
  const continuity = bible
    ? `Series bible — recurring characters. Use these EXACT names with EXACT spellings; never rename anyone:\n` +
      `${characterBlock(bible)}\nSetting: ${bible.setting}\n${storySoFarBlock(bible)}\n\n`
    : '';
  const castFields = bible
    ? '"newCharacters": [{"name": string, "nativeName": string, "role": string, "look": string}]'
    : '"characters": [{"name": string, "nativeName": string, "role": string, "look": string}], "setting": string';
  const system =
    `You plan episodes of serialized audio fiction. ${continuity}` +
    `Plan episode ${episode} of season ${season} of the continuing ${genre} series "${title}". Reply with JSON only: ` +
    `{"title": string, "description": string, "chapters": [string, ...], "parts": [string, ...], ${castFields}}. ` +
    `"title" is this episode's own title (not the series name), "description" one enticing sentence, and ` +
    `"chapters" exactly ${PARTS} short chapter titles — all three in ${languageName()}. ` +
    `"parts" has exactly ${PARTS} English entries, in order, each a 3-5 sentence summary of that part: part 1 opens ` +
    'with a strong hook, the middle escalates with new obstacles and emotional turns, the last reaches a climax ending ' +
    'on a cliffhanger for the next episode. ' +
    (bible
      ? '"newCharacters" lists only characters introduced in this episode (usually none). '
      : '"characters" defines the 2-5 recurring characters: "name" in English letters, "nativeName" exactly as the story ' +
        'text will spell it, "look" a fixed drawable English description (age, face, hair, clothing); "setting" one English sentence. ') +
    'Refer to characters by name in the parts.';
  const plan = KATHA
    ? await groqJson(groq, kathaPlanPrompt(), `Plan the video of this katha now: ${KATHA}`, 5000)
    : EPIC
      ? { ...await groqJson(groq, epicPlanPrompt(bible), `Plan episode ${episode} now.`, 6000), title: EPIC_EP.title }
      : await groqJson(groq, system, `Plan season ${season} episode ${episode} now.`, 5000);
  const parts = Array.isArray(plan.parts) ? plan.parts.map((p) => String(p || '').trim()).filter(Boolean) : [];
  if (!plan.title || parts.length < PARTS) throw new Error('episode plan is missing a title or parts');
  const chapters = Array.isArray(plan.chapters) ? plan.chapters.map((c) => String(c || '').trim()).filter(Boolean) : [];
  return {
    title: String(plan.title).trim(),
    description: String(plan.description || '').trim(),
    chapters: chapters.length >= PARTS ? chapters.slice(0, PARTS) : parts.map((_, i) => `Part ${i + 1}`),
    parts: parts.slice(0, PARTS),
    characters: cleanCharacters(bible ? plan.newCharacters : plan.characters),
    setting: String(plan.setting || '').trim(),
    // The episode's mystery question (a plan's questionTitle): its YouTube title and its opening.
    hookTitle: goodQuestion(plan.hookTitle),
  };
}

/** A usable mystery-question title (ends with "?", asks why/how…, fits), else ''. */
function goodQuestion(q) {
  const t = String(q || '').replace(/\s+/g, ' ').trim();
  return t.length >= 12 && t.length <= 70 && /\?$/.test(t) && /\b(why|how|what|who|which)\b|क्यों|कैसे|क्या|कौन/i.test(t) ? t : '';
}

// Models sometimes label a continuation ("Part 2:", "भाग 2") despite being
// asked not to — that would be read aloud by the narrator.
function stripPartHeading(text) {
  return text.replace(/^\s*(\*+)?\s*(part|भाग)\s*\d+[^\n]*\n+/i, '').trim();
}

// Normalised for "is this paragraph a repeat" checks only.
function squash(text) {
  return String(text).replace(/\s+/g, ' ').trim();
}

// Models asked to continue a story sometimes restate its last paragraphs
// before carrying on — narrated twice, and counted against the length.
function dropRepeatedStart(text, storySoFar) {
  if (!storySoFar) return text;
  const seen = squash(storySoFar);
  const paragraphs = text.split(/\n\s*\n/);
  let i = 0;
  while (i < paragraphs.length - 1 && squash(paragraphs[i]).length > 40 && seen.includes(squash(paragraphs[i]).slice(0, 160))) i += 1;
  return paragraphs.slice(i).join('\n\n');
}

/**
 * Cuts `text` down to about `maxWords` on paragraph boundaries. A middle
 * part keeps its opening (the next part continues from wherever it now
 * stops); the final part keeps its opening and its ending — the climax and
 * cliffhanger — and loses paragraphs from the middle instead.
 */
function trimToWords(text, maxWords, { keepEnding = false } = {}) {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const count = (list) => countWords(list.join(' '));
  if (count(paragraphs) <= maxWords || paragraphs.length < 2) return text;
  const tail = [];
  if (keepEnding) {
    while (paragraphs.length > 2 && count(tail) < maxWords * 0.35) tail.unshift(paragraphs.pop());
  }
  const head = [];
  for (const p of paragraphs) {
    if (head.length && count([...head, p, ...tail]) > maxWords) break;
    head.push(p);
  }
  return [...head, ...tail].join('\n\n');
}

// Retention: a long video loses most viewers in its first minute and
// keeps leaking at every slow stretch (the first episodes were watched 4-7%
// of the way on average). So it opens cold on its most dramatic moment,
// plants an open question every minute and a half, ends each part on a
// turn, and ends the episode on a cliffhanger with a teaser of the next.
// The Life of Jesus's first 15 episodes did open on a moment, and still lost
// half their viewers by 30 seconds: the openings were ornate ("The desert
// wind tore at his robes as hunger gnawed…") and fell straight back into
// scenery ("Earlier that day, the sun had climbed…"). So an epic's opening
// is plain and concrete, promises the viewer what the episode will show,
// and goes back with a person acting, not the weather.
const COLD_OPEN = EPIC
  ? `Open cold on a WHY — no greeting, no recap, no "${language === 'hi' ? 'एक समय की बात है' : 'Once upon a time'}", no scene-setting: the very first ` +
    `sentence asks the ${language === 'hi' ? 'क्यों / कैसे' : 'why / how'} question this episode's events answer (e.g. ` +
    `"${language === 'hi' ? 'भीष्म ने कभी विवाह न करने की प्रतिज्ञा क्यों ली?' : 'Why did Jesus weep at a tomb he was about to open?'}"), and the episode ` +
    'answers it clearly in its last part, returning to it. Then the next 2-3 sentences (about 30 ' +
    'seconds) drop the listener into the most dramatic moment of this episode\'s events — who, what is at stake, ' +
    'in plain, concrete words a listener follows at once (short sentences; no poetic description, no weather, light, ' +
    'wind or landscape) — and end on the question it raises. The very first sentence has at most 12 words. Then, in ' +
    'one or two sentences spoken straight to the viewer, promise what this episode will show them (' +
    (language === 'hi' ? '"आज देखिए…"' : '"Today you will see…"') + ') — real events from this episode, so they know ' +
    'why to stay. Then go back and tell how it came to this, starting with a person doing or saying something — ' +
    'never with the time of day, the sun, the sky, the wind or the scenery. '
  : KATHA
  ? `Open cold on the WHY — no greeting, no "एक समय की बात है", no scene-setting: the very first sentence (at most 12 words) ` +
    `asks the क्यों / कैसे question this video answers${KATHA_HOOK ? ` ("${KATHA_HOOK}")` : ''}; the next 2-3 sentences (about ` +
    '30 seconds) show the most astonishing moment of this katha and promise, spoken straight to the viewer, that the answer ' +
    'comes by the end (आज जानिए…); then go back and tell how it came to this. The answer is given only in the last part, ' +
    'clearly, returning to that first question. ' + (KATHA_FOLK ? 'This katha is a folk tradition: say so once, naturally (लोक मान्यता के अनुसार…). ' : '')
  : 'Open cold — no greeting, no recap, no scene-setting: the first 3-4 sentences (about 30 seconds) drop the listener ' +
    'into the most dramatic or mysterious moment of this episode from the outline — a danger, a shock or a secret — and ' +
    'end on the question it raises; then go back and tell how it came to this. The very first sentence has at most 12 words. ';
const RE_HOOKS = 'Keep the listener from leaving: about every 200 words (roughly every 90 seconds of narration), end a ' +
  'paragraph on an open loop — a danger closing in, a secret about to come out, a question, or a turn like "but the ' +
  'real test had not even begun" — and pay it off later. Vary them; never reuse a phrase. ' +
  (EPIC ? 'Every open loop is something that really happens later in this episode\'s events. ' : '');
const TEASER = language === 'hi' ? '"अगले एपिसोड में…"' : '"Next time…"';

async function writePart(groq, plan, bible, index, storySoFar, budget) {
  const isLast = index === PARTS - 1;
  const outline = plan.parts.map((summary, i) => `Part ${i + 1}: ${summary}`).join('\n');
  const intro = EPIC
    ? `You retell the ${EPIC.name} for narration, faithful to ${EPIC.source}, told vividly with devotion, emotion and ` +
      `dialogue. Episode ${episode} of ${EPIC.episodes.length}: "${plan.title}". This episode tells exactly these events ` +
      `and nothing beyond them: ${EPIC_EP.events} Never invent characters, objects, powers or events, and nobody ` +
      'appears who isn\'t in these events. '
    : KATHA
    ? 'You retell traditional Hindu kathas for narration — faithful to the Puranas / Ramayana / Mahabharata, told ' +
      `vividly with devotion, emotion and dialogue. Katha: "${KATHA}". `
    : `You write serialized audio fiction for narration. Series: "${title}", season ${season}, episode ${episode}, genre: ${genre}. `;
  const ending = EPIC
    ? (EPIC_NEXT
      ? 'This is the final part: end where this episode\'s events end, on that moment of the story — never an ' +
        `invented cliffhanger. Then one short line beginning ${TEASER} that teases "${EPIC_NEXT.title}" without telling ` +
        `it, and a last line: "${EPIC.closing}". `
      : 'This is the final part of the whole series: tell the end fully, then a few lines on what the story teaches ' +
        `and a blessing for every listener, and a last line: "${EPIC.closing}". `)
    : KATHA
    ? 'This is the final part: tell the resolution fully, then close with the katha\'s lesson and one line of blessing, ' +
      'and a last line asking listeners to write in the comments which katha they want to hear next. ' +
      'The story must be complete — never a cliffhanger. '
    : 'This is the final part: build to the climax and end on a cliffhanger for the next episode — the last scene ' +
      `leaves a sharp, unanswered question — then close with one short line beginning ${TEASER} that teases what is ` +
      'coming without giving it away. ';
  const system =
    intro +
    `Episode title: "${plan.title}".\nCharacters — use exactly these names, spelled exactly like this:\n${characterBlock(bible)}\n` +
    `${storySoFarBlock(bible)}\nFull outline of this episode:\n${outline}\n\n` +
    `Write ONLY part ${index + 1} of ${PARTS}, in ${languageName()}, about ${budget} words ` +
    `(at least ${Math.round(budget * 0.8)}, never more than ${Math.round(budget * 1.15)} — the episode must fit 15 minutes of narration). ` +
    'Detailed scenes, natural dialogue, emotional depth. ' +
    (index === 0
      ? COLD_OPEN + (plan.hookTitle ? `The opening question is this episode's title: "${plan.hookTitle}" (ask it in the first sentence). ` : '')
      : 'Continue seamlessly from exactly where the story so far stops — never repeat or summarise text that was already written. ') +
    RE_HOOKS +
    (isLast
      ? ending
      : 'Do not wrap up or end the episode: end this part on a turning point or a new question that makes the listener ' +
        'need the next part. ') +
    'Output only the story text in complete paragraphs: no title, no part labels, no markdown, no sound-effect labels.';
  const user = storySoFar
    ? `The story so far ends with:\n\n${storySoFar.slice(-2500)}\n\nWrite part ${index + 1} now.`
    : 'Write part 1 now.';

  const text = dropRepeatedStart(stripPartHeading(await callGroqText(groq, { system, user, maxTokens: 8000 })), storySoFar);
  const words = countWords(text);
  if (words < budget * 0.4) throw new Error(`part ${index + 1} too short: ${words} words`);
  // A real Hindi run came back with 1,003 / 1,425 / 1,937 words against a
  // 733-word ask — a 31-minute "15-minute" episode that also took 80+
  // minutes to render. Length instructions alone don't hold these models.
  const limit = Math.round(budget * 1.15);
  if (words > limit) {
    console.warn(`Part ${index + 1}: ${words} words is over the ${budget}-word budget — trimming to ~${limit}`);
    return trimToWords(text, limit, { keepEnding: isLast });
  }
  return text;
}

/**
 * Part 1 with its first two sentences rewritten into a hook when it still
 * opens with slow scene-setting (lib/hooks.js); the rest kept as written.
 */
async function withSharpOpening(groq, plan, text) {
  const slow = slowOpening(text);
  if (!slow) return text;
  try {
    const sharper = await sharpenOpening((sys, user) => groqJson(groq, sys, user, 2500), {
      title: plan.title, text,
      what: KATHA ? 'long Hindi devotional katha video on YouTube' : EPIC ? `long ${language === 'hi' ? 'Hindi' : 'English'} ${EPIC.name} episode on YouTube` : `long ${genre} audio-drama episode on YouTube`,
      hookStyle: 'drop the listener into the most dramatic moment of the story, or a question they must have answered',
    });
    if (sharper) {
      console.log(`🪝 Slow opening (${slow}) — rewritten: ${sharper.split(/(?<=[।!?.])\s+/)[0]}`);
      return sharper;
    }
    console.warn(`⚠️  Slow opening (${slow}); the rewrite didn't hook either, keeping it`);
  } catch (e) {
    console.warn(`⚠️  Slow opening (${slow}); rewrite failed, keeping it: ${e.message.slice(0, 120)}`);
  }
  return text;
}

async function generateStory(groq) {
  let bible = await loadBible(groq);
  const plan = await withRetries('Episode plan', () => planEpisode(groq, bible));

  if (!bible) {
    if (!plan.characters.length) throw new Error('episode plan defined no characters for the new series');
    bible = { seriesTitle: title, genre, language, characters: plan.characters, setting: plan.setting, episodes: [] };
  } else {
    const known = new Set(bible.characters.map((c) => c.name.toLowerCase()));
    bible.characters.push(...plan.characters.filter((c) => !known.has(c.name.toLowerCase())));
  }
  console.log(`Planned "${plan.title}" in ${PARTS} parts — cast: ${bible.characters.map((c) => c.name).join(', ')}`);

  const parts = [];
  for (let index = 0; index < PARTS; index += 1) {
    // Each part's budget is what's left of the episode's, so one long or
    // short part is balanced out by the ones after it.
    const written = countWords(parts.join(' '));
    const budget = Math.round(Math.max(WORDS_PER_PART * 0.6, Math.min(WORDS_PER_PART * 1.2, (TARGET_WORDS - written) / (PARTS - index))));
    let text = await withRetries(`Part ${index + 1}`, () => writePart(groq, plan, bible, index, parts.join('\n\n'), budget));
    if (index === 0) text = await withSharpOpening(groq, plan, text);
    // A sentence said twice (here, or already in an earlier part) is dropped.
    const { text: once, dropped } = withoutRepeats(text, { before: parts.join('\n\n') });
    if (dropped.length) {
      console.warn(`Part ${index + 1}: dropped ${dropped.length} repeated sentence(s): ${dropped[0].slice(0, 80)}`);
      text = once;
    }
    console.log(`Part ${index + 1}/${PARTS}: ${countWords(text)} words`);
    parts.push(text);
  }

  const wordCount = countWords(parts.join(' '));
  console.log(`Generated ${wordCount} words`);
  if (wordCount < TARGET_WORDS * 0.8) {
    console.warn(`Warning: story has only ${wordCount} words; the episode may run shorter than 15 minutes.`);
  }

  return { plan, bible, parts, text: parts.join('\n\n'), wordCount };
}

// ---------------------------------------------------------------------------
// Narration
// ---------------------------------------------------------------------------

// Long narration goes to Microsoft's free voice in pieces of ~450 words: a
// refused request then repeats one piece, not 15 minutes. Each piece keeps
// edge-tts's own word timings, shifted to where the piece starts.
const NARRATION_CHUNK_WORDS = 450;

function srtTime(sec) {
  const ms = Math.max(0, Math.round(sec * 1000));
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
}

function narrationChunks(text) {
  const chunks = [];
  let cur = [];
  let words = 0;
  for (const para of String(text).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)) {
    const n = para.split(/\s+/).length;
    if (cur.length && words + n > NARRATION_CHUNK_WORDS) {
      chunks.push(cur.join('\n\n'));
      cur = [];
      words = 0;
    }
    cur.push(para);
    words += n;
  }
  if (cur.length) chunks.push(cur.join('\n\n'));
  return chunks;
}

/** One piece with edge-tts, retried with growing waits (lib/narrate.js
 *  RETRY_WAITS_SEC, ~10 minutes in all) before giving up. */
function synthesizeChunk(text, output, subtitles, label) {
  const input = path.join(os.tmpdir(), `storybyte-landscape-${Date.now()}.txt`);
  fs.writeFileSync(input, text, 'utf8');
  const args = ['--voice', voice, '--file', input, '--write-media', output, '--write-subtitles', subtitles,
    ...(VOICE_RATE ? [`--rate=${VOICE_RATE}`] : [])];
  // Microsoft's free endpoint sometimes refuses a cloud runner (HTTP 403,
  // NoAudioReceived) and accepts it a minute later.
  let lastError;
  const once = () => {
    try {
      try {
        shell('edge-tts', args);
      } catch {
        shell('python3', ['-m', 'edge_tts', ...args]);
      }
      return fs.existsSync(output) && fs.statSync(output).size > 0 && fs.existsSync(subtitles) && fs.statSync(subtitles).size > 0;
    } catch (error) {
      lastError = error;
      return false;
    }
  };
  try {
    let ok = once();
    for (const wait of RETRY_WAITS_SEC) {
      if (ok) break;
      const reason = String(lastError?.stderr || lastError?.message || '').split('\n').filter(Boolean).pop() || 'no audio';
      console.warn(`edge-tts failed on ${label} (${reason.slice(0, 160)}); retrying in ${wait}s`);
      pause(wait);
      ok = once();
    }
    if (!ok) throw new Error(`Audio generation failed on ${label}`);
  } finally {
    fs.rmSync(input, { force: true });
  }
}

/**
 * Narrates `text` with StoryByte's voice (Madhur, +30% for Hindi) in pieces,
 * then joins the audio and the word-timed captions. Throws only when a piece
 * is still refused after every retry; the caller then uses a backup voice.
 */
function synthesize(text, output, subtitles) {
  const chunks = narrationChunks(text);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'storybyte-narration-'));
  try {
    const files = [];
    const cueBlocks = [];
    let offset = 0;
    chunks.forEach((chunk, i) => {
      const mp3 = path.join(dir, `part-${i}.mp3`);
      const srt = path.join(dir, `part-${i}.srt`);
      synthesizeChunk(chunk, mp3, srt, `piece ${i + 1}/${chunks.length}`);
      for (const cue of parseSrt(fs.readFileSync(srt, 'utf8'))) {
        cueBlocks.push({ start: cue.start + offset, end: cue.end + offset, text: cue.text });
      }
      offset += getDuration(mp3);
      files.push(mp3);
    });
    const list = path.join(dir, 'list.txt');
    fs.writeFileSync(list, files.map((f) => `file '${f}'`).join('\n'));
    shell('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'libmp3lame', '-b:a', '128k', output]);
    fs.writeFileSync(subtitles, cueBlocks.map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`).join('\n'));
    console.log(`Narrated in ${chunks.length} pieces with ${voice}${VOICE_RATE ? ` at ${VOICE_RATE}` : ''}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  if (!fs.existsSync(output) || fs.statSync(output).size === 0) throw new Error('Audio generation failed');
  if (!fs.existsSync(subtitles) || fs.statSync(subtitles).size === 0) throw new Error('Subtitle generation failed');
}

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------

/**
 * Splits the narration's own sentence cues into `count` consecutive scene
 * segments — the same boundaries the video uses to time each scene — so a
 * scene's art is planned from exactly the words spoken while it's on screen.
 */
function segmentCues(cues, count, totalDuration) {
  return paceOpening(cues, count, totalDuration) || Array.from({ length: count }, (_, i) => {
    const from = Math.floor((i * cues.length) / count);
    const to = Math.max(from + 1, Math.floor(((i + 1) * cues.length) / count));
    const start = i === 0 ? 0 : cues[from].start;
    const end = i === count - 1 ? totalDuration : cues[Math.min(to, cues.length - 1)].start;
    const text = cues.slice(from, to).map((c) => c.text).join(' ').trim();
    return { start, end, text };
  });
}

// The first minute changes picture about every OPENING_SCENE_SEC instead
// of every ~20s, out of the same number of pictures: the opening is when
// viewers decide to stay, and a still that holds 20s reads as a slideshow.
const OPENING_SEC = 60;
const OPENING_SCENE_SEC = 7.5;

/**
 * segmentCues' segments with short scenes over the first OPENING_SEC and
 * the rest spread evenly, each boundary on a sentence cue; null when there
 * are too few cues or scenes for it (segmentCues then splits evenly).
 */
function paceOpening(cues, count, totalDuration) {
  const fast = Math.floor(OPENING_SEC / OPENING_SCENE_SEC);
  if (count < fast * 2 || cues.length < count * 2 || totalDuration < OPENING_SEC * 4) return null;
  const restStep = (totalDuration - fast * OPENING_SCENE_SEC) / (count - fast);
  const starts = [0];
  for (let i = 1; i < count; i += 1) {
    const target = i <= fast ? i * OPENING_SCENE_SEC : fast * OPENING_SCENE_SEC + (i - fast) * restStep;
    // The first cue starting at or after the target, leaving at least one
    // cue for each scene still to come.
    let at = cues.findIndex((c, k) => k > starts[i - 1] && c.start >= target);
    if (at < 0) at = starts[i - 1] + 1;
    starts.push(Math.min(at, cues.length - (count - i)));
  }
  return starts.map((from, i) => {
    const to = i === count - 1 ? cues.length : starts[i + 1];
    return {
      start: i === 0 ? 0 : cues[from].start,
      end: i === count - 1 ? totalDuration : cues[to].start,
      text: cues.slice(from, to).map((c) => c.text).join(' ').trim(),
    };
  });
}

/**
 * One English visual description per narration segment. Every scene used
 * to share a single prompt, so a real render got 12 near-identical generic
 * shots for a story that moves through a lab, a crystal hall and a
 * spaceship.
 */
async function planScenes(groq, plan, bible, segments) {
  const system =
    `You are the visual director for an illustrated ${genre} series. Characters:\n${characterBlock(bible)}\n\n` +
    `Given numbered narration segments (in order), reply with JSON only: {"scenes": [string, ...]} with exactly ` +
    `${segments.length} English entries, one per segment in the same order, each a 12-25 word visual description ` +
    'of what is happening in that segment — who is there (by their English name), what they are doing, where, and ' +
    'the mood. Never describe text, signs or words.' +
    (EPIC ? ' Name only the figures physically present in the segment, and call objects by their own names ' +
      '("the great bow Pinaka", not "Shiva\'s bow"), since every figure named is drawn.' : '');
  const user =
    `Series: ${title}\nEpisode: ${plan.title}\nSetting: ${bible.setting}\n\n` +
    segments.map((s, i) => `${i + 1}. ${s.text.slice(0, 280)}`).join('\n');
  const reply = await groqJson(groq, system, user, 6000);
  const scenes = Array.isArray(reply.scenes) ? reply.scenes.map((s) => String(s || '').trim()) : [];
  if (scenes.filter(Boolean).length < segments.length) throw new Error(`got ${scenes.length}/${segments.length} scenes`);
  return scenes.slice(0, segments.length);
}

const clean = (s) => String(s || '').trim().replace(/[.\s]+$/, '');

/** The fixed look of every bible character this description mentions. */
function looksFor(description, bible) {
  const text = description.toLowerCase();
  const own = bible.characters
    .filter((c) => text.includes(c.name.toLowerCase()) || (c.nativeName && description.includes(c.nativeName)));
  // Deities and epic figures the bible doesn't define get their traditional
  // iconography (lib/iconography.js) — a Mahabharata or Hanuman Chalisa
  // series otherwise draws Krishna or Hanuman however the model imagines.
  const ownNames = own.map((c) => c.name.toLowerCase());
  const traditional = iconographyFor(description, { context: `${title} ${genre}` })
    .filter((f) => !ownNames.some((n) => f.look.toLowerCase().includes(n)));
  return [...own.map((c) => `${c.name}: ${clean(c.look)}`), ...traditional.map((f) => f.look)].join('; ');
}

// The series' art style (see resolveStyle). 'illustration' is the look
// every series had before styles existed; the others are the shared
// devotional styles (lib/short-style.js), framed for 16:9.
let seriesStyle = 'illustration';

function styleText() {
  // A plan can set its own look (the Life of Jesus: a biblical film still;
  // the shared styles describe Indian mythology).
  if (EPIC?.artStyle) return EPIC.artStyle;
  return seriesStyle === 'illustration'
    ? 'cinematic widescreen 16:9 illustration, no text, no captions, no letters, no logos, no words'
    : artStyleFor(seriesStyle, { orientation: 'wide' });
}

/**
 * Explicit EPISODE_STYLE (workflow input) > the style saved in the series
 * bible > for a brand-new series, the Shorts' style (DEVOTIONAL_STYLE, else
 * realistic).
 * A series that predates styles keeps 'illustration', so its look doesn't
 * change mid-season unless asked to.
 */
function resolveStyle(bible) {
  const requested = String(process.env.EPISODE_STYLE || '').trim().toLowerCase();
  if (requested === 'illustration' || styleKey(requested)) return requested;
  if (bible.style) return bible.style;
  const isNew = !(bible.episodes || []).length;
  return isNew ? shortsStyleKey() : 'illustration';
}

function scenePrompt(description, bible) {
  const looks = looksFor(description, bible);
  return (
    `${clean(description)}. ${looks ? `${looks}. ` : ''}` +
    `${mood}, consistent character design, detailed environment, ${styleText()}.`
  );
}

/**
 * Epic and katha pictures: each figure named that has an approved portrait
 * (assets/deities/) is drawn from it as a reference image, as in the daily
 * Shorts (lib/video-scenes.js), so Ram looks the same in every episode and
 * every Short. Stickman pictures draw without them: lifelike references
 * would pull them toward realism.
 */
async function portraitsFor(description) {
  const none = { refs: [], note: '', looks: '' };
  if (!(EPIC || KATHA) || seriesStyle === 'stickman') return none;
  const figures = iconographyFor(description, { context: `${title} ${genre} ${KATHA}` });
  const approved = [];
  for (const f of figures) {
    const ref = await deityReference(f.key);
    if (ref) approved.push({ f, ref });
  }
  const top = approved.slice(0, 3);
  return {
    refs: top.map((a) => a.ref),
    note: top.map((a, k) => `${a.f.look.split(':')[0]} must look exactly like reference image ${k}`).join('; '),
    looks: figures.map((f) => f.look).join('. '),
  };
}

// ---------------------------------------------------------------------------
// Publishing metadata
// ---------------------------------------------------------------------------

function timestamp(seconds) {
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/**
 * Start time of each part in the narration, found by walking the sentence
 * cues until their running word count passes the words of the parts before.
 * YouTube only turns a list into chapters when it starts at 0:00, has 3+
 * entries and each is 10s+ long — otherwise it's just text, so skip it.
 */
function chapterMarks(cues, parts, chapters) {
  const marks = [{ time: 0, label: chapters[0] }];
  let boundary = 0;
  let running = 0;
  let cueIndex = 0;
  for (let i = 1; i < parts.length; i += 1) {
    boundary += countWords(parts[i - 1]);
    while (cueIndex < cues.length && running + countWords(cues[cueIndex].text) <= boundary) {
      running += countWords(cues[cueIndex].text);
      cueIndex += 1;
    }
    if (cueIndex >= cues.length) break;
    marks.push({ time: cues[cueIndex].start, label: chapters[i] });
  }
  const valid = marks.length >= 3 && marks.every((m, i) => i === 0 || m.time - marks[i - 1].time >= 10);
  return valid ? marks : [];
}

function hashtag(value) {
  return `#${String(value).replace(/[^\p{L}\p{N}]+/gu, '')}`;
}

const { followLines } = require('./lib/social-extras');

function kathaMetadata({ plan, cues, parts }) {
  const chapters = chapterMarks(cues, parts, plan.chapters);
  // Only the plain "<deity> की कथा(एँ)" searches become tags: the rest of
  // the raw suggestions name other storytellers, dhams or formats, which
  // would be misleading metadata.
  const plain = KATHA_SEARCHES.filter((q) => /(की|के)\s+(कथा|कथाएं|कथाएँ|कहानी|कहानियां)$/.test(q));
  const tags = [...plain, KATHA_DEITY && `${KATHA_DEITY} की कथा`, KATHA_DEITY, 'katha', 'कथा', 'bhakti',
    'pauranik katha', 'hindi kahani', 'StoryByte'].filter(Boolean);
  const cappedTags = [];
  for (const tag of [...new Set(tags)]) {
    if ([...cappedTags, tag].join(',').length > 450) break;
    cappedTags.push(tag);
  }
  const description = [
    plan.description,
    '',
    ...(chapters.length ? ['⏱️ अध्याय', ...chapters.map((m) => `${timestamp(m.time)} ${m.label}`), ''] : []),
    '🙏 रोज़ एक नई कथा — हमारे Shorts देखें और चैनल सब्सक्राइब करें',
    `📱 StoryByte ऐप पर सभी कथाएँ मुफ़्त: ${APP_LINK}`,
    ...followLines(),
    '',
    hashtagsFor('youtube-long', [...KATHA_HASHTAGS, '#katha', '#bhaktikatha', '#hindikahani'], { short: false }).join(' '),
  ].join('\n');
  return { title: titleWithHashtags(plan.title, KATHA_HASHTAGS), description, tags: cappedTags, chapters };
}

/** The previous episode's YouTube link, for "⏪ पिछला एपिसोड". */
function previousEpisodeUrl() {
  const last = previousEpisodes().slice(-1)[0];
  return Number(last?.episode) === Number(episode) - 1 ? last?.published?.youtube?.url : undefined;
}

function epicMetadata({ plan, cues, parts }) {
  const n = Number(episode);
  const previous = EPIC.episodes[n - 2];
  const previousUrl = previous && previousEpisodeUrl();
  const chapters = chapterMarks(cues, parts, plan.chapters);
  const w = EPIC.words;
  // The series' own hashtags in the title too (#Mahabharat #महाभारत), within 100 characters.
  // A series with questionTitle (the Life of Jesus) is titled by its mystery
  // question: YouTube Studio's own advice for its 2.27% click-through rate.
  const videoTitle = titleWithHashtags(EPIC.questionTitle && plan.hookTitle ? EPIC.questionTitle(n, plan.hookTitle, plan.title) : EPIC.videoTitle(n, plan.title), EPIC.hashtags);
  const tags = [`${EPIC.seriesName} ${w.episode} ${n}`, `${EPIC.name} episode ${n}`, plan.title, ...EPIC.tags,
    ...(EPIC.storybyte ? ['StoryByte'] : [])];
  const cappedTags = [];
  for (const tag of [...new Set(tags)]) {
    if ([...cappedTags, tag].join(',').length > 450) break;
    cappedTags.push(tag);
  }
  const description = [
    plan.description,
    '',
    `📖 ${EPIC.seriesName} — ${w.episode} ${n} / ${EPIC.episodes.length}${EPIC_PART ? ` (${EPIC_PART})` : ''}`,
    ...(previous ? [`${w.previous}: ${previous.title}${previousUrl ? ` ${previousUrl}` : ''}`] : []),
    ...(EPIC_NEXT ? [`${w.next}: ${EPIC_NEXT.title} — ${EPIC.schedule}`] : []),
    ...(chapters.length ? ['', w.chapters, ...chapters.map((m) => `${timestamp(m.time)} ${m.label}`)] : []),
    '',
    w.subscribe,
    ...(EPIC.storybyte ? [`📱 StoryByte ऐप पर सभी कथाएँ मुफ़्त: ${APP_LINK}`, ...followLines()] : []),
    '',
    (EPIC.storybyte
      ? hashtagsFor('youtube-long', [...EPIC.hashtags, `#${EPIC.name.replace(/\W+/g, '')}Episode${n}`, `#${EPIC.key}katha`], { short: false })
      : [...new Set(EPIC.hashtags.concat(`#${EPIC.name.replace(/\W+/g, '')}Episode${n}`))]).join(' '),
  ].join('\n');
  return { title: videoTitle, description, tags: cappedTags, chapters };
}

function buildMetadata({ plan, bible, cues, parts }) {
  if (KATHA) return kathaMetadata({ plan, cues, parts });
  if (EPIC) return epicMetadata({ plan, cues, parts });
  const full = `${title} | ${seasonEpisode}: ${plan.title}`;
  const videoTitle = full.length <= 100 ? full : `${title} | S${season} E${episode}: ${plan.title}`.slice(0, 100);

  const previous = (bible.episodes || []).filter(isEarlier).sort(byOrder).slice(-1)[0];
  const chapters = chapterMarks(cues, parts, plan.chapters);
  const tags = [
    title, `${title} season ${season}`, `${title} s${season}e${episode}`, genre, 'audio story', 'StoryByte', 'web series', 'story',
    language === 'hi' ? 'hindi story' : 'english story', ...bible.characters.slice(0, 4).map((c) => c.name),
  ];
  const cappedTags = [];
  for (const tag of tags) {
    if ([...cappedTags, tag].join(',').length > 450) break;
    cappedTags.push(tag);
  }

  const description = [
    plan.description,
    '',
    `📺 ${title} — Season ${season}, Episode ${episode}`,
    ...(previous?.description ? ['', `⏪ Previously: ${previous.description}`] : []),
    ...(chapters.length ? ['', '⏱️ Chapters', ...chapters.map((m) => `${timestamp(m.time)} ${m.label}`)] : []),
    '',
    '🎧 More stories, free and fully narrated, on StoryByte',
    `📱 Get the app: ${APP_LINK}`,
    '',
    [hashtag(title), `#Season${season}`, `#S${season}E${episode}`, '#AudioStory', '#StoryByte', language === 'hi' ? '#HindiStory' : '#Story'].join(' '),
  ].join('\n');

  return { title: videoTitle, description, tags: cappedTags, chapters };
}

async function thumbnailArt(plan, bible, fallbackImage) {
  const leads = bible.characters.slice(0, 2).map((c) => `${c.name}: ${clean(c.look)}`).join('; ');
  const portraits = await portraitsFor(`${plan.parts[0]} ${leads}`);
  const prompt =
    `Dramatic cinematic key art for the ${genre} series "${title}": ${clean(plan.parts[0]).slice(0, 220)}. ` +
    `${leads}. Characters on the right half of the frame, darker empty space on the left, intense emotional ` +
    `expressions, ${mood}, movie poster lighting, ${styleText()}.${portraits.note ? ` ${portraits.note}.` : ''}`;
  try {
    return await fetchStoryImage(prompt, hashSeed(`${title}-s${season}-${episode}-thumbnail`), {
      width: THUMB_WIDTH, height: THUMB_HEIGHT, steps: IMAGE_STEPS, hq: { ...HQ_LANDSCAPE, refs: portraits.refs },
    });
  } catch (error) {
    console.warn(`Thumbnail art failed, using a scene image instead: ${error.message}`);
    return fs.readFileSync(fallbackImage);
  }
}

/** The YouTube ids of this season's published episodes in order, with
 *  this episode's new `videoId` in its place. */
function episodeVideoIds(videoId) {
  const dir = path.join(seriesDirectory, `season-${season}`);
  const ids = new Map([[Number(episode), videoId]]);
  for (const d of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const n = Number((d.match(/^episode-(\d+)$/) || [])[1]);
    if (!n || ids.has(n)) continue;
    try {
      const id = JSON.parse(fs.readFileSync(path.join(dir, d, 'story.json'), 'utf8')).published?.youtube?.videoId;
      if (id) ids.set(n, id);
    } catch { /* not published */ }
  }
  return [...ids].sort((a, b) => a[0] - b[0]).map(([, id]) => id);
}

function saveBible(bible, plan) {
  const entry = { season, episode, title: plan.title, description: plan.description, summary: plan.parts.join(' ') };
  const same = (e) => String(e.season || '1') === season && String(e.episode) === episode;
  bible.episodes = [...(bible.episodes || []).filter((e) => !same(e)), entry].sort(byOrder);
  fs.mkdirSync(seriesDirectory, { recursive: true });
  fs.writeFileSync(biblePath, JSON.stringify(bible, null, 2));
}

// ---------------------------------------------------------------------------

async function main() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not set');
  }
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const outputDirectory = path.join(seriesDirectory, `season-${season}`, `episode-${episode}`);
  fs.mkdirSync(outputDirectory, { recursive: true });

  console.log(`Generating "${title}" ${seasonEpisode}`);
  console.log(`Language: ${language}`);
  console.log(`Genre: ${genre}`);
  console.log(`Publish: ${publish ? 'yes (public on YouTube and Facebook)' : 'no'}`);

  const { plan, bible, parts, text, wordCount } = await generateStory(groq);
  seriesStyle = resolveStyle(bible);
  bible.style = seriesStyle;
  console.log(`Art style: ${seriesStyle}`);

  const audioPath = path.join(outputDirectory, 'audio.mp3');
  const subtitlesPath = path.join(outputDirectory, 'captions.srt');

  console.log('Generating narration...');
  try {
    synthesize(text, audioPath, subtitlesPath);
  } catch (error) {
    // Still refused after every retry: narrate with Sarvam (if a key is
    // set) or the backup voices instead, rather than lose the written episode.
    console.warn(`⚠️  StoryByte's voice (${voice}) was still refused after every retry: ${error.message.split('\n')[0]} — narrating with a BACKUP voice, which sounds different`);
    const backup = await synthSarvam(text, { out: audioPath, subsOut: subtitlesPath, language }) ||
      await synthBackup(text, { out: audioPath, subsOut: subtitlesPath, edgeVoice: voice, long: true });
    if (!backup) throw error;
  }

  const audioDuration = getDuration(audioPath);
  if (!audioDuration) {
    throw new Error('Could not determine generated audio duration');
  }
  console.log(`Audio duration: ${Math.round(audioDuration)} seconds`);
  if (audioDuration < LONG_MINUTES * 52) {
    console.warn(`Audio is shorter than the expected ${Math.round(LONG_MINUTES * 52 / 60)}-minute minimum: ${Math.round(audioDuration)} seconds`);
  }
  if (audioDuration > LONG_MINUTES * 64) {
    console.warn(`Audio is longer than the expected ${Math.round(LONG_MINUTES * 64 / 60)}-minute maximum: ${Math.round(audioDuration)} seconds`);
  }

  const parsed = parseSrt(fs.readFileSync(subtitlesPath, 'utf8'));
  const cues = parsed.length ? parsed : [{ start: 0, end: audioDuration, text: '' }];

  // The title and description are checked before the long render: a template
  // leftover in them ("undefined") is a code bug that making the episode
  // again can't fix, so the run stops here and says so.
  if (publish && !/^(warn|off)$/i.test(String(process.env.QUALITY_GATE || '').trim())) {
    const early = buildMetadata({ plan, bible, cues: parsed, parts });
    const { problems } = checkText({ title: early.title, description: early.description, language });
    if (problems.length) throw new Error(`The episode's title/description would fail the quality check: ${problems.join('; ')}`);
  }

  const videoPath = path.join(outputDirectory, 'episode.mp4');
  let explainerDone = false;
  if (EXPLAINER) {
    console.log('Rendering the explainer episode (code-drawn characters, karaoke captions)...');
    explainerDone = Boolean(await renderExplainerEpisode({
      text, title: plan.title,
      context: KATHA ? `${KATHA_DEITY} ${KATHA}` : EPIC ? `${EPIC.name}: ${EPIC_EP.events}` : '',
      // The epic's lead (epics/*.js `lead`: Ram, Krishna) stands in beats with nobody named.
      deityKey: EPIC?.lead || null,
      language,
      // The watermark: the series' own channel (the Life of Jesus: TheMysteryJesus), else StoryByte's.
      mark: EPIC?.mark || (EPIC && EPIC.storybyte === false ? '' : 'STORYBYTE'),
      cast: EPIC ? epicCast().map((c) => `${c.name} (${c.nativeName})`).join(', ') : '',
      cues, audioPath, totalSec: audioDuration, spokenEndSec: audioDuration, outPath: videoPath,
      ask: (sys, user) => callGroqJson(groq, models, { sys, user, temperature: 0.4, maxTokens: 8000 }),
      goldWords: [KATHA_DEITY],
    }));
  }

  // A new picture about every 20 seconds (~42 for a 14-minute episode; one
  // every 30s felt static), and the renderer cuts each one into a wide shot
  // and a close-up (lib/video-landscape.js), so the view changes every ~10s.
  // ~42 FLUX.2 images is ~6,700 of the free 10,000 daily neurons, which
  // leaves room for the daily Short. EPISODE_SCENE_SECONDS tunes it.
  const sceneSeconds = Math.max(10, Number(process.env.EPISODE_SCENE_SECONDS) || 20);
  const sceneCount = Math.max(12, Math.min(48, Math.round(audioDuration / sceneSeconds)));
  const segments = segmentCues(cues, sceneCount, audioDuration);

  // The picture episode: drawn scenes with camera moves, as before
  // explainer episodes existed (and their fallback when one fails).
  const scenes = [];
  const scenePrompts = [];
  // Read again by the README below, so declared out here.
  let sceneDescriptions = null;
  let captionLines = [];
  if (!explainerDone) {
    try {
      sceneDescriptions = await withRetries('Scene plan', () => planScenes(groq, plan, bible, segments));
      console.log(`Scene plan ready (${sceneDescriptions.length} scenes)`);
    } catch (error) {
      console.warn(`Scene planning failed, using narration excerpts instead: ${error.message}`);
    }

    console.log(`Generating ${sceneCount} landscape scenes...`);
    const images = [];
    const requests = [];
    for (let index = 0; index < sceneCount; index += 1) {
      const sceneNumber = index + 1;
      const segment = segments[index];
      // Without a plan, an English excerpt is still a usable image prompt; a
      // Hindi one isn't (image models are English-first), so fall back to the
      // first part's English summary for those.
      const description = sceneDescriptions?.[index] ||
        (language === 'en' ? segment.text.slice(0, 240) : clean(plan.parts[Math.floor((index * PARTS) / sceneCount)]).slice(0, 240));
      scenePrompts.push(description);

      console.log(`Generating scene ${sceneNumber}/${sceneCount}...`);
      const portraits = await portraitsFor(description);
      const request = [
        `${scenePrompt(description, bible)}${portraits.note ? ` ${portraits.note}.` : ''}`,
        hashSeed(`${title}-s${season}-${episode}-${sceneNumber}`),
        // Native 16:9 from FLUX.2 (lib/cloudflare-image.js), scaled 1.43x to
        // 1920x1080 — not a 1024 square cropped to a 576px strip and blown up.
        { width: WIDTH, height: HEIGHT, steps: IMAGE_STEPS, hq: { ...HQ_LANDSCAPE, refs: portraits.refs } },
      ];
      requests.push(request);
      // Checked for wrong anatomy (and, for deities, the wrong look) and
      // redrawn when it fails (lib/image-check.js).
      images.push(await drawChecked(
        (extra) => fetchSceneImage(extra ? `${request[0]}. ${extra}` : request[0], request[1], request[2]),
        { subject: description, looks: portraits.looks, style: seriesStyle }, `Scene ${sceneNumber}`,
      ));
    }
    if (checkSummary()) console.log(checkSummary());
    // A failed picture gets another try, then a reframed neighbour — never a
    // gradient card in the middle of the episode (one only if no picture at all
    // came through). One failed image used to abort the whole episode.
    const failed = images.filter((image) => !image).length;
    if (failed) console.warn(`${failed} scene image(s) failed: retrying, then reusing a neighbouring picture`);
    const filled = await fillMissingImages(images, {
      retry: (i) => fetchSceneImage(...requests[i]),
      fallback: () => renderFallbackCover(themeKey, { width: WIDTH, height: HEIGHT }),
      width: WIDTH, height: HEIGHT,
    });
    filled.forEach((image, index) => {
      const imagePath = path.join(outputDirectory, `scene-${String(index + 1).padStart(2, '0')}.jpg`);
      fs.writeFileSync(imagePath, image);
      scenes.push({ file: imagePath, duration: Math.max(2, segments[index].end - segments[index].start) });
    });

    console.log('Rendering 1920x1080 landscape video with captions...');
    captionLines = toCaptionChunks(parsed);
    const rendered = await renderLandscapeVideo({
      scenes,
      audioPath,
      outPath: videoPath,
      captions: captionLines,
      font: captionFont(language),
    });
    if (!rendered || !fs.existsSync(videoPath)) {
      throw new Error('Landscape video rendering failed');
    }

  }

  console.log('Rendering thumbnail...');
  const thumbnailPath = path.join(outputDirectory, 'thumbnail.jpg');
  let art;
  if (explainerDone) {
    // A frame from the middle of the explainer video: the thumbnail matches its look.
    const frame = path.join(outputDirectory, 'thumbnail-art.jpg');
    execFileSync('ffmpeg', ['-y', '-ss', String(Math.round(audioDuration / 2)), '-i', videoPath, '-frames:v', '1', '-q:v', '2', frame], { stdio: 'pipe' });
    art = fs.readFileSync(frame);
    fs.rmSync(frame, { force: true });
  } else {
    art = await thumbnailArt(plan, bible, scenes[Math.floor(scenes.length / 2)].file);
  }
  fs.writeFileSync(thumbnailPath, await renderEpisodeThumbnail(KATHA
    ? { art, seriesTitle: KATHA_DEITY ? `${KATHA_DEITY} की कथा` : title, episodeTitle: plan.title.replace(/^[^:]*:\s*/, ''), accent, badge: 'पूरी कथा' }
    : EPIC
      ? { art, seriesTitle: EPIC.seriesName, episodeTitle: plan.title, accent, badge: `${EPIC.words.episode} ${episode}`.toUpperCase(), brand: EPIC.storybyte ? 'StoryByte' : '' }
      : { art, seriesTitle: title, season, episode, episodeTitle: plan.title, accent }));

  const metadata = buildMetadata({ plan, bible, cues: parsed, parts });
  saveBible(bible, plan);

  const published = {};
  // Nothing is uploaded that fails the quality check (lib/quality-check.js);
  // the episode stays on the run page to look at, and the run says why.
  const passed = !publish || qualityGate(`${EPIC ? `${EPIC.name} episode ${episode}` : `${title} ${season}-${episode}`}`, videoPath,
    { kind: 'long', title: metadata.title, description: metadata.description, language });
  // Scheduled at the peak hour (lib/posting-plan.js) when there's still time;
  // a render that ran late publishes right away.
  const publishAt = PUBLISH_AT && Date.parse(PUBLISH_AT) - Date.now() >= 15 * 60e3 ? PUBLISH_AT : undefined;
  if (PUBLISH_AT && !publishAt) console.log(`  ⏰ Past ${PUBLISH_AT} (or too close) — publishing now`);
  if (publish && !passed) published.blocked = 'quality check';
  if (publish && passed) {
    console.log('Publishing...');
    published.youtube = await uploadEpisodeToYouTube({
      videoPath, thumbnailPath, title: metadata.title, description: metadata.description,
      tags: metadata.tags, language, privacy: 'public', publishAt,
    });
    if (publishAt && published.youtube?.posted) published.youtube.publishAt = publishAt;
    // Every episode of an epic in one playlist, created with the first one;
    // its id is kept in the bible for the next. Earlier episodes missing from
    // it (a failed add, a remake) are put back in their place each time.
    if (EPIC && published.youtube?.posted) {
      bible.playlistId = await addToYouTubePlaylist(episodeVideoIds(published.youtube.videoId), {
        playlistId: bible.playlistId, title: EPIC.playlistTitle,
        description: EPIC.playlistDescription,
      }) || bible.playlistId;
      saveBible(bible, plan);
    }
    published.facebook = await uploadEpisodeToFacebook({
      videoPath, thumbnailPath, title: metadata.title,
      description: metadata.description.split(APP_LINK).join(appLink('facebook', APP_CAMPAIGN)),
      publishAt,
    });
    // Telegram links to the YouTube video, which is private until publishAt:
    // a scheduled episode's Telegram post is queued for the Scheduled Posts
    // workflow (lib/due-posts.js) instead.
    const telegramPost = {
      title: metadata.title, description: plan.description, youtubeUrl: published.youtube?.url, campaign: APP_CAMPAIGN,
    };
    const queued = publishAt && published.youtube?.posted && (!EPIC || EPIC.storybyte !== false) &&
      queueDuePost({ date: new Date(Date.parse(publishAt) + 5.5 * 3600e3).toISOString().slice(0, 10), // IST
        kind: 'episode', post: { publishAt, telegram: telegramPost }, files: { 'thumbnail.jpg': thumbnailPath } });
    published.telegram = queued ? { queued: true } : await postEpisodeToTelegram({ ...telegramPost, thumbnailPath });
  }

  fs.writeFileSync(
    path.join(outputDirectory, 'story.json'),
    JSON.stringify(
      {
        seriesTitle: title,
        season,
        episode,
        // Read by scripts/prune-old-videos.js to age out episode.mp4.
        renderedAt: new Date().toISOString(),
        // A series on its own channel stays out of the app and the website
        // (lib/site-index.js readLongVideos).
        ...(EPIC && !EPIC.storybyte && { inApp: false }),
        genre,
        language,
        generatedTitle: plan.title,
        description: plan.description,
        // The weekly "why" video's katha (weekly-katha.js won't repeat it).
        ...(KATHA && { katha: KATHA, hook: KATHA_HOOK || null }),
        chapters: plan.chapters,
        outline: plan.parts,
        wordCount,
        cast: bible.characters.map((c) => c.name),
        scenes: scenePrompts,
        metadata,
        published,
        text,
      },
      null,
      2
    )
  );

  fs.writeFileSync(
    path.join(outputDirectory, 'README.txt'),
    [
      `Series: ${title}`,
      `Season: ${season}`,
      `Episode: ${episode} — ${plan.title}`,
      `Language: ${language}`,
      `Genre: ${genre}`,
      `Words: ${wordCount}`,
      `Duration: ${Math.round(audioDuration)} seconds`,
      'Resolution: 1920x1080',
      'Frame rate: 30 FPS',
      explainerDone ? 'Style: explainer (code-drawn characters, karaoke captions)'
        : `Scenes: ${sceneCount} (${sceneDescriptions ? 'planned from narration' : 'narration excerpts'})`,
      explainerDone ? 'Captions: karaoke, word by word' : `Captions: ${captionLines.length} lines, burned in`,
      `Chapters: ${metadata.chapters.length ? metadata.chapters.map((m) => `${timestamp(m.time)} ${m.label}`).join(' | ') : 'none'}`,
      `YouTube: ${published.youtube?.url || (publish ? `failed — ${published.youtube?.reason}` : 'not published')}`,
      `Facebook: ${published.facebook?.url || (publish ? `failed — ${published.facebook?.reason}` : 'not published')}`,
      '',
      `Title: ${metadata.title}`,
      '',
      metadata.description,
    ].join('\n')
  );

  console.log('');
  console.log('Landscape episode completed successfully.');
  console.log(`Output directory: ${outputDirectory}`);
  console.log(`Video: ${videoPath}`);

  // Rendering succeeded but a requested upload didn't — fail the job so it's
  // noticed, now that the rendered episode and bible are already saved.
  // A platform left unconfigured on purpose (the Life of Jesus has no
  // Facebook page) isn't a failure; YouTube always has to work.
  const unposted = (p) => !p?.posted && p?.reason !== 'not_configured';
  if (published.blocked) {
    // Exit code QUALITY_EXIT: the caller (epic-episode.js, weekly-katha.js) makes the episode again.
    throw Object.assign(new Error('Episode rendered, but it failed the quality check and was not uploaded — see the run summary'), { qualityBlocked: true });
  }
  if (publish && (!published.youtube?.posted || unposted(published.facebook))) {
    throw new Error('Episode rendered, but publishing failed — see the warnings above');
  }
}

main().catch((error) => {
  console.error('');
  console.error('Landscape episode generation failed:');
  console.error(error?.stack || error);
  process.exit(error?.qualityBlocked ? QUALITY_EXIT : 1);
});
