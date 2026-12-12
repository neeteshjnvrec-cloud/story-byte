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

async function main() {
  const yt = youtubeClient();
  const errors = [];
  const youtube = yt ? await youtubeComments(yt).catch((e) => { errors.push(`YouTube: ${e.message}`); return { list: [] }; }) : { list: [] };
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
  for (const c of pending) {
    const text = replies.get(c.id);
    if (!text) {
      console.log(`  ⏭️  [${c.platform}] skipped: "${c.text.slice(0, 60)}"`);
      continue;
    }
    console.log(`  ${DRY ? '📝' : '↩️ '} [${c.platform}] "${c.text.slice(0, 60)}" → ${text}`);
    if (DRY) continue;
    try {
      if (c.platform === 'youtube') {
        await yt.comments.insert({ part: ['snippet'], requestBody: { snippet: { parentId: c.id, textOriginal: text } } });
      } else {
        await ig('POST', `/${c.id}/replies`, { message: text });
      }
      sent += 1;
    } catch (e) {
      console.warn(`  ⚠️  [${c.platform}] reply failed: ${e.message}`);
    }
  }
  console.log(`✅ ${DRY ? 'Dry run: nothing posted' : `${sent} replies posted`}`);
}

main().catch((e) => {
  console.error(`❌ ${e.message}`);
  process.exit(1);
});
