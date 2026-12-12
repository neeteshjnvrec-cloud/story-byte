/**
 * Instagram Graph API — publishes a story's carousel slides to the connected
 * Instagram Business/Creator account.
 *
 * Requires two secrets (see INSTAGRAM-SETUP.md for how to obtain them):
 *   IG_BUSINESS_ACCOUNT_ID — the Instagram professional account's numeric id
 *   IG_ACCESS_TOKEN        — a long-lived Page access token with
 *                             instagram_basic + instagram_content_publish
 *
 * Both are optional by design: until they're configured this is a silent
 * no-op, so the audio/community publish pipelines keep working exactly as
 * before. Any failure here is caught and logged — a broken Instagram post
 * must never take down the actual story publish.
 */
const GRAPH = `https://graph.facebook.com/${process.env.IG_GRAPH_VERSION || 'v21.0'}`;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function igCall(method, path, params) {
  const token = process.env.IG_ACCESS_TOKEN;
  let res;
  if (method === 'GET') {
    const qs = new URLSearchParams({ ...params, access_token: token });
    res = await fetch(`${GRAPH}${path}?${qs}`);
  } else {
    res = await fetch(`${GRAPH}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ ...params, access_token: token }),
    });
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    throw new Error(json.error?.message || `IG API ${method} ${path} failed (HTTP ${res.status})`);
  }
  return json;
}

/** Carousel image containers process asynchronously — poll before publishing. */
async function waitUntilFinished(containerId, { timeoutMs = 90000, intervalMs = 3000 } = {}) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const { status_code } = await igCall('GET', `/${containerId}`, { fields: 'status_code' });
    if (status_code === 'FINISHED') return;
    if (status_code === 'ERROR') throw new Error(`container ${containerId} failed processing`);
    await sleep(intervalMs);
  }
  throw new Error(`container ${containerId} timed out before publishing`);
}

function firstSentence(text) {
  const m = String(text || '').match(/^.{0,220}?[.!?](\s|$)/);
  return (m ? m[0] : String(text || '').slice(0, 200)).trim();
}

// Instagram captions can't render a clickable link (only the bio link can),
// so this is plain text for anyone reading the caption rather than tapping
// through the story page — a viewer who already knows they want the app
// shouldn't have to detour through a browser to find it.
const { appLink } = require('./app-link');
const APP_LINK = appLink('instagram', 'daily_short');
const { teaserLines, followLines } = require('./social-extras');
const { hashtagsFor, asHashtag } = require('./hashtags');

// `story.description` is expected to already be the curiosity hook produced
// alongside the slides (lib/carousel-copy) when one was generated — this
// only falls back to the raw first sentence if that's missing.
// A daily Short's Reel caption: the why question first (what shows before
// "more"), one line of hook, the comment question and a save/share ask
// (Instagram's ranking weighs comments, saves and shares), tomorrow's
// teaser, "link in bio" (caption links aren't clickable) and five focused
// hashtags: the occasion's, the deity's two, one searchers use, #storybyte.
function shortCaption(story) {
  const hook = (story.description || firstSentence(story.text) || '').trim();
  const own = [story.occasionHashtag, ...(story.deityHashtags || []).slice(0, 2)].filter(Boolean);
  const searched = (story.searchTags || []).map(asHashtag).filter(Boolean).slice(0, 1);
  const tags = [...new Set([...own, ...searched].map((t) => t.toLowerCase()))].slice(0, 4);
  return [
    story.title,
    '',
    hook,
    '',
    ...(story.commentQuestion ? [`💬 ${story.commentQuestion}`] : []),
    '🔖 सेव करें और उन्हें भेजें जिन्हें यह कथा सुननी चाहिए 🙏',
    '',
    ...teaserLines(story),
    '🎧 ऐसी सारी कथाएँ ऑडियो में, मुफ़्त — लिंक बायो में',
    '',
    [...tags, '#storybyte'].join(' '),
  ].join('\n');
}

function buildCaption(story) {
  if (story.isShort && story.deityHashtags) return shortCaption(story);
  const hook = (story.description || firstSentence(story.text) || '').trim();
  const tag = (story.genre || 'story').replace(/[^a-zA-Z0-9]/g, '');
  // A devotional Short's title already opens with its own emoji hook.
  const lines = [story.isShort ? story.title : `🎧 ${story.title || 'A story on StoryByte'}`, '', hook, '', ...teaserLines(story)];
  if (story.pageUrl) {
    lines.push('▶️ Play the full story — free, fully narrated:', story.pageUrl, '(or tap the link in bio)');
  } else {
    lines.push('▶️ Play the full story — free, fully narrated. Link in bio.');
  }
  lines.push('', `📱 Get the app: ${APP_LINK}`, ...followLines());
  const hashtags = story.hashtags
    ? hashtagsFor('instagram', [story.occasionHashtag, ...story.hashtags].filter(Boolean), { searchTags: story.searchTags || [] })
    : ['#StoryByte', '#AudioStories', `#${tag}`, '#ShortStory', '#StoryTime'];
  if (story.occasionHashtag && !hashtags.includes(story.occasionHashtag.toLowerCase()) && !hashtags.includes(story.occasionHashtag)) hashtags.push(story.occasionHashtag);
  lines.push('', hashtags.join(' '));
  return lines.join('\n');
}

/**
 * Publishes `slideUrls` (public HTTPS image URLs, already deployed) as an
 * Instagram carousel post. No-ops when Instagram isn't configured.
 */
async function postStoryCarousel(story, slideUrls) {
  const igUserId = process.env.IG_BUSINESS_ACCOUNT_ID;
  const token = process.env.IG_ACCESS_TOKEN;

  if (!igUserId || !token) {
    console.log('  ℹ️  Instagram not configured — skipping (see INSTAGRAM-SETUP.md).');
    return { posted: false, reason: 'not_configured' };
  }
  if (!slideUrls || slideUrls.length < 2) {
    console.warn('  ⚠️  Instagram carousel needs at least 2 slides — skipping.');
    return { posted: false, reason: 'not_enough_slides' };
  }

  try {
    const childIds = [];
    for (const image_url of slideUrls.slice(0, 10)) {
      const child = await igCall('POST', `/${igUserId}/media`, {
        image_url,
        is_carousel_item: 'true',
      });
      childIds.push(child.id);
    }

    const container = await igCall('POST', `/${igUserId}/media`, {
      media_type: 'CAROUSEL',
      children: childIds.join(','),
      caption: buildCaption(story),
    });

    await waitUntilFinished(container.id);

    const published = await igCall('POST', `/${igUserId}/media_publish`, {
      creation_id: container.id,
    });

    console.log(`  ✅ Instagram carousel published (media id ${published.id})`);
    return { posted: true, mediaId: published.id };
  } catch (e) {
    console.warn(`  ⚠️  Instagram post failed for "${story.title}": ${e.message}`);
    return { posted: false, reason: e.message };
  }
}

/**
 * Publishes `videoUrl` (a public HTTPS mp4, already deployed — see
 * lib/video.js) as an Instagram Reel with the story's real narration audio
 * playing under the slides. No-ops when Instagram isn't configured.
 */
async function postStoryReel(story, videoUrl) {
  const igUserId = process.env.IG_BUSINESS_ACCOUNT_ID;
  const token = process.env.IG_ACCESS_TOKEN;

  if (!igUserId || !token) {
    console.log('  ℹ️  Instagram not configured — skipping Reel (see INSTAGRAM-SETUP.md).');
    return { posted: false, reason: 'not_configured' };
  }
  if (!videoUrl) {
    return { posted: false, reason: 'no_video' };
  }

  try {
    const container = await igCall('POST', `/${igUserId}/media`, {
      media_type: 'REELS',
      video_url: videoUrl,
      caption: buildCaption(story),
    });

    // Video processing takes much longer than an image container.
    await waitUntilFinished(container.id, { timeoutMs: 5 * 60 * 1000, intervalMs: 5000 });

    const published = await igCall('POST', `/${igUserId}/media_publish`, {
      creation_id: container.id,
    });

    console.log(`  ✅ Instagram Reel published (media id ${published.id})`);
    return { posted: true, mediaId: published.id };
  } catch (e) {
    console.warn(`  ⚠️  Instagram Reel failed for "${story.title}": ${e.message}`);
    return { posted: false, reason: e.message };
  }
}

/** Comments `text` on a published media item. Needs the
 *  instagram_manage_comments permission on IG_ACCESS_TOKEN; without it the
 *  error is logged and nothing else is affected. */
async function commentOnInstagram(mediaId, text) {
  if (!process.env.IG_ACCESS_TOKEN || !mediaId || !text) return { posted: false };
  try {
    const res = await igCall('POST', `/${mediaId}/comments`, { message: text });
    console.log('  💬 Instagram first comment posted');
    return { posted: true, commentId: res.id };
  } catch (e) {
    console.warn(`  ⚠️  Instagram comment failed (needs instagram_manage_comments): ${e.message}`);
    return { posted: false, reason: e.message };
  }
}

module.exports = { postStoryCarousel, postStoryReel, buildCaption, commentOnInstagram };
