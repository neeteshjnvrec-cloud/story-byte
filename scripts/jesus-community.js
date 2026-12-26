/**
 * The Life of Jesus channel's community posts for the coming week, two for
 * each episode (Tue/Thu/Sat): the evening before, a square picture of the
 * episode's key moment with its mystery question on it, its text and a poll
 * version; and once the episode is out (~2 hours after), a post sharing the
 * episode itself (Studio's video post: YouTube shows its thumbnail and plays
 * it in the feed), with its text. Written to reports/community/<date>/ (README.md shows
 * them). YouTube's API can't create community posts, so they are pasted
 * and scheduled by hand in YouTube Studio (Create → Post).
 *
 * The episodes are the next ones after the last published, in order, on
 * the series' days in the next 7 days (EPISODE_DAYS, default 2,4,6). If an
 * episode run fails, the numbering moves on a day: check the README's
 * episode numbers against the channel before scheduling.
 *
 *   EPIC=life-of-jesus node jesus-community.js        (needs GROQ_API_KEY, CLOUDFLARE_*)
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const Groq = require('groq-sdk');
const { callGroqJson, extractJson } = require('./lib/carousel-copy');
const { wrapLines } = require('./lib/carousel-slides');
const { fetchCloudflareHQImage } = require('./lib/cloudflare-image');

const KEY = String(process.env.EPIC || 'life-of-jesus').trim();
const epic = require(`./epics/${KEY}`);
const ROOT = path.resolve(__dirname, '..');
const seasonDir = path.join(ROOT, 'public', 'episodes', epic.key, 'season-1');
const MODELS = (process.env.GROQ_MODEL ? String(process.env.GROQ_MODEL).replace(/[[\]'"]/g, '').split(',').map((m) => m.trim()).filter(Boolean) : [])
  .concat(['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile']);
const EPISODE_DAYS = String(process.env.EPISODE_DAYS || '2,4,6').split(',').map(Number);
// Episodes go public at the Western peak (life-of-jesus.yml PUBLISH_UTC).
const EPISODE_UTC = { weekday: process.env.PUBLISH_UTC || '20:00', saturday: process.env.PUBLISH_UTC_WEEKEND || '15:00' };
// The post goes out the evening before: 22:00 UTC (5 PM New York, 10 PM London).
const POST_UTC = process.env.COMMUNITY_UTC || '22:00';
// The share post, this long after the episode is public.
const AFTER_HOURS = 2;
const SIZE = 1080;
const SERIF = "'Noto Serif', 'DejaVu Serif', Georgia, serif";
const SANS = "'Noto Sans', 'DejaVu Sans', Arial, sans-serif";

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const addDays = (date, k) => new Date(Date.parse(`${date}T00:00:00Z`) + k * 86400000).toISOString().slice(0, 10);
const weekday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "3 PM ET" for a UTC time on a date (New York's own offset, so DST is right). */
function eastern(date, utc) {
  const t = new Date(`${date}T${utc}:00Z`);
  return `${t.toLocaleString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).replace(':00', '')} ET`;
}

/** The last episode on YouTube. */
function lastPublished() {
  if (!fs.existsSync(seasonDir)) return 0;
  return Math.max(0, ...fs.readdirSync(seasonDir)
    .map((d) => Number((d.match(/^episode-(\d+)$/) || [])[1]) || 0)
    .filter((n) => {
      try {
        return Boolean(JSON.parse(fs.readFileSync(path.join(seasonDir, `episode-${n}`, 'story.json'), 'utf8')).published?.youtube?.posted);
      } catch {
        return false;
      }
    }));
}

/** The coming episodes: [{ n, plan, date }] on the series' days in the 7 days after `today`. */
function comingEpisodes(today) {
  let n = lastPublished();
  const out = [];
  for (let k = 1; k <= 7; k++) {
    const date = addDays(today, k);
    if (!EPISODE_DAYS.includes(weekday(date))) continue;
    n++;
    if (n > epic.episodes.length) break;
    out.push({ n, plan: epic.episodes[n - 1], date });
  }
  return out;
}

/** How the people named in `text` (default: the episode's events) look, from the plan's cast, Jesus first. */
function looksOf(plan, text = plan.events) {
  // A name, or its last word ("Apostle John" → John) when no one else's name has it ("Mother Mary" ≠ Mary of Bethany).
  const has = (w) => new RegExp(`\\b${w}\\b`, 'i').test(text);
  const named = (c) => has(c.name) || (() => {
    const last = String(c.name).split(/\s+/).pop();
    return last !== c.name && has(last) && !(epic.cast || []).some((o) => o !== c && new RegExp(`\\b${last}\\b`).test(o.name));
  })();
  return (epic.cast || []).filter((c) => c.look && named(c)).slice(0, 4).map((c) => c.look);
}

