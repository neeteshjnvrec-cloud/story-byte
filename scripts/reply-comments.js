/**
 * Replies to viewers' comments on our own Shorts (YouTube) and Reels
 * (Instagram): a short, warm reply in the commenter's own language that
 * speaks to the katha — replies keep the conversation going, which both
 * platforms' ranking weighs. Run by .github/workflows/reply-comments.yml a
 * few times a day.
 *
 * Only our own posts (the APIs allow nothing else, and commenting on other
 * channels by script is spam under YouTube's rules). Skipped: our own
 * comments, comments we already answered, ones older than REPLY_DAYS, and
 * whatever the model marks as spam, links, abuse or meaningless. At most
 * REPLY_MAX replies a run (a YouTube reply costs 50 of the 10,000 daily
 * quota units the uploads also use). REPLY_DRY_RUN=1 prints the replies
 * without posting them.
 *
 * Instagram commenters also get one private message (Instagram allows one
 * per comment, within 7 days): a greeting for the katha's deity, thanks,
 * the link to that katha's full Short on YouTube and the app link. It
 * needs the instagram_manage_messages permission (Meta App Review); until
 * then the DM fails quietly and the public reply still goes out. IG_DM=off
 * turns it off. YouTube has no private messages.
 *
 * REPLY_CHANNEL=jesus answers on the Life of Jesus channel (TheMysteryJesus,
 * its own YouTube login; no Instagram) as that channel, in English or the
 * commenter's language.
 *
 * Env: GROQ_API_KEY (GROQ_MODEL), YOUTUBE_CLIENT_ID / _SECRET / _REFRESH_TOKEN
 * (youtube.force-ssl scope), IG_BUSINESS_ACCOUNT_ID, IG_ACCESS_TOKEN
 * (instagram_manage_comments).
 */
const Groq = require('groq-sdk');
const { google } = require('googleapis');
const { callGroqJson, extractJson } = require('./lib/carousel-copy');

