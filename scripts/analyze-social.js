/**
 * Read-only performance snapshot of everything StoryByte has posted, so the
 * daily mix can be chosen from real numbers instead of guesses. Writes
 * reports/social/latest.json (every post with its metrics) and
 * reports/social/summary.md (per-platform totals and top/bottom posts).
 *
 * Sources, each optional — a missing secret or permission just leaves that
 * section empty with the reason recorded:
 *   Instagram  IG_BUSINESS_ACCOUNT_ID + IG_ACCESS_TOKEN — media list with
 *              likes/comments; reach/views/saves/shares too if the token has
 *              instagram_manage_insights (INSTAGRAM-SETUP.md doesn't ask for
 *              it, so expect those to be absent).
 *   Facebook   FB_PAGE_ID + FB_PAGE_ACCESS_TOKEN — posts and videos with
 *              reactions/comments/shares (pages_read_engagement).
 *   YouTube    public channel pages + RSS feed for views and likes.
 *   Retention  YOUTUBE_CLIENT_ID / _SECRET / _REFRESH_TOKEN, minted with the
 *              yt-analytics.readonly scope (scripts/youtube-auth.js) — per
 *              video, how many viewers are still there at 3 seconds and at
 *              the halfway mark: whether the hook works.
 *   Jesus      JESUS_YOUTUBE_REFRESH_TOKEN (+ JESUS_YOUTUBE_CLIENT_ID/_SECRET,
 *              else StoryByte's client) — the Life of Jesus channel on its
 *              own: subscribers, countries, weekdays, traffic sources, ages,
 *              each video's retention, and a publish time suggested from
 *              where its viewers are (compare life-of-jesus.yml's 17:00 UTC).
 *   App        FIREBASE_SERVICE_ACCOUNT — per-story plays, likes, ratings,
 *              shares from Firestore, with genre/language/occasion.
 *
 * Usage: node scripts/analyze-social.js
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'reports', 'social');
const GRAPH = `https://graph.facebook.com/${process.env.IG_GRAPH_VERSION || 'v21.0'}`;
const YT_HANDLE = process.env.YOUTUBE_CHANNEL_HANDLE || '@LatestStories4u';
const MAX_ITEMS = 500;

async function graph(pathname, params, token) {
  const qs = new URLSearchParams({ ...params, access_token: token });
  const res = await fetch(`${GRAPH}${pathname}?${qs}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json.error?.message || `HTTP ${res.status}`);
  return json;
}

async function graphList(pathname, params, token) {
  const items = [];
  let page = await graph(pathname, { limit: '100', ...params }, token);
  for (;;) {
    items.push(...(page.data || []));
    const next = page.paging?.next;
    if (!next || items.length >= MAX_ITEMS) break;
    const res = await fetch(next);
    page = await res.json();
    if (page.error) throw new Error(page.error.message);
  }
  return items;
}

// ---------------------------------------------------------------------------

async function instagram() {
  const id = process.env.IG_BUSINESS_ACCOUNT_ID;
  const token = process.env.IG_ACCESS_TOKEN;
  if (!id || !token) return { skipped: 'IG_BUSINESS_ACCOUNT_ID / IG_ACCESS_TOKEN not set' };
  const account = await graph(`/${id}`, { fields: 'username,followers_count,follows_count,media_count' }, token);
  const media = await graphList(`/${id}/media`, {
    fields: 'id,caption,media_type,media_product_type,timestamp,like_count,comments_count,permalink',
  }, token);

  let insightsError = null;
  for (const m of media) {
    if (insightsError) break;
    // Reels report views; carousels/photos report reach. Ask for the common
    // set first, then views separately, so one unsupported metric doesn't
    // lose the rest.
    for (const metric of ['reach,saved,shares,total_interactions', 'views']) {
      try {
        const res = await graph(`/${m.id}/insights`, { metric }, token);
        for (const row of res.data || []) m[row.name] = row.values?.[0]?.value ?? row.total_value?.value;
      } catch (e) {
        if (/permission|#10\b|#200\b|OAuth/i.test(e.message)) { insightsError = e.message; break; }
      }
    }
  }
  return { account, media, insightsError };
}

async function facebook() {
  const id = process.env.FB_PAGE_ID;
  const token = process.env.FB_PAGE_ACCESS_TOKEN;
  if (!id || !token) return { skipped: 'FB_PAGE_ID / FB_PAGE_ACCESS_TOKEN not set' };
  const out = {};
  try {
    out.page = await graph(`/${id}`, { fields: 'name,followers_count,fan_count' }, token);
  } catch (e) { out.pageError = e.message; }
  try {
    out.posts = await graphList(`/${id}/posts`, {
      fields: 'id,message,created_time,permalink_url,status_type,shares,' +
        'reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0)',
    }, token);
    for (const p of out.posts) {
      p.reactions = p.reactions?.summary?.total_count ?? null;
      p.comments = p.comments?.summary?.total_count ?? null;
      p.shares = p.shares?.count ?? 0;
    }
  } catch (e) { out.postsError = e.message; }
  try {
    out.videos = await graphList(`/${id}/videos`, { fields: 'id,title,description,created_time,length,permalink_url' }, token);
    let insightsError = null;
    for (const v of out.videos) {
      if (insightsError) break;
      try {
        const res = await graph(`/${v.id}/video_insights`, { metric: 'total_video_views,total_video_avg_time_watched' }, token);
        for (const row of res.data || []) v[row.name] = row.values?.[0]?.value;
      } catch (e) { insightsError = e.message; }
    }
    out.videoInsightsError = insightsError;
  } catch (e) { out.videosError = e.message; }
  return out;
}

// ---------------------------------------------------------------------------

function parseCount(text) {
  const m = String(text || '').replace(/,/g, '').match(/([\d.]+)\s*([KM]?)/i);
  if (!m) return null;
  return Math.round(Number(m[1]) * ({ K: 1e3, M: 1e6 }[m[2].toUpperCase()] || 1));
}

// The page assigns it as `var ytInitialData = {...};` or
// `window["ytInitialData"] = {...};` depending on the response variant.
function initialData(html) {
  const start = html.search(/ytInitialData"?\]?\s*=\s*\{/);
  if (start < 0) return null;
  const open = html.indexOf('{', start);
  const end = html.indexOf('};</script>', open);
  return end > open ? JSON.parse(html.slice(open, end + 1)) : null;
}

function collect(node, key, out = []) {
  if (Array.isArray(node)) node.forEach((n) => collect(n, key, out));
  else if (node && typeof node === 'object') {
    if (node[key]) out.push(node[key]);
    Object.values(node).forEach((n) => collect(n, key, out));
  }
  return out;
}

async function youtube() {
  const get = async (url) => {
    const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    return res.text();
  };
  const base = `https://www.youtube.com/${YT_HANDLE}`;
  const videosHtml = await get(`${base}/videos`);
  const channelId = videosHtml.match(/channel_id=([\w-]{24})/)?.[1] || null;

  const videos = collect(initialData(videosHtml), 'lockupViewModel').map((l) => {
    const s = JSON.stringify(l);
    return {
      id: l.contentId,
      format: 'video',
      title: s.match(/"title":\{"content":"(.*?)"/)?.[1] || null,
      views: parseCount(s.match(/"accessibilityLabel":"([\d,.KM]+) views?"/)?.[1]),
      age: s.match(/"accessibilityLabel":"([^"]*ago)"/)?.[1] || null,
      length: s.match(/"text":"(\d+:\d\d(?::\d\d)?)"/)?.[1] || null,
    };
  });

  let shorts = [];
  try {
    shorts = collect(initialData(await get(`${base}/shorts`)), 'shortsLockupViewModel').map((l) => {
      const s = JSON.stringify(l);
      return {
        id: s.match(/"videoId":"([\w-]{11})"/)?.[1] || null,
        format: 'short',
        title: s.match(/"primaryText":\{"content":"(.*?)"/)?.[1] || null,
        views: parseCount(s.match(/"secondaryText":\{"content":"(.*?)"/)?.[1]),
      };
    });
  } catch (e) { /* no shorts tab */ }

  // The RSS feed has exact views, likes and publish dates for the latest 15.
  if (channelId) {
    const xml = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`).catch(() => '');
    const byId = new Map([...videos, ...shorts].map((v) => [v.id, v]));
    for (const entry of xml.split('<entry>').slice(1)) {
      const id = entry.match(/<yt:videoId>([\w-]{11})</)?.[1];
      const v = byId.get(id);
      if (!v) continue;
      v.published = entry.match(/<published>([^<]+)</)?.[1] || null;
      v.views = Number(entry.match(/views="(\d+)"/)?.[1] ?? v.views);
      v.likes = Number(entry.match(/starRating count="(\d+)"/)?.[1] ?? 0);
    }
  }
  // Exact counts from the YouTube Data API when the channel's login is set:
  // the scraped page changes without warning (in December 2026 every Short's
  // views came back empty, and the week's strategy ranked every deity at 0).
  const api = await uploadsFromApi().catch((e) => {
    console.warn(`YouTube Data API: ${e.message} — using the scraped counts`);
    return null;
  });
  if (api?.length) {
    const byId = new Map(api.map((v) => [v.id, v]));
    const fill = (list) => list.forEach((v) => {
      const a = byId.get(v.id);
      if (a) Object.assign(v, { views: a.views, likes: a.likes, published: a.published || v.published });
    });
    fill(videos);
    fill(shorts);
    // Anything the scrape missed (or the whole list, when the page changed).
    const seen = new Set([...videos, ...shorts].map((v) => v.id));
    for (const a of api.filter((v) => !seen.has(v.id))) (a.format === 'short' ? shorts : videos).push(a);
    const missing = [...videos, ...shorts].filter((v) => v.views == null).length;
    if (missing) console.warn(`YouTube: ${missing} videos still without a view count`);
  }
  return { handle: YT_HANDLE, channelId, videos, shorts };
}

/** The channel's last ~200 uploads with exact views and likes (Data API,
 *  ~10 quota units), or null without the login. A Short is 3 minutes or less. */
async function uploadsFromApi() {
  const { YOUTUBE_CLIENT_ID: id, YOUTUBE_CLIENT_SECRET: secret, YOUTUBE_REFRESH_TOKEN: token } = process.env;
  if (!id || !secret || !token) return null;
  const { google } = require('googleapis');
  const auth = new google.auth.OAuth2(id, secret);
  auth.setCredentials({ refresh_token: token });
  const data = google.youtube({ version: 'v3', auth });
  const me = ((await data.channels.list({ part: ['contentDetails'], mine: true })).data.items || [])[0];
  const uploads = me?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) return null;
  const ids = [];
  let pageToken;
  do {
    const res = await data.playlistItems.list({ part: ['contentDetails'], playlistId: uploads, maxResults: 50, pageToken });
    ids.push(...(res.data.items || []).map((i) => i.contentDetails.videoId));
    pageToken = res.data.nextPageToken;
  } while (pageToken && ids.length < 200);
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const res = await data.videos.list({ part: ['snippet', 'statistics', 'contentDetails'], id: ids.slice(i, i + 50) });
    for (const v of res.data.items || []) {
      const length = isoSeconds(v.contentDetails?.duration);
      out.push({
        id: v.id, format: length && length <= 180 ? 'short' : 'video', title: v.snippet?.title || null,
        views: Number(v.statistics?.viewCount ?? 0), likes: Number(v.statistics?.likeCount ?? 0),
        published: v.snippet?.publishedAt || null, length,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------

// How many of the most-viewed recent videos get a retention curve (one
// Analytics request each).
const RETENTION_VIDEOS = 30;
const RETENTION_DAYS = 90;

function isoSeconds(iso) {
  const m = String(iso || '').match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return m ? (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0) : 0;
}

// The share of viewers still watching at `ratio` of the way through, read
// off the retention curve ([[elapsedRatio, audienceWatchRatio], ...]).
// audienceWatchRatio goes above 1 when a looping Short is rewatched.
function keptAt(curve, ratio) {
  if (!curve.length) return null;
  const point = curve.reduce((best, p) => (Math.abs(p[0] - ratio) < Math.abs(best[0] - ratio) ? p : best));
  return Math.round(point[1] * 100);
}

async function retention() {
  const { YOUTUBE_CLIENT_ID: id, YOUTUBE_CLIENT_SECRET: secret, YOUTUBE_REFRESH_TOKEN: token } = process.env;
  if (!id || !secret || !token) return { skipped: 'YOUTUBE_CLIENT_ID / _SECRET / _REFRESH_TOKEN not set' };
  const { google } = require('googleapis');
  const auth = new google.auth.OAuth2(id, secret);
  auth.setCredentials({ refresh_token: token });
  const analytics = google.youtubeAnalytics({ version: 'v2', auth });
  const data = google.youtube({ version: 'v3', auth });
  const day = (d) => d.toISOString().slice(0, 10);
  const range = { ids: 'channel==MINE', startDate: day(new Date(Date.now() - RETENTION_DAYS * 864e5)), endDate: day(new Date()) };
  let top;
  try {
    top = await analytics.reports.query({
      ...range, dimensions: 'video', metrics: 'views,averageViewDuration,averageViewPercentage',
      sort: '-views', maxResults: RETENTION_VIDEOS,
    });
  } catch (e) {
    if (/insufficient|scope|permission|403/i.test(e.message)) {
      return { skipped: 'the YouTube token has no Analytics access — re-mint YOUTUBE_REFRESH_TOKEN with scripts/youtube-auth.js' };
    }
    throw e;
  }
  const rows = top.data.rows || [];
  if (!rows.length) return { videos: [] };
  const details = await data.videos.list({ part: 'snippet,contentDetails', id: rows.map((r) => r[0]).join(','), maxResults: 50 });
  const byId = new Map((details.data.items || []).map((v) => [v.id, v]));
  const videos = [];
  for (const [videoId, views, avgDuration, avgPercent] of rows) {
    const v = byId.get(videoId);
    const length = isoSeconds(v?.contentDetails?.duration);
    let curve = [];
    try {
      const res = await analytics.reports.query({
        ...range, dimensions: 'elapsedVideoTimeRatio', metrics: 'audienceWatchRatio', filters: `video==${videoId}`,
      });
      curve = res.data.rows || [];
    } catch (e) { /* too few views for a curve */ }
    videos.push({
      id: videoId, title: v?.snippet?.title || null, published: v?.snippet?.publishedAt || null,
      format: length && length <= 180 ? 'short' : 'video', length, views,
      avgViewSec: avgDuration, avgViewPercent: Math.round(avgPercent),
      keptAt3s: length ? keptAt(curve, Math.min(1, 3 / length)) : null,
      keptAtHalf: keptAt(curve, 0.5),
    });
  }
  // What people typed into YouTube search before watching us (last 28 days):
  // our best title words (lib/strategy.js searchTerms).
  let searchTerms = [];
  try {
    const res = await analytics.reports.query({
      ...range, startDate: day(new Date(Date.now() - 28 * 864e5)), dimensions: 'insightTrafficSourceDetail',
      filters: 'insightTrafficSourceType==YT_SEARCH', metrics: 'views', sort: '-views', maxResults: 25,
    });
    searchTerms = (res.data.rows || []).map(([term, views]) => ({ term, views }));
  } catch (e) {
    console.warn(`  search terms: ${e.message}`);
  }
  return { range, videos, searchTerms };
}

// The Life of Jesus channel (TheMysteryJesus): its own token, its own section.
// An English series for an international audience, so besides its videos'
// retention this reads where the viewers are (countries), which weekdays
// they watch, how they find it, and their ages, and turns the countries
// into a suggested publish time. Not part of `strategy` (StoryByte's).
const JESUS_CHANNEL_ID = process.env.JESUS_YOUTUBE_CHANNEL_ID || 'UCVAOB3qVcF_xeW0yuPEr5Pg';
const JESUS_PUBLISH_UTC = '20:00 (weekends 15:00)'; // .github/workflows/life-of-jesus.yml

// UTC offsets (standard time) of the countries an English Bible series is
// most watched in; others are left out of the suggestion.
const TZ = {
  US: -5, CA: -5, JM: -5, TT: -4, MX: -6, BR: -3, GB: 0, IE: 0, GH: 0, NG: 1, CM: 1, DE: 1, FR: 1, NL: 1, IT: 1, ES: 1,
  ZA: 2, ZM: 2, ZW: 2, MW: 2, KE: 3, UG: 3, TZ: 3, ET: 3, AE: 4, PK: 5, IN: 5.5, LK: 5.5, BD: 6, ID: 7, PH: 8, SG: 8,
  MY: 8, AU: 10, PG: 10, NZ: 12,
};
// Publish this long before a country's 7 PM evening peak: time to be indexed and tested.
const PEAK_LOCAL = 19;
const LEAD_HOURS = 4;

/**
 * The UTC half-hour to publish at for these countries, or null: each
 * candidate is scored by how close it is to every country's ideal time
 * (LEAD_HOURS before its 7 PM peak), weighted by its views, and the best
 * wins. (An average of the ideal times fails a split audience: half
 * Philippines and half US would average to 01:30 UTC, bad for both.)
 */
function suggestedUtc(countries) {
  const known = countries.filter((c) => c.country in TZ && c.views > 0);
  const total = countries.reduce((t, c) => t + c.views, 0);
  if (!known.length) return null;
  const ideal = (c) => (((PEAK_LOCAL - LEAD_HOURS - TZ[c.country]) % 24) + 24) % 24;
  let best = null;
  for (let h = 0; h < 24; h += 0.5) {
    const score = known.reduce((t, c) => {
      const d = Math.min(Math.abs(h - ideal(c)), 24 - Math.abs(h - ideal(c)));
      return t + c.views * Math.exp(-(d * d) / (2 * 2 * 2)); // within ~2h counts most
    }, 0);
    if (!best || score > best.score) best = { h, score };
  }
  const hh = String(Math.floor(best.h)).padStart(2, '0');
  return { utc: `${hh}:${best.h % 1 ? '30' : '00'}`, coveredShare: Math.round((known.reduce((t, c) => t + c.views, 0) / total) * 100) };
}

async function jesusChannel() {
  const id = process.env.JESUS_YOUTUBE_CLIENT_ID || process.env.YOUTUBE_CLIENT_ID;
  const secret = process.env.JESUS_YOUTUBE_CLIENT_SECRET || process.env.YOUTUBE_CLIENT_SECRET;
  const token = process.env.JESUS_YOUTUBE_REFRESH_TOKEN;
  if (!id || !secret || !token) return { skipped: 'JESUS_YOUTUBE_REFRESH_TOKEN (and a client) not set' };
  const { google } = require('googleapis');
  const auth = new google.auth.OAuth2(id, secret);
  auth.setCredentials({ refresh_token: token });
  const data = google.youtube({ version: 'v3', auth });
  const analytics = google.youtubeAnalytics({ version: 'v2', auth });

  const me = ((await data.channels.list({ part: ['snippet', 'statistics'], mine: true })).data.items || [])[0];
  if (!me) return { skipped: 'the Jesus token has no channel' };
  if (me.id !== JESUS_CHANNEL_ID) return { skipped: `the Jesus token is for "${me.snippet?.title}" (${me.id}), not ${JESUS_CHANNEL_ID}` };
  const channel = {
    id: me.id, title: me.snippet?.title, subscribers: Number(me.statistics?.subscriberCount || 0),
    views: Number(me.statistics?.viewCount || 0), videos: Number(me.statistics?.videoCount || 0),
  };

  const day = (d) => d.toISOString().slice(0, 10);
  const range = { ids: 'channel==MINE', startDate: day(new Date(Date.now() - RETENTION_DAYS * 864e5)), endDate: day(new Date()) };
  const query = async (params) => {
    try {
      return (await analytics.reports.query({ ...range, ...params })).data.rows || [];
    } catch (e) {
      if (/insufficient|scope|permission|403/i.test(e.message)) throw new Error('the Jesus token has no Analytics access — re-mint it with scripts/youtube-auth.js');
      throw e;
    }
  };

  const countries = (await query({ dimensions: 'country', metrics: 'views,estimatedMinutesWatched', sort: '-views', maxResults: 25 }))
    .map(([country, views, minutes]) => ({ country, views, minutes }));
  const totalViews = countries.reduce((t, c) => t + c.views, 0);
  countries.forEach((c) => { c.share = totalViews ? Math.round((c.views / totalViews) * 100) : 0; });

  // Views per weekday (UTC dates), averaged over the weeks in the range.
  const days = await query({ dimensions: 'day', metrics: 'views', sort: 'day' });
  const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekdays = NAMES.map((name) => ({ name, views: 0, days: 0 }));
  for (const [d, views] of days) {
    const w = weekdays[new Date(`${d}T00:00:00Z`).getUTCDay()];
    w.views += views;
    w.days += 1;
  }
  weekdays.forEach((w) => { w.avg = w.days ? Math.round(w.views / w.days) : 0; });

  const sources = (await query({ dimensions: 'insightTrafficSourceType', metrics: 'views', sort: '-views' }))
    .map(([source, views]) => ({ source, views }));
  const ages = (await query({ dimensions: 'ageGroup', metrics: 'viewerPercentage', sort: '-viewerPercentage' }))
    .map(([age, percent]) => ({ age: age.replace('age', ''), percent: Math.round(percent) }));

  const top = await query({ dimensions: 'video', metrics: 'views,averageViewDuration,averageViewPercentage,subscribersGained', sort: '-views', maxResults: 40 });
  const details = top.length ? await data.videos.list({ part: ['snippet', 'contentDetails'], id: top.map((r) => r[0]).join(','), maxResults: 50 }) : { data: {} };
  const byId = new Map((details.data.items || []).map((v) => [v.id, v]));
  const videos = [];
  for (const [videoId, views, avgDuration, avgPercent, subs] of top) {
    const v = byId.get(videoId);
    const length = isoSeconds(v?.contentDetails?.duration);
    let curve = [];
    try {
      curve = await query({ dimensions: 'elapsedVideoTimeRatio', metrics: 'audienceWatchRatio', filters: `video==${videoId}` });
    } catch {
      /* too few views for a curve */
    }
    videos.push({
      id: videoId, title: v?.snippet?.title || null, published: v?.snippet?.publishedAt || null, length, views,
      avgViewSec: avgDuration, avgViewPercent: Math.round(avgPercent), subscribersGained: subs,
      keptAt30s: length ? keptAt(curve, Math.min(1, 30 / length)) : null, keptAtHalf: keptAt(curve, 0.5),
    });
  }

  return { channel, range, countries, weekdays, sources, ages, videos, publishUtc: JESUS_PUBLISH_UTC, suggested: suggestedUtc(countries), formats: jesusFormats(videos) };
}

/**
 * The daily Shorts' title styles and lengths (epic-short.js records them on
 * each episode's story.json `specials[date]`), each group's average % watched
 * and views, to see which hold the channel's viewers.
 */
function jesusFormats(videos) {
  const dir = path.join(ROOT, 'public', 'episodes', 'life-of-jesus', 'season-1');
  const byTitle = new Map();
  try {
    for (const ep of fs.readdirSync(dir)) {
      try {
        const st = JSON.parse(fs.readFileSync(path.join(dir, ep, 'story.json'), 'utf8'));
        for (const sp of Object.values(st.specials || {})) {
          if (sp.style && sp.youtube?.videoId) byTitle.set(sp.youtube.videoId, { style: sp.style, length: sp.length });
        }
      } catch { /* not an episode */ }
    }
  } catch { return null; }
  const groups = {};
  for (const v of videos) {
    const f = byTitle.get(v.id);
    if (!f) continue;
    for (const key of [`style: ${f.style}`, `length: ${f.length}`]) (groups[key] = groups[key] || []).push(v);
  }
  return Object.entries(groups).map(([group, list]) => ({
    group, shorts: list.length,
    watched: Math.round(list.reduce((t, v) => t + Math.min(100, v.avgViewPercent || 0), 0) / list.length),
    views: Math.round(list.reduce((t, v) => t + (v.views || 0), 0) / list.length),
  })).sort((a, b) => a.group.localeCompare(b.group));
}

// ---------------------------------------------------------------------------

async function app() {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return { skipped: 'FIREBASE_SERVICE_ACCOUNT not set' };
  const admin = require('firebase-admin');
  const sa = path.join(os.tmpdir(), 'sb-analytics-sa.json');
  fs.writeFileSync(sa, process.env.FIREBASE_SERVICE_ACCOUNT);
  admin.initializeApp({ credential: admin.credential.cert(require(sa)) });
  const snap = await admin.firestore().collection('stories').get();
  const stories = snap.docs.map((d) => {
    const s = d.data();
    return {
      id: d.id, title: s.title, socialTitle: s.socialTitle || null, deity: s.deity || null,
      genre: s.genre, language: s.language, occasion: s.occasion || null,
      isDaily: Boolean(s.isDaily), isCommunityStory: Boolean(s.isCommunityStory), status: s.status,
      generatedDate: s.generatedDate || null, duration: s.duration || null,
      plays: s.plays || 0, likes: s.likesCount || 0, shares: s.sharesCount || 0,
      rating: s.rating || 0, ratingCount: s.ratingCount || 0, hookText: s.hookText || null,
      shortFormat: s.shortFormat || null, katha: s.katha || null, scout: s.scout || null,
      shortLength: s.shortLength || null, titleStyle: s.titleStyle || null,
      festivalLead: s.festivalLead || null,
    };
  });
  fs.rmSync(sa, { force: true });
  return { stories };
}

// ---------------------------------------------------------------------------

async function section(name, fn) {
  try {
    const result = await fn();
    console.log(`${name}: ok`);
    return result;
  } catch (e) {
    console.warn(`${name}: failed — ${e.message}`);
    return { error: e.message };
  }
}

function sum(list, key) {
  return list.reduce((t, x) => t + (Number(x[key]) || 0), 0);
}

function table(rows, cols) {
  const line = (cells) => `| ${cells.join(' | ')} |`;
  return [line(cols.map((c) => c[0])), line(cols.map(() => '---')),
    ...rows.map((r) => line(cols.map(([, f]) => String(f(r) ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').slice(0, 70))))].join('\n');
}

function summary(report) {
  const out = [`# Social performance snapshot — ${report.generatedAt.slice(0, 10)}`, ''];
  out.push('## What changed since the last report (self-improving loop)',
    ...(report.changes?.length ? report.changes.map((c) => `- ${c}`) : ['- No change: the data still points the same way (or there isn\'t enough yet).']),
    '_History: reports/social/changes.md_', '');
  const st = report.strategy;
  if (st) {
    const f = st.formats || {};
    out.push('## Strategy for the next videos (lib/strategy.js, rebuilt daily)',
      `- **Short format:** ${st.format === 'alternate' ? 'taking turns (not enough data yet)' : `**${st.format}** two Shorts in three, the other one in three`} · ` +
        `katha: ${f.katha?.count || 0} Shorts, ${f.katha?.watched || 0}% watched, ${f.katha?.views || 0} views each · ` +
        `fact: ${f.fact?.count || 0} Shorts, ${f.fact?.watched || 0}% watched, ${f.fact?.views || 0} views each`,
      `- **Deities by views:** ${(st.deities || []).map((d) => `${d.deity} ${d.avgViews} (${d.shorts})`).join(', ') || '—'}`,
      `- **Top in the niche this week:** ${(st.niche || []).slice(0, 5).map((v) => `"${v.title}" ${v.views}`).join(' · ') || '—'}`,
      `- **How people found us (YouTube search, 28 days):** ${(st.searchTerms || []).slice(0, 10).map((t) => `"${t.term}" ${t.views}`).join(' · ') || '—'}`,
      `- **Trend scout (lib/trend-scout.js):** scout-picked ${st.scout?.scout?.count || 0} Shorts, ${st.scout?.scout?.views || 0} views and ` +
        `${st.scout?.scout?.watched || 0}% watched each · calendar-picked ${st.scout?.calendar?.count || 0}, ${st.scout?.calendar?.views || 0} views and ` +
        `${st.scout?.calendar?.watched || 0}% watched each`,
      ...(st.pacing ? [`- **Pacing:** ${st.pacing}`] : []),
      `- **Short length (lib/short-style.js):** ${st.length === 'alternate' ? 'taking turns' : `**${st.length}** two days in three`} · ` +
        Object.entries(st.lengths || {}).map(([k, v]) => `${k}: ${v.count} Shorts, ${v.watched}% watched, ${v.views} views each`).join(' · '),
      `- **Title styles:** ${st.titleStyle && st.titleStyle !== 'rotate' ? `**${st.titleStyle}** two days in three · ` : 'taking turns · '}${Object.entries(st.titleStyles || {}).map(([k, v]) => `${k}: ${v.count} Shorts, ${v.watched}% watched, ${v.views} views each`).join(' · ') || 'no data yet'}`, '');
  }
  const yt = report.youtube;
  if (yt?.videos) {
    const all = [...yt.videos, ...yt.shorts];
    out.push('## YouTube', `${yt.videos.length} videos (${sum(yt.videos, 'views')} views), ${yt.shorts.length} Shorts (${sum(yt.shorts, 'views')} views)`, '');
    out.push(table([...all].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 15),
      [['Views', (r) => r.views], ['Format', (r) => r.format], ['Title', (r) => r.title]]), '');
  }
  // Daily devotional Shorts, matched to their stories by the social title
  // they were posted under — the story id is what the Remake Short
  // workflow takes to re-cut a winner.
  const titled = (report.app?.stories || []).filter((st) => st.socialTitle);
  if (yt?.shorts && titled.length) {
    const rows = [...yt.shorts, ...yt.videos]
      .map((v) => ({ v, st: titled.find((st) => String(v.title || '').startsWith(st.socialTitle)) }))
      .filter((x) => x.st)
      .sort((a, b) => (b.v.views || 0) - (a.v.views || 0));
    if (rows.length) {
      out.push('## Daily Shorts ranked', 'Re-cut a winner: Actions → Remake Short, with its story id.', '');
      out.push(table(rows.slice(0, 15), [['Views', (r) => r.v.views], ['Likes', (r) => r.v.likes], ['Deity', (r) => r.st.deity],
        ['Plays in app', (r) => r.st.plays], ['Story id', (r) => r.st.id], ['Title', (r) => r.v.title]]), '');
    }
  }
  const rt = report.retention;
  if (rt?.videos?.length) {
    const hooked = new Set((report.app?.stories || []).filter((st) => st.hookText && st.socialTitle).map((st) => st.socialTitle));
    const hasHook = (v) => [...hooked].some((t) => String(v.title || '').startsWith(t));
    // YouTube counts replays, so a looping Short reads above 100%: shown
    // as 100%+ and capped in averages, where it would swamp the rest.
    const pct = (n) => (n == null ? '' : n > 100 ? '100%+' : `${n}%`);
    const avg = (list, key) => {
      const known = list.filter((v) => v[key] != null);
      return known.length ? `${Math.round(known.reduce((t, v) => t + Math.min(100, v[key]), 0) / known.length)}%` : '—';
    };
    out.push('## YouTube retention — where viewers leave',
      `Last ${RETENTION_DAYS} days, most-viewed first. "At 3s" is the share still watching after 3 seconds: the hook. ` +
      '100%+ means viewers replayed it. "New hook" marks Shorts made with the on-screen hook and the checked opening.', '');
    const groups = [
      ['Katha Shorts (1-3 min)', rt.videos.filter((v) => v.format === 'short' && v.length >= 60)],
      ['Short clips (under 1 min)', rt.videos.filter((v) => v.format === 'short' && v.length < 60)],
      ['Long videos', rt.videos.filter((v) => v.format === 'video')],
    ];
    for (const [label, list] of groups) {
      if (!list.length) continue;
      const withHook = list.filter(hasHook);
      out.push(`- **${label}:** ${avg(list, 'keptAt3s')} still watching at 3s, ${avg(list, 'keptAtHalf')} at half, ${avg(list, 'avgViewPercent')} watched on average` +
        (withHook.length ? ` · with the new hook (${withHook.length}): ${avg(withHook, 'keptAt3s')} at 3s, ${avg(withHook, 'avgViewPercent')} watched` : ''));
    }
    // The daily Short's two formats (lib/short-style.js shortFormat): which holds viewers better.
    const formatOf = (v) => (report.app?.stories || []).find((st) => st.socialTitle && st.shortFormat &&
      String(v.title || '').startsWith(st.socialTitle))?.shortFormat;
    for (const [label, key] of [['Daily Shorts — complete katha', 'katha'], ['Daily Shorts — why / surprising fact', 'fact']]) {
      const list = rt.videos.filter((v) => formatOf(v) === key);
      if (list.length) {
        out.push(`- **${label} (${list.length}):** ${avg(list, 'keptAtHalf')} at half, ${avg(list, 'avgViewPercent')} watched on average, ` +
          `${Math.round(list.reduce((t, v) => t + (v.views || 0), 0) / list.length)} views each`);
      }
    }
    out.push('');
    out.push(table(rt.videos, [['Views', (r) => r.views], ['At 3s', (r) => pct(r.keptAt3s)],
      ['At half', (r) => pct(r.keptAtHalf)], ['Watched', (r) => pct(r.avgViewPercent)],
      ['Length', (r) => `${r.length}s`], ['New hook', (r) => (hasHook(r) ? '✓' : '')], ['Title', (r) => r.title]]), '');
  }
  const ig = report.instagram;
  if (ig?.media) {
    out.push('## Instagram', `@${ig.account.username}: ${ig.account.followers_count} followers, ${ig.media.length} posts` +
      (ig.insightsError ? ` (no reach/views: ${ig.insightsError})` : ''), '');
    out.push(table([...ig.media].sort((a, b) => (b.like_count + b.comments_count) - (a.like_count + a.comments_count)).slice(0, 15),
      [['Likes', (r) => r.like_count], ['Comments', (r) => r.comments_count], ['Views', (r) => r.views], ['Type', (r) => r.media_product_type],
        ['Date', (r) => r.timestamp?.slice(0, 10)], ['Caption', (r) => r.caption]]), '');
  }
  const fb = report.facebook;
  if (fb?.posts) {
    out.push('## Facebook', `${fb.page?.name || 'Page'}: ${fb.page?.followers_count ?? '?'} followers, ${fb.posts.length} posts`, '');
    out.push(table([...fb.posts].sort((a, b) => (b.reactions + b.comments + b.shares) - (a.reactions + a.comments + a.shares)).slice(0, 15),
      [['Reactions', (r) => r.reactions], ['Comments', (r) => r.comments], ['Shares', (r) => r.shares],
        ['Date', (r) => r.created_time?.slice(0, 10)], ['Message', (r) => r.message]]), '');
  }
  const stories = report.app?.stories;
  if (stories) {
    out.push('## App (Firestore)', `${stories.length} stories, ${sum(stories, 'plays')} plays`, '');
    const groups = {};
    for (const s of stories) {
      const k = `${s.isCommunityStory ? 'community' : 'daily'} / ${s.genre} / ${s.language}`;
      (groups[k] ||= []).push(s);
    }
    out.push(table(Object.entries(groups).map(([k, list]) => ({ k, n: list.length, plays: sum(list, 'plays'), likes: sum(list, 'likes') }))
      .sort((a, b) => b.plays / b.n - a.plays / a.n),
    [['Group', (r) => r.k], ['Stories', (r) => r.n], ['Plays', (r) => r.plays], ['Plays/story', (r) => (r.plays / r.n).toFixed(1)], ['Likes', (r) => r.likes]]), '');
  }
  const j = report.jesus;
  if (j?.channel) {
    const sg = j.suggested;
    out.push(`## Life of Jesus channel (${j.channel.title})`,
      `${j.channel.subscribers} subscribers · ${j.channel.views} views · ${j.channel.videos} videos · last ${RETENTION_DAYS} days below`, '',
      `- **Publish time:** now ${j.publishUtc} UTC` + (sg ? ` · suggested from where viewers are: **${sg.utc} UTC** ` +
        `(${LEAD_HOURS}h before a 7 PM local peak, weighted by views; covers ${sg.coveredShare}% of views)` : ' · not enough country data for a suggestion'),
      `- **Countries:** ${j.countries.slice(0, 8).map((c) => `${c.country} ${c.share}%`).join(', ') || '—'}`,
      `- **Views by weekday (UTC, a day's average):** ${j.weekdays.map((w) => `${w.name} ${w.avg}`).join(', ')}`,
      `- **How they find it:** ${j.sources.slice(0, 6).map((x) => `${x.source} ${x.views}`).join(', ') || '—'}`,
      `- **Ages:** ${j.ages.slice(0, 4).map((x) => `${x.age} ${x.percent}%`).join(', ') || '—'}`,
      `- **Short styles and lengths (avg % watched, views):** ${(j.formats || []).map((f) => `${f.group} ${f.watched}% / ${f.views} (${f.shorts})`).join(' · ') || 'no data yet'}`, '');
    if (j.videos.length) {
      out.push(table(j.videos.slice(0, 15), [['Views', (v) => v.views], ['Watched', (v) => `${v.avgViewPercent}%`],
        ['At 30s', (v) => (v.keptAt30s == null ? '' : `${v.keptAt30s}%`)], ['At half', (v) => (v.keptAtHalf == null ? '' : `${v.keptAtHalf}%`)],
        ['Subs', (v) => v.subscribersGained], ['Length', (v) => `${Math.round(v.length / 60)} min`], ['Title', (v) => v.title]]), '');
    }
  }
  for (const [name, s] of Object.entries({ youtube: yt, retention: rt, instagram: ig, facebook: fb, app: report.app, jesus: report.jesus })) {
    if (s?.error || s?.skipped) out.push(`- ${name}: ${s.error || s.skipped}`);
  }
  return out.join('\n') + '\n';
}