/** The post's words and the picture's prompt, from the episode's plan. */
async function writePost(groq, { n, plan }) {
  const cast = looksOf(plan);
  const sys = 'You write YouTube community posts for "The Life of Jesus", a narrated series told from the four Gospels. Reply with JSON only.';
  const user = `Tomorrow is episode ${n}: "${plan.title}". What it tells: ${plan.events}\n\n` +
    'Write the post that goes out the evening before:\n' +
    '- "question": ONE why/how question about the most surprising specific moment of this episode, at most 70 characters, ' +
    'ending with "?", that the episode answers (do NOT answer it). Name the specific detail (not "Why did Jesus do it?" but ' +
    '"Why did Jesus ride into Jerusalem on a donkey?"). True to the Gospels.\n' +
    '- "text": the post, 3-5 short lines: the question, one line of what is at stake, "Episode N comes out tomorrow.", and ' +
    '"What do you think? Answer in the comments 👇". Warm, reverent, no hashtags, no clickbait claims.\n' +
    '- "after": the post sharing the episode once it is out, 2-3 short lines: "Episode N is out ▶", that it answers ' +
    'yesterday\'s question (repeat the question), one line inviting them to watch and say what moved them. No hashtags.\n' +
    '- "poll": 4 answer options for a poll version of the question, each at most 60 characters, all plausible, one of them ' +
    'close to what the Gospel says.\n' +
    '- "scene": a picture prompt (English, 40-70 words) for the single most striking visual moment the question is about: who ' +
    'is there, what they do, the place and the light. Describe people by their looks, never only by name.\n' +
    'JSON: {"question": string, "text": string, "after": string, "poll": [string], "scene": string}' +
    (cast.length ? `\n\nHow the people look (use these in the scene): ${cast.join(' | ')}` : '');
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = extractJson(await callGroqJson(groq, MODELS, { sys, user, temperature: 0.6, maxTokens: 3000 }));
      const question = String(r.question || '').trim();
      if (!/\?\s*$/.test(question) || question.length > 90) throw new Error(`question: ${question}`);
      const poll = (Array.isArray(r.poll) ? r.poll : []).map((o) => String(o).trim().slice(0, 65)).filter(Boolean).slice(0, 4);
      if (poll.length < 2 || !String(r.scene || '').trim()) throw new Error('no poll or scene');
      const after = String(r.after || '').trim() || `Episode ${n} is out ▶\n${question} The answer is in the episode.`;
      return { question, text: String(r.text || question).trim(), after, poll, scene: String(r.scene).trim() };
    } catch (e) {
      console.warn(`  episode ${n}, attempt ${attempt}: ${e.message}`);
    }
  }
  throw new Error(`couldn't write the post for episode ${n}`);
}

/** The picture: the moment, photoreal in the series' look, square. */
async function picture(scene, looks = []) {
  const style = String(epic.artStyle || '').replace(/widescreen 16:9 composition/i, 'square composition with the subject in the upper two thirds');
  // The people's looks word for word, and their ages: a test drew Jesus at
  // fifty with a grey beard and Mary of Bethany as a child.
  const prompt = `${scene}. ${looks.length ? `The people, exactly as described: ${looks.join('; ')}. Everyone is an adult; Jesus is about thirty, never grey or old. ` : ''}` +
    `${style}. Leave the bottom third calm and darker (sky, ground or shadow) for a caption.`;
  return fetchCloudflareHQImage(prompt, { width: SIZE, height: SIZE });
}

/** The post image: the picture, a gold "TOMORROW · EPISODE N" badge, the question large, the series below. */
async function postImage(art, { n, question, when }) {
  const base = await sharp(art).resize(SIZE, SIZE, { fit: 'cover', position: 'attention' }).toBuffer();
  const lines = wrapLines(question, 24, 4);
  const size = lines.length > 3 ? 62 : 70;
  const lh = Math.round(size * 1.16);
  const bottom = SIZE - 150;
  const top = bottom - (lines.length - 1) * lh;
  const badge = `TOMORROW · EPISODE ${n}`;
  const badgeW = 48 + badge.length * 21;
  const svg = `<svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#000" stop-opacity="0.45"/>
        <stop offset="18%" stop-color="#000" stop-opacity="0"/>
        <stop offset="42%" stop-color="#000" stop-opacity="0"/>
        <stop offset="78%" stop-color="#000" stop-opacity="0.78"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0.92"/>
      </linearGradient>
    </defs>
    <rect width="${SIZE}" height="${SIZE}" fill="url(#fade)"/>
    <rect x="56" y="56" width="${badgeW}" height="64" rx="32" fill="#E8B84A"/>
    <text x="${56 + badgeW / 2}" y="99" font-family="${SANS}" font-weight="800" font-size="30" letter-spacing="2" fill="#1a1206" text-anchor="middle">${esc(badge)}</text>
    <text font-family="${SERIF}" font-weight="700" font-size="${size}" fill="#fff" stroke="#000" stroke-opacity="0.55" stroke-width="3" paint-order="stroke">
      ${lines.map((l, i) => `<tspan x="60" y="${top + i * lh}">${esc(l)}</tspan>`).join('')}
    </text>
    <rect x="60" y="${bottom + 44}" width="72" height="4" fill="#E8B84A"/>
    <text x="60" y="${bottom + 98}" font-family="${SANS}" font-weight="700" font-size="32" fill="#fff" fill-opacity="0.92">The Life of Jesus  ·  ${esc(when)}</text>
  </svg>`;
  return sharp(base).composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}

