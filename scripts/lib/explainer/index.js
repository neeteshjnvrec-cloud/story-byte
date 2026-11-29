/**
 * The explainer Short: the daily katha told the way the reference reels and
 * the Lakshman-Ravan reel tell it (video-studio/). Code-drawn flat
 * characters that talk and gesture on layered flat backdrops, gold titles
 * that pop in, list chips that stack, and karaoke captions with a red box on
 * the spoken word, all timed to the real narration's word cues. A STORYBYTE
 * mark throughout, and an app end card over the music tail.
 *
 * Built as a HyperFrames project (HTML + GSAP, rendered frame by frame in a
 * pinned headless Chrome: https://hyperframes.heygen.com) and rendered with
 * its CLI, which needs Node 22 and downloads its own Chrome on first use.
 *
 * renderExplainerShort returns the mp4 path, or null on any failure; the
 * caller then makes the picture-based Short as before.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { characterSVG } = require('./characters');
const { backgroundSVG, LIGHT_BGS } = require('./backgrounds');
const { planBeats } = require('./plan');
const { toWordCues } = require('../subtitles');
const { toChunks, emphasisWords } = require('../caption-overlay');

const HYPERFRAMES = 'hyperframes@0.9.106';
const W = 1080;
const H = 1920;
const FONT_FILE = path.join(__dirname, '..', '..', 'assets', 'fonts', 'Mukta-ExtraBold.ttf');
const APP_ICON = path.join(__dirname, '..', '..', '..', 'assets', 'icon.png');
const r2 = (n) => Math.round(n * 1000) / 1000;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clean = (w) => String(w).replace(/["'“”‘’…।॥:;,.?!()\-—]/g, '');

/** Explainer Shorts unless SHORTS_STYLE says "pictures". */
const explainerEnabled = () => String(process.env.SHORTS_STYLE || 'explainer').trim().toLowerCase() !== 'pictures';

// ---------- timing ----------
/**
 * Gives each planned beat its real start and length from the word cues.
 * Narration words past the katha's own (the spoken teaser appended at the
 * end) become one closing beat; the music tail after the last word is the
 * end card.
 */
function timeBeats({ beats, sentences, words, spokenEndSec, totalSec }) {
  const textWords = sentences.map((s) => s.split(/\s+/).filter(Boolean).length);
  const textTotal = textWords.reduce((a, b) => a + b, 0);
  const sentenceStart = [];
  textWords.reduce((acc, n, i) => { sentenceStart[i] = acc; return acc + n; }, 0);
  // Extra words at the end (the teaser) when the cues run well past the text.
  const extra = words.length - textTotal;
  const katha = extra > 3 ? textTotal : words.length;
  const scale = extra > 3 ? 1 : words.length / Math.max(1, textTotal);
  const at = (wi) => {
    const k = Math.min(katha - 1, Math.max(0, Math.round(wi * scale)));
    return words[k]?.start ?? 0;
  };
  const timed = beats.map((b, i) => ({ ...b, start: i === 0 ? 0 : at(sentenceStart[b.from]) }));
  const kathaEnd = extra > 3 ? words[textTotal].start : spokenEndSec;
  if (extra > 3) {
    timed.push({ from: -1, to: -1, title: 'कल सुनिए', chips: [], bg: 'sunburst', chars: [], gold: [], teaser: true, start: kathaEnd });
  }
  timed.push({ end: true, start: spokenEndSec, bg: 'night', chars: [], chips: [], title: 'StoryByte', gold: [] });
  for (let i = 0; i < timed.length; i++) {
    const next = i + 1 < timed.length ? timed[i + 1].start : totalSec;
    timed[i].duration = Math.max(0.4, next - timed[i].start);
    timed[i].spoken = timed[i].end ? 0 : timed[i].duration;
  }
  // A tail shorter than a beat isn't worth an end card: give it to the last beat.
  const endCard = timed[timed.length - 1];
  if (endCard.duration < 1.2) {
    timed.pop();
    timed[timed.length - 1].duration += endCard.duration;
  }
  return timed.filter((b) => b.duration > 0.05);
}

