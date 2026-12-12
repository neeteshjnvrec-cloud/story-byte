/**
 * What the explainer can't draw yet, across everything still to come: every
 * episode of each Hindi epic plan (scripts/epics/) and the daily katha
 * calendar from today to the end of next year. Lists characters with no
 * drawing and story objects that no prop covers, with the episodes that need
 * them, so gaps are found before a render, not in a finished video.
 *
 * Usage: node scripts/check-epics.js            (everything)
 *        node scripts/check-epics.js mahabharat 7   (one episode; used by epic-episode.js)
 * Exits 0 either way: it reports, it never blocks a render.
 */
const fs = require('fs');
const path = require('path');
const { castIn } = require('./lib/explainer/characters');
const { PROP_KEYS } = require('./lib/explainer/props');

// Story objects an episode's events can turn on, and the prop that shows each
// (null = nothing draws it yet). Add a prop to lib/explainer/props.js, then here.
const OBJECTS = [
  [/\bchariot|charioteer/i, 'chariot'], [/bed of arrows/i, 'arrowbed'], [/saree.*(grow|endless)|disrob/i, 'saree'],
  [/\bdeer\b/i, 'deer'], [/\bdog\b/i, 'dog'], [/bird'?s eye|\bbird\b.*tree/i, 'birdtarget'], [/\bfish\b/i, 'fishtarget'],
  [/mongoose/i, 'mongoose'], [/pushpak/i, 'vimana'], [/\bsetu\b|bridge/i, 'setu'], [/\bcrow\b/i, 'crow'],
  [/sudarshan/i, 'sudarshan'], [/chakravyuh/i, 'chakravyuh'], [/\bdice\b/i, 'diceboard'], [/vanara army|army of vanaras/i, 'vanarsena'],
  [/govardhan/i, 'govardhan'], [/shivling|jyotirling/i, 'shivling'], [/sanjeevani|sanjivani/i, 'sanjeevani'],
  [/ganga.*(descend|from the sky|from heaven)|bhagirath/i, 'ganga'], [/\byagya|yagna|havan|pyre|\bfire\b/i, 'fire'],
  [/\blamps?\b|diya/i, 'diyas'], [/kalash/i, 'kalash'], [/banyan|vat tree/i, 'banyan'], [/\bboat|boatman|ferr/i, 'boat'],
  [/amrit|nectar/i, 'amrit'], [/universe|vishwaroop|cosmic form/i, 'brahmand'],
  // Not drawn yet: a gap if an episode needs it.
  [/manger|stable/i, 'manger'], [/\bstar\b/i, 'star'], [/\bcross\b|crucif/i, 'cross'], [/\btomb\b/i, 'tomb'],
  [/loaves/i, 'loaves'], [/\bjars?\b/i, 'jars'], [/\bdove\b/i, 'dove'], [/last supper|\bsupper\b/i, 'supper'],
  [/\bpalm/i, 'palms'], [/\bnets?\b/i, 'net'],
  [/\bthrone\b/i, 'throne?'], [/\bcow(s)?\b/i, 'cow (character)'], [/\belephant\b/i, 'gajendra (character)'],
];

function episodeGaps(events, cast) {
  const missingCast = cast.filter((c) => new RegExp(`\\b${c.name}\\b`).test(events) && !castIn(c.nativeName || c.name).length).map((c) => c.name);
  const missingProps = OBJECTS.filter(([re, key]) => re.test(events) && !PROP_KEYS.includes(key) && !/\?|\(character\)$/.test(key))
    .map(([, key]) => key);
  return { missingCast, missingProps };
}

function checkEpic(key, only) {
  const epic = require(`./epics/${key}`);
  if (!(epic.explainer || (epic.language === 'hi' && epic.storybyte !== false))) return [];
  const out = [];
  epic.episodes.forEach((ep, i) => {
    if (only && i + 1 !== only) return;
    const { missingCast, missingProps } = episodeGaps(ep.events, epic.cast);
    if (missingCast.length || missingProps.length) out.push(`${epic.name} ${i + 1} "${ep.title}": ${[...missingCast.map((c) => `no drawing for ${c}`), ...missingProps.map((p) => `no prop "${p}"`)].join(', ')}`);
  });
  return out;
}

function main() {
  const [onlyKey, onlyEp] = process.argv.slice(2);
  const keys = onlyKey ? [onlyKey] : fs.readdirSync(path.join(__dirname, 'epics')).map((f) => f.replace(/\.js$/, ''));
  const gaps = keys.flatMap((k) => checkEpic(k, Number(onlyEp) || 0));
  if (!onlyKey) {
    // The daily kathas: the calendar's katha lines, today to the end of next year.
    const cal = require('./lib/devotional-calendar');
    const seen = new Set();
    const end = `${Number(cal.istDate().slice(0, 4)) + 1}-12-31`;
    for (let d = cal.istDate(); d <= end; d = cal.addDays(d, 1)) {
      seen.add(cal.kathaOfDay(d).deity?.katha);
    }
    // Every katha the trend scout may choose: each deity's seldom-told ones
    // and the monthly vrats' (lib/hindu-days.js).
    for (const deity of Object.values(cal.DEITIES)) [...deity.kathas, ...(deity.lesserKnown || [])].forEach((k) => seen.add(k));
    require('./lib/hindu-days').MONTHLY.forEach((v) => v.kathas.forEach((k) => seen.add(k)));
    for (const katha of [...seen].filter(Boolean)) {
      const { missingProps } = episodeGaps(katha, []);
      if (missingProps.length) gaps.push(`Daily katha "${katha.slice(0, 70)}": ${missingProps.map((p) => `no prop "${p}"`).join(', ')}`);
    }
  }
  if (gaps.length) {
    console.log(`⚠️  ${gaps.length} explainer gap(s):`);
    gaps.forEach((g) => console.log(`  - ${g}`));
  } else {
    console.log(onlyKey ? `✅ ${onlyKey}${onlyEp ? ` episode ${onlyEp}` : ''}: every character and story object can be drawn` : '✅ Every planned episode and daily katha can be drawn');
  }
}

main();
