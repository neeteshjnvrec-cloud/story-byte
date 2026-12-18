/**
 * The trend scout: before the daily story is written (build-stories.js), it
 * looks at what is rising right now and picks WHICH katha of the day's deity
 * to tell. The deity stays the calendar's (lib/devotional-calendar.js), so
 * yesterday's spoken teaser ("कल सुनिए … हनुमान जी की …") still holds.
 *
 * Signals, each best-effort (a failed one is reported and left out):
 *  - YouTube: Hindi devotional Shorts published in the last 3 days, by views
 *    per hour since upload (official Data API, ~300 quota units a day);
 *  - competitors: the channels behind those Shorts, and their outliers —
 *    a recent Short at 3x or more that channel's usual views is a topic the
 *    audience has just proven it wants (~15 units);
 *  - Instagram: top posts for the deity's hashtag (Graph API hashtag search,
 *    one hashtag a day: the limit is 30 a week);
 *  - Google: today's devotional trending searches and YouTube's search
 *    suggestions (lib/trends.js, already fetched for the writer);
 *  - viewers' questions and requests in the comments of those Shorts
 *    (competitorComments: what the audience wants next, in its own words);
 *  - our own: the words people searched to find our channel (weekly report,
 *    lib/strategy.js `searchTerms`) and the kathas we told recently.
 *
 * The story model matches the signals to the deity's kathas (its well-known
 * `kathas` and seldom-told `lesserKnown`, each with a source); the score is
 * computed here from that evidence, so every choice can be explained:
 * rising Shorts and outliers weigh most, then Instagram and searches, and a
 * seldom-told katha gets a bonus (they held 74-84% of viewers vs ~31% for
 * the famous ones, reports/social Dec 2026). The result, a brief, is saved
 * as reports/brief/<date>.json and shown on the run page.
 *
 * Never throws; returns null when it can't choose, and the calendar's katha
 * is told as before. SCOUT=off (repo variable) turns it off.
 */
const fs = require('fs');
const path = require('path');
const { extractJson } = require('./carousel-copy');

const BRIEF_DIR = path.join(__dirname, '..', '..', 'reports', 'brief');
const REPORT = path.join(__dirname, '..', '..', 'reports', 'social', 'latest.json');
const HOURS = 72;
const OUR_CHANNEL = /storybyte|cute_krishna|littlekrishna|LatestStories4u|TheMysteryJesus/i;

const scoutEnabled = () => String(process.env.SCOUT || 'on').trim().toLowerCase() !== 'off';

function youtubeClient() {
  const { YOUTUBE_CLIENT_ID: id, YOUTUBE_CLIENT_SECRET: secret, YOUTUBE_REFRESH_TOKEN: token } = process.env;
  if (!id || !secret || !token) return null;
  const { google } = require('googleapis');
  const auth = new google.auth.OAuth2(id, secret);
  auth.setCredentials({ refresh_token: token });
  return google.youtube({ version: 'v3', auth });
}

const isoSeconds = (iso) => {
  const m = String(iso || '').match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return m ? (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0) : 0;
};

/** Full details for video ids: [{ id, title, channel, channelId, views, published, length }]. */
async function videoDetails(yt, ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const res = await yt.videos.list({ part: ['snippet', 'statistics', 'contentDetails'], id: ids.slice(i, i + 50) });
    for (const v of res.data.items || []) {
      out.push({
        id: v.id, title: v.snippet?.title || '', channel: v.snippet?.channelTitle || '', channelId: v.snippet?.channelId,
        views: Number(v.statistics?.viewCount || 0), published: v.snippet?.publishedAt, length: isoSeconds(v.contentDetails?.duration),
      });
    }
  }
  return out;
}

/**
 * Hindi devotional Shorts published in the last `hours`, for each query,
 * with views per hour since upload, fastest first. Also used by the weekly
 * report's niche scan (hours = 7 days).
 */
async function risingShorts(queries, { hours = HOURS, perQuery = 25, region = 'IN', language = 'hi' } = {}) {
  const yt = youtubeClient();
  if (!yt) throw new Error('no YouTube login (YOUTUBE_CLIENT_ID / _SECRET / _REFRESH_TOKEN)');
  const after = new Date(Date.now() - hours * 3600e3).toISOString();
  const ids = new Set();
  for (const q of queries.filter(Boolean)) {
    const res = await yt.search.list({
      part: ['id'], q, type: ['video'], videoDuration: 'short', order: 'viewCount', publishedAfter: after,
      regionCode: region, relevanceLanguage: language, maxResults: perQuery,
    });
    (res.data.items || []).forEach((i) => i.id?.videoId && ids.add(i.id.videoId));
  }
  const now = Date.now();
  return (await videoDetails(yt, [...ids]))
    .filter((v) => v.length && v.length <= 180 && !OUR_CHANNEL.test(v.channel))
    .map((v) => ({ ...v, perHour: Math.round(v.views / Math.max(1, (now - Date.parse(v.published)) / 3600e3)) }))
    .sort((a, b) => b.perHour - a.perHour);
}