// What's pulling viewers in our niche this week: the most-viewed Hindi
// devotional Shorts on YouTube (other channels'), from public search results
// filtered to this week. Best-effort: YouTube's page shape can change.
const NICHE_QUERIES = ['भक्ति कथा shorts', 'पौराणिक कथा', 'महादेव की कथा', 'हनुमान जी की कथा', 'श्री कृष्ण कथा shorts', 'रामायण कथा shorts'];

async function niche() {
  // The official Data API first (the scraped search page changed in
  // December 2026 and returned nothing); the scrape below as the fallback.
  try {
    const { risingShorts } = require('./lib/trend-scout');
    const videos = (await risingShorts(NICHE_QUERIES, { hours: 7 * 24, perQuery: 15 }))
      .sort((a, b) => b.views - a.views).slice(0, 20)
      .map((v) => ({ id: v.id, title: v.title, channel: v.channel, views: v.views, perHour: v.perHour, length: v.length }));
    if (videos.length) return { queries: NICHE_QUERIES, videos, source: 'api' };
  } catch (e) {
    console.warn(`  niche via the Data API: ${e.message} — reading the search page instead`);
  }
  const seen = new Map();
  for (const q of NICHE_QUERIES) {
    try {
      const res = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIIAw%253D%253D`,
        { headers: { 'Accept-Language': 'hi,en' } });
      if (!res.ok) continue;
      const data = initialData(await res.text());
      for (const v of collect(data, 'videoRenderer')) {
        const s = JSON.stringify(v);
        const id = v.videoId;
        const length = s.match(/"lengthText":\{[^}]*"simpleText":"(\d+:\d\d)"/)?.[1] || null;
        const [m, sec] = String(length || '9:99').split(':').map(Number);
        if (!id || m * 60 + sec > 180) continue; // Shorts-length only
        seen.set(id, {
          id, title: v.title?.runs?.[0]?.text || null, channel: v.ownerText?.runs?.[0]?.text || null,
          views: parseCount(v.viewCountText?.simpleText || ''), length, query: q,
        });
      }
      for (const l of collect(data, 'shortsLockupViewModel')) {
        const s = JSON.stringify(l);
        const id = s.match(/"videoId":"([\w-]{11})"/)?.[1];
        if (!id || seen.has(id)) continue;
        seen.set(id, { id, title: s.match(/"primaryText":\{"content":"(.*?)"/)?.[1] || null, channel: null,
          views: parseCount(s.match(/"secondaryText":\{"content":"(.*?)"/)?.[1]), length: null, query: q });
      }
    } catch (e) {
      console.warn(`  niche search "${q}": ${e.message}`);
    }
  }
  const videos = [...seen.values()].filter((v) => v.title && v.views && !/storybyte/i.test(`${v.channel} ${v.title}`))
    .sort((a, b) => b.views - a.views).slice(0, 20);
  return { queries: NICHE_QUERIES, videos };
}

/**
 * What the self-improving loop changed since the last report: the choices
 * that steer the next videos (format, length, title style, the Life of Jesus
 * Shorts' style and length, the top deities). Each is a list of readable lines.
 */
function strategyChanges(before, after, jesusBefore, jesusAfter) {
  const out = [];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const say = (label, a, b) => { if (!same(a, b)) out.push(`${label}: ${a ?? '—'} → **${b ?? '—'}**`); };
  say('StoryByte Short format', before?.format, after?.format);
  say('StoryByte Short length', before?.length, after?.length);
  say('StoryByte title style', before?.titleStyle, after?.titleStyle);
  say('Top deities', (before?.deities || []).slice(0, 3).map((d) => d.deity).join(', '), (after?.deities || []).slice(0, 3).map((d) => d.deity).join(', '));
  const jw = (formats, prefix, by) => {
    const list = (formats || []).filter((g) => g.group.startsWith(prefix) && g.shorts >= 3).sort((a, b) => b[by] - a[by]);
    return list.length >= 2 && list[0][by] > 1.15 * list[1][by] ? list[0].group.slice(prefix.length) : 'rotate';
  };
  say('Life of Jesus Short style', jw(jesusBefore, 'style: ', 'views'), jw(jesusAfter, 'style: ', 'views'));
  say('Life of Jesus Short length', jw(jesusBefore, 'length: ', 'watched'), jw(jesusAfter, 'length: ', 'watched'));
  return out;
}

// The niche scan costs ~600 YouTube quota units (6 searches), so it runs on
// Mondays (IST) or with NICHE=always; on other days the last one is kept
// (the daily trend scout reads the niche fresh anyway).
function isNicheDay() {
  return process.env.NICHE === 'always' || new Date(Date.now() + 5.5 * 3600e3).getUTCDay() === 1;
}

async function main() {
  let previous = {};
  try {
    previous = JSON.parse(fs.readFileSync(path.join(OUT, 'latest.json'), 'utf8'));
  } catch { /* the first report */ }
  const report = {
    generatedAt: new Date().toISOString(),
    youtube: await section('YouTube', youtube),
    retention: await section('YouTube retention', retention),
    instagram: await section('Instagram', instagram),
    facebook: await section('Facebook', facebook),
    app: await section('App', app),
    niche: isNicheDay() || !previous.niche?.videos?.length ? await section('Niche', niche) : { ...previous.niche, reused: true },
    jesus: await section('Life of Jesus channel', jesusChannel),
  };
  // What to post next (lib/strategy.js), from all of the above.
  report.strategy = require('./lib/strategy').buildStrategy(report);
  // The daily self-improving loop: what changed in the choices that steer the
  // next videos, kept in reports/social/changes.md (newest first) and shown
  // at the top of the summary.
  report.changes = strategyChanges(previous.strategy, report.strategy, previous.jesus?.formats, report.jesus?.formats);
  fs.mkdirSync(OUT, { recursive: true });
  try {
    const log = path.join(OUT, 'changes.md');
    const old = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').replace(/^# .*\n+/, '') : '';
    const entry = `## ${report.generatedAt.slice(0, 10)}\n${report.changes.length ? report.changes.map((c) => `- ${c}`).join('\n') : '- No change: the data still points the same way (or there isn\'t enough yet).'}\n\n`;
    fs.writeFileSync(log, `# What the self-improving loop changed\n\n${entry}${old}`.slice(0, 60000));
  } catch (e) {
    console.warn(`  changes log: ${e.message}`);
  }
  fs.writeFileSync(path.join(OUT, 'latest.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(OUT, 'summary.md'), summary(report));
  console.log(`Wrote ${path.relative(ROOT, OUT)}/latest.json and summary.md`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
