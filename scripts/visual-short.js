/**
 * A visual devotional Short: a deity forming from nature (branches, clay,
 * flowers, diyas…) in ~16 seconds, no narration, devotional music and one
 * line of Hindi text. The format of StoryByte's only Shorts that worked
 * (Dec 2026: "पेड़ की टहनियों से बनी माँ सरस्वती" 8,530 views, the Jagannath
 * one 7,707, the clay murtis ~1,000) while narrated kathas got 100-860.
 *
 * Four pictures of the same composition at four stages (FLUX.2 on Workers
 * AI, each guided by the one before so the deity stays the same), joined
 * with slow push-ins and dissolves (ffmpeg), the hook drawn on the first
 * frames, and a devotional instrumental bed (lib/devotional-music.js).
 *
 * VISUAL_THEME picks one of THEMES (default the Saraswati of branches).
 * Writes visual-short.mp4 (and the four stage pictures) to VISUAL_OUT.
 * Nothing is posted.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { fetchCloudflareHQImage } = require('./lib/cloudflare-image');
const { mixDevotionalMusic } = require('./lib/devotional-music');
const { checkVideo } = require('./lib/quality-check');

const LOOK = 'photorealistic, cinematic, soft golden-hour light, shallow depth of field, vertical 9:16 composition, the figure centred, highly detailed, no text, no words';
const THEMES = {
  'saraswati-twigs': {
    title: '🌿 पेड़ की टहनियों से बनी माँ सरस्वती 😱🙏',
    hook: 'टहनियों से प्रकट हुईं माँ सरस्वती',
    stages: [
      `A heap of dry twigs, thin branches and fresh green leaves lying on a forest floor in a sunlit clearing, ${LOOK}`,
      `The twigs and branches rising into the air and weaving together into the outline of a seated goddess holding a veena, leaves swirling around, ${LOOK}`,
      `A nearly finished sculpture of Goddess Saraswati woven from branches, twigs and green leaves, seated on a lotus, holding a veena, a few leaves still settling, ${LOOK}`,
      `A breathtaking sculpture of Goddess Saraswati made entirely of tree branches, twigs and green leaves, seated on a lotus, playing a veena, a white swan beside her, soft divine golden glow around her, ${LOOK}`,
    ],
  },
  'lakshmi-diyas': {
    title: '🪔 दीयों से बनीं माँ लक्ष्मी 😱🙏',
    hook: 'दीयों से प्रकट हुईं माँ लक्ष्मी',
    stages: [
      `Hundreds of small clay diyas with flames scattered on a dark temple floor, marigold petals, ${LOOK}`,
      `The lit diyas gliding into a pattern that outlines a seated goddess on a lotus, ${LOOK}`,
      `A nearly complete image of Goddess Lakshmi formed of glowing clay diyas, seated on a lotus, gold coins, ${LOOK}`,
      `A radiant image of Goddess Lakshmi made entirely of glowing clay diyas, seated on a lotus, gold coins flowing from her hand, warm divine glow, ${LOOK}`,
    ],
  },
};

const W = 1080;
const H = 1920;
const STAGE_SEC = 4.2;
const FADE_SEC = 0.9;
const run = (args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'pipe' });

/** The hook line as a transparent PNG (librsvg shapes Devanagari properly). */
async function hookPng(text, out) {
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
    <rect x="0" y="0" width="${W}" height="520" fill="url(#g)"/>
    <text x="${W / 2}" y="300" text-anchor="middle" font-family="Mukta, Noto Sans Devanagari, Lohit Devanagari, sans-serif" font-weight="800"
      font-size="78" fill="#FFD54A" stroke="#3a1d00" stroke-width="6" paint-order="stroke">${esc(text)}</text>
  </svg>`;
  await sharp(Buffer.from(svg)).png().toFile(out);
}

async function main() {
  const theme = THEMES[process.env.VISUAL_THEME || 'saraswati-twigs'] || THEMES['saraswati-twigs'];
  const outDir = path.resolve(process.env.VISUAL_OUT || path.join(__dirname, '..', 'visual-test'));
  fs.mkdirSync(outDir, { recursive: true });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-visual-'));
  try {
    // 1. The four stages, each guided by the one before (same deity, same framing).
    const stages = [];
    let ref = null;
    for (const [i, prompt] of theme.stages.entries()) {
      console.log(`🖼️  Stage ${i + 1}/4`);
      const img = await fetchCloudflareHQImage(prompt, { width: 768, height: 1344, refs: ref ? [ref] : [] });
      const file = path.join(outDir, `stage-${i + 1}.jpg`);
      await sharp(img).resize(W, H, { fit: 'cover' }).jpeg({ quality: 92 }).toFile(file);
      stages.push(file);
      ref = await sharp(img).resize(288, 504, { fit: 'inside' }).jpeg({ quality: 85 }).toBuffer();
    }

    // 2. Each stage a slow push-in; the last one held longer.
    const clips = [];
    for (const [i, file] of stages.entries()) {
      const last = i === stages.length - 1;
      const sec = last ? STAGE_SEC + 1.8 : STAGE_SEC;
      const frames = Math.round(sec * 30);
      const clip = path.join(dir, `clip-${i}.mp4`);
      run(['-loop', '1', '-i', file, '-vf',
        `scale=${W * 2}:${H * 2},zoompan=z='min(1+${last ? 0.0011 : 0.0016}*on,1.25)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${W}x${H}:fps=30,format=yuv420p`,
        '-t', String(sec), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', clip]);
      clips.push({ clip, sec });
    }

    // 3. Dissolves between stages, the hook over the first 3.5 seconds.
    const hook = path.join(dir, 'hook.png');
    await hookPng(theme.hook, hook);
    let filter = '';
    let prev = '[0:v]';
    let offset = 0;
    for (let i = 1; i < clips.length; i++) {
      offset += clips[i - 1].sec - FADE_SEC;
      filter += `${prev}[${i}:v]xfade=transition=fade:duration=${FADE_SEC}:offset=${offset.toFixed(2)}[v${i}];`;
      prev = `[v${i}]`;
    }
    const total = clips.reduce((t, c) => t + c.sec, 0) - FADE_SEC * (clips.length - 1);
    filter += `${prev}[${clips.length}:v]overlay=0:0:enable='lt(t,3.5)'[vout]`;
    const silent = path.join(dir, 'video.mp4');
    run([...clips.flatMap((c) => ['-i', c.clip]), '-i', hook, '-filter_complex', filter, '-map', '[vout]',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', '30', silent]);

    // 4. The devotional bed: the music made for the Shorts, over silence.
    const quiet = path.join(dir, 'quiet.mp3');
    run(['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', total.toFixed(2), '-c:a', 'libmp3lame', quiet]);
    const bed = mixDevotionalMusic(quiet, path.join(dir, 'bed.mp3'), { variant: Date.now() % 4 });
    const loud = path.join(dir, 'bed-loud.mp3');
    run(['-i', bed, '-af', 'loudnorm=I=-16:TP=-1.5', '-c:a', 'libmp3lame', '-b:a', '160k', loud]);

    const out = path.join(outDir, 'visual-short.mp4');
    run(['-i', silent, '-i', loud, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', out]);
    const q = checkVideo(out, { kind: 'short' });
    console.log(`✅ ${out}: ${total.toFixed(1)}s · ${q.ok ? 'quality check passed' : `quality: ${q.problems.join('; ')}`}`);
    console.log(`   Title: ${theme.title}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

main().catch((e) => {
  console.error(`❌ ${e.message}`);
  process.exit(1);
});
