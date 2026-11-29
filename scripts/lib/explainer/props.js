/**
 * Story props for the explainer Shorts: the objects a katha turns on that a
 * backdrop alone can't show (Govardhan lifted, the Shivling, Sanjeevani,
 * Ganga descending, a yagna fire…). Flat paper-cut, like the characters.
 *
 * Each prop has its own place in the 1080x1920 frame (px) and a layer:
 * `back` props sit behind the characters, `front` ones in front. `motion`
 * names its animation in the renderer (lib/explainer/index.js).
 */
const GOLD = '#F2C230';

const PROPS = {
  govardhan: {
    hi: ['गोवर्धन', 'गोवर्धन पर्वत', 'गिरिराज'], layer: 'back', motion: 'float',
    place: { left: 140, top: 560, width: 800, height: 420 },
    svg: `<svg viewBox="0 0 200 105"><polygon points="10,70 60,18 95,40 130,8 190,70" fill="#6E8A4A"/><polygon points="60,18 72,30 48,30" fill="#8AAA5A"/><polygon points="130,8 145,24 115,24" fill="#8AAA5A"/>
      <ellipse cx="100" cy="72" rx="94" ry="16" fill="#5A4A3A"/>${[30, 70, 120, 160].map((x) => `<circle cx="${x}" cy="${52 - (x % 3) * 4}" r="7" fill="#3E7A3A"/>`).join('')}
      <rect x="98" y="84" width="4" height="40" fill="#4A6FD6"/></svg>`,
  },
  shivling: {
    hi: ['शिवलिंग', 'ज्योतिर्लिंग', 'शिवलिंगम'], layer: 'front', motion: 'glow',
    place: { left: 410, top: 1310, width: 260, height: 300 },
    svg: `<svg viewBox="0 0 100 115"><ellipse cx="50" cy="96" rx="46" ry="14" fill="#5A5A6A"/><path d="M8 94 h84 v8 h-84 z" fill="#4A4A5A"/><path d="M90 96 l10 4 l-10 4 z" fill="#5A5A6A"/>
      <path d="M32 94 v-50 a18 22 0 0 1 36 0 v50 z" fill="#3A3A4A"/><path d="M38 52 h24 M38 58 h24 M38 64 h24" stroke="#F2F2F2" stroke-width="2.5"/><circle cx="50" cy="45" r="3" fill="#C8402A"/>
      <path d="M40 30 q10 -12 20 0" fill="none" stroke="#F28A2A" stroke-width="3" stroke-dasharray="3 2"/></svg>`,
  },
  sanjeevani: {
    hi: ['संजीवनी', 'संजीवनी बूटी', 'द्रोणागिरि'], layer: 'back', motion: 'float',
    place: { left: 560, top: 600, width: 420, height: 320 },
    svg: `<svg viewBox="0 0 120 92"><polygon points="4,80 40,14 66,40 86,22 116,80" fill="#7A8AA8"/><polygon points="40,14 50,28 30,28" fill="#E8ECF8"/>
      ${[[30, 52], [52, 60], [74, 50], [90, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#9AF07A"/><circle cx="${x}" cy="${y}" r="10" fill="#9AF07A" opacity=".3"/>`).join('')}
      <ellipse cx="60" cy="82" rx="58" ry="10" fill="#5A4A3A"/></svg>`,
  },
  ganga: {
    hi: ['गंगा अवतरण', 'गंगा धरती', 'गंगा का अवतरण', 'जटाओं में गंगा'], layer: 'back', motion: 'pour',
    place: { left: 420, top: 160, width: 240, height: 1300 },
    svg: `<svg viewBox="0 0 60 320" preserveAspectRatio="none"><path d="M18 0 Q10 160 22 320 L40 320 Q52 160 44 0 Z" fill="#9AD3F0" opacity=".85"/>
      <path d="M26 0 Q22 160 28 320 M36 0 Q40 160 34 320" stroke="#EAF7FF" stroke-width="2" fill="none"/></svg>`,
  },
  kalash: {
    hi: ['कलश', 'मंगल कलश'], layer: 'front', motion: 'pop',
    place: { left: 440, top: 1390, width: 200, height: 240 },
    svg: `<svg viewBox="0 0 80 96"><path d="M22 40 q-14 22 4 44 h28 q18 -22 4 -44 z" fill="${GOLD}"/><rect x="26" y="32" width="28" height="9" rx="2" fill="#B8860B"/>
      ${[0, 1, 2, 3, 4].map((i) => `<path d="M40 32 q${-20 + i * 10} -16 ${-14 + i * 7} -22" fill="none" stroke="#3E8A4A" stroke-width="4"/>`).join('')}<circle cx="40" cy="14" r="9" fill="#8a5a2a"/>
      <path d="M26 58 h28" stroke="#C8402A" stroke-width="3"/><path d="M36 66 l4 6 l4 -6" fill="none" stroke="#C8402A" stroke-width="2"/></svg>`,
  },
  diyas: {
    hi: ['दीपक', 'दीये', 'दीया', 'दिये', 'दीप', 'दीपावली', 'दिवाली'], layer: 'front', motion: 'flicker',
    place: { left: 120, top: 1500, width: 840, height: 140 },
    svg: `<svg viewBox="0 0 280 46">${[20, 75, 130, 185, 240].map((x) => `<path d="M${x - 16} 32 q16 14 32 0 z" fill="#B5523B"/><path class="flame" d="M${x} 30 q-6 -10 0 -22 q6 12 0 22 z" fill="#FFB347"/><circle cx="${x}" cy="22" r="10" fill="#FFD58A" opacity=".3"/>`).join('')}</svg>`,
  },
  fire: {
    hi: ['यज्ञ', 'हवन', 'अग्निकुंड', 'चिता', 'होलिका दहन', 'आग', 'अग्नि'], layer: 'front', motion: 'flicker',
    place: { left: 390, top: 1300, width: 300, height: 320 },
    svg: `<svg viewBox="0 0 100 106"><rect x="14" y="80" width="72" height="18" fill="#8a5a2a"/><rect x="8" y="94" width="84" height="10" fill="#6a3a1a"/>
      <path class="flame" d="M50 82 q-34 -18 -10 -62 q4 22 14 14 q-2 -18 10 -30 q20 40 -14 78 z" fill="#F28A2A"/><path class="flame" d="M50 82 q-16 -12 -4 -36 q6 14 12 6 q8 18 -8 30 z" fill="#FFD23A"/></svg>`,
  },
  banyan: {
    hi: ['बरगद', 'वटवृक्ष', 'वट वृक्ष', 'पीपल'], layer: 'back', motion: 'none',
    place: { left: -120, top: 620, width: 620, height: 1040 },
    svg: `<svg viewBox="0 0 120 200"><rect x="52" y="90" width="18" height="110" fill="#6A4A2A"/>${[34, 44, 78, 88].map((x) => `<line x1="${x}" y1="70" x2="${x}" y2="190" stroke="#7A5A3A" stroke-width="2"/>`).join('')}
      <ellipse cx="60" cy="62" rx="58" ry="42" fill="#3E7A3A"/><ellipse cx="40" cy="48" rx="28" ry="22" fill="#4E8A4A"/><ellipse cx="82" cy="52" rx="26" ry="20" fill="#4E8A4A"/>
      <path d="M50 120 h22" stroke="#F28A2A" stroke-width="3" stroke-dasharray="3 2"/></svg>`,
  },
  boat: {
    hi: ['नाव', 'नौका', 'केवट'], layer: 'front', motion: 'float',
    place: { left: 200, top: 1380, width: 680, height: 220 },
    svg: `<svg viewBox="0 0 200 64"><path d="M8 26 h184 q-20 34 -60 34 h-64 q-40 0 -60 -34 z" fill="#8a5a2a"/><path d="M8 26 h184" stroke="#6a3a1a" stroke-width="4"/>
      <line x1="150" y1="0" x2="120" y2="40" stroke="#5a3a1a" stroke-width="3"/></svg>`,
  },
  brahmand: {
    hi: ['ब्रह्मांड', 'ब्रह्माण्ड', 'विश्वरूप', 'विराट रूप'], layer: 'back', motion: 'spin',
    place: { left: 270, top: 680, width: 540, height: 540 },
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#140F3A"/><circle cx="50" cy="50" r="48" fill="none" stroke="#F5C542" stroke-width="2" opacity=".8"/>
      <g class="swirl">${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M50 50 q${(20 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(20 * Math.sin(a * Math.PI / 180)).toFixed(1)} ${(40 * Math.cos((a + 40) * Math.PI / 180)).toFixed(1)} ${(40 * Math.sin((a + 40) * Math.PI / 180)).toFixed(1)}" fill="none" stroke="#B48AF0" stroke-width="3" opacity=".7"/>`).join('')}</g>
      <circle cx="50" cy="50" r="7" fill="#FFF1A8"/><circle cx="50" cy="50" r="14" fill="#FFF1A8" opacity=".3"/>
      ${[[24, 30, 4, '#4FA3C7'], [74, 34, 3, '#E8842A'], [30, 72, 5, '#7FB07A'], [70, 70, 3.5, '#C8402A'], [50, 18, 2.5, '#F2F2F2'], [16, 54, 2, '#F2F2F2'], [84, 56, 2, '#F2F2F2']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')}</svg>`,
  },
  amrit: {
    hi: ['अमृत', 'अमृत कलश', 'समुद्र मंथन'], layer: 'front', motion: 'glow',
    place: { left: 420, top: 1330, width: 240, height: 280 },
    svg: `<svg viewBox="0 0 80 94"><circle cx="40" cy="50" r="38" fill="#FFF1A8" opacity=".35"/><path d="M20 44 q-10 26 6 42 h28 q16 -16 6 -42 z" fill="${GOLD}"/>
      <rect x="24" y="36" width="32" height="9" rx="2" fill="#B8860B"/><path d="M40 36 q-6 -14 0 -26 q6 12 0 26 z" fill="#9AD3F0"/></svg>`,
  },
};

const PROP_KEYS = Object.keys(PROPS);

/** Prop keys a beat's Hindi text names (whole words, in order, at most 2). */
function propsIn(text) {
  const tokens = String(text || '').split(/\s+/).map((w) => w.replace(/["'“”‘’…।॥:;,.?!()\-—]/g, '')).filter(Boolean);
  const out = [];
  for (const [key, p] of Object.entries(PROPS)) {
    if (p.hi.some((name) => {
      const parts = name.split(/\s+/);
      return tokens.some((_, i) => parts.every((w, j) => tokens[i + j] === w));
    })) out.push(key);
  }
  return out.slice(0, 2);
}

module.exports = { PROPS, PROP_KEYS, propsIn };
