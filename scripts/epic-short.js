/**
 * A ~55-second Short cut from an epic episode: its single most gripping
 * moment told complete, ending on "the full story is episode N". For a
 * series whose plan has `shorts` (the Life of Jesus): its episodes are
 * watched ~1 minute of 15, while the channel's Shorts are watched to the
 * end, so each episode also gets a Short that leads viewers to it.
 *
 * Run by the series' workflow right after the episode (life-of-jesus.yml),
 * on the same channel's login. It reads the episode's story.json (the text
 * the episode was narrated from and its YouTube link), writes the Short's
 * own narration, voices it in the series' voice, renders it with the
 * explainer engine in 9:16 (lib/explainer/, the series' mark, an end card
 * pointing to the episode), passes it through the quality gate and uploads
 * it scheduled for the day after the episode (plan `shorts.publishUtc`).
 * What it made is saved in story.json `short`, so a re-run doesn't post it twice.
 *
 * Env: EPIC (plan key), EPIC_EPISODE (blank = the newest published episode),
 * EPISODE_PUBLISH ('true' uploads), SHORT_PUBLISH=now (public right away),
 * SHORT_REMAKE=1 (make it again although one was posted), GROQ_*, YOUTUBE_*.
 */
const Groq = require('groq-sdk');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { callGroqJson, extractJson } = require('./lib/carousel-copy');
const { synth } = require('./lib/narrate');
const { synthBackup } = require('./lib/backup-voice');
const { parseSrt } = require('./lib/subtitles');
const { renderExplainerShort } = require('./lib/explainer');
const { fitShort } = require('./lib/short-style');
const { withoutRepeats, sentences, repeatsTitle } = require('./lib/hooks');
const { rankHooks, scoreHook } = require('./lib/hook-score');
const { checkAndImprove, qualityGate } = require('./lib/quality-check');
const { uploadEpisodeToYouTube } = require('./lib/youtube');
const { titleWithHashtags } = require('./lib/hashtags');
const { scoutSeriesShort } = require('./lib/trend-scout');

const KEY = String(process.env.EPIC || '').trim();
const epic = require(`./epics/${KEY}`);
const seasonDir = path.resolve(__dirname, '..', 'public', 'episodes', epic.key, 'season-1');
const MODELS = (process.env.GROQ_MODEL ? String(process.env.GROQ_MODEL).replace(/[[\]'"]/g, '').split(',').map((m) => m.trim()).filter(Boolean) : [])
  .concat(['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile']);
const PUBLISH = process.env.EPISODE_PUBLISH === 'true';
// English narration measured ~175 words a minute: 120-150 words is ~45-55s.
// Three lengths, tested against each other (YouTube Studio, Dec 2026: our
// 45-65s Shorts kept 45.6% of viewers; the niche's outliers win either tight,
// 20-45s, or deep, 90-175s). ~175 words a minute.
const LENGTHS = {
  tight: { min: 65, max: 100, sec: 'about 30 seconds' },
  standard: { min: 110, max: 150, sec: 'about 50 seconds' },
  deep: { min: 250, max: 380, sec: 'about 2 minutes' },
};
// Four title and hook styles, from the niche's breakout Shorts (2x-80x their
// channels' usual): our Shorts all used "Why did…", and only 37.4% of viewers
// stayed past the start.
const STYLES = {
  question: 'a "why/how" question that names a surprising specific detail, ending with "?" (e.g. "Why did Peter sink after just a few steps on the water?")',
  hidden: 'a little-known detail framed as one: "You probably didn\'t know this about…", "The detail most people miss in…" (e.g. "The detail most people miss when Jesus wept")',
  contrast: 'a surprising contrast (e.g. "He betrayed Jesus… but he was trusted with the money")',
  moment: 'the emotional turning point, ending with one fitting emoji (e.g. "The Moment Jesus Touched the Leper 🥹")',
};

/** Today's style and length: each day a different pair, so every style meets every length within ~16 days. */
function formatOf(date) {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
  const styles = Object.keys(STYLES);
  const lengths = ['tight', 'deep', 'tight', 'standard'];
  let style = styles[day % styles.length];
  let length = lengths[(day + Math.floor(day / 4)) % lengths.length];
  // Self-improving: once the daily report shows a winning style (by views) or
  // length (by % watched), it takes two days in three; the third keeps testing.
  const won = require('./lib/strategy').jesusPreferred();
  if (day % 3 !== 2) {
    if (won.style && STYLES[won.style]) style = won.style;
    if (won.length && LENGTHS[won.length]) length = won.length;
  }
  return { style, length };
}

const readStory = (n) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(seasonDir, `episode-${n}`, 'story.json'), 'utf8'));
  } catch {
    return null;
  }
};

