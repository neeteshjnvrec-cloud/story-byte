/**
 * Posts that have to wait for their time. YouTube and Facebook take a publish
 * time at upload; Instagram and Telegram can't be scheduled. So when a video
 * is made in the morning and scheduled for the evening, what's left (the
 * Instagram Reel, the Telegram post, the first comments) is queued here as a
 * GitHub pre-release `due-<IST date>-<kind>` holding post.json and its files.
 * The Scheduled Posts workflow (.github/workflows/scheduled-posts.yml) runs at
 * each posting time, posts every due-<today>-* release
 * (`node post-reel.js due <folder>`) and deletes it.
 *
 * A release, not git: the video would sit in the history forever, and
 * public/instagram/ (gitignored) doesn't survive the hourly Hosting deploys.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

/**
 * Queues `post` (JSON) with `files` ({ 'story.mp4': '/local/path', … }) under
 * due-<date>-<kind>. Returns true when queued; false means the caller should
 * post right away instead (no gh, no token, or the upload failed).
 */
function queueDuePost({ date, kind, post, files = {} }) {
  const repo = process.env.GITHUB_REPOSITORY;
  if (!process.env.GH_TOKEN || !repo) {
    console.log('  ℹ️  Not in GitHub Actions with GH_TOKEN — posting now instead of queueing.');
    return false;
  }
  const tag = `due-${date}-${kind}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-due-'));
  try {
    const assets = [];
    for (const [name, src] of Object.entries(files)) {
      if (!src || !fs.existsSync(src)) continue;
      const dest = path.join(dir, name);
      fs.copyFileSync(src, dest);
      assets.push(dest);
    }
    const postPath = path.join(dir, 'post.json');
    fs.writeFileSync(postPath, `${JSON.stringify({ kind, date, ...post }, null, 2)}\n`);
    // A re-run the same day replaces its own queue entry.
    try {
      execFileSync('gh', ['release', 'delete', tag, '--repo', repo, '--yes', '--cleanup-tag'], { stdio: 'pipe' });
    } catch {
      /* none yet */
    }
    execFileSync('gh', ['release', 'create', tag, '--repo', repo, '--prerelease', '--target', 'main',
      '--title', `Due ${date}: ${kind}`, '--notes', `Posted by the Scheduled Posts workflow at ${post.publishAt || 'its time'}.`,
      postPath, ...assets], { stdio: 'pipe' });
    console.log(`  🕒 Queued ${tag} for the Scheduled Posts workflow`);
    return true;
  } catch (e) {
    console.warn(`  ⚠️  Couldn't queue ${tag} (${String(e.stderr || e.message).trim().split('\n')[0]}) — posting now`);
    return false;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = { queueDuePost };
