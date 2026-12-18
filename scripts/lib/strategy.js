/**
 * What to post, from what people actually watch. Built weekly by
 * scripts/analyze-social.js into reports/social/latest.json (`strategy`),
 * read by the daily writer (build-stories.js):
 *
 *  - format: which daily Short format holds our viewers better, complete
 *    katha or ~70s "why / surprising fact" (avg % watched, then views), once
 *    each has at least MIN_SAMPLES Shorts; until then they take turns;
 *  - deities: our Shorts' average views by deity, best first;
 *  - niche: the most-viewed Hindi devotional Shorts on YouTube this week (other
 *    channels'), as topics and title styles that are pulling viewers now;
 *  - searchTerms: what people typed into YouTube search before watching us
 *    (YouTube Analytics), our best title words;
 *  - scout: the trend scout's Shorts (lib/trend-scout.js) against the rest,
 *    so we know whether choosing by trends pays;
 *  - pacing: where our daily Shorts lose viewers, as a note for the writer.
 *
 * Never throws: no report, or too little data, means "take turns" and no hints.
 */
const fs = require('fs');
const path = require('path');

const REPORT = path.join(__dirname, '..', '..', 'reports', 'social', 'latest.json');
const MIN_SAMPLES = 4;

const cap = (n) => Math.min(100, n || 0);
const avg = (list, f) => (list.length ? list.reduce((t, x) => t + f(x), 0) / list.length : 0);

/** The strategy from a report object (analyze-social.js calls this). */
function buildStrategy(report) {
  const stories = report.app?.stories || [];
  const storyOf = (title) => stories.find((s) => s.socialTitle && String(title || '').startsWith(s.socialTitle));
  const retention = report.retention?.videos || [];
  const shorts = report.youtube?.shorts || [];

  // Format: our own daily Shorts, by how much of each viewers watched.
  const byFormat = {};
  for (const v of retention) {
    const s = storyOf(v.title);
    if (!s?.shortFormat) continue;
    (byFormat[s.shortFormat] = byFormat[s.shortFormat] || []).push(v);
  }
  const score = (k) => {
    const list = byFormat[k] || [];
    return { count: list.length, watched: Math.round(avg(list, (v) => cap(v.avgViewPercent))), views: Math.round(avg(list, (v) => v.views || 0)) };
  };
  const katha = score('katha');
  const fact = score('fact');
  let format = 'alternate';
  if (katha.count >= MIN_SAMPLES && fact.count >= MIN_SAMPLES) {
    // Watched % decides when it clearly differs; otherwise views.
    if (Math.abs(katha.watched - fact.watched) >= 5) format = katha.watched > fact.watched ? 'katha' : 'fact';
    else if (Math.max(katha.views, fact.views) > 1.3 * Math.min(katha.views, fact.views)) format = katha.views > fact.views ? 'katha' : 'fact';
  }

  // Deities: our Shorts' average views.
  const deityViews = {};
  for (const v of shorts) {
    const s = storyOf(v.title);
    if (!s?.deity) continue;
    (deityViews[s.deity] = deityViews[s.deity] || []).push(v.views || 0);
  }
  const deities = Object.entries(deityViews).map(([deity, views]) => ({ deity, shorts: views.length, avgViews: Math.round(avg(views, (x) => x)) }))
    .sort((a, b) => b.avgViews - a.avgViews);

  const niche = (report.niche?.videos || []).slice(0, 10).map((v) => ({ title: v.title, views: v.views, channel: v.channel }));
  // Only devotional, story-related terms: most of ours were searches for murti
  // videos and unrelated words ("vishnu bhagwan ki murti", "jack the stranger"),
  // never words for a katha's title.
  const { DEVOTIONAL } = require('./trends');
  const { NOT_A_STORY } = require('./trend-scout');
  const searchTerms = (report.retention?.searchTerms || [])
    .filter((t) => t.views >= 2 && DEVOTIONAL.test(t.term) && !NOT_A_STORY.test(t.term) && !/murti|मूर्ति|mitti|मिट्टी/i.test(t.term))
    .slice(0, 15);

  // The scout's Shorts against the calendar-picked ones (views, % watched).
  const groups = { scout: [], calendar: [] };
  for (const v of retention) {
    const s = storyOf(v.title);
    if (!s || !s.isDaily || s.genre !== 'devotional') continue;
    groups[s.scout ? 'scout' : 'calendar'].push(v);
  }
  const sum = (list) => ({ count: list.length, views: Math.round(avg(list, (v) => v.views || 0)), watched: Math.round(avg(list, (v) => cap(v.avgViewPercent))) });
  const scout = { scout: sum(groups.scout), calendar: sum(groups.calendar) };

  // Pacing: where the daily Shorts lose people (avg share still watching at
  // the halfway point), turned into one note for the writer.
  const daily = retention.filter((v) => storyOf(v.title)?.isDaily && v.keptAtHalf != null);
  const half = Math.round(avg(daily, (v) => cap(v.keptAtHalf)));
  const pacing = daily.length >= 3 && half < 45
    ? `Our last ${daily.length} Shorts kept only ${half}% of viewers to the halfway point: give a first payoff (a surprising detail, a turn) within the first third, and keep every sentence moving the story.`
    : '';
  // Short lengths and title styles (build-stories.js records them on the story).
  const groupBy = (field) => {
    const g = {};
    for (const v of retention) {
      const st = storyOf(v.title);
      if (st?.[field]) (g[st[field]] = g[st[field]] || []).push(v);
    }
    return Object.fromEntries(Object.entries(g).map(([k, list]) => [k, sum(list)]));
  };
  const lengths = groupBy('shortLength');
  const titleStyles = groupBy('titleStyle');
  let length = 'alternate';
  const sh = lengths.short;
  const lo = lengths.long;
  if (sh?.count >= MIN_SAMPLES && lo?.count >= MIN_SAMPLES) {
    // Views decide (a Short's reach), unless one is watched far better.
    if (Math.abs(sh.watched - lo.watched) >= 20) length = sh.watched > lo.watched ? 'short' : 'long';
    else if (Math.max(sh.views, lo.views) > 1.3 * Math.min(sh.views, lo.views)) length = sh.views > lo.views ? 'short' : 'long';
  }
  // The title style that brings the most views, once at least two styles
  // have enough Shorts (otherwise they keep taking turns).
  const ready = Object.entries(titleStyles).filter(([, v]) => v.count >= MIN_SAMPLES).sort((a, b) => b[1].views - a[1].views);
  const titleStyle = ready.length >= 2 && ready[0][1].views > 1.2 * ready[1][1].views ? ready[0][0] : 'rotate';
  return { builtAt: new Date().toISOString(), format, formats: { katha, fact }, deities, niche, searchTerms, scout, pacing, length, lengths, titleStyles, titleStyle };
}