// Channels always watched, besides the ones behind today's rising Shorts:
// Priyansh Shukla (@priyanshshukla_007, 2.8M subscribers, ~1M views a
// Short in our exact niche, Dec 2026). COMPETITOR_CHANNELS (comma-separated
// channel ids, repo variable) replaces the list.
const COMPETITORS = String(process.env.COMPETITOR_CHANNELS || 'UCdefYfRohqSQt6EI4DVC_9w').split(',').map((c) => c.trim()).filter(Boolean);

/** Recent Shorts at 3x+ their own channel's median views, from the watched
 *  competitors and the channels behind `rising`. */
async function competitorOutliers(rising, { channels = 6, days = 14, competitors = COMPETITORS } = {}) {
  const yt = youtubeClient();
  if (!yt) return [];
  const top = [...new Set([...competitors, ...rising.map((v) => v.channelId)])].slice(0, channels + competitors.length);
  const res = await yt.channels.list({ part: ['contentDetails'], id: top });
  const out = [];
  for (const ch of res.data.items || []) {
    const uploads = ch.contentDetails?.relatedPlaylists?.uploads;
    if (!uploads) continue;
    const items = (await yt.playlistItems.list({ part: ['contentDetails'], playlistId: uploads, maxResults: 20 })).data.items || [];
    const vids = (await videoDetails(yt, items.map((i) => i.contentDetails.videoId))).filter((v) => v.length && v.length <= 180);
    if (vids.length < 5) continue;
    const sorted = vids.map((v) => v.views).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] || 1;
    for (const v of vids) {
      const ageDays = (Date.now() - Date.parse(v.published)) / 86400e3;
      // A watched competitor's hits count at 2x (its median is already ~1M).
      const bar = competitors.includes(ch.id) ? 2 : 3;
      if (ageDays <= days && v.views >= bar * median && v.views >= 500) out.push({ ...v, ratio: Math.round((v.views / median) * 10) / 10 });
    }
  }
  return out.sort((a, b) => b.ratio - a.ratio).slice(0, 10);
}

// A viewer's question or request ("और कथा बताओ", "ये क्यों हुआ?"): what the
// audience wants next, in its own words.
const ASKING = /क्यों|कैसे|क्या|कौन|बताइ|बताओ|बताएं|सुनाइ|सुनाओ|अगली|अगला|next|please|plz|pls|kyu|kaise|batao|sunao|\?/i;

/**
 * Viewers' questions and requests from the comments on `videos` (the
 * competitors' top rising Shorts and outliers): the most-liked first, at
 * most two per video, ten in all (~1 quota unit per video).
 */
async function competitorComments(videos, { perVideo = 2, total = 10 } = {}) {
  const yt = youtubeClient();
  if (!yt || !videos.length) return [];
  const out = [];
  for (const v of videos) {
    try {
      const res = await yt.commentThreads.list({ part: ['snippet'], videoId: v.id, maxResults: 40, order: 'relevance', textFormat: 'plainText' });
      const asks = (res.data.items || []).map((t) => t.snippet?.topLevelComment?.snippet).filter(Boolean)
        .map((c) => ({ text: String(c.textDisplay || '').replace(/\s+/g, ' ').trim(), likes: c.likeCount || 0 }))
        .filter((c) => c.text.length >= 8 && c.text.length <= 220 && ASKING.test(c.text) && !/https?:|www\.|@\w/i.test(c.text))
        .sort((a, b) => b.likes - a.likes).slice(0, perVideo);
      out.push(...asks.map((c) => ({ ...c, video: v.title, channel: v.channel })));
    } catch {
      /* comments off on that video */
    }
  }
  return out.sort((a, b) => b.likes - a.likes).slice(0, total);
}

