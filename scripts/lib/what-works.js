/**
 * What the channel's own katha Shorts teach the writer: which titles kept
 * viewers to the end and which ones they left halfway, from the latest
 * analytics snapshot (reports/social/latest.json, written weekly by
 * scripts/analyze-social.js). A Short's retention is the honest measure of
 * whether its story held: every katha Short keeps ~100% at 3 seconds (the
 * hook works); the difference is whether viewers stay past the middle.
 *
 * Returns prompt text, or '' when there's no report or too few Shorts —
 * never throws, so a missing report never costs the day's story.
 */
const fs = require('fs');
const path = require('path');

const REPORT = path.join(__dirname, '..', '..', 'reports', 'social', 'latest.json');

function kathaShorts() {
  try {
    const report = JSON.parse(fs.readFileSync(REPORT, 'utf8'));
    return (report.retention?.videos || [])
      // The daily katha Shorts: Hindi titles, a minute or more, enough views to judge.
      .filter((v) => v.format === 'short' && v.length >= 60 && /[ऀ-ॿ]/.test(v.title || '') && (v.views || 0) >= 50 && v.avgViewPercent != null)
      .map((v) => ({ title: String(v.title).replace(/\s*#\S+/g, '').trim(), watched: Math.min(100, v.avgViewPercent), half: v.keptAtHalf }));
  } catch {
    return [];
  }
}

/** One prompt paragraph: the best- and worst-held katha titles, as examples. */
function whatWorks() {
  const list = kathaShorts();
  if (list.length < 5) return '';
  const sorted = [...list].sort((a, b) => b.watched - a.watched);
  const best = sorted.slice(0, 4);
  const worst = sorted.slice(-3).filter((v) => v.watched < 70 && !best.includes(v));
  const q = (v) => `"${v.title}" (${v.watched}% watched)`;
  return ` Our own Shorts, by how much viewers watched: these held to the end — ${best.map(q).join(', ')}` +
    (worst.length ? `; these lost half their viewers midway — ${worst.map(q).join(', ')}` : '') +
    '. The ones that held asked about something unexpected and answered it only at the end; the ones that lost viewers told a famous story straight. Write like the first group.';
}

module.exports = { whatWorks, kathaShorts };
