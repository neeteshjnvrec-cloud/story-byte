/**
 * StoryByte's posting calendar: at most one video a day on its social
 * accounts (YouTube, Instagram, Facebook, Telegram), so each post gets its
 * audience instead of the accounts flooding:
 *
 *   Mon  Mahabharat (long)      Tue  Short
 *   Wed  Ramayan (long)         Thu  Short
 *   Fri  Mahabharat (long)      Sat  Short
 *   Sun  weekly katha (long)
 *
 * The daily story is still written every day for the app (audio, page,
 * notification); only its Short video and social posts wait for a Short day.
 * SHORT_DAYS (repo variable, IST weekdays 0=Sun … 6=Sat, e.g. "2,4,6") moves them.
 * The Life of Jesus is on its own channel and isn't counted here.
 */
const SHORT_DAYS = String(process.env.SHORT_DAYS || '2,4,6').split(',').map((d) => Number(d.trim())).filter((d) => d >= 0 && d <= 6);

const weekdayOf = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();

/** True when `date` (an IST yyyy-mm-dd) is a day the Short goes out. */
function postsShort(date) {
  return SHORT_DAYS.includes(weekdayOf(date));
}

/** How many Short days came before `date` (from 2026-01-01): the Short's
 *  running number, so formats can take turns from one Short to the next. */
function shortIndex(date) {
  let n = 0;
  for (let t = Date.parse('2026-01-01T00:00:00Z'); t < Date.parse(`${date}T00:00:00Z`); t += 86400000) {
    if (SHORT_DAYS.includes(new Date(t).getUTCDay())) n++;
  }
  return n;
}

module.exports = { postsShort, shortIndex, SHORT_DAYS };
