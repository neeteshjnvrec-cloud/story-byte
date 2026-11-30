/**
 * The quality gate every video passes before it's uploaded anywhere (daily
 * Shorts, long episodes, the Life of Jesus, hand-made reels). It decodes the
 * whole file once and checks what a viewer would notice:
 *
 *   picture   — a video stream, the right shape (9:16 Short / 16:9 episode),
 *               no black stretch, no frozen picture
 *   sound     — an audio stream, actually audible, no long gap in the
 *               narration, picture and sound the same length
 *   length    — a Short between 15s and 3 min, an episode at least 5 min
 *   text      — title and description present, no "undefined"/"null"/
 *               template leftovers, Hindi posts written in Hindi, within
 *               YouTube's limits
 *
 * What a re-encode of the sound can fix (level, length) is fixed first
 * (improveVideo). What it can't means the video is made again: the daily
 * run renders the Short again, then as pictures, then writes a new story
 * (build-stories.js); an episode run makes the episode again once
 * (epic-episode.js, weekly-katha.js). Only then is a post blocked.
 *
 * A "problem" blocks the upload; a "warning" is only reported. Both go to the
 * run's summary page (GITHUB_STEP_SUMMARY) and as an annotation on the run.
 * QUALITY_GATE (repo variable): 'warn' reports without blocking, 'off' skips.
 * Never throws: a check that can't run is a warning, not a crash.
 */
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');

const MODE = String(process.env.QUALITY_GATE || 'block').trim().toLowerCase();

// Thresholds. Explainer videos always move (characters, karaoke captions), so
// a long freeze means a broken render, not a still shot.
const LIMITS = {
  short: { minSec: 15, maxSec: 180, shape: 'portrait' },
  long: { minSec: 300, maxSec: 3 * 3600, shape: 'landscape' },
  reel: { minSec: 10, maxSec: 180, shape: 'portrait' },
};
const SILENT_DB = -40; // mean volume below this: no narration
const GAP_WARN = 4; // seconds of silence inside the narration
const GAP_BLOCK = 10;
const BLACK_BLOCK = 2; // seconds of black picture (away from the very start/end)
const FREEZE_WARN = 10;
const FREEZE_BLOCK = 20;
const AV_DRIFT = 3; // seconds picture and sound may differ

function probe(file) {
  const out = execFileSync('ffprobe', ['-v', 'quiet', '-print_format', 'json', '-show_streams', '-show_format', file]).toString();
  return JSON.parse(out);
}

/** One decode pass, downscaled for speed, with black/freeze/silence detectors. */
function scan(file) {
  const res = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file,
    '-vf', 'scale=320:-2,blackdetect=d=1:pix_th=0.08,freezedetect=n=0.002:d=6',
    '-af', `volumedetect,silencedetect=n=-45dB:d=${GAP_WARN}`,
    '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 30 * 60 * 1000 });
  return String(res.stderr || '');
}

const nums = (log, re) => [...log.matchAll(new RegExp(re.source, 'g'))].map((m) => parseFloat(m[1]));

/**
 * Checks a video file. kind: 'short' | 'long' | 'reel'.
 * Returns { ok, problems: [], warnings: [], stats: {} }.
 */
