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
 *    channels'), as topics and title styles that are pulling viewers now.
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
  return { builtAt: new Date().toISOString(), format, formats: { katha, fact }, deities, niche };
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

module.exports = { buildStrategy, preferredFormat, nicheHints, MIN_SAMPLES };