/** Top Instagram posts for `hashtag` (no #), via the business account's hashtag search. */
async function instagramTop(hashtag) {
  const { IG_BUSINESS_ACCOUNT_ID: user, IG_ACCESS_TOKEN: token } = process.env;
  if (!user || !token || !hashtag) return [];
  const api = async (p, params) => {
    const url = new URL(`https://graph.facebook.com/v21.0/${p}`);
    Object.entries({ ...params, access_token: token }).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url);
    const json = await res.json();
    if (!res.ok || json.error) throw new Error(json.error?.message || `HTTP ${res.status}`);
    return json;
  };
  const id = (await api('ig_hashtag_search', { user_id: user, q: hashtag })).data?.[0]?.id;
  if (!id) return [];
  const media = (await api(`${id}/top_media`, { user_id: user, fields: 'caption,like_count,comments_count,timestamp,media_type', limit: 30 })).data || [];
  return media.filter((m) => m.caption)
    .map((m) => ({ caption: m.caption.replace(/\s+/g, ' ').slice(0, 160), likes: m.like_count || 0, comments: m.comments_count || 0, at: m.timestamp }))
    .sort((a, b) => (b.likes + 3 * b.comments) - (a.likes + 3 * a.comments)).slice(0, 8);
}

function weeklyStrategy() {
  try {
    return JSON.parse(fs.readFileSync(REPORT, 'utf8')).strategy || {};
  } catch {
    return {};
  }
}

const normal = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

// Words that say nothing about WHICH story: a search for "गणपति बप्पा की
// कथा" is about the deity, not a katha (a first test matched exactly such
// searches to the most famous katha). A signal left with no other word is
// dropped before matching.
const GENERIC = new Set(('कथा कहानी की का के को में से और है हैं जी श्री जय भगवान माँ माता देव देवी बाबा भक्ति भक्त शॉर्ट्स ' +
  'story stories katha kahani ki ka ke ji shri sri jai jay bhagwan bhakti shorts short reels viral trending new video status ' +
  'हिंदी hindi सच्ची अद्भुत रहस्य पौराणिक पूरी सम्पूर्ण सुनिए सुनाइए सुनो बताइए मोरया morya bappa बप्पा god lord').split(/\s+/));
// Searches about things that aren't a story at all: decorations, drawings,
// idols, songs, aarti, dates (a test matched "गणपति बप्पा डेकोरेशन" to a katha).
const NOT_A_STORY = /डेकोरेशन|सजावट|decoration|drawing|ड्राइंग|चित्र|मूर्ति|murti|idol|photo|फोटो|wallpaper|वॉलपेपर|rangoli|रंगोली|image|painting|पेंटिंग|गाना|गाने|गीत|geet|song|भजन|bhajan|आरती|aarti|चालीसा|chalisa|मंत्र|mantra|lyrics|ringtone|status|स्टेटस|कब है|kab hai|तारीख|date|मुहूर्त|muhurat|शुभ समय|timing|live|लाइव/i;