function checkVideo(file, { kind = 'short' } = {}) {
  const problems = [];
  const warnings = [];
  const stats = {};
  const lim = LIMITS[kind] || LIMITS.short;
  if (!file || !fs.existsSync(file)) return { ok: false, problems: ['the video file is missing'], warnings, stats };
  if (fs.statSync(file).size < 100 * 1024) problems.push('the video file is under 100 KB');

  let info;
  try {
    info = probe(file);
  } catch (e) {
    return { ok: false, problems: [`the video can't be read (${e.message.split('\n')[0]})`], warnings, stats };
  }
  const v = (info.streams || []).find((s) => s.codec_type === 'video');
  const a = (info.streams || []).find((s) => s.codec_type === 'audio');
  const dur = parseFloat(info.format?.duration) || 0;
  stats.durationSec = Math.round(dur);
  if (!v) problems.push('no picture (video stream missing)');
  if (!a) problems.push('no sound (audio stream missing)');
  if (v) {
    stats.size = `${v.width}x${v.height}`;
    const portrait = v.height > v.width;
    if (lim.shape === 'portrait' && !portrait) problems.push(`a Short must be vertical, this is ${stats.size}`);
    if (lim.shape === 'landscape' && portrait) problems.push(`an episode must be horizontal, this is ${stats.size}`);
    if (Math.min(v.width, v.height) < 720) warnings.push(`low resolution (${stats.size})`);
  }
  if (dur < lim.minSec) problems.push(`too short: ${Math.round(dur)}s (at least ${lim.minSec}s)`);
  if (dur > lim.maxSec) {
    if (kind === 'long') problems.push(`too long: ${Math.round(dur / 60)} min`);
    else warnings.push(`${Math.round(dur)}s: over 3 minutes, YouTube files it as a video, not a Short`);
  }
  if (v && a) {
    const vd = parseFloat(v.duration) || dur;
    const ad = parseFloat(a.duration) || dur;
    if (Math.abs(vd - ad) > AV_DRIFT) problems.push(`picture (${Math.round(vd)}s) and sound (${Math.round(ad)}s) don't match`);
  }
  if (!v || !a || dur <= 0) return { ok: problems.length === 0, problems, warnings, stats };

  const log = scan(file);
  const mean = nums(log, /mean_volume:\s*(-?[\d.]+) dB/)[0];
  const max = nums(log, /max_volume:\s*(-?[\d.]+) dB/)[0];
  stats.meanVolumeDb = mean;
  if (!Number.isFinite(mean)) warnings.push("couldn't measure the sound level");
  else if (mean < SILENT_DB) problems.push(`the sound is nearly silent (average ${mean} dB)`);
  if (Number.isFinite(max) && max >= 0) warnings.push('the sound clips (peaks at 0 dB)');

  // Silence: gaps inside the narration (a trailing fade-out is fine).
  const silStart = nums(log, /silence_start:\s*(-?[\d.]+)/);
  const silDur = nums(log, /silence_duration:\s*([\d.]+)/);
  silStart.forEach((s, i) => {
    const d = silDur[i] ?? dur - s;
    if (s + d >= dur - 1.5) return; // the ending
    const at = `${Math.round(s)}s`;
    if (d >= GAP_BLOCK) problems.push(`${Math.round(d)}s of silence at ${at}`);
    else warnings.push(`${Math.round(d)}s pause at ${at}`);
  });

  // Black picture away from the first/last second.
  const bStart = nums(log, /black_start:([\d.]+)/);
  const bDur = nums(log, /black_duration:([\d.]+)/);
  const blackTotal = bDur.reduce((t, d) => t + d, 0);
  if (blackTotal > dur / 2) problems.push(`the picture is black for ${Math.round(blackTotal)}s of ${Math.round(dur)}s`);
  else bStart.forEach((s, i) => {
    const d = bDur[i] || 0;
    if (s < 1 || s + d > dur - 1) return;
    if (d >= BLACK_BLOCK) problems.push(`${d.toFixed(1)}s of black screen at ${Math.round(s)}s`);
  });

  // Frozen picture.
  const fStart = nums(log, /freeze_start:\s*([\d.]+)/);
  const fDur = nums(log, /freeze_duration:\s*([\d.]+)/);
  fStart.forEach((s, i) => {
    const d = fDur[i] ?? dur - s;
    if (d >= FREEZE_BLOCK) problems.push(`the picture is frozen for ${Math.round(d)}s at ${Math.round(s)}s`);
    else if (d >= FREEZE_WARN) warnings.push(`the picture holds still for ${Math.round(d)}s at ${Math.round(s)}s`);
  });

  return { ok: problems.length === 0, problems, warnings: warnings.slice(0, 8), stats };
}

/**
 * Fixes what can be fixed without a new render: the sound level (too quiet,
 * clipping) by loudness normalising, and picture and sound of different
 * lengths by trimming to the shorter. The picture is copied, never re-encoded.
 * Returns true when it changed the file.
 */
function improveVideo(file, result) {
  const all = [...result.problems, ...result.warnings].join(' | ');
  const loudness = /nearly silent|clips/.test(all) && !(result.stats.meanVolumeDb < -70); // -70: no voice at all, nothing to raise
  const mismatch = /don't match/.test(all);
  if (!loudness && !mismatch) return false;
  const tmp = file.replace(/\.mp4$/, '') + '.fixing.mp4';
  try {
    let trim = [];
    if (mismatch) {
      const info = probe(file);
      const lens = info.streams.filter((x) => /video|audio/.test(x.codec_type)).map((x) => parseFloat(x.duration)).filter((x) => x > 0);
      if (lens.length === 2) trim = ['-t', String(Math.min(...lens))];
    }
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', file, ...trim, '-map', '0:v:0', '-map', '0:a:0', '-c:v', 'copy',
      ...(loudness ? ['-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '44100'] : []), '-c:a', 'aac', '-b:a', '160k',
      '-movflags', '+faststart', tmp], { stdio: 'pipe' });
    fs.renameSync(tmp, file);
    console.log(`   🔧 repaired: ${[loudness && 'sound level', mismatch && 'picture/sound length'].filter(Boolean).join(', ')}`);
    return true;
  } catch (e) {
    fs.rmSync(tmp, { force: true });
    console.warn(`   ⚠️  repair failed: ${e.message.split('\n')[0]}`);
    return false;
  }
}

/** Checks `file`, repairs what it can and checks again. Quiet (no report):
 *  for deciding whether to make the video again. */
