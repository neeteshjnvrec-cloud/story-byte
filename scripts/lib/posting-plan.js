/**
 * StoryByte's posting calendar: at most one video a day on its social
 * accounts (YouTube, Instagram, Facebook, Telegram), so each post gets its
 * audience instead of the accounts flooding:
 *
 *   Tue, Sat  the Short (the only StoryByte posts since Dec 26 2026: daily
 *             Shorts weren't growing the channel; both are Hanuman days,
 *             our best-viewed deity). The Monday long video is paused.
 *
 * Shorts most days because that's where a small channel's viewers come from:
 * our katha Shorts' top ones drew 300-420 views, the 15-minute episodes a
 * median of 11 (reports/social, Nov 2026). The Ramayan and the Mahabharat
 * are paused (their workflows say how to resume).
 *
 * The daily story is still written every day for the app (audio, page,
 * notification); only its Short video and social posts wait for a Short day.
 * SHORT_DAYS (repo variable, IST weekdays 0=Sun … 6=Sat, e.g. "0,2,3,4,5,6") moves them.
 * The Life of Jesus is on its own channel and isn't counted here.
 *
 * Videos are made early and published at the hour people in India watch
 * (IST): the Short at SHORT_TIME (default 18:30, ahead of the 7–10 PM Shorts
 * peak), the weekly long video at 12:30 (the weekday lunch peak for long videos).
 * YouTube and Facebook take the time at upload; Instagram and Telegram, which
 * can't be scheduled, are posted by the Scheduled Posts workflow
 * (scheduled-posts.yml) at that time.
 */
const SHORT_DAYS = String(process.env.SHORT_DAYS || '2,6').split(',').map((d) => Number(d.trim())).filter((d) => d >= 0 && d <= 6);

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
/**
 * Whether a scheduled episode run should stand down: an episode of `series`
 * was made (and put on YouTube) in the last `withinHours`, or today (India
 * time) isn't one of the series' days (`days`, IST weekdays 0=Sun…6=Sat).
 * GitHub starts scheduled runs hours late: Tuesday's Life of Jesus backup
 * run started after midnight in Dec 2026, saw no episode made "today"
 * (Wednesday) and made an extra episode on a Short day.
 * Returns the reason to stand down, or ''.
 */
function episodeRunNotNeeded(series, { days = null, withinHours = 30 } = {}) {
  const fs = require('fs');
  const path = require('path');
  const weekday = new Date(Date.now() + 5.5 * 3600e3).getUTCDay();
  if (days && !days.includes(weekday)) return `today (IST weekday ${weekday}) isn't one of ${series}'s days (${days.join(',')})`;
  const root = path.join(__dirname, '..', '..', 'public', 'episodes');
  const since = Date.now() - withinHours * 3600e3;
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
        if (st.seriesTitle === series && Date.parse(st.renderedAt) >= since && st.published?.youtube?.posted) return true;
      } catch {
        /* not an episode */
      }
    }
    return false;
  };
  return walk(root, 0) ? `an episode of ${series} was already made in the last ${withinHours} hours` : '';
}

/** Kept for callers that only ask "made today?" (within the last 30 hours, any day). */
function episodeMadeToday(series) {
  return Boolean(episodeRunNotNeeded(series));
}

const HINDI_DAYS = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const ENGLISH_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * When the next Short after `date` (IST) comes, for the line at the end of
 * today's Short: { date, hi: 'कल' | 'शनिवार को' …, en: 'tomorrow' | 'on
 * Saturday', tomorrow }. With two Shorts a week, "कल सुनिए" would promise a
 * Short that doesn't come.
 */
function nextShortDay(date) {
  for (let k = 1; k <= 7; k++) {
    const d = new Date(Date.parse(`${date}T00:00:00Z`) + k * 86400000).toISOString().slice(0, 10);
    if (!postsShort(d)) continue;
    const w = weekdayOf(d);
    return k === 1 ? { date: d, hi: 'कल', en: 'tomorrow', tomorrow: true }
      : { date: d, hi: `${HINDI_DAYS[w]} को`, en: `on ${ENGLISH_DAYS[w]}`, tomorrow: false };
  }
  return { date: null, hi: 'कल', en: 'tomorrow', tomorrow: true };
}

module.exports = { nextShortDay, episodeMadeToday, episodeRunNotNeeded, postsShort, shortIndex, istAt, scheduleAt, SHORT_DAYS, SHORT_TIME };
