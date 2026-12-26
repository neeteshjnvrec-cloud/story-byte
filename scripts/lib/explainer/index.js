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
const { backgroundWideSVG } = require('./backgrounds-wide');
const { planBeats } = require('./plan');
const { PROPS } = require('./props');
const { toWordCues } = require('../subtitles');
const { toChunks, emphasisWords } = require('../caption-overlay');

const HYPERFRAMES = 'hyperframes@0.9.106';
// Where everything goes: the 9:16 Short and the 16:9 long video. Props are
// placed for portrait (props.js) and mapped onto the landscape floor.
const LAYOUTS = {
  portrait: {
    W: 1080, H: 1920, box: '0 0 180 320', bg: backgroundSVG, raysOrigin: '90 190',
    title: { top: 540, left: 120, width: 768, scale: 1 },
    chips: { top: 720, left: 150, width: 708, font: 44, gap: 18, border: 7 },
    chr: { bottom: 276, w: 396, h: 720, fw: 605, fh: 260, fbottom: 262 },
    xs: [[], [50], [30, 70], [20, 50, 80]], centre: [[], [24], [20, 80], [14, 30, 84]], fallenStand: [[], [26], [17, 37]], fallenX: 70,
    cap: 'top: 300px; left: 120px; width: 768px;', capFont: 66,
    wm: 'bottom: 72px; left: 0; width: 100%; text-align: center;', wmFont: 45,
    icon: { top: 900, left: 330, size: 420 }, play: { top: 700, left: 150, width: 708 },
    prop: (place) => ({ ...place }),
  },
  landscape: {
    W: 1920, H: 1080, box: '0 0 320 180', bg: backgroundWideSVG, raysOrigin: '160 110',
    title: { top: 60, left: 360, width: 1200, scale: 0.85 },
    chips: { top: 210, left: 610, width: 700, font: 36, gap: 12, border: 6 },
    chr: { bottom: 110, w: 310, h: 564, fw: 474, fh: 204, fbottom: 118 },
    xs: [[], [50], [36, 64], [26, 50, 74]], centre: [[], [32], [30, 70], [22, 36, 78]], fallenStand: [[], [32], [24, 40]], fallenX: 66,
    cap: 'bottom: 64px; left: 210px; width: 1500px;', capFont: 54,
    wm: 'top: 28px; right: 36px; text-align: right;', wmFont: 30,
    icon: { top: 360, left: 760, size: 400 }, play: { top: 230, left: 610, width: 700 },
    // Same size relative to the characters, standing on the same floor.
    prop: ({ left, top, width, height }, k = 0.6) => {
      const w = width * k;
      const h = height * k;
      const bottom = (1080 - 110) - ((1920 - 276) - (top + height)) * k;
      return { left: Math.round(960 + (left + width / 2 - 540) * 0.9 - w / 2), top: Math.round(bottom - h), width: Math.round(w), height: Math.round(h) };
    },
  },
};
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
// A beat longer than this is split at a sentence boundary into two shots
// (the second with its characters swapped and no title), so long episodes
// don't hold one picture for 12+ seconds.
const MAX_BEAT_SEC = 9;

function splitLongBeats(timed, sentenceStart, at) {
  const out = [];
  for (const b of timed) {
    if (b.end || b.teaser || b.duration <= MAX_BEAT_SEC || b.to <= b.from) {
      out.push(b);
      continue;
    }
    // The sentence boundary closest to the middle of the beat.
    let best = null;
    for (let k = b.from + 1; k <= b.to; k++) {
      const t = at(sentenceStart[k]);
      if (t - b.start > 2.5 && b.start + b.duration - t > 2.5 && (!best || Math.abs(t - (b.start + b.duration / 2)) < Math.abs(best.t - (b.start + b.duration / 2)))) best = { k, t };
    }
    if (!best) {
      out.push(b);
      continue;
    }
    const first = { ...b, to: best.k - 1, duration: best.t - b.start };
    const second = { ...b, from: best.k, title: '', chips: [], start: best.t, duration: b.start + b.duration - best.t,
      chars: b.chars.length > 1 ? [...b.chars].reverse() : b.chars };
    first.spoken = first.duration;
    second.spoken = second.duration;
    out.push(first, second);
  }
  return out;
}

