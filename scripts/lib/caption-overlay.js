/**
 * Karaoke captions for the devotional Shorts, in the style of the reference
 * reels in video-studio/References (see video-studio/Editing Style):
 *
 *  - the caption is a 1-2 line chunk (up to 7 words, broken at punctuation)
 *    in the top third, white with a black outline, and the whole chunk
 *    shows at once;
 *  - a red box sits behind the word being spoken and moves word by word
 *    with the narration (edge-tts / Sarvam word cues);
 *  - key words (names, places, numbers from the title and hook) are gold;
 *  - the on-screen hook pops in big and gold mid-frame for the first
 *    seconds, and a STORYBYTE mark sits at the bottom.
 *
 * Drawn as transparent 1080x1920 PNGs, one per change, and laid over the
 * finished camera-move video (lib/video.js) in a single ffmpeg overlay
 * pass. Text goes through sharp's Pango renderer, which shapes Devanagari
 * properly and can paint a background behind one word (SVG text can't
 * measure a word to put a box behind it).
 *
 * renderKaraokeShort returns the video path, or null on any failure: the
 * caller then falls back to the frame-baked captions (lib/caption-frames.js),
 * so this can never cost the day's video.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { toWordCues } = require('./subtitles');
const { buildStoryVideo } = require('./video');

const W = 1080;
const H = 1920;
const FONT_FILE = path.join(__dirname, '..', 'assets', 'fonts', 'Mukta-ExtraBold.ttf');
const FONT = 'Mukta ExtraBold';
// Text stays inside the Shorts/Reels/TikTok safe area (x 120-888, y 288-1248).
const SAFE_LEFT = 120;
const SAFE_W = 768;
const CAP_TOP = 300;
const CAP_PX = 64;
const HOOK_CENTRE_Y = 700;
const HOOK_PX = 104;
const HOOK_SEC = 3;
// Scale of the hook over its first frames: a pop with a slight overshoot.
const HOOK_POP = [[0, 0.45], [0.08, 0.8], [0.16, 1.08], [0.24, 1]];

const GOLD = '#F5C542';
const RED = '#D02828';

const HINDI_STOP = new Set(('के की का है हैं में से को ने और भी तो यह ये वो वह था थी थे एक पर ही नहीं क्या क्यों कैसे जब तब फिर ' +
  'अपने अपनी अपना उस उसे उसका उसकी इस इसे जो कि लिए साथ बाद आप हम मैं तुम दिया किया कहा गया हुआ').split(' '));
const clean = (w) => String(w).replace(/["'“”‘’…।॥:;,.?!()\-—]/g, '');
const ENGLISH_STOP = new Set(('the a an and or but of to in on at by for with from as is was were are be been his her their its he she '
  + 'they them him it this that these those who whom which what when where why how not no so then than all one life').split(' '));
const escapeMarkup = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Words to colour gold: the title's and hook's content words, and numbers. */
function emphasisWords(...texts) {
  const set = new Set();
  for (const t of texts) {
    for (const w of String(t || '').split(/\s+/)) {
      const c = clean(w);
      if (c.length >= 2 && !HINDI_STOP.has(c) && !ENGLISH_STOP.has(c.toLowerCase())) set.add(c);
    }
  }
  return set;
}

