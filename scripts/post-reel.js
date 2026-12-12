/**
 * Posts a finished, hand-made reel (made in video-studio/, rendered to an
 * MP4) through the pipeline's own posting code: YouTube (as a Short), an
 * Instagram Reel, a Facebook Page video and the Telegram channel, each with
 * the first-comment question, exactly like the daily Short.
 *
 * Check it first, locally:
 *   node scripts/post-reel.js stage <video.mp4> <post.json>
 * which validates post.json, copies both into public/instagram/<IST
 * date>_reel_<slug>/ (gitignored, as for the daily videos) and prints the
 * `gh release create` command that uploads them. public/instagram/ isn't in
 * git, and a video committed elsewhere would stay in the history forever, so
 * the Post Reel workflow (.github/workflows/post-reel.yml) downloads the
 * release assets into that folder on main and runs
 *   node post-reel.js post <folder>
 * which deploys Firebase Hosting (Instagram and Facebook fetch the video by
 * URL) and posts.
 *
 * post.json: { "title", "description", "hashtags": ["#..."], "tags": ["..."],
 *              "comment", "slug" }
 *
 *   node post-reel.js due <folder>
 * posts what a scheduled video left for its time (lib/due-posts.js): for a
 * Short the Instagram Reel, Telegram and the first comments; for an episode
 * its Telegram post. Run by .github/workflows/scheduled-posts.yml after it
 * has deployed Hosting with the folder in it.
 *
 * Every reel passes the quality check (lib/quality-check.js) before posting.
 * Each platform is skipped when its secrets aren't set, as in the daily run.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUB = path.join(ROOT, 'public');
const PROJECT = process.env.FIREBASE_PROJECT_ID || 'storybyte-76716';
const SITE = process.env.HOSTING_SITE || `https://${PROJECT}.web.app`;

function istDate() {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

function durationSec(file) {
  try {
    return parseFloat(execFileSync('ffprobe', ['-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString()) || 0;
  } catch {
    return 0;
  }
}

function stage(videoPath, postPath) {
  if (!videoPath || !postPath) throw new Error('Usage: node scripts/post-reel.js stage <video.mp4> <post.json>');
  const post = JSON.parse(fs.readFileSync(postPath, 'utf8'));
  for (const k of ['title', 'description']) if (!post[k]) throw new Error(`post.json needs "${k}"`);
  const slug = String(post.slug || path.basename(videoPath, '.mp4')).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
  const folder = `${istDate()}_reel_${slug}`;
  const dir = path.join(PUB, 'instagram', folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(videoPath, path.join(dir, 'story.mp4'));
  fs.writeFileSync(path.join(dir, 'post.json'), `${JSON.stringify(post, null, 2)}\n`);
  const sec = durationSec(path.join(dir, 'story.mp4'));
  console.log(`Staged public/instagram/${folder}/ (${sec.toFixed(1)}s${sec > 180 ? ', over 3 min: YouTube files it as a video, not a Short' : ''})`);
  console.log('Next, upload it and post:');
  console.log(`  gh release create reel-${slug} --prerelease --title "Reel: ${slug}" --notes "Hand-made reel" "${path.join(dir, 'story.mp4')}" "${path.join(dir, 'post.json')}"`);
  console.log(`  gh workflow run post-reel.yml -f tag=reel-${slug}`);
}

async function post(folder) {
  if (!folder || /[/\\]|\.\./.test(folder)) throw new Error('Usage: node post-reel.js post <folder under public/instagram>');
  const dir = path.join(PUB, 'instagram', folder);
  const videoPath = path.join(dir, 'story.mp4');
  if (!fs.existsSync(videoPath)) throw new Error(`No video at public/instagram/${folder}/story.mp4`);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'post.json'), 'utf8'));
  const sec = durationSec(videoPath);
  const { qualityGate } = require('./lib/quality-check');
  if (!qualityGate(`Reel ${folder}`, videoPath, { kind: 'reel', title: meta.title, description: meta.description, language: meta.language || 'hi' })) {
    throw new Error('The reel failed the quality check — nothing was posted (see above)');
  }

  // Instagram and Facebook fetch the video from a public URL, so it has to be live first.
  const { FIREBASE_TOOLS } = require('./lib/firebase-cli');
  const sa = path.join(os.tmpdir(), 'sb-reel-sa.json');
  if (process.env.FIREBASE_SERVICE_ACCOUNT) fs.writeFileSync(sa, process.env.FIREBASE_SERVICE_ACCOUNT);
  else if (fs.existsSync(path.join(ROOT, 'functions/firebase-service-account.json'))) fs.copyFileSync(path.join(ROOT, 'functions/firebase-service-account.json'), sa);
  else throw new Error('No Firebase credentials');
  console.log('🚀 Deploying Firebase Hosting…');
  execFileSync('npx', ['--yes', FIREBASE_TOOLS, 'deploy', '--only', 'hosting', '--project', PROJECT, '--non-interactive'],
    { cwd: ROOT, stdio: 'inherit', env: { ...process.env, GOOGLE_APPLICATION_CREDENTIALS: sa } });
  const videoUrl = `${SITE}/instagram/${folder}/story.mp4`;

  const { postStoryReel, commentOnInstagram } = require('./lib/instagram');
  const { postStoryVideo, commentOnFacebook } = require('./lib/facebook');
  const { postStoryToYouTube, commentOnYouTube } = require('./lib/youtube');
  const { postStoryToTelegram } = require('./lib/telegram');

  const isShort = sec > 0 && sec <= 180;
  const story = {
    title: meta.title, text: meta.description, description: meta.description, genre: 'devotional',
    pageUrl: meta.pageUrl || null, hashtags: meta.hashtags || null, isShort,
    tagWords: meta.tags || ['bhakti', 'hindi story', 'katha'],
  };

  // The thumbnail: the reel's opening frame.
  const thumb = path.join(os.tmpdir(), `sb-reel-thumb-${Date.now()}.jpg`);
  try {
    execFileSync('ffmpeg', ['-y', '-ss', '0.5', '-i', videoPath, '-frames:v', '1', '-q:v', '2', thumb], { stdio: 'pipe' });
  } catch {
    /* YouTube picks its own */
  }

  const ig = await postStoryReel(story, videoUrl);
  const fb = await postStoryVideo(story, videoUrl);
  const yt = await postStoryToYouTube(story, videoPath, { thumbnailPath: fs.existsSync(thumb) ? thumb : null });
  await postStoryToTelegram(story, { videoPath, coverPath: fs.existsSync(thumb) ? thumb : null });
  if (meta.comment) {
    if (yt.posted) await commentOnYouTube(yt.videoId, meta.comment);
    if (fb.posted && fb.videoId) await commentOnFacebook(fb.videoId, meta.comment);
    if (ig.posted && ig.mediaId) await commentOnInstagram(ig.mediaId, meta.comment);
  }
  console.log(`Done: YouTube ${yt.posted ? yt.videoId : 'no'}, Instagram ${ig.posted ? 'yes' : 'no'}, Facebook ${fb.posted ? 'yes' : 'no'}`);
}