function timeBeats({ beats, sentences, words, spokenEndSec, totalSec, endTitle = 'StoryByte' }) {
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
    // The card's title is the ending's own opening ("कल सुनिए", "शनिवार को
    // सुनिए"): Shorts are Tue/Sat, so the next one isn't always tomorrow.
    const tail = words.slice(textTotal).map((w) => String(w.text || '').replace(/[—–\-,।.!?🙏]/gu, '')).filter(Boolean);
    const upto = tail.findIndex((w) => w === 'सुनिए');
    const cardTitle = upto >= 0 && upto <= 3 ? tail.slice(0, upto + 1).join(' ') : 'आगे सुनिए';
    timed.push({ from: -1, to: -1, title: cardTitle, chips: [], bg: 'sunburst', chars: [], gold: [], teaser: true, start: kathaEnd });
  }
  timed.push({ end: true, start: spokenEndSec, bg: 'night', chars: [], chips: [], title: endTitle, gold: [] });
  for (let i = 0; i < timed.length; i++) {
    const next = i + 1 < timed.length ? timed[i + 1].start : totalSec;
    timed[i].duration = Math.max(0.4, next - timed[i].start);
    timed[i].spoken = timed[i].end ? 0 : timed[i].duration;
  }
  const split = splitLongBeats(timed, sentenceStart, at);
  timed.length = 0;
  timed.push(...split);
  // A tail shorter than a beat isn't worth an end card: give it to the last beat.
  const endCard = timed[timed.length - 1];
  if (endCard.duration < 1.2) {
    timed.pop();
    timed[timed.length - 1].duration += endCard.duration;
  }
  return timed.filter((b) => b.duration > 0.05);
}

// ---------- scenes ----------
const titleSize = (t) => (t.length <= 8 ? 128 : t.length <= 14 ? 104 : 84);