const DAYS = Number(process.env.REPLY_DAYS) || 7;
const MAX = Number(process.env.REPLY_MAX) || 10;
const DRY = process.env.REPLY_DRY_RUN === '1';
const SINCE = Date.now() - DAYS * 86400e3;
const MODELS = String(process.env.GROQ_MODEL || '').replace(/[[\]'"]/g, '').split(',').map((m) => m.trim()).filter(Boolean)
  .concat(['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile']);
const GRAPH = `https://graph.facebook.com/${process.env.IG_GRAPH_VERSION || 'v21.0'}`;
const JESUS = process.env.REPLY_CHANNEL === 'jesus';

// Who replies, and how: StoryByte's Hindi devotional kathas, or the Life of
// Jesus channel (episodes and Shorts from the four Gospels).
const VOICE = JESUS ? {
  sys: 'You reply, as the TheMysteryJesus channel, to viewers\' comments on its Life of Jesus episodes and Shorts, told from the four Gospels. Reply with JSON only.',
  rules: 'A reply: in the same language as the comment (usually English); 1-2 short sentences, at most 140 characters; warm, ' +
    'humble and Christian in tone (🙏 or ✝️ is fine); about what they said and the video\'s Gospel story. If they ask about the ' +
    'story, answer briefly and faithfully to the Gospels (a verse reference is welcome). A prayer request: "Praying for you…" in ' +
    'a sentence. "Amen" or praise: a short blessing back. Never a link, never ask them to subscribe, never argue about churches ' +
    'or doctrine, never medical, legal or money advice, never the same reply twice.',
  skip: 'Skip (reply null): spam, links, self-promotion, scams, abuse or hate, mockery, political or religious fights, and comments with no meaning.',
} : {
  sys: 'You reply, as the StoryByte channel, to viewers\' comments on its Hindi devotional katha Shorts and Reels. Reply with JSON only.',
  rules: 'A reply: in the same language and script as the comment (Hindi, Hinglish or English); 1-2 short sentences, at most 140 ' +
    'characters; warm and devotional (one fitting emoji like 🙏 is fine); about what they said and the video\'s katha. If they ask ' +
    'something about the katha, answer briefly and faithfully to the scriptures, or say we will tell it in a coming katha. If they ' +
    'ask for a katha, thank them and say we will bring it. Never a link, never ask them to subscribe, never promise a date, never ' +
    'argue, never the same reply twice.',
  skip: 'Skip (reply null): spam, links, self-promotion, abuse or hate, political or communal fights, and comments with no meaning.',
};

function youtubeClient() {
  const { YOUTUBE_CLIENT_ID: id, YOUTUBE_CLIENT_SECRET: secret, YOUTUBE_REFRESH_TOKEN: token } = process.env;
  if (!id || !secret || !token) return null;
  const auth = new google.auth.OAuth2(id, secret);
  auth.setCredentials({ refresh_token: token });
  return google.youtube({ version: 'v3', auth });
}

/** Unanswered recent comments on our YouTube videos: [{ platform, id, text, title, author }]. */
async function youtubeComments(yt) {
  const me = ((await yt.channels.list({ part: ['id'], mine: true })).data.items || [])[0]?.id;
  if (!me) return { me: null, list: [] };
  // The Life of Jesus run must never answer on another channel (or the reverse).
  const expected = String(process.env.YOUTUBE_CHANNEL_ID || '').trim();
  if (expected && me !== expected) throw new Error(`the YouTube login is for ${me}, not ${expected} — not replying`);
  const res = await yt.commentThreads.list({ part: ['snippet', 'replies'], allThreadsRelatedToChannelId: me, maxResults: 50, order: 'time' });
  const threads = (res.data.items || []).filter((t) => {
    const top = t.snippet?.topLevelComment?.snippet;
    if (!top || top.authorChannelId?.value === me || Date.parse(top.publishedAt) < SINCE) return false;
    return !(t.replies?.comments || []).some((r) => r.snippet?.authorChannelId?.value === me);
  });
  const ids = [...new Set(threads.map((t) => t.snippet.videoId))];
  const titles = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    const v = await yt.videos.list({ part: ['snippet'], id: ids.slice(i, i + 50) });
    (v.data.items || []).forEach((x) => titles.set(x.id, x.snippet.title));
  }
  return {
    me,
    list: threads.map((t) => ({
      platform: 'youtube', id: t.id, text: t.snippet.topLevelComment.snippet.textOriginal || '',
      author: t.snippet.topLevelComment.snippet.authorDisplayName || '', title: titles.get(t.snippet.videoId) || '',
    })),
  };
}

async function ig(method, path, params = {}) {
  const url = new URL(`${GRAPH}${path}`);
  const body = new URLSearchParams({ ...params, access_token: process.env.IG_ACCESS_TOKEN });
  const res = method === 'GET' ? await fetch(`${url}?${body}`) : await fetch(url, { method: 'POST', body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json.error?.message || `HTTP ${res.status}`);
  return json;
}

/** Unanswered recent comments on our Instagram Reels. */
async function instagramComments() {
  const user = process.env.IG_BUSINESS_ACCOUNT_ID;
  if (!user || !process.env.IG_ACCESS_TOKEN) return [];
  const me = (await ig('GET', `/${user}`, { fields: 'username' })).username;
  const media = (await ig('GET', `/${user}/media`, { fields: 'id,caption,timestamp,comments_count', limit: '15' })).data || [];
  const out = [];
  for (const m of media.filter((x) => x.comments_count > 0 && Date.parse(x.timestamp) >= SINCE)) {
    const comments = (await ig('GET', `/${m.id}/comments`, { fields: 'id,text,username,timestamp,replies{username}', limit: '50' })).data || [];
    for (const c of comments) {
      if (c.username === me || Date.parse(c.timestamp) < SINCE) continue;
      if ((c.replies?.data || []).some((r) => r.username === me)) continue;
      out.push({ platform: 'instagram', id: c.id, text: c.text || '', author: c.username || '', title: String(m.caption || '').split('\n')[0] });
    }
  }
  return out;
}

/** One model call for every pending comment: Map(id → reply), skipped ones left out. */
async function writeReplies(groq, pending) {
  const sys = VOICE.sys;
  const user = [
    'For each comment, write a reply or skip it.',
    VOICE.rules,
    VOICE.skip,
    '',
    ...pending.map((c, i) => `C${i + 1}. [${c.platform}] video: "${c.title.slice(0, 90)}" — ${c.author}: "${c.text.replace(/\s+/g, ' ').slice(0, 300)}"`),
    '',
    'JSON: {"replies":[{"c":"C1","reply":"…"},{"c":"C2","reply":null}]}',
  ].join('\n');
  const reply = extractJson(await callGroqJson(groq, MODELS, { sys, user, temperature: 0.6, maxTokens: 6000 }));
  const out = new Map();
  for (const r of reply.replies || []) {
    const c = pending[Number(String(r.c).replace(/\D/g, '')) - 1];
    const text = String(r.reply || '').trim();
    if (c && text && text.length <= 220 && !/https?:|www\./i.test(text)) out.set(c.id, text);
  }
  return out;
}

// The greeting a devotee of each deity uses (the story doc's `deity`).
const GREETING = {
  hanuman: 'जय श्री राम', ram: 'जय श्री राम', shiva: 'हर हर महादेव', krishna: 'राधे राधे', ganesh: 'गणपति बप्पा मोरया',
  vishnu: 'ॐ नमो नारायणाय', devi: 'जय माता दी', shani: 'जय शनि देव',
};
const { appLink } = require('./lib/app-link');

/** The daily story whose Reel carries `title` (its caption's first line): { youtubeId, deity } or null. */
const storyCache = new Map();
async function storyFor(title) {
  if (!title || !process.env.FIREBASE_SERVICE_ACCOUNT) return null;
  if (storyCache.has(title)) return storyCache.get(title);
  let found = null;
  try {
    const admin = require('firebase-admin');
    if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
    const snap = await admin.firestore().collection('stories').where('socialTitle', '==', title.trim()).limit(1).get();
    found = snap.empty ? null : { youtubeId: snap.docs[0].get('youtubeId') || null, deity: snap.docs[0].get('deity') || null };
  } catch (e) {
    console.warn(`  ⚠️  Story for "${title.slice(0, 40)}" not read: ${e.message}`);
  }
  storyCache.set(title, found);
  return found;
}

/** The private message to an Instagram commenter, laid out for a phone. */
function dmText({ story, channelShorts }) {
  const greet = GREETING[story?.deity] || 'जय श्री राम';
  const video = story?.youtubeId ? `https://youtube.com/shorts/${story.youtubeId}` : channelShorts;
  return [
    `🙏 ${greet}!`,
    '',
    'आपके प्यार भरे कमेंट के लिए दिल से धन्यवाद 🌸',
    '',
    '📿 यह पूरी कथा यहाँ देखिए:',
    `▶️ ${video}`,
    '',
    '🎧 ऐसी सैकड़ों कथाएँ ऑडियो में, बिल्कुल मुफ़्त — StoryByte ऐप पर:',
    `📱 ${appLink('instagram', 'comment_dm')}`,
    '',
    '🔔 हर शाम 6:30 बजे एक नई कथा आती है।',
    'भगवान आपकी हर मनोकामना पूरी करें 🙏',
  ].join('\n');
}

let dmBlocked = '';
/** One private reply to an Instagram comment (Messenger Platform, via the Page). */
async function sendInstagramDM(commentId, text) {
  if (process.env.IG_DM === 'off' || dmBlocked) return false;
  const page = process.env.FB_PAGE_ID;
  const token = process.env.FB_PAGE_ACCESS_TOKEN || process.env.IG_ACCESS_TOKEN;
  const from = page || process.env.IG_BUSINESS_ACCOUNT_ID;
  try {
    const body = new URLSearchParams({ recipient: JSON.stringify({ comment_id: commentId }), message: JSON.stringify({ text }), access_token: token });
    const res = await fetch(`${GRAPH}/${from}/messages`, { method: 'POST', body });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) throw new Error(json.error?.message || `HTTP ${res.status}`);
    return true;
  } catch (e) {
    // No permission yet (App Review): stop trying for this run, say why once.
    if (/permission|not authorized|\(#(10|200|230|3)\)/i.test(e.message)) {
      dmBlocked = e.message;
      console.warn(`  ℹ️  Instagram DMs need the instagram_manage_messages permission (Meta App Review) — replies only for now: ${e.message.slice(0, 120)}`);
    } else {
      console.warn(`  ⚠️  Instagram DM failed: ${e.message.slice(0, 160)}`);
    }
    return false;
  }
}

/**
 * The Life of Jesus Shorts' first comment: "▶ The full story: Episode N" with
 * its link, on each Short public in the last 3 days that doesn't have one yet.
 * YouTube's API can't set a Short's "Related video" link (Studio only) or pin
 * a comment, so this is the nearest: the channel's own comment usually shows
 * near the top. The Shorts and their episodes come from the episodes'
 * story.json (`specials[date]`, written by epic-short.js). One run posts at
 * most 3 (50 quota units each).
 */
async function episodeLinkComments(yt, me) {
  const fs = require('fs');
  const path = require('path');
  const dir = path.join(__dirname, '..', 'public', 'episodes', 'life-of-jesus', 'season-1');
  if (!fs.existsSync(dir)) return;
  const now = Date.now();
  const shorts = [];
  for (const ep of fs.readdirSync(dir)) {
    const n = Number((ep.match(/^episode-(\d+)$/) || [])[1]);
    if (!n) continue;
    let story;
    try {
      story = JSON.parse(fs.readFileSync(path.join(dir, ep, 'story.json'), 'utf8'));
    } catch {
      continue;
    }
    const url = story.published?.youtube?.url;
    if (!url) continue;
    for (const sp of [story.short, ...Object.values(story.specials || {})].filter(Boolean)) {
      const id = sp.youtube?.videoId;
      const at = Date.parse(sp.youtube?.publishAt || sp.madeAt || 0);
      if (id && at <= now && now - at < 3 * 86400e3) shorts.push({ id, n, url });
    }
  }
  let posted = 0;
  for (const s of shorts) {
    if (posted >= 3) break;
    try {
      const res = await yt.commentThreads.list({ part: ['snippet'], videoId: s.id, maxResults: 50, order: 'time' });
      const ours = (res.data.items || []).some((t) => t.snippet?.topLevelComment?.snippet?.authorChannelId?.value === me &&
        /episode/i.test(t.snippet.topLevelComment.snippet.textOriginal || ''));
      if (ours) continue;
      const text = `▶ The full story: Episode ${s.n} of The Life of Jesus — ${s.url}\n🙏 Subscribe to follow the whole life of Jesus, episode by episode.`;
      if (DRY) {
        console.log(`  📝 [youtube] first comment on ${s.id}: ${text.split('\n')[0]}`);
        continue;
      }
      await yt.commentThreads.insert({ part: ['snippet'], requestBody: { snippet: { videoId: s.id, topLevelComment: { snippet: { textOriginal: text } } } } });
      posted += 1;
      console.log(`  🔗 First comment on ${s.id}: episode ${s.n}`);
    } catch (e) {
      console.warn(`  ⚠️  First comment on ${s.id} failed: ${String(e.message).slice(0, 120)}`);
    }
  }
}

async function main() {
  const yt = youtubeClient();
  const errors = [];
  const youtube = yt ? await youtubeComments(yt).catch((e) => { errors.push(`YouTube: ${e.message}`); return { list: [] }; }) : { list: [] };
  // The Life of Jesus Shorts: a first comment linking each to its episode.
  if (JESUS && yt && youtube.me) await episodeLinkComments(yt, youtube.me).catch((e) => errors.push(`Episode links: ${e.message}`));
  const insta = JESUS ? [] : await instagramComments().catch((e) => { errors.push(`Instagram: ${e.message}`); return []; });
  errors.forEach((e) => console.warn(`⚠️  ${e}`));
  // Taking turns between the two, newest first, up to the cap.
  const pending = [];
  for (let i = 0; pending.length < MAX && (i < youtube.list.length || i < insta.length); i++) {
    if (youtube.list[i]) pending.push(youtube.list[i]);
    if (insta[i] && pending.length < MAX) pending.push(insta[i]);
  }
  console.log(`💬 ${youtube.list.length} unanswered on YouTube, ${insta.length} on Instagram (last ${DAYS} days); answering up to ${MAX}`);
  if (!pending.length) return;

  const replies = await writeReplies(new Groq({ apiKey: process.env.GROQ_API_KEY }), pending);
  let sent = 0;
  let dms = 0;
  for (const c of pending) {
    const text = replies.get(c.id);
    if (!text) {
      console.log(`  ⏭️  [${c.platform}] skipped: "${c.text.slice(0, 60)}"`);
      continue;
    }
    console.log(`  ${DRY ? '📝' : '↩️ '} [${c.platform}] "${c.text.slice(0, 60)}" → ${text}`);
    if (DRY) {
      if (c.platform === 'instagram' && !JESUS) console.log(`     ✉️  DM:\n${dmText({ story: await storyFor(c.title), channelShorts: '(our channel Shorts)' }).replace(/^/gm, '       ')}`);
      continue;
    }
    try {
      if (c.platform === 'youtube') {
        await yt.comments.insert({ part: ['snippet'], requestBody: { snippet: { parentId: c.id, textOriginal: text } } });
      } else {
        await ig('POST', `/${c.id}/replies`, { message: text });
        // The private message: the full Short on YouTube and the app.
        const story = await storyFor(c.title);
        if (await sendInstagramDM(c.id, dmText({ story, channelShorts: youtube.me ? `https://www.youtube.com/channel/${youtube.me}/shorts` : 'https://www.youtube.com/results?search_query=StoryByte' }))) {
          dms += 1;
        }
      }
      sent += 1;
    } catch (e) {
      console.warn(`  ⚠️  [${c.platform}] reply failed: ${e.message}`);
    }
  }
  console.log(`✅ ${DRY ? 'Dry run: nothing posted' : `${sent} replies posted, ${dms} Instagram DMs sent`}`);
}

main().catch((e) => {
  console.error(`❌ ${e.message}`);
  process.exit(1);
});