/** Saves the Short's YouTube id on its story, so the app plays it — once it's public. */
async function saveYoutubeId(storyId, youtubeId) {
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!sa || !storyId || !youtubeId) return;
  try {
    const admin = require('firebase-admin');
    if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(JSON.parse(sa)) });
    await admin.firestore().collection('stories').doc(storyId).update({ youtubeId, youtubeKind: 'short' });
    console.log(`  ✓ YouTube id saved on ${storyId}`);
  } catch (e) {
    console.warn(`  ⚠️  Short id not saved on ${storyId}: ${e.message}`);
  }
}

// `due` exit codes: 4 = its time hasn't come (scheduled-posts.yml keeps it);
// 5 = too late to post (the workflow removes it).
const NOT_YET = 4;
const TOO_LATE = 5;
// GitHub starts scheduled runs late, or skips them (the first week of
// December no 18:37 run posted a Short), so a post is still sent this
// long after its time. Past it, the next day's post would follow too close:
// two Reels the same day.
const MAX_LATE_H = { short: 8, episode: 8, notify: 6 };
// A run that starts early waits this long for the time.
const MAX_EARLY_MIN = 90;

async function due(folder) {
  if (!folder || /[/\\]|\.\./.test(folder)) throw new Error('Usage: node post-reel.js due <folder under public/instagram>');
  const dir = path.join(PUB, 'instagram', folder);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'post.json'), 'utf8'));
  const file = (name) => (fs.existsSync(path.join(dir, name)) ? path.join(dir, name) : null);

  // A run before the time waits for it (up to MAX_EARLY_MIN), so nothing
  // points at a video that's still private.
  const wait = Date.parse(meta.publishAt || '') - Date.now();
  if (-wait > (MAX_LATE_H[meta.kind] || 8) * 3600e3) {
    console.log(`${folder} was due at ${meta.publishAt}: over ${MAX_LATE_H[meta.kind] || 8}h ago, too late to post`);
    process.exit(TOO_LATE);
  }
  if (-wait > 10 * 60e3) console.log(`⚠️  ${folder} is ${Math.round(-wait / 60e3)} min late (GitHub started this run late) — posting now`);
  if (wait > MAX_EARLY_MIN * 60e3) {
    // Another post's run (the 7 AM notification on a Short day): this one waits for its own.
    console.log(`${folder} is due at ${meta.publishAt}, not yet`);
    process.exit(NOT_YET);
  }
  if (wait > 0) {
    console.log(`⏳ Waiting ${Math.ceil(wait / 60e3)} min for ${meta.publishAt}`);
    await new Promise((r) => setTimeout(r, wait + 30e3));
  }

  if (meta.kind === 'notify') {
    const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!sa) throw new Error('No FIREBASE_SERVICE_ACCOUNT for the notification');
    const admin = require('firebase-admin');
    if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(JSON.parse(sa)) });
    await require('./lib/notify').notifyAndPushAll(admin.firestore(), meta.inApp, meta.push);
    console.log(`🔔 Notified: ${meta.push?.body || ''}`);
    return;
  }

  if (meta.kind === 'episode') {
    const { postEpisodeToTelegram } = require('./lib/telegram');
    await postEpisodeToTelegram({ ...meta.telegram, thumbnailPath: file('thumbnail.jpg') });
    return;
  }

  const { postStoryReel, commentOnInstagram } = require('./lib/instagram');
  const { commentOnFacebook } = require('./lib/facebook');
  const { commentOnYouTube } = require('./lib/youtube');
  const { postStoryToTelegram } = require('./lib/telegram');
  const story = meta.story;
  // Instagram gets the same ~80s Reel as Facebook (build-stories.js
  // makeFacebookReel): Reels that short are processed reliably and suit the
  // feed; the full 2-2.5-minute Short only when there's no short one, or
  // Instagram refuses it.
  let ig = { posted: false };
  if (file('reel-short.mp4')) ig = await postStoryReel(story, `${SITE}/instagram/${folder}/reel-short.mp4`);
  if (!ig.posted && file('story.mp4')) {
    if (file('reel-short.mp4')) console.log('🔁 The ~80s Reel failed — posting the full Short');
    ig = await postStoryReel(story, `${SITE}/instagram/${folder}/story.mp4`);
  }
  await postStoryToTelegram(story, { videoPath: file('full.mp4') || file('story.mp4'), coverPath: file('cover.jpg') });
  await saveYoutubeId(meta.storyId, meta.youtubeId);
  if (meta.comment) {
    if (meta.youtubeId) await commentOnYouTube(meta.youtubeId, meta.comment);
    if (meta.facebookVideoId) await commentOnFacebook(meta.facebookVideoId, meta.comment);
    // The Reel's caption already asks the question (lib/instagram.js shortCaption).
    if (ig.posted && ig.mediaId && !story.commentQuestion) await commentOnInstagram(ig.mediaId, meta.comment);
  }
  console.log(`Done: Instagram ${ig.posted ? 'yes' : 'no'}; YouTube ${meta.youtubeId || 'no'} and Facebook ${meta.facebookVideoId || 'no'} were scheduled for ${meta.publishAt}`);
}

const [mode, ...args] = process.argv.slice(2);
const modes = { stage: async () => stage(...args), post: () => post(...args), due: () => due(...args) };
(modes[mode] ? modes[mode]() : Promise.reject(new Error('Usage: post-reel.js stage <mp4> <post.json> | post <folder> | due <folder>')))
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