function sceneHTML(b, idx, { hookText, o = LAYOUTS.portrait, mark = 'STORYBYTE', endText }) {
  const { W, H } = o;
  const id = `b${String(idx + 1).padStart(2, '0')}`;
  const d = b.duration;
  const title = idx === 0 && hookText ? hookText : b.title;
  const tw = [];
  tw.push(`tl.fromTo("#${id}-stage",{opacity:0},{opacity:1,duration:${idx === 0 ? 0.01 : 0.3},ease:"power1.out"},0);`);
  // Long beats cut in halfway: a quick push toward the first character, so
  // the picture changes every few seconds like the reference reels.
  const punch = d > 6 && b.chars.length && !b.end;
  tw.push(idx === 0
    ? `tl.fromTo("#${id}-zoom",{scale:1.18},{scale:1.04,duration:${r2(Math.min(d, 1.2))},ease:"power2.out",transformOrigin:"50% 60%"},0);`
    : `tl.fromTo("#${id}-zoom",{scale:1},{scale:1.05,duration:${r2(punch ? d / 2 : d)},ease:"none",transformOrigin:"50% 70%"},0);`);
  if (b.bg === 'sunburst') tw.push(`tl.fromTo("#${id}-rays",{rotation:0},{rotation:25,svgOrigin:"${o.raysOrigin}",duration:${r2(d)},ease:"none"},0);`);
  if (title && idx === 0) {
    // The teaser's first frames: a flash, a punch-in on the climax scene, the
    // hook slamming in at once and pulsing, so the scroll stops on frame one.
    tw.push(`tl.fromTo("#${id}-flash",{opacity:0.45},{opacity:0,duration:0.25,ease:"power2.out"},0);`);
    tw.push(`tl.fromTo("#${id}-ttl",{scale:1.6,opacity:0},{scale:1,opacity:1,duration:0.22,ease:"power3.out"},0.02);`);
    tw.push(`tl.to("#${id}-ttl",{scale:1.08,duration:0.35,ease:"sine.inOut",yoyo:true,repeat:${Math.max(1, Math.floor(Math.max(1, d - 0.6) / 0.35)) - 1}},0.3);`);
  } else if (title) tw.push(`tl.fromTo("#${id}-ttl",{scale:0.3,opacity:0},{scale:1,opacity:1,duration:0.32,ease:"back.out(2)"},0.3);`);
  (b.chips || []).forEach((c, i) => tw.push(`tl.fromTo("#${id}-chip${i}",{y:40,opacity:0},{y:0,opacity:1,duration:0.3,ease:"power2.out"},${r2(0.6 + i * (Math.max(1, b.spoken) * 0.6 / b.chips.length))});`));
  if (b.end) {
    if (!endText) tw.push(`tl.fromTo("#${id}-icon",{scale:0.2,opacity:0},{scale:1,opacity:1,duration:0.4,ease:"back.out(2)"},0.2);`);
    tw.push(`tl.fromTo("#${id}-play",{y:40,opacity:0},{y:0,opacity:1,duration:0.3,ease:"power2.out"},0.5);`);
  }
  // A lying figure is wide: it takes the right side, the standing ones share the left.
  const fallenCount = b.chars.filter((c) => c.pose === 'fallen').length;
  let xs = o.xs[Math.min(3, b.chars.length)];
  // A centre prop in front (Shivling, kalash, fire, amrit): the characters stand to its sides.
  const centreProp = (b.props || []).some((k) => PROPS[k]?.layer === 'front' && Math.abs(PROPS[k].place.left + PROPS[k].place.width / 2 - 540) < 120 && PROPS[k].place.width < 400);
  if (centreProp && !fallenCount) xs = o.centre[Math.min(3, b.chars.length)];
  if (fallenCount === 1 && b.chars.length > 1) {
    const standing = o.fallenStand[Math.min(2, b.chars.length - 1)];
    let k = 0;
    xs = b.chars.map((c) => (c.pose === 'fallen' ? o.fallenX : standing[k++]));
  }
  if (punch) {
    const fx = Math.round(xs[0]);
    tw.push(`tl.to("#${id}-zoom",{scale:1.22,duration:0.45,ease:"power2.inOut",transformOrigin:"${fx}% 62%"},${r2(d / 2)});`);
  }
  const chars = b.chars.map((c, i) => {
    const cid = `${id}-c${i}`;
    const svg = characterSVG(c.key, c.pose, { mouth: `${cid}-mouth`, arm: `${cid}-arm` });
    // The teaser (first beat) shows its scene complete on frame one: no fade-in.
    if (idx === 0) tw.push(`tl.set("#${cid}-body",{opacity:1,y:0},0);`);
    else tw.push(`tl.fromTo("#${cid}-body",{opacity:0,y:30},{opacity:1,y:0,duration:0.45,ease:"power2.out"},${0.05 + i * 0.12});`);
    if (c.pose === 'talk' || c.pose === 'bless') {
      const talk = Math.max(0.5, b.spoken - 0.4);
      tw.push(`tl.fromTo("#${cid}-bob",{y:0,rotation:0},{y:-14,rotation:-1,duration:0.45,ease:"sine.inOut",repeat:${Math.max(1, Math.floor(talk / 0.45)) - 1},yoyo:true,transformOrigin:"50% 100%"},0.4);`);
      tw.push(`if(document.querySelector("#${cid}-mouth"))tl.fromTo("#${cid}-mouth",{scaleY:1},{scaleY:3,duration:0.18,ease:"steps(1)",repeat:${Math.max(1, Math.floor(talk / 0.18)) - 1},yoyo:true,transformOrigin:"50% 50%"},0.3);`);
      if (c.pose === 'talk') tw.push(`if(document.querySelector("#${cid}-arm"))tl.fromTo("#${cid}-arm",{rotation:0},{rotation:-25,transformOrigin:"0% 100%",duration:0.5,ease:"sine.inOut",repeat:${Math.max(1, Math.floor(talk / 0.5)) - 1},yoyo:true},0.4);`);
    }
    const x = xs[i] / 100 * W;
    return c.pose === 'fallen'
      ? `<div class="chr fallen" style="left:${Math.round(x - o.chr.fw / 2)}px"><div id="${cid}-body" class="cbody"><div id="${cid}-bob" class="bob">${svg}</div></div></div>`
      : `<div class="chr" style="left:${Math.round(x - o.chr.w / 2)}px"><div id="${cid}-body" class="cbody"><div id="${cid}-bob" class="bob">${svg}</div></div></div>`;
  }).join('\n');
  // Story props: back ones behind the characters, front ones in front.
  const propHTML = (layer) => (b.props || []).filter((k) => PROPS[k] && PROPS[k].layer === layer).map((k) => {
    const p = PROPS[k];
    const pid = `${id}-p-${k}`;
    if (idx === 0) tw.push(`tl.set("#${pid}",{opacity:1,y:0},0);`);
    else tw.push(`tl.fromTo("#${pid}",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power2.out"},0.15);`);
    const reps = (sec) => Math.max(1, Math.floor(Math.max(0.6, d - 0.6) / sec)) - 1;
    if (p.motion === 'float') tw.push(`tl.fromTo("#${pid}-in",{y:0},{y:-18,duration:0.9,ease:"sine.inOut",repeat:${reps(0.9)},yoyo:true},0.6);`);
    if (p.motion === 'glow') tw.push(`tl.fromTo("#${pid}-in",{scale:1},{scale:1.04,duration:0.6,ease:"sine.inOut",repeat:${reps(0.6)},yoyo:true,transformOrigin:"50% 100%"},0.6);`);
    if (p.motion === 'flicker') tw.push(`tl.fromTo("#${pid} .flame",{scaleY:1},{scaleY:1.18,duration:0.22,ease:"sine.inOut",repeat:${reps(0.22)},yoyo:true,transformOrigin:"50% 100%"},0.3);`);
    if (p.motion === 'pour') tw.push(`tl.fromTo("#${pid}-in",{scaleY:0},{scaleY:1,duration:1.2,ease:"power2.out",transformOrigin:"50% 0%"},0.1);`);
    if (p.motion === 'spin') tw.push(`tl.fromTo("#${pid}-in",{scale:0.2,rotation:-40},{scale:1,rotation:0,duration:0.8,ease:"back.out(1.6)",transformOrigin:"50% 50%"},0.2);tl.fromTo("#${pid} .swirl",{rotation:0},{rotation:60,duration:${r2(Math.max(1, d - 1))},ease:"none",transformOrigin:"50% 50%"},1);`);
    if (p.motion === 'pop') tw.push(`tl.fromTo("#${pid}-in",{scale:0.3},{scale:1,duration:0.35,ease:"back.out(2)",transformOrigin:"50% 100%"},0.2);`);
    const box = o.prop(p.place, p.wideScale);
    // Props that belong to a character: the bed of arrows under whoever lies
    // fallen, the endless saree beside the first character (Draupadi).
    const at = (pose) => b.chars.findIndex((c) => (pose === 'fallen' ? c.pose === 'fallen' : true));
    if (p.anchor === 'fallen' && at('fallen') >= 0) box.left = Math.round(xs[at('fallen')] / 100 * W - box.width / 2);
    if (p.anchor === 'beside-first' && b.chars.length) box.left = Math.round(xs[0] / 100 * W + o.chr.w * 0.25);
    const { left, top, width, height } = box;
    return `<div id="${pid}" class="prop" style="left:${left}px;top:${top}px;width:${width}px;height:${height}px;z-index:${layer === 'back' ? 2 : 4}"><div id="${pid}-in" class="prop-in">${p.svg}</div></div>`;
  }).join('\n');
  const backProps = propHTML('back');
  const frontProps = propHTML('front');
  // Light backdrops get the dark maroon title (gold vanishes on them).
  const light = LIGHT_BGS.has(b.bg);
  return `<template>
  <style>
    @font-face { font-family: "Mukta XB"; src: url('assets/fonts/Mukta-ExtraBold.ttf'); font-weight: 800; }
    #root { position: absolute; inset: 0; overflow: hidden; background: #140F3A; }
    #${id}-stage, #${id}-zoom { position: absolute; inset: 0; }
    #root .bg { position: absolute; inset: 0; width: 100%; height: 100%; }
    #${id}-ttl { position: absolute; top: ${o.title.top}px; left: ${o.title.left}px; width: ${o.title.width}px; text-align: center; font: 800 ${Math.round((title ? titleSize(title) : 100) * o.title.scale)}px/1.1 "Mukta XB", sans-serif;
      color: ${light ? '#7A1F1F' : '#F5C542'}; text-shadow: ${light ? '0 0 18px #fff8' : '0 0 22px #f5a623, 0 0 5px #3a1a00'}; z-index: 4; }
    #root .chips { position: absolute; top: ${o.chips.top}px; left: ${o.chips.left}px; width: ${o.chips.width}px; display: flex; flex-direction: column; gap: ${o.chips.gap}px; z-index: 4; }
    #root .chip { background: #3B4FA3; border: ${o.chips.border}px solid #F2C230; border-radius: 40px; font: 800 ${o.chips.font}px/1.3 "Mukta XB", sans-serif; color: #fff; text-align: center; padding: 6px 12px; }
    #root .chip:nth-child(2) { background: #A8366B; } #root .chip:nth-child(3) { background: #2F7A3A; }
    #root .chr { position: absolute; bottom: ${o.chr.bottom}px; width: ${o.chr.w}px; height: ${o.chr.h}px; z-index: 3; }
    #root .chr.fallen { width: ${o.chr.fw}px; height: ${o.chr.fh}px; bottom: ${o.chr.fbottom}px; }
    #root .cbody, #root .bob { position: absolute; inset: 0; }
    #root .chr svg { width: 100%; height: 100%; overflow: visible; }
    #root .prop { position: absolute; }
    #root .prop-in { position: absolute; inset: 0; }
    #root .prop svg { width: 100%; height: 100%; overflow: visible; }
    #root .chr.fallen svg { position: absolute; width: ${o.chr.fh}px; height: ${o.chr.fw}px; left: ${(o.chr.fw - o.chr.fh) / 2}px; top: ${-(o.chr.fw - o.chr.fh) / 2}px; transform: rotate(-90deg); }
    #root .scrim { position: absolute; left: 0; right: 0; bottom: 0; height: 300px; background: linear-gradient(transparent, rgba(20,10,30,.55)); z-index: 5; }
    #${id}-icon { position: absolute; top: ${o.icon.top}px; left: ${o.icon.left}px; width: ${o.icon.size}px; height: ${o.icon.size}px; border-radius: 96px; box-shadow: 0 0 120px #F5C54288; z-index: 4; }
    #${id}-play { position: absolute; top: ${o.play.top}px; left: ${o.play.left}px; width: ${o.play.width}px; background: #3B4FA3; border: 7px solid #F2C230; border-radius: 40px; font: 800 46px/1.3 "Mukta XB", sans-serif; color: #fff; text-align: center; padding: 8px; z-index: 4; }
    #root .wm { position: absolute; ${o.wm} font: 800 ${o.wmFont}px "Mukta XB", sans-serif; letter-spacing: 3px; color: #fff; text-shadow: 0 0 12px #000; z-index: 6; }
    #root .wm i { display: inline-block; width: 72px; height: 51px; border-radius: 12px; background: #D02828; vertical-align: -6px; margin-right: 20px; position: relative; }
    #root .wm i:after { content: ""; position: absolute; left: 27px; top: 12px; border-left: 24px solid #fff; border-top: 13px solid transparent; border-bottom: 13px solid transparent; }
  </style>
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}">
    <div id="${id}-stage" data-layout-allow-overflow>
      <div id="${id}-zoom" data-layout-allow-overflow>
        <svg class="bg" viewBox="${o.box}" preserveAspectRatio="xMidYMid slice" data-layout-ignore>${o.bg(b.bg, id)}</svg>
        ${backProps}
        ${chars}
        ${frontProps}
      </div>
      ${title ? `<div id="${id}-ttl">${esc(title)}</div>` : ''}
      ${b.chips?.length ? `<div class="chips">${b.chips.map((c, i) => `<div id="${id}-chip${i}" class="chip">${esc(c)}</div>`).join('')}</div>` : ''}
      ${o.W > o.H && light ? '<div class="scrim" data-layout-ignore></div>' : ''}
      ${b.end && endText ? `<div id="${id}-play">${esc(endText)}</div>` : ''}
      ${b.end && !endText ? `<div id="${id}-play">▶ Google Play से StoryByte ऐप</div><img id="${id}-icon" src="assets/app-icon.png" alt="StoryByte">` : ''}
    </div>
    ${mark ? `<div class="wm" data-layout-allow-caption-zone><i></i>${esc(mark)}</div>` : ''}
    ${idx === 0 ? `<div id="${id}-flash" style="position:absolute;inset:0;background:#fff;opacity:0;z-index:9;pointer-events:none" data-layout-ignore></div>` : ''}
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
function captionsHTML({ words, beats, goldSet, untilSec, o = LAYOUTS.portrait }) {
  const { W, H } = o;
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
    #root .grp { position: absolute; ${o.cap} text-align: center; overflow: visible;
      font: 800 ${o.capFont}px/1.45 "Mukta XB", sans-serif; color: #fff;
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

function writeProject(dir, { timed, words, totalSec, audioFile, hookText, goldSet, orientation = 'portrait', mark = 'STORYBYTE', endText }) {
  const o = LAYOUTS[orientation];
  const { W, H } = o;
  fs.mkdirSync(path.join(dir, 'compositions'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'assets', 'fonts'), { recursive: true });
  fs.copyFileSync(FONT_FILE, path.join(dir, 'assets', 'fonts', 'Mukta-ExtraBold.ttf'));
  if (fs.existsSync(APP_ICON)) fs.copyFileSync(APP_ICON, path.join(dir, 'assets', 'app-icon.png'));
  fs.copyFileSync(audioFile, path.join(dir, 'assets', `audio${path.extname(audioFile)}`));
  let hosts = '';
  timed.forEach((b, i) => {
    const id = `b${String(i + 1).padStart(2, '0')}`;
    fs.writeFileSync(path.join(dir, 'compositions', `${id}.html`), sceneHTML(b, i, { hookText, o, mark, endText }));
    hosts += `<div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${r2(b.start)}" data-duration="${r2(b.duration)}" data-track-index="0" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>\n`;
  });
  const lastSpoken = timed.filter((b) => !b.end).pop();
  const untilSec = lastSpoken ? lastSpoken.start + lastSpoken.duration : totalSec;
  fs.writeFileSync(path.join(dir, 'compositions', 'captions.html'), captionsHTML({ words, beats: timed, goldSet, untilSec, o }));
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
 * the storyboard model call (null = text-only plan). `endText`: the end
 * card's line in place of StoryByte's app card (another channel's Short, e.g.
 * "▶ Full story: Episode 12"), under `endTitle` (default "StoryByte"). Returns outPath or null.
 */
