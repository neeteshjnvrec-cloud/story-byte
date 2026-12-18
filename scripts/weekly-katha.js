/**
 * The weekly long video (Mondays, 12:30 IST, in place of the Mahabharat
 * series while the channel grows): a ~10-minute "why" video on what is
 * trending, rendered with the landscape engine in katha mode
 * (build-landscape-episode.js) and published to YouTube and Facebook. Its
 * title and first sentence ask the क्यों / कैसे question the video answers.
 *
 * A festival in the coming week (occasions.js) takes it, with its
 * best-known katha: that is what people search for that week. Otherwise the
 * trend scout (lib/trend-scout.js scoutLongTopic) picks a seldom-told katha
 * of any deity from what is rising this week: Shorts by views per hour,
 * competitor outliers, Google trending, our own search terms; not one a
 * recent long video told. Without the scout (SCOUT=off, or it fails) the
 * deity rotates week by week as before.
 *
 * Env: everything build-landscape-episode.js takes. KATHA_DEITY (a key such
 * as "hanuman") and KATHA_INDEX pick the katha by hand instead.
 */
const fs = require('fs');
const path = require('path');
const Groq = require('groq-sdk');
const { callGroqJson } = require('./lib/carousel-copy');
const { scoutLongTopic } = require('./lib/trend-scout');
const { DEITIES, festivalOfWeek, istDate } = require('./lib/devotional-calendar');
const { devotionalTrends } = require('./lib/trends');
const { shortsStyleKey } = require('./lib/short-style');
const { istAt, episodeRunNotNeeded } = require('./lib/posting-plan');
const { buildEpisodeRemakingOnce } = require('./lib/quality-check');

function pick(now = new Date()) {
  const choosing = process.env.KATHA_DEITY || (process.env.KATHA_INDEX !== undefined && process.env.KATHA_INDEX !== '');
  const festival = !choosing && festivalOfWeek(istDate(now));
  if (festival) return festival;
  const week = Math.floor(now.getTime() / (7 * 86400000));
  const list = Object.values(DEITIES);
  const deity = list.find((d) => d.key === process.env.KATHA_DEITY) || list[week % list.length];
  // The daily Short uses kathas[week % n] (deityOfDay); halfway round the
  // list is a different story for at least the next few weeks.
  const index = process.env.KATHA_INDEX !== undefined && process.env.KATHA_INDEX !== ''
    ? Number(process.env.KATHA_INDEX) : week + Math.floor(deity.kathas.length / 2);
  return { deity, katha: deity.kathas[index % deity.kathas.length] };
}

/** The kathas of this series' recent long videos (their story.json). */
function recentLongKathas() {
  const root = path.join(__dirname, '..', 'public', 'episodes', 'bhakti-katha');
  const out = [];
  if (!fs.existsSync(root)) return out;
  for (const season of fs.readdirSync(root)) {
    const dir = path.join(root, season);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const ep of fs.readdirSync(dir)) {
      try {
        const story = JSON.parse(fs.readFileSync(path.join(dir, ep, 'story.json'), 'utf8'));
        if (story.katha) out.push(story.katha);
      } catch { /* not an episode */ }
    }
  }
  return out;
}

/** This week's topic: a festival, else the trend scout's, else the rotation. */
async function choose(date, trending) {
  const choosing = process.env.KATHA_DEITY || (process.env.KATHA_INDEX !== undefined && process.env.KATHA_INDEX !== '');
  const festival = !choosing && festivalOfWeek(date);
  if (festival) return { ...festival, why: 'a festival this week' };
  if (!choosing && process.env.GROQ_API_KEY) {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const models = String(process.env.GROQ_MODEL || '').replace(/[[\]'"]/g, '').split(',').map((m) => m.trim()).filter(Boolean)
      .concat(['openai/gpt-oss-120b', 'openai/gpt-oss-20b']);
    const brief = await scoutLongTopic({
      date, deities: DEITIES, recent: recentLongKathas(), trending,
      ask: (sys, user) => callGroqJson(groq, models, { sys, user, temperature: 0.2, maxTokens: 4000 }),
    }).catch((e) => { console.warn(`⚠️  Scout failed (${e.message}) — this week's rotation instead`); return null; });
    const deity = brief && DEITIES[Object.keys(DEITIES).find((k) => DEITIES[k].key === brief.deity)];
    if (deity) return { deity, katha: brief.katha, brief, why: brief.why.join(' ') };
  }
  return { ...pick(), why: 'the weekly rotation' };
}

async function main() {
  // The backup cron (a second scheduled run hours later) stops when the first
  // one already made today's episode; it only steps in when that one failed.
  // Mondays only (IST): a backup run GitHub starts past midnight mustn't make
  // a second long video on Tuesday, a Short day.
  const notNeeded = process.env.GITHUB_EVENT_NAME === 'schedule' && episodeRunNotNeeded('Bhakti Katha', { days: [1], withinHours: 72 });
  if (notNeeded) {
    console.log(`✓ Nothing to do: ${notNeeded}.`);
    return;
  }
  const date = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const general = await devotionalTrends([]);
  const { deity, katha, brief, why } = await choose(date, general.trending);
  console.log(`📿 This week's long video: ${deity.name} — ${katha} (${why})`);
  if (brief?.angle) console.log(`❓ The why: ${brief.angle}`);
  const trends = await devotionalTrends([`${deity.hindi} की कथा`, deity.hindi]);
  console.log(`📈 Searches: ${trends.searches.join(' | ') || 'none'}`);
  // Made again once if it fails the quality check (lib/quality-check.js).
  buildEpisodeRemakingOnce({
    stdio: 'inherit',
    env: {
      ...process.env,
      EPISODE_TITLE: 'Bhakti Katha',
      // PUBLISH_HOUR_IST ('09:00' on the Sunday schedule): public on YouTube
      // and Facebook then; past it, right away (lib/posting-plan.js).
      EPISODE_PUBLISH_AT: /^\d{1,2}(:\d{2})?$/.test(String(process.env.PUBLISH_HOUR_IST || '').trim())
        ? istAt(date, String(process.env.PUBLISH_HOUR_IST).trim()) : '',
      EPISODE_SEASON: date.slice(0, 4),
      EPISODE_NUMBER: date.replace(/-/g, '').slice(4),
      EPISODE_LANGUAGE: 'hi',
      EPISODE_GENRE: 'devotional mythology',
      EPISODE_KATHA: katha,
      EPISODE_DEITY: deity.hindi,
      EPISODE_SEARCHES: trends.searches.join('\n'),
      EPISODE_HASHTAGS: deity.hashtags.join(' '),
      // The trend scout's why question, searchers' words and folk flag.
      EPISODE_HOOK: brief?.angle || '',
      EPISODE_TITLE_WORDS: (brief?.titleWords || []).join('\n'),
      EPISODE_FOLK: brief?.folk ? '1' : '',
      // The same look as the daily Shorts (DEVOTIONAL_STYLE, else realistic)
      // unless the run asks for another: passed explicitly, because the
      // "Bhakti Katha" series bible saved cartoon3d on its first run and an
      // unset EPISODE_STYLE would keep that forever.
      EPISODE_STYLE: String(process.env.EPISODE_STYLE || '').trim() || shortsStyleKey(),
    },
  });
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}

module.exports = { pick };