// ---------- scenes ----------
function layout(n) {
  return [[], [50], [30, 70], [20, 50, 80]][Math.min(3, n)];
}
const titleSize = (t) => (t.length <= 8 ? 128 : t.length <= 14 ? 104 : 84);

function sceneHTML(b, idx, { hookText }) {
  const id = `b${String(idx + 1).padStart(2, '0')}`;
  const d = b.duration;
  const title = idx === 0 && hookText ? hookText : b.title;
  const tw = [];
  tw.push(`tl.fromTo("#${id}-stage",{opacity:0},{opacity:1,duration:${idx === 0 ? 0.01 : 0.3},ease:"power1.out"},0);`);
  tw.push(`tl.fromTo("#${id}-zoom",{scale:1},{scale:1.05,duration:${r2(d)},ease:"none",transformOrigin:"50% 70%"},0);`);
  if (b.bg === 'sunburst') tw.push(`tl.fromTo("#${id}-rays",{rotation:0},{rotation:25,svgOrigin:"90 190",duration:${r2(d)},ease:"none"},0);`);
  if (title) tw.push(`tl.fromTo("#${id}-ttl",{scale:0.3,opacity:0},{scale:1,opacity:1,duration:0.32,ease:"back.out(2)"},0.3);`);
  (b.chips || []).forEach((c, i) => tw.push(`tl.fromTo("#${id}-chip${i}",{y:40,opacity:0},{y:0,opacity:1,duration:0.3,ease:"power2.out"},${r2(0.6 + i * (Math.max(1, b.spoken) * 0.6 / b.chips.length))});`));
  if (b.end) {
    tw.push(`tl.fromTo("#${id}-icon",{scale:0.2,opacity:0},{scale:1,opacity:1,duration:0.4,ease:"back.out(2)"},0.2);`);
    tw.push(`tl.fromTo("#${id}-play",{y:40,opacity:0},{y:0,opacity:1,duration:0.3,ease:"power2.out"},0.5);`);
  }
  // A lying figure is wide: it takes the right side, the standing ones share the left.
  const fallenCount = b.chars.filter((c) => c.pose === 'fallen').length;
  let xs = layout(b.chars.length);
  if (fallenCount === 1 && b.chars.length > 1) {
    const standing = [[], [26], [17, 37]][Math.min(2, b.chars.length - 1)];
    let k = 0;
    xs = b.chars.map((c) => (c.pose === 'fallen' ? 70 : standing[k++]));
  }
  const chars = b.chars.map((c, i) => {
    const cid = `${id}-c${i}`;
    const svg = characterSVG(c.key, c.pose, { mouth: `${cid}-mouth`, arm: `${cid}-arm` });
    tw.push(`tl.fromTo("#${cid}-body",{opacity:0,y:30},{opacity:1,y:0,duration:0.45,ease:"power2.out"},${0.05 + i * 0.12});`);
    if (c.pose === 'talk' || c.pose === 'bless') {
      const talk = Math.max(0.5, b.spoken - 0.4);
      tw.push(`tl.fromTo("#${cid}-bob",{y:0,rotation:0},{y:-14,rotation:-1,duration:0.45,ease:"sine.inOut",repeat:${Math.max(1, Math.floor(talk / 0.45)) - 1},yoyo:true,transformOrigin:"50% 100%"},0.4);`);
      tw.push(`if(document.querySelector("#${cid}-mouth"))tl.fromTo("#${cid}-mouth",{scaleY:1},{scaleY:3,duration:0.18,ease:"steps(1)",repeat:${Math.max(1, Math.floor(talk / 0.18)) - 1},yoyo:true,transformOrigin:"50% 50%"},0.3);`);
      if (c.pose === 'talk') tw.push(`if(document.querySelector("#${cid}-arm"))tl.fromTo("#${cid}-arm",{rotation:0},{rotation:-25,transformOrigin:"0% 100%",duration:0.5,ease:"sine.inOut",repeat:${Math.max(1, Math.floor(talk / 0.5)) - 1},yoyo:true},0.4);`);
    }
    const x = xs[i] / 100 * W;
    return c.pose === 'fallen'
      ? `<div class="chr fallen" style="left:${Math.round(x - 302)}px"><div id="${cid}-body" class="cbody"><div id="${cid}-bob" class="bob">${svg}</div></div></div>`
      : `<div class="chr" style="left:${Math.round(x - 198)}px"><div id="${cid}-body" class="cbody"><div id="${cid}-bob" class="bob">${svg}</div></div></div>`;
  }).join('\n');
  const light = b.bg === 'sunburst';
  return `<template>
  <style>
    @font-face { font-family: "Mukta XB"; src: url('assets/fonts/Mukta-ExtraBold.ttf'); font-weight: 800; }
    #root { position: absolute; inset: 0; overflow: hidden; background: #140F3A; }
    #${id}-stage, #${id}-zoom { position: absolute; inset: 0; }
    #root .bg { position: absolute; inset: 0; width: 100%; height: 100%; }
    #${id}-ttl { position: absolute; top: 540px; left: 120px; width: 768px; text-align: center; font: 800 ${title ? titleSize(title) : 100}px/1.1 "Mukta XB", sans-serif;
      color: ${light ? '#7A1F1F' : '#F5C542'}; text-shadow: ${light ? '0 0 18px #fff8' : '0 0 22px #f5a623, 0 0 5px #3a1a00'}; z-index: 4; }
    #root .chips { position: absolute; top: 720px; left: 150px; width: 708px; display: flex; flex-direction: column; gap: 18px; z-index: 4; }
    #root .chip { background: #3B4FA3; border: 7px solid #F2C230; border-radius: 40px; font: 800 44px/1.3 "Mukta XB", sans-serif; color: #fff; text-align: center; padding: 6px 12px; }
    #root .chip:nth-child(2) { background: #A8366B; } #root .chip:nth-child(3) { background: #2F7A3A; }
    #root .chr { position: absolute; bottom: 276px; width: 396px; height: 720px; z-index: 3; }
    #root .chr.fallen { width: 605px; height: 260px; bottom: 262px; }
    #root .cbody, #root .bob { position: absolute; inset: 0; }
    #root .chr svg { width: 100%; height: 100%; overflow: visible; }
    #root .chr.fallen svg { position: absolute; width: 260px; height: 605px; left: 172px; top: -172px; transform: rotate(-90deg); }
    #${id}-icon { position: absolute; top: 900px; left: 330px; width: 420px; height: 420px; border-radius: 96px; box-shadow: 0 0 120px #F5C54288; z-index: 4; }
    #${id}-play { position: absolute; top: 700px; left: 150px; width: 708px; background: #3B4FA3; border: 7px solid #F2C230; border-radius: 40px; font: 800 46px/1.3 "Mukta XB", sans-serif; color: #fff; text-align: center; padding: 8px; z-index: 4; }
    #root .wm { position: absolute; bottom: 72px; left: 0; width: 100%; text-align: center; font: 800 45px "Mukta XB", sans-serif; letter-spacing: 3px; color: #fff; text-shadow: 0 0 12px #000; z-index: 6; }
    #root .wm i { display: inline-block; width: 72px; height: 51px; border-radius: 12px; background: #D02828; vertical-align: -6px; margin-right: 20px; position: relative; }
    #root .wm i:after { content: ""; position: absolute; left: 27px; top: 12px; border-left: 24px solid #fff; border-top: 13px solid transparent; border-bottom: 13px solid transparent; }
  </style>
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}">
    <div id="${id}-stage" data-layout-allow-overflow>
      <div id="${id}-zoom" data-layout-allow-overflow>
        <svg class="bg" viewBox="0 0 180 320" preserveAspectRatio="xMidYMid slice" data-layout-ignore>${backgroundSVG(b.bg, id)}</svg>
        ${chars}
      </div>
      ${title ? `<div id="${id}-ttl">${esc(title)}</div>` : ''}
      ${b.chips?.length ? `<div class="chips">${b.chips.map((c, i) => `<div id="${id}-chip${i}" class="chip">${esc(c)}</div>`).join('')}</div>` : ''}
      ${b.end ? `<div id="${id}-play">▶ Google Play से StoryByte ऐप</div><img id="${id}-icon" src="assets/app-icon.png" alt="StoryByte">` : ''}
    </div>
    <div class="wm" data-layout-allow-caption-zone><i></i>STORYBYTE</div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${tw.join('\n    ')}
    window.__timelines["${id}"] = tl;
  </script>
</template>
`;
}

