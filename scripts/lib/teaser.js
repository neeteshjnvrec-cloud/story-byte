/**
 * "Tomorrow's katha" teaser for the daily devotional Short: one line,
 * spoken in the same voice after the katha ends, captioned like the rest,
 * and repeated in the first comment and the description. The weekday
 * calendar knows tomorrow's story in advance, and giving viewers a reason
 * to come back tomorrow is what turns a one-off view into a habit.
 *
 * Only the social video gets the spoken line. The app's own mp3 stays the
 * katha alone, since "tomorrow" means nothing to someone listening next month.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { parseSrt } = require('./subtitles');

const GAP_SEC = 0.6;

// Said (and captioned) after the teaser, so Shorts viewers, who almost never
// open the description, hear where the full kathas live. Written the way
// it's searched on Play, so the caption shows the exact word to type.
const APP_CTA = 'ऐसी सारी कथाएँ ऑडियो में, मुफ़्त — Play Store पर खोजें StoryByte';

/**
 * What to say after the katha, longest first: the teaser plus the app line,
 * then the teaser alone. The caller keeps the first that still fits a Short.
 */
function endingCandidates(teaser) {
  const withApp = teaser ? `${teaser.replace(/[\s।.!?]+$/u, '')}। ${APP_CTA}` : APP_CTA;
  return [...new Set([withApp, teaser].filter(Boolean))];
}

/**
 * The teaser line when the writer didn't supply one. `when`: when the next
 * Short comes ('कल', 'शनिवार को'; lib/posting-plan.js nextShortDay); only
 * tomorrow's katha is known, so a later day names no deity.
 */
function fallbackTeaser(next, when = 'कल') {
  if (when !== 'कल') return `${when} सुनिए — एक और अनसुनी कथा 🙏`;
  const who = next?.deity?.hindi || next?.occasion?.name;
  return who ? `कल सुनिए — ${who} की एक और अद्भुत कथा 🙏` : null;
}

const exactDuration = (file) => {
  try {
    return parseFloat(execFileSync('ffprobe', ['-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString()) || 0;
  } catch {
    return 0;
  }
};

/**
 * Narrates `teaser` with `narrate(text, out, subsOut)` (the same engine and
 * voice as the katha) and appends it to `audio` after a short pause.
 * Returns { audioPath, cues } for the combined narration (cues = the katha's
 * plus the teaser's, shifted), or null if anything fails. The caller then
 * just uses the katha alone.
 */
async function appendSpokenTeaser({ audio, cues, teaser, narrate, workDir }) {
  if (!teaser) return null;
  try {
    const spoken = teaser.replace(/[\p{Extended_Pictographic}️]/gu, '').replace(/\s+([।,!?])/g, '$1').trim();
    const teaserAudio = path.join(workDir, 'teaser.mp3');
    const teaserSubs = path.join(workDir, 'teaser.srt');
    const result = await narrate(spoken, teaserAudio, teaserSubs);
    if (!result || !fs.existsSync(teaserAudio)) return null;
    const mainDur = exactDuration(audio);
    if (!mainDur) return null;
    const out = path.join(workDir, 'narration-with-teaser.mp3');
    const norm = 'aresample=24000,aformat=sample_fmts=fltp:channel_layouts=mono';
    execFileSync('ffmpeg', ['-y', '-i', audio, '-i', teaserAudio, '-filter_complex',
      `[0:a]${norm},apad=pad_dur=${GAP_SEC}[a];[1:a]${norm}[b];[a][b]concat=n=2:v=0:a=1[out]`,
      '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '128k', out], { stdio: 'pipe' });
    const offset = mainDur + GAP_SEC;
    const teaserCues = result.subtitlesPath && fs.existsSync(teaserSubs) ? parseSrt(fs.readFileSync(teaserSubs, 'utf8')) : [];
    const shifted = teaserCues.length
      ? teaserCues.map((c) => ({ ...c, start: c.start + offset, end: c.end + offset }))
      : [{ start: offset, end: exactDuration(out), text: spoken }];
    return { audioPath: out, cues: [...(cues || []), ...shifted] };
  } catch (e) {
    console.warn(`  ⚠️  Spoken teaser skipped: ${e.message.split('\n')[0]}`);
    return null;
  }
}

module.exports = { appendSpokenTeaser, fallbackTeaser, endingCandidates, APP_CTA, GAP_SEC };
