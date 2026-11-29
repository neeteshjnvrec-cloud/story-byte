/**
 * The hashtags every social post carries: the story's own (the deity's, the
 * occasion's — lib/devotional-calendar.js), then the reach tags each
 * platform's devotional Shorts/Reels use, two from what people are
 * searching (the writer's searchTags), the niche tags and #storybyte, in that
 * order of priority and cut to each platform's limit:
 *
 *   YouTube    15  more than that and YouTube may ignore every hashtag;
 *                  the first three show above the title, so the story's own go first
 *   Instagram  15  a moderate number: Instagram has been tightening hashtag limits
 *   Facebook   12
 *   Telegram    8
 *
 * IG_MAX_HASHTAGS / YT_MAX_HASHTAGS override the caps.
 */
const REACH = {
  youtube: ['#shorts', '#youtubeshorts', '#viral', '#trending'],
  'youtube-long': ['#viral', '#trending'],
  instagram: ['#reels', '#reelsindia', '#viral', '#trending', '#explorepage'],
  facebook: ['#reels', '#fbreels', '#viral', '#trending'],
  telegram: [],
};

// Devotional Hindi storytelling: what people searching for kathas follow.
const NICHE = ['#bhakti', '#sanatandharma', '#hindu', '#katha', '#hindistory', '#mythology', '#spirituality', '#bhagwan', '#2danimation'];

const CAP = { youtube: 15, 'youtube-long': 15, instagram: 15, facebook: 12, telegram: 8 };

/** "शिव कथा" / "shiv katha" -> "#शिवकथा" / "#shivkatha"; null if unusable. */
function asHashtag(text) {
  const t = String(text || '').replace(/^#/, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
  return t.length >= 3 && t.length <= 24 ? `#${t.toLowerCase()}` : null;
}

/**
 * The hashtags for `platform`: `own` first (the story's), then reach, up to
 * two from `searchTags`, niche, and #storybyte last but always kept.
 */
function hashtagsFor(platform, own = [], { searchTags = [], short = true } = {}) {
  const envCap = Number(platform === 'instagram' ? process.env.IG_MAX_HASHTAGS : platform.startsWith('youtube') ? process.env.YT_MAX_HASHTAGS : 0);
  const cap = envCap > 0 ? envCap : CAP[platform] || 10;
  const reach = (REACH[platform] || []).filter((t) => short || t !== '#shorts');
  const searched = searchTags.map(asHashtag).filter(Boolean).slice(0, 2);
  const seen = new Set();
  const out = [];
  for (const tag of [...own, ...reach, ...searched, ...NICHE]) {
    const t = String(tag || '').trim().toLowerCase();
    if (!t.startsWith('#') || t === '#storybyte' || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return [...out.slice(0, cap - 1), '#storybyte'];
}

module.exports = { hashtagsFor, asHashtag };