async function renderExplainer({ text, title, context, deityKey, cast, language = 'hi', mark = 'STORYBYTE', endText, endTitle = 'StoryByte', hookText, cues, audioPath, totalSec, spokenEndSec, outPath, ask, goldWords = [], keepDir, orientation = 'portrait', timeoutMin = 45 }) {
  if (!cues?.length || !fs.existsSync(audioPath) || !fs.existsSync(FONT_FILE)) return null;
  const dir = keepDir || fs.mkdtempSync(path.join(os.tmpdir(), 'sb-explainer-'));
  try {
    const { sentences, beats, source } = await planBeats(text, { ask, title, context, deityKey, cast, language });
    const words = toWordCues(cues);
    const timed = timeBeats({ beats, sentences, words, spokenEndSec: spokenEndSec || words[words.length - 1].end, totalSec, endTitle });
    console.log(`  🎬 Explainer (${orientation}): ${timed.length} beats (${source} plan), ${totalSec.toFixed(1)}s`);
    writeProject(dir, { timed, words, totalSec, audioFile: audioPath, hookText, goldSet: emphasisWords(title, hookText, ...goldWords), orientation, mark, endText });
    execFileSync('npx', ['--yes', HYPERFRAMES, 'render', '-q', 'delivery', '-o', outPath, '--quiet'], {
      cwd: dir, stdio: ['ignore', 'inherit', 'inherit'], timeout: timeoutMin * 60 * 1000, env: { ...process.env, CI: process.env.CI || '1' },
    });
    if (!fs.existsSync(outPath)) throw new Error('render produced no file');
    return outPath;
  } catch (e) {
    console.warn(`  ⚠️  Explainer video failed, making the picture video instead: ${e.message}`);
    return null;
  } finally {
    if (!keepDir) fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** The daily 9:16 Short (see renderExplainer). */
const renderExplainerShort = (opts) => renderExplainer({ ...opts, orientation: 'portrait' });

/** A 16:9 long video (~15 min, Ramayan / weekly katha): no hook title, no
 *  music tail; a longer render. */
const renderExplainerEpisode = (opts) => renderExplainer({ timeoutMin: 120, ...opts, orientation: 'landscape' });

/** Explainer long videos unless LONG_STYLE says "pictures". */
const longExplainerEnabled = () => String(process.env.LONG_STYLE || 'explainer').trim().toLowerCase() !== 'pictures';

module.exports = { renderExplainerShort, renderExplainerEpisode, explainerEnabled, longExplainerEnabled, timeBeats, writeProject, LAYOUTS };