function load() {
  try {
    return JSON.parse(fs.readFileSync(REPORT, 'utf8')).strategy || null;
  } catch {
    return null;
  }
}

/** 'katha' | 'fact' | 'alternate' for the daily Short. */
function preferredFormat() {
  return load()?.format || 'alternate';
}

/** One prompt paragraph with this week's niche signals, or ''. */
function nicheHints() {
  const niche = load()?.niche || [];
  if (niche.length < 3) return '';
  return ' This week the most-watched Hindi devotional Shorts on YouTube (other channels) are: ' +
    niche.slice(0, 6).map((v) => `"${v.title}"`).join(', ') +
    '. Notice what makes people click them (the question, the surprise, the deity, the occasion) and bring that ' +
    'quality to this katha in your own words — never copy a title or invent a story to match them.';
}

/** The winning title style ('question' | 'untold' | 'number') or 'rotate'. */
function preferredTitleStyle() {
  return load()?.titleStyle || 'rotate';
}

/** The Life of Jesus Shorts' winning style and length from the report ({ style, length }, each or null). */
function jesusPreferred() {
  try {
    const groups = JSON.parse(fs.readFileSync(REPORT, 'utf8')).jesus?.formats || [];
    const best = (prefix, by) => {
      const list = groups.filter((g) => g.group.startsWith(prefix) && g.shorts >= 3).sort((a, b) => b[by] - a[by]);
      return list.length >= 2 && list[0][by] > 1.15 * list[1][by] ? list[0].group.slice(prefix.length) : null;
    };
    // The style by views (what gets the tap), the length by % watched (what holds).
    return { style: best('style: ', 'views'), length: best('length: ', 'watched') };
  } catch {
    return { style: null, length: null };
  }
}

/** 'short' | 'long' | 'alternate' for the daily Short's length. */
function preferredLength() {
  return load()?.length || 'alternate';
}

/** One prompt sentence with the words people searched to find us, and this week's pacing note, or ''. */
function searchTermHints() {
  const st = load() || {};
  const terms = (st.searchTerms || []).slice(0, 8).map((t) => `"${t.term}"`);
  return (terms.length ? ` People found our channel by searching: ${terms.join(', ')}. Use one of these words in socialTitle when it truly fits this katha.` : '') +
    (st.pacing ? ` ${st.pacing}` : '');
}

module.exports = { buildStrategy, preferredFormat, preferredLength, preferredTitleStyle, jesusPreferred, nicheHints, searchTermHints, MIN_SAMPLES };