// ---------- captions ----------
function captionsHTML({ words, beats, goldSet, untilSec }) {
  const chunks = toChunks(words.filter((w) => w.start < untilSec));
  // Gold: the planner's per-beat words plus the title/hook ones.
  const gold = new Set(goldSet);
  beats.forEach((b) => (b.gold || []).forEach((g) => g.split(/\s+/).forEach((w) => gold.add(clean(w)))));
  let groups = '';
  const tw = [];
  chunks.forEach((c, ci) => {
    const gid = `cap-${ci}`;
    const start = ci === 0 ? 0.1 : c.words[0].start;
    const end = ci + 1 < chunks.length ? chunks[ci + 1].words[0].start : Math.min(untilSec, c.words[c.words.length - 1].end + 0.6);
    groups += `<div id="${gid}" class="clip grp" data-start="${r2(start)}" data-duration="${r2(Math.max(0.2, end - start))}" data-track-index="0">${c.words.map((w, wi) => `<span id="${gid}-w${wi}" class="${gold.has(clean(w.text)) ? 'em' : ''}">${esc(w.text)}</span>`).join(' ')}</div>\n`;
    c.words.forEach((w, wi) => {
      const base = gold.has(clean(w.text)) ? '#F5C542' : '#ffffff';
      const on = Math.max(start, w.start);
      tw.push(`tl.set("#${gid}-w${wi}",{backgroundColor:"#D02828",color:"#ffffff"},${r2(on)});`);
      if (wi < c.words.length - 1) tw.push(`tl.set("#${gid}-w${wi}",{backgroundColor:"rgba(208,40,40,0)",color:"${base}"},${r2(Math.max(on + 0.05, c.words[wi + 1].start))});`);
    });
  });
  return `<template>
  <style>
    @font-face { font-family: "Mukta XB"; src: url('assets/fonts/Mukta-ExtraBold.ttf'); font-weight: 800; }
    #root { position: absolute; inset: 0; }
    #root .grp { position: absolute; top: 300px; left: 120px; width: 768px; text-align: center; overflow: visible;
      font: 800 66px/1.45 "Mukta XB", sans-serif; color: #fff;
      text-shadow: 0 0 6px #000, 0 0 6px #000, 0 4px 8px #000, 0 0 18px #000; }
    #root .grp span { padding: 0 8px; border-radius: 12px; background-color: rgba(208,40,40,0); }
    #root .grp span.em { color: #F5C542; }
  </style>
  <div id="root" data-composition-id="captions" data-width="${W}" data-height="${H}">
${groups}  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${tw.join('\n    ')}
    window.__timelines["captions"] = tl;
  </script>
</template>
`;
}