/**
 * COMMUNITY_REDO=29: a new picture for that episode's post, from its saved
 * scene and question (reports/community/<COMMUNITY_DATE>/episode-29.json),
 * in 3 versions: episode-29.jpg, episode-29-2.jpg, episode-29-3.jpg.
 */
async function redo(dir, n) {
  const saved = JSON.parse(fs.readFileSync(path.join(dir, `episode-${n}.json`), 'utf8'));
  const plan = epic.episodes[n - 1];
  const when = `${DAYS[weekday(saved.date)]} ${eastern(saved.date, weekday(saved.date) === 6 ? EPISODE_UTC.saturday : EPISODE_UTC.weekday)}`;
  let made = 0;
  for (let v = 1; v <= 3; v++) {
    try {
      const file = path.join(dir, v === 1 ? `episode-${n}.jpg` : `episode-${n}-${v}.jpg`);
      fs.writeFileSync(file, await postImage(await picture(saved.scene, looksOf(plan, saved.question)), { n, question: saved.question, when }));
      console.log(`🖼️  ${path.relative(ROOT, file)}`);
      made++;
    } catch (e) {
      console.warn(`   ⚠️  Version ${v}: ${String(e.message).slice(0, 120)}`);
    }
  }
  if (!made) throw new Error('no picture made');
}

async function main() {
  const today = process.env.COMMUNITY_DATE || new Date().toISOString().slice(0, 10);
  if (process.env.COMMUNITY_REDO) return redo(path.join(ROOT, 'reports', 'community', today), Number(process.env.COMMUNITY_REDO));
  // COMMUNITY_SEND=1: send that week's saved posts to Telegram again, nothing new made.
  if (process.env.COMMUNITY_SEND) return sendToTelegram(path.join(ROOT, 'reports', 'community', today));
  const coming = comingEpisodes(today);
  if (!coming.length) return console.log('No episodes in the coming week.');
  const outDir = path.join(ROOT, 'reports', 'community', today);
  fs.mkdirSync(outDir, { recursive: true });
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const md = [`# Community posts, week of ${today}`, '',
    'YouTube Studio → **Create → Post** on TheMysteryJesus. Two posts per episode: the evening before (add the image, paste the text, **Schedule**), and after it is out (a video post of the episode itself, its text below). If Studio won\'t offer the episode before it is public, make that post once it is out.',
    'Episode numbers assume every episode before them came out on time: check against the channel.', ''];
  for (const ep of coming) {
    const saturday = weekday(ep.date) === 6;
    const epUtc = saturday ? EPISODE_UTC.saturday : EPISODE_UTC.weekday;
    const eve = addDays(ep.date, -1);
    const when = `${DAYS[weekday(ep.date)]} ${eastern(ep.date, epUtc)}`;
    const afterAt = `${ep.date} ${String((Number(epUtc.slice(0, 2)) + AFTER_HOURS) % 24).padStart(2, '0')}:${epUtc.slice(3)}`;
    console.log(`🕊️  Episode ${ep.n} (${ep.plan.title}), out ${ep.date} ${epUtc} UTC; post ${eve} ${POST_UTC} UTC`);
    const post = await writePost(groq, ep);
    console.log(`   ❓ ${post.question}`);
    const file = `episode-${ep.n}.jpg`;
    try {
      fs.writeFileSync(path.join(outDir, file), await postImage(await picture(post.scene, looksOf(ep.plan, post.question)), { n: ep.n, question: post.question, when }));
    } catch (e) {
      console.warn(`   ⚠️  No picture (${String(e.message).slice(0, 120)}): post it as a text poll`);
    }
    fs.writeFileSync(path.join(outDir, `episode-${ep.n}.json`), JSON.stringify({ ...ep, plan: undefined, title: ep.plan.title, ...post, postAtUtc: `${eve}T${POST_UTC}:00Z`, afterAtUtc: `${afterAt.replace(' ', 'T')}:00Z`, when }, null, 2));
    md.push(`## Episode ${ep.n}: ${ep.plan.title}`, '',
      `**Schedule for:** ${DAYS[weekday(eve)]} ${eve}, ${POST_UTC} UTC (${eastern(eve, POST_UTC)}). The episode is out ${when}.`, '',
      ...(fs.existsSync(path.join(outDir, file)) ? [`![Episode ${ep.n}](${file})`, ''] : []),
      '**Image post text:**', '', '```', post.text, '```', '',
      '**Or as a poll** (a poll can\'t carry this image):', '', '```', post.question, ...post.poll.map((o) => `○ ${o}`), '```', '',
      `**After it's out** (Create → Post → **Video** → Episode ${ep.n}; schedule for ${afterAt} UTC, ${eastern(ep.date, afterAt.slice(-5))}):`, '',
      '```', post.after, '```', '');
  }
  fs.writeFileSync(path.join(outDir, 'README.md'), md.join('\n'));
  console.log(`✅ ${coming.length} posts in reports/community/${today}/`);
  await sendToTelegram(outDir);
}

