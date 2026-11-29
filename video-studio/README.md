# Video studio

The manual studio for special, hand-finished reels: a topic or a raw video goes in, and a storyboarded, approved, rendered reel comes out. The daily Shorts don't come from here, but since this reel they are made in its style automatically: `scripts/lib/explainer/` (characters, backdrops, beat planner, HyperFrames render), run by `.github/workflows/daily-stories.yml`.

What carries over to the daily pipeline:
- **Captions:** the karaoke captions from the reference reels are in `scripts/lib/caption-overlay.js`. They are on by default; set the `SHORTS_CAPTIONS` repository variable to `classic` to go back to the old captions.
- **Art style:** the flat paper-cut look is the `flat2d` art style in `scripts/lib/short-style.js` (repository variable `DEVOTIONAL_STYLE=flat2d`).

## Folders

| Folder | What goes in it |
|---|---|
| `References/` | Reels whose style we copy. Kept out of git. |
| `Editing Style/editing-style.md` | The editing style measured from the references: captions, motion, pacing, voice. |
| `Brand Kit/brand-kit.md` | Palette, type, layout, characters, voice. Every approved storyboard beat is logged at the end. |
| `Raw/<video>/` | One folder per video: `script.md`, `post.json`, `vo/` (voice-over clips), `voiceover.wav`. |
| `storyboard/` | The approval dashboard (Hindi). `beats.js` is the source of truth. |
| `projects/<video>/` | The HyperFrames project that renders the reel. It is generated from the storyboard. |
| `Exports/` | Rendered MP4s. Kept out of git. |
| `Approved Videos/` | Finished reels kept as future references. |

## Making a reel

1. **Script:** write `Raw/<video>/script.md` and get it approved.
2. **Beats:** write `storyboard/beats.js`, with one entry per beat: narration, caption, gold words, title, chips, background, characters, motion.
3. **Voice-over:** run edge-tts on each beat, `hi-IN-MadhurNeural` at about `+30%`, written to `Raw/<video>/vo/bNN.txt` → `rawNN.mp3`. Trim silences over 0.2 s into `bNN.wav`. List the lengths in `durations.txt` and the pauses after each beat in `gaps.txt`, then join them into `voiceover.wav`. The lakshman-ravan-samvaad folder shows each file.
4. **Storyboard:** run `VIDEO=<video> node storyboard/build.js`, then `VIDEO=<video> node storyboard/server.js` and open http://localhost:4300. Approve, reject or leave feedback on each beat. Notes go to `storyboard/notes.json`, and approvals are logged in the brand kit. `http://localhost:4300/#play` plays the whole reel with the voice.
5. **Render:** run `node projects/<video>/build/generate.mjs` (copy it from `projects/lakshman-ravan-samvaad/` for a new video). Then, inside the project, run the HyperFrames `check`, `snapshot` and `render -q delivery -o ../../Exports/<video>.mp4` commands, through the HyperFrames skill's launcher.
6. **Post through the pipeline:**
   ```
   node scripts/post-reel.js stage video-studio/Exports/<video>.mp4 video-studio/Raw/<video>/post.json
   ```
   This prints a `gh release create reel-<slug> …` command and a `gh workflow run post-reel.yml -f tag=reel-<slug>` command. The **Post Reel** workflow downloads the release onto `main`, deploys Hosting and posts the reel to YouTube, Instagram, Facebook and Telegram, with the first comment.
