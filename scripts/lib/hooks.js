/**
 * The first three seconds of a Short decide whether a viewer keeps watching
 * or swipes on. Two parts of that live here:
 *
 *  - the spoken hook: a katha that opens with slow scene-setting ("एक समय
 *    की बात है…") gets its first two sentences rewritten into a hook before
 *    it's narrated (sharpenOpening), the rest of the story untouched;
 *  - the on-screen hook: a short line drawn big across the top of the
 *    opening frames (lib/caption-frames.js), for the many viewers who
 *    scroll with the sound off.
 */

// Openings that set a scene instead of hooking: "Once upon a time", "Long
// ago", "In ancient times", "It is said", "This story is about…".
const SLOW_OPENERS = [
  /^एक\s+(समय|बार|दिन|ज़माने|जमाने)/,
  /^बहुत\s+(समय|पहले|पुरानी|साल)/,
  /^(प्राचीन|पुराने|पुरातन)\s+(काल|समय|ज़माने|जमाने)/,
  /^(हज़ारों|हजारों|सैकड़ों)\s+(साल|वर्ष)/,
  /^(कहा\s+जाता|कहते\s+हैं)/,
  /^(यह|ये)\s+(कहानी|कथा|बात)/,
  /^(आज\s+(हम|की\s+कथा))/,
  /^once upon a time/i,
  /^long,?\s+(long\s+)?ago/i,
  /^(in\s+)?ancient\s+times/i,
  /^(this|today'?s)\s+(story|katha)/i,
];
// A hook is short: longer than this and the first sentence is still talking
// when the viewer decides.
const MAX_HOOK_WORDS = 18;

function sentences(text) {
  return String(text || '').trim().split(/(?<=[।!?.|])\s+/).filter(Boolean);
}

/** Why the story's opening is slow, or null when it hooks. */
function slowOpening(text) {
  const first = (sentences(text)[0] || '').replace(/^["'“‘\s]+/, '');
  if (!first) return null;
  if (SLOW_OPENERS.some((re) => re.test(first))) return `opens with "${first.split(/\s+/).slice(0, 4).join(' ')}…"`;
  const words = first.split(/\s+/).length;
  if (words > MAX_HOOK_WORDS) return `first sentence is ${words} words`;
  return null;
}

/**
 * `text` with its first two sentences rewritten into a hook (the rest kept
 * exactly, paragraph breaks and all), or null when the rewrite failed or is
 * still slow. `askJson(system, user)` → parsed JSON reply; `hookStyle` is
 * the opening style (for a Short, the day's: lib/short-style.js); `what`
 * names the kind of video.
 */
async function sharpenOpening(askJson, { title, text, hookStyle, what = 'Hindi devotional katha for a YouTube Short' }) {
  const all = sentences(text);
  if (all.length < 4) return null;
  const opening = all.slice(0, 2).join(' ');
  const next = all[2];
  const restAt = text.indexOf(all[1]) + all[1].length;
  const sys = `You edit the opening of a narrated ${what}. Viewers leave in ` +
    'the first seconds, and this opening is slow scene-setting. Rewrite ONLY these opening sentences into a ' +
    `gripping hook: ${hookStyle || 'open on the most astonishing moment of the katha, or a question the viewer must have answered'}. ` +
    `The first sentence has at most ${MAX_HOOK_WORDS - 6} words and already holds the conflict, the question or the ` +
    'astonishing moment. Never begin with एक समय, एक बार, बहुत समय पहले, प्राचीन काल, कहा जाता है or यह कथा. ' +
    'Then bridge in one short sentence so the story carries on naturally into its next sentence, which stays as it is. ' +
    'Same language and spoken style; faithful to the traditional story, no invented events. ' +
    'Reply with JSON only: {"opening": string}.';
  const user = `Title: ${title}\nOpening to rewrite: ${opening}\nThe sentence that follows it (unchanged): ${next}`;
  const reply = await askJson(sys, user);
  const rewritten = String(reply?.opening || '').trim();
  if (rewritten.length < 20 || rewritten.length > 400 || slowOpening(rewritten)) return null;
  return `${rewritten}${text.slice(restAt)}`;
}

/**
 * `text` without a sentence it has already said: the models sometimes write
 * the same sentence twice in a row (Life of Jesus episodes 4, 7 and 15 did,
 * word for word), which a listener hears at once. Sentences of 5+ words
 * only, compared without case or punctuation; paragraphs are kept. `before`:
 * text already said (a sentence repeating it is dropped too).
 */
function withoutRepeats(text, { before = '' } = {}) {
  const keyOf = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
  const long = (k) => k.split(' ').length >= 5;
  // Sentences already said earlier (the episode's earlier parts) count too.
  const seen = new Set(sentences(String(before).replace(/\s+/g, ' ')).map(keyOf).filter(long));
  const dropped = [];
  const out = String(text || '').split(/\n\s*\n/).map((para) => sentences(para).filter((s) => {
    const key = keyOf(s);
    if (!long(key)) return true;
    if (seen.has(key)) {
      dropped.push(s);
      return false;
    }
    seen.add(key);
    return true;
  }).join(' ')).filter(Boolean).join('\n\n');
  return { text: out, dropped };
}

// The on-screen hook must read in a glance: about two short lines.
const MAX_HOOK_TEXT = 34;

/** The on-screen hook for a Short: the story's own hookText, else its
 *  social title without the emoji, cut at a word. */
function hookTextOf(content) {
  const raw = String(content?.hookText || content?.socialTitle || '')
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  if (raw.length <= MAX_HOOK_TEXT) return raw || null;
  const cut = raw.slice(0, MAX_HOOK_TEXT + 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 12 ? cut.lastIndexOf(' ') : MAX_HOOK_TEXT).trim()}…`;
}

// Words that carry no meaning of their own, in Hindi and English: two lines
// sharing only these don't say the same thing.
const STOP_WORDS = new Set(('का की के है हैं था थी थे में से को ने और पर यह वह ये वो ही भी तो क्या क्यों कैसे कौन जी एक इस उस ' +
  'जब तब ना न नहीं हुआ हुई गए गया गई दिया लिया कर करना करते कि आखिर आख़िर ' +
  'the a an of for to in on and or is are was were be with your you my i this that it its how what why who did does do ' +
  'his her he she they them him at by from as but not just after before').split(/\s+/));

/** The meaningful words of a line, lower-cased (Hindi matras kept). */
const keyWords = (t) => new Set((String(t || '').toLowerCase().match(/[\p{L}\p{M}\p{N}']+/gu) || [])
  .filter((w) => w.length > 1 && !STOP_WORDS.has(w)));

/**
 * How much of the shorter line the longer one repeats, 0-1. The on-screen
 * hook is a second hook only when it says something the title and the
 * spoken first line don't (the title/thumbnail pairing rule of
 * github.com/jakeschincariol/youtube-agent-skill's yt-package).
 */
function overlap(a, b) {
  const x = keyWords(a), y = keyWords(b);
  if (!x.size || !y.size) return 0;
  let shared = 0;
  for (const w of x) if (y.has(w)) shared++;
  return shared / Math.min(x.size, y.size);
}

/**
 * Whether the first frame's hook text repeats the title or the spoken first
 * sentence: more than half its meaningful words in either.
 */
const repeatsTitle = (hookText, title, firstSentence) =>
  !!hookText && (overlap(hookText, title) > 0.5 || overlap(hookText, firstSentence) > 0.5);

module.exports = { slowOpening, sharpenOpening, hookTextOf, sentences, withoutRepeats, overlap, repeatsTitle };