/** The episode to cut from: EPIC_EPISODE, else the newest one on YouTube. */
function chosenEpisode() {
  const chosen = Number(String(process.env.EPIC_EPISODE || '').trim());
  if (chosen) return chosen;
  if (!fs.existsSync(seasonDir)) return 0;
  return fs.readdirSync(seasonDir)
    .map((d) => Number((d.match(/^episode-(\d+)$/) || [])[1]) || 0)
    .filter((n) => n && (!PUBLISH || readStory(n)?.published?.youtube?.posted))
    .reduce((a, b) => Math.max(a, b), 0);
}

const countWords = (t) => String(t).split(/\s+/).filter(Boolean).length;

/**
 * The Short's narration: { title, hookText, text }, the closing line added
 * at the end. `question`: the why the Short must answer (a special, e.g. a
 * Christmas Short); otherwise the writer picks the episode's most gripping
 * moment and its question. `ending`: the closing line (default: "the full
 * story is episode N").
 */
async function writeShort(groq, { n, story, plan, question = '', ending = epic.shorts.ending(n), style = 'question', length = 'standard' }) {
  const WORDS = LENGTHS[length] || LENGTHS.standard;
  const sys = `You write the narration of a YouTube Short (${WORDS.sec}, ${WORDS.min}-${WORDS.max} words) cut from ` +
    `episode ${n} of "${epic.seriesName}", a narrated ${epic.genre} series in English. ` +
    // The first second decides: open on the most surprising line itself.
    'The very first sentence is the hook, spoken in the first second: the most surprising line of the Short itself — the ' +
    'question, the little-known detail, the contrast or the moment — never a setup, a greeting or scenery. ' +
    // The curiosity teaser (as on StoryByte, Dec 2026): the climax or the
    // strangest detail first, then the question with a promise, then the
    // story from its beginning.
    (length === 'tight' ? '' : 'Open with a curiosity teaser of two sentences before the story: that hook (the climax or the strangest true ' +
      'detail, told as if happening now), then the question it raises with a promise of the answer (e.g. "But why? Watch what ' +
      'happened."); then the third sentence starts the story from its beginning (e.g. "It all began when…"). ') +
    (length === 'tight' ? 'Tight: one clear point, delivered fast, nothing before it and nothing after the payoff. '
      : length === 'deep' ? 'Deep: a story-driven Short with rising tension, a turn in the middle, and the payoff at the very end. ' : '') +
    (style === 'question'
      ? (question
        ? `The Short answers exactly this question: "${question}". The first sentence asks it (you may tighten its words, at most 12 words). `
        : 'Pick the single most gripping moment of the episode and build the Short on ONE "why" (or "how") question that moment ' +
          'answers: the first sentence (at most 12 words) asks it. ') +
        'Make the question name the most surprising SPECIFIC detail — not "Why did Peter sink?" but "Why did Peter sink after ' +
        'just a few steps on the water?". Then the moment itself (who, what is at stake), in plain spoken sentences, building to ' +
        'its turn; the last sentences answer the question, with the words or the sign that resolves it, quoted closely from ' +
        'the Gospel. Never answer it early, never end without answering it. '
      : `Build the Short around ${question ? `this: "${question}" — its surprising detail` : 'the episode\'s most surprising true detail or most moving moment'}, ` +
        `told in the title's style (${STYLES[style]}): the first sentence (at most 12 words) states it as the hook — the ` +
        'little-known detail, the contrast or the moment — then the story behind it in plain spoken sentences, building to ' +
        'its turn, and the last sentences pay it off with the words or the sign from the Gospel. Never give the payoff away ' +
        'early. ') +
    `Keep strictly to ${epic.source}. Only people the episode names; no invented names or events. ` +
    // A loop: the last story line echoes the first, so a replay flows on.
    'The last sentence of your text closes the loop: it echoes the first sentence\'s image or words (opened on "Peter is ' +
    'sinking.", it ends "…and that is why Peter sank."), so when the Short replays, its first sentence follows naturally. ' +
    `Do NOT write the closing line; "${ending}" is added after your text. ` +
    `Also a title, at most 60 characters, in this style: ${STYLES[style] || STYLES.question}. No hashtags; no clickbait lie — ` +
    'every "hidden" or "secret" detail must really be in the Gospels or clearly labelled as tradition. And hookText for the ' +
    'first frame, at most 30 characters: a second hook in DIFFERENT words from the title and the first sentence (viewers ' +
    'read it while they see the title and hear the first sentence) — the startling image when the title asks the question ' +
    '("He walked on water — then sank"), the question when the title states the detail. ' +
    // hookscore (lib/hook-score.js) picks the strongest opening.
    'Also "hooks": 4 more first sentences, each able to replace your first sentence word for word (the second sentence ' +
    'must still follow), each a different hook formula (a specific number or name, a contrast, the moment itself, a ' +
    'question nobody asks), each at most 12 words and true to the Gospel. ' +
    'Reply with JSON only: {"title": string, "hookText": string, "hooks": [string], "text": string}.';
  const user = `Episode ${n}: ${plan.title}\nWhat the episode tells: ${plan.events}\n\nThe episode's narration (for its ` +
    `facts and Gospel quotes):\n${String(story.text).slice(0, 14000)}`;
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const reply = extractJson(await callGroqJson(groq, MODELS, { sys, user, temperature: 0.6, maxTokens: 6000 }));
      let text = withoutRepeats(String(reply.text || '').replace(/\s+/g, ' ').trim()).text;
      const title = String(reply.title || '').replace(/#\S+/g, '').trim();
      let hookText = String(reply.hookText || '').trim().slice(0, 34);
      text = bestHook(text, reply.hooks);
      // The first frame repeating the title wastes it: blank it, and the
      // first beat shows its own scene title instead.
      if (repeatsTitle(hookText, title, sentences(text)[0])) {
        console.log(`  🪝 hookText "${hookText}" repeats the title or first line — dropped`);
        hookText = '';
      }
      const words = countWords(text);
      const first = countWords(sentences(text)[0] || '');
      if (words < WORDS.min * 0.85 || words > WORDS.max * 1.15) throw new Error(`${words} words`);
      if (first > 14) throw new Error(`first sentence is ${first} words`);
      if (title.length < 10) throw new Error('no title');
      // The question style's title is the question the Short answers.
      if (style === 'question' && (!/\?\s*$/.test(title) || !/\b(why|how|what|who)\b/i.test(title))) throw new Error(`title isn't a why question: ${title}`);
      text = `${text} ${ending}`;
      return { title: title.slice(0, 70), hookText, text, style, length };
    } catch (e) {
      lastErr = e;
      console.warn(`  Short script attempt ${attempt}: ${e.message}`);
    }
  }
  throw new Error(`couldn't write the Short (${lastErr?.message})`);
}