function isSpecific(text, deity) {
  if (NOT_A_STORY.test(text)) return false;
  const own = new Set(normal(`${deity.name} ${deity.hindi} ${deity.key} ${(deity.hashtags || []).join(' ')}`).split(' '));
  return normal(text.replace(/#\S+/g, ' ')).split(' ').some((w) => w.length > 1 && !GENERIC.has(w) && !own.has(w) && !/^\d+$/.test(w));
}

/** Each signal's weight in the score. */
function signalWeight(sig) {
  if (sig.kind === 'youtube') return sig.rank < 3 ? 3 : sig.rank < 8 ? 2 : 1;
  if (sig.kind === 'outlier') return Math.min(3, 1 + sig.ratio / 3);
  if (sig.kind === 'instagram') return sig.rank < 3 ? 1.5 : 1;
  // Search suggestions are evergreen (the same ones every week); alone they
  // shouldn't outweigh a seldom-told katha. Google's trending list is today's.
  if (sig.kind === 'search') return 1;
  if (sig.kind === 'trending') return 2;
  if (sig.kind === 'ours') return 2;
  if (sig.kind === 'comment') return sig.likes >= 20 ? 2 : 1.5;
  return 1;
}
const LESSER_BONUS = 1.5;

/**
 * Matches `signals` to the kathas in `pool` ([{ katha, lesser, deity? }])
 * with the story model, then scores each from the evidence it named (only
 * ids that exist), plus `bonus(c)` (seldom told, a deity that does well…).
 * Returns { chosen, scored, why, dropped }.
 */
async function matchAndScore({ date, pool, signals, deity, context, ask, tryIt, bonus = (c) => (c.lesser ? LESSER_BONUS : 0),
  channel = 'a Hindi devotional YouTube channel', items = 'kathas', angleLanguage = 'Hindi', angleWords = 'क्यों / कैसे' }) {
  const dropped = signals.filter((sig) => !isSpecific(sig.text, deity)).map((sig) => sig.id);
  const usable = signals.filter((sig) => !dropped.includes(sig.id));
  let picks = [];
  if (ask && usable.length) {
    const sys = `You match trend signals to ${items} for ${channel}. Reply with JSON only.`;
    const user = [
      context,
      `${items[0].toUpperCase()}${items.slice(1)} we may tell (only these):`,
      ...pool.map((c, i) => `K${i + 1}. ${c.katha}`),
      '',
      'What is rising or searched right now (ids: Y = Shorts gaining views fastest recently, O = a channel\'s outlier hit, V = a viewer\'s question or request in the comments of those Shorts, I = top Instagram posts, T = trending on Google today, G = YouTube search suggestions, S = what people searched to find our channel):',
      ...usable.map((s) => `${s.id}. ${s.text} (${s.detail})`),
      '',
      `For up to 4 ${items} that these signals point to, give the signal ids that are genuinely about the same story, event, ` +
      'question or theme (not just the same deity). A signal supports a story only if it names that story\'s event, a ' +
      'character in it, an object in it or the question it answers — the same story, not a shared word (a Short about a ' +
      'cowherd\'s devotion is not the katha where Ganesha appears as a cowherd boy). When in doubt, leave it out: a story ' +
      'with no matching signal gets []. ' +
      `For each, an "angle": the ${angleWords} question the video opens on and answers at the end, in ${angleLanguage}, at most 12 words, naming its most surprising specific detail, ` +
      'true to the story (the hook viewers stay for); and "titleWords": 2-4 words or phrases from the signals that ' +
      'searchers use and that truly describe it.',
      'JSON: {"picks":[{"k":"K3","signals":["Y2","O1"],"angle":"…क्यों…?","titleWords":["…"]}]}',
    ].join('\n');
    picks = await tryIt('matching', async () => (extractJson(await ask(sys, user)).picks || []), []);
  }
  const byId = new Map(usable.map((s) => [s.id, s]));
  const said = usable.map((x) => x.text).join(' ');
  const scored = pool.map((c, i) => {
    const p = picks.find((x) => String(x.k).toUpperCase() === `K${i + 1}`) || {};
    const evidence = (p.signals || []).map((id) => byId.get(String(id).toUpperCase())).filter(Boolean);
    const score = evidence.reduce((t, s) => t + signalWeight(s), 0) + bonus(c);
    // Title words must be searchers' own words: found in a signal or the katha.
    const words = normal(`${said} ${c.katha}`);
    const titleWords = (p.titleWords || []).filter((w) => normal(w) && words.includes(normal(w))).slice(0, 4);
    return { ...c, score: Math.round(score * 10) / 10, evidence, angle: p.angle || '', titleWords };
  }).sort((a, b) => b.score - a.score);

  // No signal points anywhere: the best by bonus, a seldom-told katha in turn.
  const anyEvidence = scored.some((c) => c.evidence.length);
  const week = Math.floor(Date.parse(`${date}T00:00:00Z`) / (7 * 86400000));
  const top = scored.filter((c) => c.score === scored[0].score);
  const chosen = anyEvidence ? scored[0] : top[week % top.length];
  const why = anyEvidence
    ? [`score ${chosen.score}: ${chosen.evidence.map((s) => `${s.id} "${s.text.slice(0, 70)}" (${s.detail})`).join('; ') || 'no direct signal'}${chosen.lesser ? ` + seldom-told bonus ${LESSER_BONUS}` : ''}`]
    : ['no rising signal matched a katha: a seldom-told one in turn'];
  return { chosen, scored, why, dropped };
}

function signalList({ rising = [], outliers = [], insta = [], trending = [], searches = [], strategy = {}, comments = [] }) {
  return [
    ...comments.map((c, rank) => ({ id: `V${rank + 1}`, kind: 'comment', rank, likes: c.likes, text: c.text, detail: `a viewer's comment on ${c.channel}'s "${String(c.video).slice(0, 50)}", ${c.likes} likes` })),
    ...rising.slice(0, 12).map((v, rank) => ({ id: `Y${rank + 1}`, kind: 'youtube', rank, text: v.title, detail: `${v.perHour}/hour, ${v.views} views, ${v.channel}` })),
    ...outliers.map((v, rank) => ({ id: `O${rank + 1}`, kind: 'outlier', rank, ratio: v.ratio, text: v.title, detail: `${v.ratio}x ${v.channel}'s usual` })),
    ...insta.map((m, rank) => ({ id: `I${rank + 1}`, kind: 'instagram', rank, text: m.caption, detail: `${m.likes} likes, ${m.comments} comments` })),
    ...trending.slice(0, 5).map((q, rank) => ({ id: `T${rank + 1}`, kind: 'trending', rank, text: q, detail: 'trending on Google today' })),
    ...searches.slice(0, 10).map((q, rank) => ({ id: `G${rank + 1}`, kind: 'search', rank, text: q, detail: 'a YouTube search suggestion' })),
    ...(strategy.searchTerms || []).slice(0, 10).map((t, rank) => ({ id: `S${rank + 1}`, kind: 'ours', rank, text: t.term, detail: `${t.views} views came to us searching this` })),
  ];
}

/** The videos whose comments are worth reading: the outliers, then the fastest risers (6 in all). */
function topVideos(rising, outliers, n = 6) {
  const seen = new Set();
  return [...outliers, ...rising].filter((v) => v.id && !seen.has(v.id) && seen.add(v.id)).slice(0, n);
}

const errorCatcher = (errors) => async (name, fn, fallback) => {
  try {
    return await fn();
  } catch (e) {
    errors.push(`${name}: ${String(e.message).slice(0, 140)}`);
    return fallback;
  }
};

// Words that tie a signal to a deity, to see which deities are trending.
const DEITY_WORDS = {
  krishna: ['कृष्ण', 'कान्हा', 'श्याम', 'गोविंद', 'राधा', 'जगन्नाथ', 'krishna', 'kanha', 'shyam', 'radha', 'jagannath', 'गोवर्धन'],
  shiva: ['शिव', 'महादेव', 'भोले', 'शंकर', 'नीलकंठ', 'भोलेनाथ', 'shiv', 'mahadev', 'bholenath', 'shankar'],
  hanuman: ['हनुमान', 'बजरंग', 'मारुति', 'पवनपुत्र', 'hanuman', 'bajrang', 'राम', 'ram'],
  ganesh: ['गणेश', 'गणपति', 'बप्पा', 'विनायक', 'ganesh', 'ganpati', 'bappa'],
  vishnu: ['विष्णु', 'नारायण', 'अवतार', 'vishnu', 'narayan', 'avatar', 'नरसिंह', 'वामन', 'वराह'],
  devi: ['दुर्गा', 'देवी', 'माता', 'काली', 'लक्ष्मी', 'पार्वती', 'durga', 'devi', 'kali', 'lakshmi', 'parvati'],
  shani: ['शनि', 'shani'],
};
const CALENDAR_BONUS = { festival: 4, why: 3, navratri: 4, vrat: 2.5, weekday: 0.5, festivalDeity: 1, ourBest: 0.5 };

/**
 * Picks today's topic: the deity AND the katha. Every candidate competes on
 * one score: what is rising (signals the story model matched to it) plus
 * bonuses. The calendar is a bonus, not a rule: a festival two days away
 * (its best-known katha) +4, its week-ahead "why" +3, Navratri's form of
 * the day +4, a vrat tomorrow (its kathas) +2.5, the festival day's own
 * deity +1, the weekday's deity +0.5, a deity our Shorts do well with +0.5,
 * a seldom-told katha +1.5. Candidates come from the calendar and from the
 * deities the signals talk about most (and the weekday's).
 *
 * `calendar`: the calendar's slot for the day (kathaOfDay), told when this
 * can't choose. `isShortDay`: lib/posting-plan.js postsShort. Returns
 * { brief, slot } — slot holds deity (with katha) and, when a calendar
 * candidate won, its occasion / vrat / lead — or null.
 */
async function scoutDay({ date, calendar, isShortDay, recent = [], trends = {}, ask }) {
  if (!scoutEnabled()) return null;
  const cal = require('./devotional-calendar');
  const { getOccasion } = require('../occasions');
  const errors = [];
  const tryIt = errorCatcher(errors);

  // Signals: broad devotional queries, not one deity's.
  const rising = await tryIt('YouTube rising', () => risingShorts(['भक्ति कथा shorts', 'पौराणिक कथा', 'हनुमान जी कथा', 'महादेव कथा', 'श्री कृष्ण कथा', 'माँ दुर्गा कथा']), []);
  const outliers = await tryIt('competitor outliers', () => competitorOutliers(rising), []);
  const insta = (await Promise.all(['bhakti', 'sanatandharma'].map((t) => tryIt(`Instagram #${t}`, () => instagramTop(t), []))))
    .flat().sort((a, b) => (b.likes + 3 * b.comments) - (a.likes + 3 * a.comments)).slice(0, 8);
  const comments = await tryIt('competitor comments', () => competitorComments(topVideos(rising, outliers)), []);
  const strategy = weeklyStrategy();
  const signals = signalList({ rising, outliers, insta, trending: trends.trending || [], searches: trends.searches || [], strategy, comments });

  // Which deities the signals talk about. Not the search suggestions: they
  // were fetched for the calendar's deity, so they'd only echo it back.
  const relevance = Object.fromEntries(Object.keys(DEITY_WORDS).map((k) => [k, 0]));
  for (const sig of signals.filter((x) => x.kind !== 'search')) {
    const t = normal(sig.text);
    for (const [k, words] of Object.entries(DEITY_WORDS)) if (words.some((w) => t.includes(normal(w)))) relevance[k] += signalWeight(sig);
  }
  const weekday = cal.deityOfDay(date);
  const festivalToday = calendar?.festivalToday;
  const trendingDeities = Object.entries(relevance).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const strong = new Set((strategy.deities || []).slice(0, 3).map((d) => d.deity));

  // The candidates.
  const told = new Set(recent.map(normal));
  const cands = [];
  const add = (c) => { if (!told.has(normal(c.katha)) && !cands.some((x) => x.katha === c.katha)) cands.push(c); };
  const lead = cal.festivalPlan(date, { isShortDay }).get(date);
  if (lead) {
    add({ katha: lead.deity.katha, deityKey: lead.deity.key, slot: lead, bonus: lead.lead === 'why' ? CALENDAR_BONUS.why : CALENDAR_BONUS.festival,
      tag: `${lead.occasion.name} on ${lead.festivalOn}${lead.lead === 'why' ? ' (why Short)' : ''}` });
  }
  const navratri = cal.navratriDeity(date);
  if (navratri) add({ katha: navratri.katha, deityKey: 'devi', slot: { deity: navratri, occasion: getOccasion(date) }, bonus: CALENDAR_BONUS.navratri, tag: navratri.name });
  if (calendar?.occasion && calendar.deity && !calendar.lead && !navratri) {
    add({ katha: calendar.deity.katha, deityKey: calendar.deity.key, slot: calendar, bonus: CALENDAR_BONUS.festival, tag: `${calendar.occasion.name} today` });
  }
  const vrat = cal.monthlyEve(date);
  if (vrat) {
    for (const k of vrat.deity.kathas) add({ katha: k, deityKey: vrat.deity.key, slot: { ...vrat, deity: { ...vrat.deity, katha: k } }, bonus: CALENDAR_BONUS.vrat, tag: `${vrat.vrat.name} tomorrow` });
  }
  const pick = [...new Set([...trendingDeities.slice(0, 2), weekday.key, festivalToday && cal.deityByKey(festivalToday.deity)?.key].filter(Boolean))].slice(0, 3);
  for (const key of pick) {
    const d = cal.deityByKey(key);
    if (!d) continue;
    const extra = (key === weekday.key ? CALENDAR_BONUS.weekday : 0) + (strong.has(key) ? CALENDAR_BONUS.ourBest : 0) +
      (festivalToday && cal.deityByKey(festivalToday.deity)?.key === key ? CALENDAR_BONUS.festivalDeity : 0);
    for (const k of d.kathas) add({ katha: k, deityKey: key, slot: { deity: { ...d, katha: k }, ...(festivalToday && { festivalToday }) }, bonus: extra });
    for (const k of d.lesserKnown || []) add({ katha: k, deityKey: key, lesser: true, slot: { deity: { ...d, katha: k }, ...(festivalToday && { festivalToday }) }, bonus: extra + LESSER_BONUS });
  }
  if (!cands.length) return null;

  const context = `Today is ${date}. Candidates come from the calendar (festivals, vrats) and from the deities that are trending ` +
    `(${trendingDeities.slice(0, 3).join(', ') || 'none clearly'}). Match each signal to the story it is about.`;
  const pool = cands.map((c) => ({ ...c, katha: c.tag ? `${c.katha} [${c.tag}]` : c.katha }));
  const { chosen, scored, why, dropped } = await matchAndScore({
    // Every deity's names count as generic here: "हनुमान जी की कथा" says which
    // deity is wanted (counted in `relevance` above), not which story.
    date, pool, signals, deity: { name: Object.values(DEITY_WORDS).flat().join(' '), hindi: '', key: '', hashtags: [] }, context, ask, tryIt, bonus: (c) => c.bonus,
  });
  const winner = cands[pool.findIndex((c) => c.katha === chosen.katha)] || cands[0];
  const deityObj = winner.slot.deity;
  const brief = {
    date, deity: deityObj.key, deityName: deityObj.hindi, katha: winner.katha, lesserKnown: Boolean(winner.lesser),
    calendar: winner.tag || null, source: (winner.katha.match(/\(([^)]+)\)\s*$/) || [])[1] || null,
    folk: /folk/i.test(winner.katha), angle: chosen.angle, titleWords: chosen.titleWords, score: chosen.score,
    why: [...why, `bonus ${winner.bonus}${winner.tag ? ` (${winner.tag})` : ''}`],
    trendingDeities: trendingDeities.slice(0, 4).map((k) => `${k} ${Math.round(relevance[k] * 10) / 10}`),
    calendarDefault: calendar?.deity ? `${calendar.deity.key}: ${calendar.deity.katha}` : null,
    genericSignals: dropped,
    candidates: scored.slice(0, 8).map((c) => ({ katha: c.katha, score: c.score, lesser: Boolean(c.lesser), signals: c.evidence.map((x) => x.id) })),
    signals: { youtube: rising.slice(0, 12), outliers, comments, instagram: insta, searches: trends.searches || [], ours: (strategy.searchTerms || []).slice(0, 10) },
    errors,
  };
  saveBrief(brief);
  return { brief, slot: winner.slot };
}

/**
 * The weekly long video's topic (weekly-katha.js): any deity's seldom-told
 * katha that what is rising this week points to. Shorts from the last 7 days
 * on broad devotional queries, competitor outliers and Google trending; a
 * deity our Shorts do well with (lib/strategy.js `deities`, top 3) gets a
 * small bonus. `deities`: DEITIES of devotional-calendar.js. `recent`: the
 * kathas of recent long videos and Shorts. Returns the brief (with `deity`
 * the DEITIES key) or null.
 */
async function scoutLongTopic({ date, deities, recent = [], trending = [], ask }) {
  if (!scoutEnabled()) return null;
  const errors = [];
  const tryIt = errorCatcher(errors);
  const told = new Set(recent.map(normal));
  const pool = Object.values(deities).flatMap((d) => (d.lesserKnown || []).map((k) => ({ katha: k, lesser: true, deity: d.key })))
    .filter((c) => !told.has(normal(c.katha)));
  if (!pool.length) return null;
  const rising = await tryIt('YouTube rising', () => risingShorts(['पौराणिक कथा', 'भक्ति कथा shorts', 'सनातन धर्म रहस्य', 'हिंदू धर्म कथा'], { hours: 7 * 24, perQuery: 20 }), []);
  const outliers = await tryIt('competitor outliers', () => competitorOutliers(rising), []);
  const comments = await tryIt('competitor comments', () => competitorComments(topVideos(rising, outliers)), []);
  const strategy = weeklyStrategy();
  const signals = signalList({ rising, outliers, trending, strategy, comments });
  const strong = new Set((strategy.deities || []).slice(0, 3).map((d) => d.deity));
  const none = { name: '', hindi: '', key: '', hashtags: [] };
  const context = 'A ~10-minute YouTube video for this week: one seldom-told katha of any deity. Match the story, not just the deity.';
  const { chosen, scored, why, dropped } = await matchAndScore({
    date, pool, signals, deity: none, context, ask, tryIt,
    bonus: (c) => LESSER_BONUS + (strong.has(c.deity) ? 1 : 0),
  });
  const brief = {
    date, long: true, deity: chosen.deity, katha: chosen.katha, lesserKnown: true,
    source: (chosen.katha.match(/\(([^)]+)\)\s*$/) || [])[1] || null,
    folk: /folk/i.test(chosen.katha), angle: chosen.angle, titleWords: chosen.titleWords, score: chosen.score, why,
    genericSignals: dropped,
    candidates: scored.slice(0, 8).map((c) => ({ katha: c.katha, deity: c.deity, score: c.score, lesser: true, signals: c.evidence.map((x) => x.id) })),
    signals: { youtube: rising.slice(0, 12), outliers, comments, ours: (strategy.searchTerms || []).slice(0, 10) },
    errors,
  };
  saveBrief(brief, `${date}-long`);
  return brief;
}

