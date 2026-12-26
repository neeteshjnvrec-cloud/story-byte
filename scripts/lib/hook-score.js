/**
 * Scores an English spoken hook (a Short's first sentence), 0-100, so the
 * Life of Jesus Short writer can pick the strongest of several.
 *
 * Ported from hookscore.py in github.com/jakeschincariol/youtube-agent-skill
 * (MIT). Five properties: specificity, address ("you"), stakes, curiosity,
 * brevity. The verdict is 60% their mean and 40% the weakest one, except
 * that "address" counts only as a small bonus (+4): a narrated Gospel story
 * rarely talks to the viewer, and that shouldn't sink a hook, nor should
 * "you" win over a sharper line. Spelled-out numbers and the Gospel's own
 * stakes (sinking, betrayal, the cross) count too.
 *
 * A heuristic, not a predictor: its author measured that it separates bad
 * hooks from real ones well, but a creator's hits from their misses barely.
 * Use it to choose among hooks, never to promise views. English only: on
 * Hindi it would score nothing that matters.
 */
const FILLER = new Set(['basically', 'actually', 'literally', 'just', 'really', 'very', 'so', 'kind', 'sort', 'like',
  'guys', 'hey', 'welcome', 'today', 'video', 'subscribe', 'channel']);
const VAGUE = new Set(['amazing', 'incredible', 'insane', 'crazy', 'huge', 'massive', 'game', 'changer', 'secret',
  'powerful', 'ultimate', 'best', 'revolutionary', 'mind', 'blowing', 'unbelievable']);
const CONCRETE = /\b(\d[\d,.]*\s?(%|k|m|x|s|h)?|\$\d|\d+\s?(second|minute|hour|day|week|month|year)s?)\b/gi;
const NUMBER_WORDS = /\b(two|three|four|five|six|seven|eight|nine|ten|twelve|forty|hundred|thousand|first|last|only)\b/gi;
const YOU = /\b(you|your|you're|youre|yourself)\b/gi;
// The original's stakes, plus the Gospel's (danger, loss, betrayal).
const STAKE = /\b(lose|lost|wasting|waste|quit|fail|broke|cost|risk|before|stop|never|die[sd]?|dying|dead|death|kill(ed)?|cross|crucif\w*|blood|tomb|sink(ing)?|sank|drown\w*|storm|betray\w*|den(y|ied)|blind|leper|stoned?|fear|afraid|alone|weep\w*|wept|condemn\w*|executed?|forbidden|outcast)\b/gi;
const CURIOSITY = /\b(why|how|what|which|until|before|but|nobody|almost|except|reason|actually)\b/gi;

const words = (t) => String(t).toLowerCase().match(/[a-z0-9'%$.]+/g) || [];
const count = (re, t) => (String(t).match(re) || []).length;
const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

function specificity(t) {
  const w = words(t);
  if (!w.length) return 0;
  // Spelled-out numbers count too: Gospel hooks say "forty days", "twelve".
  const nums = count(CONCRETE, t) + count(NUMBER_WORDS, t);
  const vague = w.filter((x) => VAGUE.has(x)).length;
  const filler = w.filter((x) => FILLER.has(x)).length;
  // Proper nouns that are not sentence-initial read as named things.
  const names = String(t).split(/\s+/).slice(1).filter((x) => /^[A-Z]/.test(x)).length;
  return clamp(34 + nums * 22 - vague * 16 - filler * 5 + Math.min(18, 6 * names));
}

function address(t) {
  const first = /\b(you|your|you're|youre|yourself)\b/i.test(String(t).split(/\s+/).slice(0, 6).join(' ')) ? 30 : 0;
  return clamp(26 + count(YOU, t) * 20 + first);
}

const stakes = (t) => clamp(22 + count(STAKE, t) * 26 + (new RegExp(CONCRETE.source, 'i').test(t) ? 14 : 0));

function curiosity(t) {
  const q = String(t).trim().endsWith('?') ? 18 : 0;
  // A hook that resolves itself has no gap left.
  const closed = /\b(because|so that|which means)\b/i.test(t) ? -18 : 0;
  return clamp(24 + count(CURIOSITY, t) * 17 + q + closed);
}

function brevity(t) {
  const n = words(t).length;
  if (!n) return 0;
  // A spoken Short hook: 6-16 words lands in the first 3-5 seconds.
  if (n >= 6 && n <= 16) return 100;
  return n < 6 ? Math.max(30, 100 - (6 - n) * 11) : Math.max(10, 100 - (n - 16) * 7);
}

/** { verdict, parts } for one hook. */
function scoreHook(text) {
  const parts = { specificity: specificity(text), address: address(text), stakes: stakes(text), curiosity: curiosity(text), brevity: brevity(text) };
  const core = [parts.specificity, parts.stakes, parts.curiosity, parts.brevity];
  const mean = core.reduce((a, b) => a + b, 0) / core.length;
  const bonus = parts.address > 26 ? 4 : 0;
  return { verdict: clamp(0.6 * mean + 0.4 * Math.min(...core) + bonus), parts };
}

/** The hooks ranked best first: [{ hook, verdict, parts }]. */
const rankHooks = (hooks) => hooks.filter((h) => String(h || '').trim())
  .map((hook) => ({ hook: String(hook).trim(), ...scoreHook(hook) }))
  .sort((a, b) => b.verdict - a.verdict);

module.exports = { scoreHook, rankHooks };

if (require.main === module) {
  for (const r of rankHooks(process.argv.slice(2))) console.log(r.verdict, JSON.stringify(r.parts), r.hook);
}