/** Word cues -> caption chunks [{ words: [{ text, start, end }] }]. */
function toChunks(cues, { maxWords = 7, maxDurSec = 3.2 } = {}) {
  const chunks = [];
  let cur = [];
  for (const w of toWordCues(cues)) {
    cur.push(w);
    const dur = w.end - cur[0].start;
    const ends = /[।॥?!,:]["”]?$/.test(w.text);
    // A sentence's last one or two words join the chunk before rather than
    // open the next chunk on their own ("…देर मत" / "करना। मैं…").
    if (ends && cur.length < 3 && chunks.length && chunks[chunks.length - 1].words.length + cur.length <= 9) {
      chunks[chunks.length - 1].words.push(...cur);
      cur = [];
    } else if (cur.length >= maxWords || dur > maxDurSec || (ends && cur.length >= 3)) {
      chunks.push({ words: cur });
      cur = [];
    }
  }
  if (cur.length) {
    if (cur.length < 3 && chunks.length) chunks[chunks.length - 1].words.push(...cur);
    else chunks.push({ words: cur });
  }
  return chunks;
}

async function pango(markup, px, width) {
  const { data, info } = await sharp({
    text: { text: markup, font: `${FONT} ${px}`, fontfile: FONT_FILE, rgba: true, align: 'centre', width, dpi: 72, wrap: 'word' },
  }).png().toBuffer({ resolveWithObject: true });
  return { buf: data, w: info.width, h: info.height };
}

/** A soft dark (or coloured) halo around text: the text in one colour, blurred, alpha boosted. */
async function halo(markup, px, width, blur, boost) {
  const t = await pango(markup, px, width);
  const buf = await sharp(t.buf).blur(blur).linear([1, 1, 1, boost], [0, 0, 0, 0]).png().toBuffer();
  return { ...t, buf };
}

/** Caption chunk with word `active` boxed in red: [composite layers]. */
async function captionLayers(words, active, gold) {
  // The outline is the same markup in black with no box, so both layers
  // wrap and centre identically and the outline sits exactly under the text.
  const span = (w, i, outline) => {
    const text = escapeMarkup(w.text);
    if (i === active) {
      return outline ? `<span foreground="#000000"> ${text} </span>`
        : `<span background="${RED}" foreground="#FFFFFF"> ${text} </span>`;
    }
    return `<span foreground="${outline ? '#000000' : gold.has(clean(w.text)) ? GOLD : '#FFFFFF'}">${text}</span>`;
  };
  const markup = words.map((w, i) => span(w, i, false)).join(' ');
  const outlineMarkup = words.map((w, i) => span(w, i, true)).join(' ');
  const [top, out] = await Promise.all([pango(markup, CAP_PX, SAFE_W), halo(outlineMarkup, CAP_PX, SAFE_W, 3, 4)]);
  const left = (t) => Math.round(SAFE_LEFT + (SAFE_W - t.w) / 2);
  return [{ input: out.buf, top: CAP_TOP, left: left(out) }, { input: top.buf, top: CAP_TOP, left: left(top) }];
}

/** The hook, gold with a warm glow, centred at HOOK_CENTRE_Y, at `scale`. */
async function hookLayers(text, scale) {
  const markup = `<span foreground="${GOLD}">${escapeMarkup(text)}</span>`;
  const glowMarkup = `<span foreground="#F5A623">${escapeMarkup(text)}</span>`;
  const px = Math.max(20, Math.round(HOOK_PX * scale));
  const [top, glow, edge] = await Promise.all([
    pango(markup, px, SAFE_W + 60), halo(glowMarkup, px, SAFE_W + 60, 14, 2),
    halo(`<span foreground="#3A1A00">${escapeMarkup(text)}</span>`, px, SAFE_W + 60, 3, 5),
  ]);
  const place = (t) => ({ input: t.buf, top: Math.round(HOOK_CENTRE_Y - t.h / 2), left: Math.round(SAFE_LEFT - 30 + (SAFE_W + 60 - t.w) / 2) });
  return [place(glow), place(edge), place(top)];
}

let markCache = null;
/** STORYBYTE mark with a red play badge, bottom centre. */
async function markLayers() {
  if (markCache) return markCache;
  const txt = await pango('<span foreground="#FFFFFF" letter_spacing="3000">STORYBYTE</span>', 44, 600);
  const shadow = await halo('<span foreground="#000000" letter_spacing="3000">STORYBYTE</span>', 44, 600, 6, 3);
  const badge = Buffer.from(`<svg width="72" height="50" xmlns="http://www.w3.org/2000/svg"><rect width="72" height="50" rx="12" fill="${RED}"/><polygon points="28,13 28,37 50,25" fill="#fff"/></svg>`);
  const total = 72 + 18 + txt.w;
  const x0 = Math.round((W - total) / 2);
  const y = 1790;
  markCache = [
    { input: shadow.buf, top: y - Math.round(txt.h / 2), left: x0 + 90 },
    { input: badge, top: y - 25, left: x0 },
    { input: txt.buf, top: y - Math.round(txt.h / 2), left: x0 + 90 },
  ];
  return markCache;
}

async function drawFrame(layers, file) {
  await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(layers).png().toFile(file);
}

/**
 * Writes the overlay frames to `dir` and returns an ffmpeg concat list
 * covering [0, totalSec). `cues` are the narration's cues (word or
 * sentence level), already in video time.
 */
async function buildOverlayFrames({ cues, totalSec, hookText, gold, dir }) {
  const chunks = toChunks(cues);
  // Who is on screen from when: each word holds until the next word starts,
  // the last word of a chunk until the next chunk starts (pauses keep the
  // chunk up), the first chunk from 0.
  const events = [];
  chunks.forEach((c, ci) => c.words.forEach((w, wi) => {
    const start = ci === 0 && wi === 0 ? 0 : w.start;
    events.push({ start, ci, wi });
  }));
  const bounds = new Set([0, totalSec, ...events.map((e) => e.start)]);
  if (hookText) [...HOOK_POP.map(([t]) => t), HOOK_SEC].forEach((t) => bounds.add(t));
  const times = [...bounds].filter((t) => t >= 0 && t <= totalSec).sort((a, b) => a - b);

  const mark = await markLayers();
  const made = new Map();
  const list = [];
  let n = 0;
  for (let i = 0; i < times.length - 1; i++) {
    const t = times[i];
    const dur = times[i + 1] - t;
    if (dur < 0.001) continue;
    const ev = [...events].reverse().find((e) => e.start <= t + 1e-6);
    const pop = hookText && t < HOOK_SEC ? [...HOOK_POP].reverse().find(([pt]) => pt <= t + 1e-6)[1] : null;
    const key = `${ev ? `${ev.ci}:${ev.wi}` : '-'}|${pop ?? '-'}`;
    if (!made.has(key)) {
      const layers = [];
      if (pop) layers.push(...await hookLayers(hookText, pop));
      if (ev) layers.push(...await captionLayers(chunks[ev.ci].words, ev.wi, gold));
      layers.push(...mark);
      const file = path.join(dir, `ov-${String(++n).padStart(4, '0')}.png`);
      await drawFrame(layers, file);
      made.set(key, file);
    }
    list.push({ file: made.get(key), dur });
  }
  return list;
}

/**
 * Renders the Short with karaoke captions: the plain camera-move video from
 * `scenes` (no baked captions) + `audioPath`, then the caption overlay on
 * top. Returns `outPath`, or null on any failure.
 */
async function renderKaraokeShort({ scenes, audioPath, outPath, look, cues, totalSec, hookText, gold = new Set() }) {
  if (!cues?.length || !fs.existsSync(FONT_FILE)) return null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-karaoke-'));
  try {
    const base = buildStoryVideo({ scenes, audioPath, outPath: path.join(dir, 'base.mp4'), format: 'short', look });
    if (!base) return null;
    const frames = await buildOverlayFrames({ cues, totalSec, hookText, gold, dir });
    if (!frames.length) return null;
    const listFile = path.join(dir, 'overlay.txt');
    const q = (f) => `file '${f.replace(/'/g, "'\\''")}'`;
    // The concat demuxer ignores the last entry's duration unless the file is listed again.
    fs.writeFileSync(listFile, [...frames.map((f) => `${q(f.file)}\nduration ${f.dur.toFixed(4)}`), q(frames[frames.length - 1].file)].join('\n'));
    execFileSync('ffmpeg', [
      '-y', '-i', base, '-f', 'concat', '-safe', '0', '-i', listFile,
      '-filter_complex', '[1:v]fps=30,format=rgba[ov];[0:v][ov]overlay=0:0:eof_action=pass:format=auto,format=yuv420p[v]',
      '-map', '[v]', '-map', '0:a',
      // Same near-transparent quality as lib/video.js's Short clips.
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
      '-c:a', 'copy', '-movflags', '+faststart', outPath,
    ], { stdio: 'pipe' });
    console.log(`  🎤 Karaoke captions: ${frames.length} caption changes`);
    return outPath;
  } catch (e) {
    console.warn(`  ⚠️  Karaoke captions failed, using baked captions: ${e.message}`);
    return null;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** Karaoke captions unless the SHORTS_CAPTIONS variable says "classic". */
const karaokeEnabled = () => String(process.env.SHORTS_CAPTIONS || 'karaoke').trim().toLowerCase() !== 'classic';

module.exports = { renderKaraokeShort, buildOverlayFrames, emphasisWords, karaokeEnabled, toChunks };