/**
 * The Short's text with its strongest opening: the writer's first sentence
 * against its alternative hooks, scored by lib/hook-score.js. An
 * alternative replaces the first sentence only when it scores at least 8
 * points higher (the score is a heuristic: small gaps mean nothing), and
 * only by the same kind of sentence: a question for a question (the title
 * asks it), a statement for a statement (the teaser's "But why?" follows it).
 */
function bestHook(text, hooks) {
  const asks = (t) => /\?\s*$/.test(t);
  const all = sentences(text);
  const first = all[0] || '';
  if (!first || !Array.isArray(hooks) || !hooks.length) return text;
  const own = scoreHook(first).verdict;
  const options = rankHooks(hooks.map((h) => String(h).replace(/\s+/g, ' ').trim()))
    .filter((h) => h.hook.split(/\s+/).length <= 14 && asks(h.hook) === asks(first));
  const best = options[0];
  if (!best || best.verdict < own + 8) {
    console.log(`  🪝 Hook kept (${own}): ${first}`);
    return text;
  }
  console.log(`  🪝 Hook ${own} → ${best.verdict}: "${first}" → "${best.hook}"`);
  return `${best.hook} ${text.slice(text.indexOf(first) + first.length).trim()}`;
}

const durationOf = (file) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim()) || 0;