function writeProject(dir, { timed, words, totalSec, audioFile, hookText, goldSet }) {
  fs.mkdirSync(path.join(dir, 'compositions'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'assets', 'fonts'), { recursive: true });
  fs.copyFileSync(FONT_FILE, path.join(dir, 'assets', 'fonts', 'Mukta-ExtraBold.ttf'));
  if (fs.existsSync(APP_ICON)) fs.copyFileSync(APP_ICON, path.join(dir, 'assets', 'app-icon.png'));
  fs.copyFileSync(audioFile, path.join(dir, 'assets', `audio${path.extname(audioFile)}`));
  let hosts = '';
  timed.forEach((b, i) => {
    const id = `b${String(i + 1).padStart(2, '0')}`;
    fs.writeFileSync(path.join(dir, 'compositions', `${id}.html`), sceneHTML(b, i, { hookText }));
    hosts += `<div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${r2(b.start)}" data-duration="${r2(b.duration)}" data-track-index="0" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>\n`;
  });
  const lastSpoken = timed.filter((b) => !b.end).pop();
  const untilSec = lastSpoken ? lastSpoken.start + lastSpoken.duration : totalSec;
  fs.writeFileSync(path.join(dir, 'compositions', 'captions.html'), captionsHTML({ words, beats: timed, goldSet, untilSec }));
  const total = r2(totalSec);
  fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html>
<html lang="hi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #140F3A; }
      #root { position: relative; width: 100%; height: 100%; }
      #ground { position: absolute; inset: 0; background: #140F3A; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}">
      <div id="ground"></div>
      ${hosts}<div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${total}" data-track-index="1" data-track-kind="captions" data-width="${W}" data-height="${H}" style="z-index:10"></div>
      <audio id="narration" class="clip" src="assets/audio${path.extname(audioFile)}" data-start="0" data-duration="${total}" data-track-index="2" data-volume="1"></audio>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`);
  fs.writeFileSync(path.join(dir, 'hyperframes.json'), JSON.stringify({ paths: { blocks: 'compositions', assets: 'assets' } }, null, 2));
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ id: 'storybyte-explainer', name: 'storybyte-explainer' }));
}

/**
 * Renders the explainer Short to `outPath`. `cues`: the narration's cues in
 * video time; `audioPath`: the final mix (narration + music + tail) lasting
 * `totalSec`; `spokenEndSec`: where the narration ends. `ask(sys, user)`:
 * the storyboard model call (null = text-only plan). Returns outPath or null.
 */
async function renderExplainerShort({ text, title, context, deityKey, hookText, cues, audioPath, totalSec, spokenEndSec, outPath, ask, goldWords = [], keepDir }) {
  if (!cues?.length || !fs.existsSync(audioPath) || !fs.existsSync(FONT_FILE)) return null;
  const dir = keepDir || fs.mkdtempSync(path.join(os.tmpdir(), 'sb-explainer-'));
  try {
    const { sentences, beats, source } = await planBeats(text, { ask, title, context, deityKey });
    const words = toWordCues(cues);
    const timed = timeBeats({ beats, sentences, words, spokenEndSec: spokenEndSec || words[words.length - 1].end, totalSec });
    console.log(`  🎬 Explainer: ${timed.length} beats (${source} plan), ${totalSec.toFixed(1)}s`);
    writeProject(dir, { timed, words, totalSec, audioFile: audioPath, hookText, goldSet: emphasisWords(title, hookText, ...goldWords) });
    execFileSync('npx', ['--yes', HYPERFRAMES, 'render', '-q', 'delivery', '-o', outPath, '--quiet'], {
      cwd: dir, stdio: ['ignore', 'inherit', 'inherit'], timeout: 45 * 60 * 1000, env: { ...process.env, CI: process.env.CI || '1' },
    });
    if (!fs.existsSync(outPath)) throw new Error('render produced no file');
    return outPath;
  } catch (e) {
    console.warn(`  ⚠️  Explainer Short failed, making the picture Short instead: ${e.message}`);
    return null;
  } finally {
    if (!keepDir) fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = { renderExplainerShort, explainerEnabled, timeBeats, writeProject };