/** "Mon 28 Dec, 22:00 UTC · 3:30 AM IST (Tue)" for an ISO time. */
function bothTimes(iso) {
  const t = new Date(iso);
  const utc = t.toLocaleString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const ist = t.toLocaleString('en-US', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: 'numeric', minute: '2-digit' });
  return `${utc} UTC · ${ist} IST`;
}

const html = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Sends the week's posts to the owner's own Telegram chat (TELEGRAM_BOT_TOKEN
 * + TELEGRAM_OWNER_CHAT, a private chat id — never StoryByte's public
 * channel: the Life of Jesus stays off StoryByte): each episode's picture
 * with its post text, then its poll and its "it's out" text. The texts are
 * in <code> blocks, so a tap copies them. Unset, it lists the chats that
 * have messaged the bot (to find the id) and skips; never throws.
 */
async function sendToTelegram(dir) {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chat = (process.env.TELEGRAM_OWNER_CHAT || '').trim();
  if (!token) return console.log('📵 Telegram: no TELEGRAM_BOT_TOKEN, not sent');
  const call = async (method, body) => {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', body });
    const json = await res.json().catch(() => ({}));
    if (!json.ok) throw new Error(json.description || `HTTP ${res.status}`);
    return json.result;
  };
  try {
    if (!chat) {
      // Setup help: who has messaged the bot privately (send it /start first).
      const updates = await call('getUpdates', new URLSearchParams({ limit: '50' }));
      const people = [...new Map(updates.map((u) => u.message?.chat).filter((c) => c?.type === 'private')
        .map((c) => [c.id, `${c.id} (${c.first_name || ''}${c.username ? ` @${c.username}` : ''})`])).values()];
      return console.log(`📵 Telegram: set the TELEGRAM_OWNER_CHAT secret to your chat id. Private chats with the bot: ${people.join(', ') || 'none — send the bot /start first'}`);
    }
    const posts = fs.readdirSync(dir).filter((f) => /^episode-\d+\.json$/.test(f))
      .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).sort((a, b) => a.n - b.n);
    if (!posts.length) return console.log('📵 Telegram: no posts to send');
    const say = (text) => call('sendMessage', new URLSearchParams({ chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: 'true' }));
    await say(`🕊️ <b>The Life of Jesus — this week's community posts</b>\n\nYouTube Studio → Create → Post on TheMysteryJesus. ` +
      `Add the picture, paste the text, then <b>Schedule</b> for the time shown. Check the episode numbers against the channel.`);
    for (const p of posts) {
      const caption = `<b>Episode ${p.n}: ${html(p.title)}</b>\n📅 Schedule: ${bothTimes(p.postAtUtc)}\n(episode out ${html(p.when || p.date)})\n\n<code>${html(p.text)}</code>`;
      const img = path.join(dir, `episode-${p.n}.jpg`);
      if (fs.existsSync(img)) {
        const form = new FormData();
        form.append('chat_id', chat);
        form.append('parse_mode', 'HTML');
        form.append('caption', caption.slice(0, 1024));
        form.append('photo', new Blob([fs.readFileSync(img)], { type: 'image/jpeg' }), `episode-${p.n}.jpg`);
        await call('sendPhoto', form);
      } else {
        await say(caption);
      }
      await say(`<b>Episode ${p.n} — or as a poll</b> (no picture):\n<code>${html([p.question, ...(p.poll || []).map((o) => `○ ${o}`)].join('\n'))}</code>\n\n` +
        `<b>After it's out</b> — Create → Post → Video → Episode ${p.n}${p.afterAtUtc ? `, ${bothTimes(p.afterAtUtc)}` : ''}:\n<code>${html(p.after || '')}</code>`);
    }
    console.log(`📨 Telegram: ${posts.length} posts sent`);
  } catch (e) {
    console.warn(`⚠️  Telegram: ${String(e.message).slice(0, 160)}`);
  }
}

module.exports = { comingEpisodes, postImage, eastern, bothTimes, sendToTelegram };

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