/** Narration → { audioPath (sped to fit, with a quiet tail), cues (on that clock), spokenSec, totalSec } or null when too long. */
async function voice(text, dir) {
  const mp3 = path.join(dir, 'narration.mp3');
  const srt = path.join(dir, 'narration.srt');
  try {
    synth(text, { voice: epic.voice, rate: epic.shorts.rate || '' }, mp3, srt);
  } catch (e) {
    console.warn(`  ⚠️  ${epic.voice} refused (${e.message.split('\n')[0]}) — the backup voice`);
    if (!(await synthBackup(text, { out: mp3, subsOut: srt, edgeVoice: epic.voice }))) throw e;
  }
  const dur = durationOf(mp3);
  const { tempo, tailSec, fits } = fitShort(dur);
  if (!fits) return null;
  const spokenSec = dur / tempo;
  const audioPath = path.join(dir, 'short-audio.mp3');
  execFileSync('ffmpeg', ['-y', '-i', mp3, '-af', `atempo=${tempo.toFixed(4)},apad=pad_dur=${tailSec}`, '-c:a', 'libmp3lame', '-b:a', '160k', audioPath], { stdio: 'pipe' });
  const cues = parseSrt(fs.readFileSync(srt, 'utf8')).map((c) => ({ ...c, start: c.start / tempo, end: c.end / tempo }));
  if (!cues.length) throw new Error('the narration came back without word timings');
  return { audioPath, cues, spokenSec, totalSec: spokenSec + tailSec };
}

/** The plan's publishing hour (UTC) for `date`: its weekend hour on Sat/Sun. */
function shortHourUtc(date) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return String((day === 0 || day === 6) && epic.shorts.publishUtcWeekend ? epic.shorts.publishUtcWeekend : epic.shorts.publishUtc || '17:00');
}

/** When the Short goes public: the day after the episode, at the plan's hour for that day (UTC). */
function publishTime(story) {
  if (String(process.env.SHORT_PUBLISH || '').trim() === 'now') return '';
  const base = new Date(story.published?.youtube?.publishAt || Date.now());
  const day = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + 1)).toISOString().slice(0, 10);
  const [h, m] = shortHourUtc(day).split(':').map(Number);
  const at = new Date(`${day}T00:00:00Z`);
  at.setUTCHours(h, m || 0);
  return at.getTime() - Date.now() > 15 * 60e3 ? at.toISOString().replace('.000Z', 'Z') : '';
}

/** Every published episode: [{ n, story }]. */
function publishedEpisodes() {
  if (!fs.existsSync(seasonDir)) return [];
  return fs.readdirSync(seasonDir)
    .map((d) => Number((d.match(/^episode-(\d+)$/) || [])[1]) || 0).filter(Boolean)
    .map((n) => ({ n, story: readStory(n) })).filter((e) => e.story?.published?.youtube?.posted);
}

/** The Shorts already scheduled or made, from every episode: [{ n, date, posted }]. */
function shortsSoFar() {
  return publishedEpisodes().flatMap(({ n, story }) => [
    ...(story.short ? [{ n, date: String(story.short.youtube?.publishAt || story.short.madeAt || '').slice(0, 10), posted: Boolean(story.short.youtube?.posted) }] : []),
    ...Object.entries(story.specials || {}).map(([date, sp]) => ({ n, date, posted: Boolean(sp.youtube?.posted) })),
  ]);
}

/**
 * Writes, voices, renders, checks and (PUBLISH) uploads one Short from
 * episode `n`, public at `publishAt`. Returns its record ({ title, text,
 * madeAt, youtube }).
 */
