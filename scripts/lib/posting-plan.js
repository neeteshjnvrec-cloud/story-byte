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
 *
 * Videos are made early and published at the hour people in India watch
 * (IST): the Short at SHORT_TIME (default 18:30, ahead of the 7–10 PM Shorts
 * peak), Mahabharat and Ramayan at 12:30 (the weekday lunch peak for long
 * videos), the weekly katha Sunday at 09:00. YouTube and Facebook take the
 * time at upload; Instagram and Telegram, which can't be scheduled, are posted
 * by the Evening Short workflow (evening-short.yml) at the Short's time.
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

const SHORT_TIME = String(process.env.SHORT_TIME || '18:30').trim();

/** `date` (IST yyyy-mm-dd) at `hhmm` ('18:30' or '9') India time, as an ISO string. */
function istAt(date, hhmm) {
  const [h, m = '0'] = String(hhmm).split(':');
  return new Date(`${date}T${String(Number(h)).padStart(2, '0')}:${String(Number(m)).padStart(2, '0')}:00+05:30`).toISOString();
}

/**
 * The ISO time to schedule a post for, or null to post right away: when the
 * time has passed, or is under `leadMin` minutes off (YouTube and Facebook
 * want some lead; a late run just posts).
 */
function scheduleAt(date, hhmm, { leadMin = 20 } = {}) {
  if (!hhmm) return null;
  const at = istAt(date, hhmm);
  return Date.parse(at) - Date.now() >= leadMin * 60e3 ? at : null;
}

/**
 * True when an episode of `series` (its EPISODE_TITLE, as story.json's
 * seriesTitle) was already made and put on YouTube today (IST). The backup
 * crons of the episode workflows stop on it, so a second run never makes the
 * next episode too.
 */
function episodeMadeToday(series) {
  const fs = require('fs');
  const path = require('path');
  const root = path.join(__dirname, '..', '..', 'public', 'episodes');
  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const walk = (dir, depth) => {
    if (!fs.existsSync(dir)) return false;
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const sub = path.join(dir, d.name);
      if (depth < 2) {
        if (walk(sub, depth + 1)) return true;
        continue;
      }
      try {
        const st = JSON.parse(fs.readFileSync(path.join(sub, 'story.json'), 'utf8'));
        const day = new Date(Date.parse(st.renderedAt) + 5.5 * 3600e3).toISOString().slice(0, 10);
        if (st.seriesTitle === series && day === today && st.published?.youtube?.posted) return true;
      } catch {
        /* not an episode */
      }
    }
    return false;
  };
  return walk(root, 0);
}

module.exports = { episodeMadeToday, postsShort, shortIndex, istAt, scheduleAt, SHORT_DAYS, SHORT_TIME };
