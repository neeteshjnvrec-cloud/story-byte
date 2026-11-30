# StoryByte

Audio short-stories app: Expo SDK 57 / React Native 0.86 / React 19, Firebase on the free **Spark** plan. README.md has the overview.

## Layout
- `App.js`, `src/` — the app. Screens in `src/screens/`, state in `src/context/`, Firestore access in `src/services/api.js`, theme in `src/theme/tokens.js` + `src/hooks/useTheme.js`.
- `scripts/` — the content pipeline (its own `package.json`), run by `.github/workflows/*.yml`. `scripts/lib/` holds shared helpers (TTS, images, video, social posting, push).
- `public/` — Firebase Hosting: the website plus story audio (`public/audio`) and covers (`public/covers`), committed so each deploy keeps them.
- `firestore/firestore.rules.json` — the live Firestore rules (`firebase.json` points here).
- `scripts/occasions.js` — festival days (2026–2027) with an `eveKatha` (posted the afternoon before by the 12:53 PM IST festival-eve run) and a morning `katha`; `scripts/lib/devotional-calendar.js` — weekday deities and Navratri. Add the next year's dates before January.
- `scripts/epics/ramayan.js` — the Ramayan's fixed episode plan (events and cast per episode), rendered every Wednesday by `epic-episode.js` (`.github/workflows/ramayan.yml`).
- `scripts/epics/mahabharat.js` — the Mahabharat's plan (61 episodes, Shantanu to Yudhishthira's last test, with lesser-known episodes and two labelled folk traditions), the same way every Monday and Friday (`.github/workflows/mahabharat.yml`). Every named character in both epics is drawn in `scripts/lib/explainer/characters.js`; a plan's `lead` stands in beats with nobody named. Don't render Ramayan episodes with Test Landscape Episode: it would skip the plan.
- `scripts/epics/life-of-jesus.js` — the same for the Life of Jesus (English, Tue/Thu/Sat, `.github/workflows/life-of-jesus.yml`) on its **own YouTube channel** (`JESUS_YOUTUBE_REFRESH_TOKEN`): `storybyte: false` keeps it out of the app, website, Facebook and Telegram, and off StoryByte's channel.
- `video-studio/` — the manual studio for hand-made reels (reference reels, editing style sheet, brand kit, storyboard dashboard, HyperFrames projects); see its README. Its finished reels post through `scripts/post-reel.js` and `.github/workflows/post-reel.yml` (the video travels as a GitHub Release asset; the workflow deploys from `main` only).
- The daily Short alternates two formats (`shortFormat` in `scripts/lib/short-style.js`): the complete katha told as a mystery, and a ~70s "why / surprising fact" explainer in the Antarman Katha reels' style. `SHORT_FORMAT` (repo variable or run input) pins one; the story doc's `shortFormat` lets `reports/social` compare them. The writer also sees our best- and worst-held katha titles (`scripts/lib/what-works.js`).
- Daily Shorts are explainer videos by default (`scripts/lib/explainer/`): code-drawn flat characters for all 56 iconography figures, ~40 side characters of the calendar's kathas, animals and generic roles (`characters.js`, 106 in all), 10 story props (`props.js`: Govardhan, Shivling, Sanjeevani, Ganga descending, fire…), 15 backdrops, a storyboard the story model writes per beat (`plan.js`, with a text-only fallback), rendered with the HyperFrames CLI (Node 22, pinned Chrome). On any failure, or `SHORTS_STYLE=pictures`, the Short is made from AI pictures as before. 
- The long Hindi videos (weekly katha, Ramayan) are explainer episodes too: the same engine in a 16:9 layout (`backgrounds-wide.js`, `LAYOUTS.landscape`), the whole Ramayan cast drawn, the storyboard planned ~30 sentences at a time, ~2,800 words. `LONG_STYLE=pictures` (repo variable) or a failed render falls back to the picture episode. The Life of Jesus keeps its own look.
- Daily Short captions are karaoke-style (`scripts/lib/caption-overlay.js`, red box on the spoken word, from the reference reels); `SHORTS_CAPTIONS=classic` (repo variable) restores the frame-baked ones (`lib/caption-frames.js`), which are also the automatic fallback.
- `scripts/check-epics.js` — what the explainer can't draw yet across every planned epic episode and the daily katha calendar (characters without a drawing, story objects without a prop). Run it after changing a plan, the cast or the props; `epic-episode.js` runs it for each episode. Fix gaps for all coming episodes, not just the one in front of you.
- `firestore/tests/` — emulator tests for the rules. The **Deploy Firestore Rules** workflow runs them before deploying.

## Rules that aren't obvious from the code
- One video a day at most on StoryByte's social accounts (`scripts/lib/posting-plan.js`): long videos Mon (Mahabharat), Wed (Ramayan), Fri (Mahabharat), Sun (weekly katha); the daily Short posts only Tue/Thu/Sat (`SHORT_DAYS`). The daily story is still written every day for the app. Community stories stay in the app (`COMMUNITY_SOCIAL=1` to post them). The festival-eve run is app-only; a Short day before a festival posts that festival's katha. Life of Jesus is its own channel.
- What to post comes from what people watch: the weekly Social Analytics run writes `strategy` into `reports/social/latest.json` (`scripts/lib/strategy.js`: winning Short format, deities by views, the niche's top Shorts this week), and the daily writer follows it.
- StoryByte's Hindi voice everywhere (daily Shorts, long videos, remakes — explainer too, Hindi community stories) is the Lakshman-Ravan reel's narrator: edge-tts `hi-IN-MadhurNeural` (male) at `+30%`. Sarvam is only a backup (`SARVAM_PRIMARY=1` puts it first again). English keeps its own voices.
- No Cloud Functions: they need the paid Blaze plan. The app reads and writes Firestore directly, so **security rules are the only server-side check**. Any field a client can write must be validated in the rules, with a test in `firestore/tests/`.
- Never put secrets in a Firestore doc the app can read, in an `EXPO_PUBLIC_*` variable, or in `app.json`/`eas.json`: all of them ship to every user. Secrets live in GitHub Actions secrets and are used only by `scripts/`.
- Story lifecycle: `under_review` → `published` | `failed`. Only the pipeline (Admin SDK) publishes. `status: 'active'` is retired. `isCommunityStory` is the only thing separating Home (false) from Community (true).
- Push notifications go through the Expo Push API (`scripts/lib/notify.js`), not `admin.messaging()`: the app registers Expo tokens.
- Auth persistence imports from `@firebase/auth` (see `src/services/firebase.js`): the `firebase/auth` meta bundle doesn't export `getReactNativePersistence`.
- Firestore rules: `path.to(...)` isn't a rules function. It passes locally but fails at deploy.
- Dates in the pipeline are India dates (`istDate()`): the daily run starts at 5:17 AM IST, still the previous day in UTC.
- Guests (no account) can browse and listen; account-only actions go through `src/hooks/useRequireAccount.js`, and auth screens are also routes in the main stack for them.
- `functions/` holds no code (Cloud Functions need Blaze), only local, gitignored credentials some scripts fall back to.
- `ios/` and `android/` are local prebuild output (gitignored); EAS builds regenerate them from `app.json`.

## Commands
- Run the app: `npx expo start`
- Rules tests (needs Java): `cd firestore/tests && npm i --no-save @firebase/rules-unit-testing@4 firebase@11 firebase-tools@14 && npm test`
- Android build: `EAS_NO_VCS=1 eas build -p android --profile preview` (APK) or `--profile production`. `EAS_NO_VCS=1` keeps the git history (~210 MB of old audio) out of the upload; `.easignore` decides what goes in.