/**
 * Which episode's story a series' Short tells today (the Life of Jesus: an
 * English channel for a Western audience), from what is rising in its
 * niche: English Shorts in the US region by views per hour, competitor
 * outliers, and viewers' questions and requests in their comments.
 * `episodes`: the published ones, [{ n, title, events, shortDays }] where
 * shortDays is how many days since a Short last told it (Infinity: never).
 * The newest episode gets a small bonus (its Short leads viewers to a new
 * episode); one told in the last 21 days a penalty. Returns { n, question,
 * brief } or null.
 */
async function scoutSeriesShort({ date, epic, episodes, newest, ask }) {
  if (!scoutEnabled() || !episodes.length) return null;
  const errors = [];
  const tryIt = errorCatcher(errors);
  const queries = epic.shorts.scoutQueries || ['Jesus story shorts', 'Bible story', 'Jesus miracle', 'Bible facts shorts'];
  const rising = await tryIt('YouTube rising', () => risingShorts(queries, { region: epic.shorts.region || 'US', language: epic.language }), []);
  const outliers = await tryIt('competitor outliers', () => competitorOutliers(rising, { competitors: epic.shorts.competitors || [] }), []);
  const comments = await tryIt('competitor comments', () => competitorComments(topVideos(rising, outliers)), []);
  const signals = signalList({ rising, outliers, comments });
  const pool = episodes.map((e) => ({ katha: `Episode ${e.n}: ${e.title} — ${String(e.events).slice(0, 240)}`, n: e.n, shortDays: e.shortDays }));
  const generic = { name: epic.shorts.genericWords || 'jesus christ god lord bible gospel christian faith amen holy', hindi: '', key: '', hashtags: [] };
  const { chosen, scored, why, dropped } = await matchAndScore({
    date, pool, signals, deity: generic, ask, tryIt,
    context: `"${epic.seriesName}": an English YouTube channel for a Western audience. Each candidate is an episode already published; today's Short tells one moment of it.`,
    channel: `an English ${epic.genre} YouTube channel`, items: 'episodes', angleLanguage: 'English', angleWords: 'why / how',
    bonus: (c) => (c.n === newest ? 1 : 0) + (c.shortDays === Infinity ? 0.5 : 0) - (c.shortDays < 21 ? 3 : 0),
  });
  const winner = pool.find((c) => c.katha === chosen.katha) || pool[0];
  const brief = {
    date, series: epic.key, episode: winner.n, katha: winner.katha, question: chosen.angle || '', score: chosen.score, why,
    genericSignals: dropped,
    candidates: scored.slice(0, 6).map((c) => ({ katha: c.katha, score: c.score, signals: c.evidence.map((x) => x.id) })),
    signals: { youtube: rising.slice(0, 12), outliers, comments }, errors,
  };
  saveBrief(brief, `${epic.key}-${date}`);
  return { n: winner.n, question: chosen.angle || '', brief };
}