async function makeShort({ n, story, plan, question, ending, endText = epic.shorts.endText(n), publishAt, outName = 'short.mp4', label, style, length }) {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const ask = (sys, user) => callGroqJson(groq, MODELS, { sys, user, temperature: 0.4, maxTokens: 8000 });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-epic-short-'));
  const outPath = path.join(seasonDir, `episode-${n}`, outName);
  try {
    // Written again (once) if it narrates past the Shorts limit.
    let script;
    let audio;
    for (let attempt = 1; attempt <= 2 && !audio; attempt++) {
      script = await writeShort(groq, { n, story, plan, question, ...(ending && { ending }), ...(style && { style }), ...(length && { length }) });
      console.log(`  ✍️  "${script.title}" (${countWords(script.text)} words): ${sentences(script.text)[0]}`);
      audio = await voice(script.text, dir);
      if (!audio) console.warn('  Too long for a Short — writing it again');
    }
    if (!audio) throw new Error('the narration stays too long for a Short');

    const cast = epic.cast.filter((c) => new RegExp(`\\b${c.name}\\b`).test(`${plan.events} ${script.text}`))
      .map((c) => `${c.name} (${c.nativeName || c.name})`).join(', ');
    const render = () => renderExplainerShort({
      text: script.text, title: script.title, context: `${epic.name}: ${plan.events}`,
      deityKey: epic.lead || null, cast, language: epic.language, mark: epic.mark || '',
      endText, endTitle: epic.seriesName, hookText: script.hookText, cues: audio.cues,
      audioPath: audio.audioPath, totalSec: audio.totalSec, spokenEndSec: audio.spokenSec, outPath, ask,
    });
    let video = await render();
    let q = video ? checkAndImprove(video, { kind: 'short' }) : { ok: false, problems: ['the render failed'] };
    if (!q.ok) {
      console.warn(`  🔁 ${q.problems.join('; ')} — rendering it again`);
      video = await render();
      q = video ? checkAndImprove(video, { kind: 'short' }) : q;
    }
    if (!video) throw new Error('the Short could not be rendered');

    const episodeUrl = story.published?.youtube?.url || '';
    const title = titleWithHashtags(script.title, epic.hashtags, { end: ['#shorts'] });
    const description = [
      `${script.title}. ${ending || epic.shorts.ending(n)}`,
      episodeUrl ? `▶ Watch the full episode: ${episodeUrl}` : '',
      epic.words.subscribe,
      [...epic.hashtags, '#shorts'].join(' '),
    ].filter(Boolean).join('\n\n');
    // Its style and length, for comparing which hold viewers (the weekly report).
    const short = { title, text: script.text, style: script.style, length: script.length, madeAt: new Date().toISOString() };
    if (!qualityGate(`${epic.name} ${label}`, video, { kind: 'short', title, description, language: epic.language })) {
      short.youtube = { posted: false, reason: 'quality check' };
    } else if (PUBLISH) {
      short.youtube = await uploadEpisodeToYouTube({
        videoPath: video, title, description, tags: epic.tags, language: epic.language, publishAt,
      });
    }
    console.log(`✅ ${label}: ${short.youtube?.url || outPath}${short.youtube?.publishAt ? ` (public at ${short.youtube.publishAt})` : ''}`);
    return short;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const saveStory = (n, story) => fs.writeFileSync(path.join(seasonDir, `episode-${n}`, 'story.json'), `${JSON.stringify(story, null, 2)}\n`);

/**
 * SHORT_SPECIALS=<key>: the plan's `shortSpecials[key]` (e.g. the Christmas
 * Shorts), each { date, episode, question, ending }, made now and scheduled
 * for its date at the plan's hour; each saved on its episode's story.json
 * (`specials[date]`), so a re-run skips the ones already up.
 */
async function specials(key) {
  const list = epic.shortSpecials?.[key] || [];
  let failed = 0;
  for (const sp of list) {
    const [h, m] = shortHourUtc(sp.date).split(':').map(Number);
    const at = new Date(`${sp.date}T00:00:00Z`);
    at.setUTCHours(h, m || 0);
    if (at.getTime() - Date.now() < 20 * 60e3) {
      console.log(`⏭️  ${sp.date}: its time has passed`);
      continue;
    }
    const story = readStory(sp.episode);
    if (!story?.text) {
      console.warn(`⚠️  ${sp.date}: episode ${sp.episode} isn't here`);
      continue;
    }
    if (story.specials?.[sp.date]?.youtube?.posted) {
      console.log(`✓ ${sp.date}: already up (${story.specials[sp.date].youtube.url})`);
      continue;
    }
    console.log(`🎄 ${sp.date}: "${sp.question}" from episode ${sp.episode}`);
    try {
      const short = await makeShort({
        n: sp.episode, story, plan: epic.episodes[sp.episode - 1], question: sp.question, ending: sp.ending,
        publishAt: at.toISOString().replace('.000Z', 'Z'), outName: `short-${sp.date}.mp4`, label: `${key} Short ${sp.date}`,
      });
      story.specials = { ...(story.specials || {}), [sp.date]: short };
      saveStory(sp.episode, story);
      if (PUBLISH && !short.youtube?.posted) failed += 1;
    } catch (e) {
      failed += 1;
      console.error(`❌ ${sp.date}: ${e.message}`);
    }
  }
  if (failed) throw new Error(`${failed} special Short(s) not posted`);
}

async function main() {
  if (!epic.shorts) {
    console.log(`${epic.name} has no Shorts in its plan — nothing to do.`);
    return;
  }
  const special = String(process.env.SHORT_SPECIALS || '').trim();
  if (special) return specials(special);
  const newest = chosenEpisode();
  const newestStory = newest && readStory(newest);
  if (!newestStory?.text) {
    console.log('No episode to cut a Short from.');
    return;
  }
  if (PUBLISH && !newestStory.published?.youtube?.posted) {
    console.log(`Episode ${newest} isn't on YouTube — no Short pointing to it.`);
    return;
  }
  // The day this Short is for: the day after the newest episode.
  // SHORT_DAILY=1 (the daily Shorts workflow): today's Short, public today at
  // the plan's hour (UTC), or right away when that has passed. Otherwise the
  // day after the newest episode.
  let publishAt;
  let slot;
  if (process.env.SHORT_DAILY === '1') {
    slot = new Date().toISOString().slice(0, 10);
    const [h, m] = shortHourUtc(slot).split(':').map(Number);
    const at = new Date(`${slot}T00:00:00Z`);
    at.setUTCHours(h, m || 0);
    publishAt = PUBLISH && at.getTime() - Date.now() > 15 * 60e3 ? at.toISOString().replace('.000Z', 'Z') : '';
  } else {
    publishAt = PUBLISH ? publishTime(newestStory) : '';
    slot = (publishAt || new Date(Date.now() + 86400e3).toISOString()).slice(0, 10);
  }
  const done = shortsSoFar();
  if (done.some((x) => x.date === slot && x.posted) && process.env.SHORT_REMAKE !== '1') {
    console.log(`✓ The Short for ${slot} is already up.`);
    return;
  }

  // Which episode's story, and its question: competitor research (lib/trend-scout.js
  // scoutSeriesShort) when the plan asks for it; else the newest episode's best moment.
  let n = newest;
  let question = '';
  if (epic.shorts.scout && !process.env.EPIC_EPISODE) {
    const today = new Date().toISOString().slice(0, 10);
    const lastShort = (k) => Math.min(...done.filter((x) => x.n === k && x.posted && x.date).map((x) => (Date.parse(today) - Date.parse(x.date)) / 86400e3), Infinity);
    const episodes = publishedEpisodes().map(({ n: k }) => ({ n: k, title: epic.episodes[k - 1]?.title || '', events: epic.episodes[k - 1]?.events || '', shortDays: lastShort(k) }));
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const pick = await scoutSeriesShort({
      date: slot, epic, episodes, newest,
      ask: (sys, user) => callGroqJson(groq, MODELS, { sys, user, temperature: 0.2, maxTokens: 6000 }),
    }).catch((e) => { console.warn(`⚠️  Scout failed (${e.message}) — the newest episode`); return null; });
    if (pick && readStory(pick.n)?.text) {
      ({ n, question } = pick);
      console.log(`🔭 Scout: episode ${n}${question ? ` — "${question}"` : ''} (${pick.brief.why.join(' ')})`);
      if (pick.brief.errors.length) console.warn(`  ⚠️  Scout signals missing: ${pick.brief.errors.join(' · ')}`);
    }
  }
  const story = readStory(n);
  const plan = epic.episodes[n - 1];
  console.log(`🎞️  ${epic.name}: the Short for ${slot}, from episode ${n} (${plan.title})`);
  // Today's title style and length (formatOf); the scout's question is used in the question style
  // and as the detail to open on in the others.
  const { style, length } = formatOf(slot);
  console.log(`   style: ${style}, length: ${length}`);
  const short = await makeShort({ n, story, plan, question, style, length, publishAt, outName: `short-${slot}.mp4`, label: `Short ${slot} (episode ${n})` });
  // Kept by its date on the episode it tells (a re-run skips a posted date).
  story.specials = { ...(story.specials || {}), [slot]: short };
  saveStory(n, story);
  if (PUBLISH && !short.youtube?.posted) throw new Error(`the Short wasn't posted (${short.youtube?.reason})`);
}

main().catch((e) => {
  console.error(`❌ ${e.message}`);
  process.exit(1);
});
