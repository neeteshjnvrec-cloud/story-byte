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

const [mode, ...args] = process.argv.slice(2);
(mode === 'stage' ? Promise.resolve(stage(...args)) : mode === 'post' ? post(...args) : Promise.reject(new Error('Usage: post-reel.js stage <mp4> <post.json> | post <folder>')))
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