function saveBrief(brief, name = brief.date) {
  try {
    fs.mkdirSync(BRIEF_DIR, { recursive: true });
    fs.writeFileSync(path.join(BRIEF_DIR, `${name}.json`), `${JSON.stringify(brief, null, 2)}\n`);
    if (process.env.GITHUB_STEP_SUMMARY) {
      const lines = [
        `### 🔭 Trend scout — ${brief.date}${brief.long ? ' (weekly long video)' : ''}`,
        `**Today's topic:** ${brief.deityName || ''} — ${brief.katha}${brief.calendar ? ` _[${brief.calendar}]_` : ''}${brief.lesserKnown ? ' _(seldom told)_' : ''}`,
        `**Why:** ${brief.why.join(' ')}`,
        brief.trendingDeities ? `**Trending deities:** ${brief.trendingDeities.join(', ') || '—'} · calendar's choice: ${brief.calendarDefault || '—'}` : '',
        brief.angle ? `**Angle:** ${brief.angle} · **Title words:** ${brief.titleWords.join(', ')}` : '',
        '', '| Score | Signals | Katha |', '| --- | --- | --- |',
        ...brief.candidates.map((c) => `| ${c.score} | ${c.signals.join(' ') || '—'} | ${c.katha}${c.lesser ? ' (seldom told)' : ''} |`),
        '', `Rising on YouTube: ${brief.signals.youtube.slice(0, 5).map((v) => `"${v.title}" ${v.perHour}/h`).join(' · ') || '—'}`,
        `Viewers are asking: ${(brief.signals.comments || []).slice(0, 5).map((c) => `"${c.text.slice(0, 80)}" (${c.likes}👍)`).join(' · ') || '—'}`,
        brief.errors.length ? `⚠️ ${brief.errors.join(' · ')}` : '', '',
      ];
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.filter((l) => l !== null).join('\n')}\n`);
    }
  } catch (e) {
    console.warn(`  ⚠️  Brief not saved: ${e.message}`);
  }
}

module.exports = { scoutDay, scoutLongTopic, scoutSeriesShort, scoutEnabled, risingShorts, competitorOutliers, competitorComments, instagramTop, isSpecific, NOT_A_STORY };