function checkAndImprove(file, { kind = 'short' } = {}) {
  if (MODE === 'off') return { ok: true, problems: [], warnings: [], stats: {} };
  try {
    let r = checkVideo(file, { kind });
    if (!r.ok && improveVideo(file, r)) r = checkVideo(file, { kind });
    return r;
  } catch (e) {
    return { ok: true, problems: [], warnings: [`the video check couldn't run (${e.message})`], stats: {} };
  }
}

const LEFTOVER = /\bundefined\b|\bnull\b|\bNaN\b|\[object |\{\{|\}\}|\$\{|TODO|lorem ipsum/i;
const DEVANAGARI = /[ऀ-ॿ]/;

/** Checks the words that go out with a video. */
function checkText({ title, description, language = 'hi' } = {}) {
  const problems = [];
  const warnings = [];
  const t = String(title || '').trim();
  const d = String(description || '').trim();
  if (!t) problems.push('no title');
  if (t.length > 100) warnings.push(`title is ${t.length} characters (YouTube keeps 100)`);
  if (!d) warnings.push('no description');
  for (const [name, s] of [['title', t], ['description', d]]) {
    const m = s.match(LEFTOVER);
    if (m) problems.push(`the ${name} contains "${m[0]}" (a template leftover)`);
  }
  if (language === 'hi' && t && !DEVANAGARI.test(t)) warnings.push('a Hindi video with a title not in Hindi');
  if (language === 'en' && DEVANAGARI.test(t)) problems.push('an English video with a Hindi title');
  if (/(.{6,})\1\1/.test(t)) problems.push('the title repeats itself');
  return { problems, warnings };
}

/**
 * Checks a video and its words, reports both, and says whether to upload.
 * label names it in the report ("Short 2026-12-01", "Mahabharat episode 3").
 */
function qualityGate(label, file, { kind = 'short', title, description, language } = {}) {
  if (MODE === 'off') return true;
  console.log(`🔎 Quality check: ${label}`);
  const video = checkAndImprove(file, { kind });
  const text = checkText({ title, description, language });
  const problems = [...video.problems, ...text.problems];
  const warnings = [...video.warnings, ...text.warnings];
  const s = video.stats;
  console.log(`   ${s.durationSec ?? '?'}s, ${s.size || '?'}, sound ${s.meanVolumeDb ?? '?'} dB`);
  problems.forEach((p) => console.log(`   ❌ ${p}`));
  warnings.forEach((w) => console.log(`   ⚠️  ${w}`));
  const pass = problems.length === 0;
  const blocked = !pass && MODE !== 'warn';
  console.log(pass ? '   ✅ passed' : blocked ? '   ⛔ not uploading this video' : '   ⚠️  failed, uploading anyway (QUALITY_GATE=warn)');

  if (process.env.GITHUB_ACTIONS) {
    const esc = (x) => String(x).replace(/%/g, '%25').replace(/\r?\n/g, '%0A');
    if (!pass) console.log(`::error title=Quality check failed: ${esc(label)}::${esc(problems.join('; '))}`);
    else if (warnings.length) console.log(`::warning title=Quality check: ${esc(label)}::${esc(warnings.join('; '))}`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    try {
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, [
        `### ${pass ? '✅' : blocked ? '⛔' : '⚠️'} Quality check: ${label}`,
        `${s.durationSec ?? '?'}s · ${s.size || '?'} · sound ${s.meanVolumeDb ?? '?'} dB${title ? ` · “${String(title).slice(0, 80)}”` : ''}`,
        ...problems.map((p) => `- ❌ ${p}`), ...warnings.map((w) => `- ⚠️ ${w}`),
        blocked ? '\n**Not uploaded.** Fix and re-run, or set the repo variable QUALITY_GATE=warn to post anyway.' : '', '',
      ].join('\n'));
    } catch {
      /* the summary is a convenience */
    }
  }
  return pass || MODE === 'warn';
}

// build-landscape-episode.js exits with this when the episode failed the check.
const QUALITY_EXIT = 3;

/**
 * Runs build-landscape-episode.js (`opts` for execFileSync); when the episode
 * fails the quality check, makes it once more from scratch (new script, voice
 * and video). Throws like execFileSync when that fails too.
 */
function buildEpisodeRemakingOnce(opts) {
  const script = require('path').join(__dirname, '..', 'build-landscape-episode.js');
  try {
    execFileSync('node', [script], opts);
  } catch (e) {
    if (e.status !== QUALITY_EXIT) throw e;
    console.log('\n🔁 The episode failed the quality check — making it again from scratch\n');
    execFileSync('node', [script], { ...opts, env: { ...(opts.env || process.env), QUALITY_REMAKE: '1' } });
  }
}

module.exports = { QUALITY_EXIT, buildEpisodeRemakingOnce, qualityGate, checkVideo, checkText, checkAndImprove, improveVideo };
