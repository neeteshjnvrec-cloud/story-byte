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
  chariot: {
    hi: ['रथ', 'रथी', 'सारथी', 'सारथि', 'पहिया', 'रथ का पहिया'], layer: 'back', motion: 'float', wideScale: 0.95,
    place: { left: 90, top: 1010, width: 900, height: 620 },
    svg: `<svg viewBox="0 0 200 138"><rect x="30" y="62" width="120" height="34" rx="6" fill="#C9962A"/><rect x="30" y="56" width="120" height="8" fill="#F2C230"/>
      <path d="M150 70 q30 -6 44 12" fill="none" stroke="#8a5a2a" stroke-width="4"/><rect x="88" y="6" width="4" height="56" fill="#8a5a2a"/><path d="M92 6 h24 l-6 7 l6 7 h-24 z" fill="#E8842A"/>
      ${[[56, 112], [128, 112]].map(([cx, cy]) => `<g class="wheel"><circle cx="${cx}" cy="${cy}" r="22" fill="none" stroke="#6a3a1a" stroke-width="5"/>${[0, 45, 90, 135].map((a) => `<line x1="${cx}" y1="${cy}" x2="${(cx + 22 * Math.cos(a * Math.PI / 180)).toFixed(1)}" y2="${(cy + 22 * Math.sin(a * Math.PI / 180)).toFixed(1)}" stroke="#6a3a1a" stroke-width="2.5"/><line x1="${cx}" y1="${cy}" x2="${(cx - 22 * Math.cos(a * Math.PI / 180)).toFixed(1)}" y2="${(cy - 22 * Math.sin(a * Math.PI / 180)).toFixed(1)}" stroke="#6a3a1a" stroke-width="2.5"/>`).join('')}<circle cx="${cx}" cy="${cy}" r="4" fill="#F2C230"/></g>`).join('')}</svg>`,
  },
  arrowbed: {
    hi: ['शरशय्या', 'बाणों की शय्या', 'बाणों की सेज', 'तीरों की शय्या'], layer: 'back', motion: 'none', anchor: 'fallen', wideScale: 0.8,
    place: { left: 200, top: 1360, width: 680, height: 260 },
    svg: `<svg viewBox="0 0 200 76">${Array.from({ length: 26 }, (_, i) => { const x = 10 + i * 7; return `<line x1="${x}" y1="74" x2="${x + (i % 2 ? 3 : -3)}" y2="30" stroke="#8a6a4a" stroke-width="2"/><polygon points="${x + (i % 2 ? 3 : -3) - 3},32 ${x + (i % 2 ? 3 : -3) + 3},32 ${x + (i % 2 ? 3 : -3)},24" fill="#C9C9C9"/><path d="M${x - 3} 70 l3 -6 l3 6" fill="#C8402A"/>`; }).join('')}</svg>`,
  },
  saree: {
    hi: ['चीरहरण', 'चीर', 'साड़ी बढ़ती', 'वस्त्र बढ़ता'], layer: 'front', motion: 'pour', anchor: 'beside-first',
    place: { left: 330, top: 380, width: 420, height: 1280 },
    svg: `<svg viewBox="0 0 60 180" preserveAspectRatio="none"><path d="M20 0 Q4 60 24 100 Q40 140 18 180 L44 180 Q60 140 46 100 Q30 60 42 0 Z" fill="#C8102E" opacity=".92"/>
      <path d="M26 0 Q14 60 30 100 Q44 140 26 180" fill="none" stroke="#F2C230" stroke-width="3"/><circle cx="31" cy="40" r="2" fill="#F2C230"/><circle cx="34" cy="120" r="2" fill="#F2C230"/></svg>`,
  },
  deer: {
    hi: ['हिरण', 'मृग', 'स्वर्ण मृग', 'सोने का हिरण', 'सुनहरा हिरण'], layer: 'front', motion: 'float', wideScale: 1,
    place: { left: 640, top: 1300, width: 320, height: 330 },
    svg: `<svg viewBox="0 0 100 104"><ellipse cx="48" cy="58" rx="30" ry="15" fill="#E8B040"/>${[[30, 70], [40, 72], [58, 72], [68, 70]].map(([x, y]) => `<rect x="${x}" y="${y}" width="4" height="26" fill="#C9902A"/>`).join('')}
      <path d="M72 50 q8 -18 6 -26" stroke="#E8B040" stroke-width="9" stroke-linecap="round" fill="none"/><ellipse cx="80" cy="22" rx="9" ry="7" fill="#E8B040"/>
      <path d="M78 15 l-6 -12 M76 9 l-6 -2 M84 15 l6 -12 M86 9 l6 -2" stroke="#8a5a2a" stroke-width="2"/>${[[40, 52], [52, 56], [34, 60], [58, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#FFF1CF"/>`).join('')}
      <circle cx="83" cy="21" r="1.6" fill="#111"/></svg>`,
  },
  dog: {
    hi: ['कुत्ता', 'श्वान'], layer: 'front', motion: 'none', wideScale: 1,
    place: { left: 690, top: 1440, width: 220, height: 190 },
    svg: `<svg viewBox="0 0 80 70"><ellipse cx="36" cy="40" rx="22" ry="12" fill="#C9A06A"/>${[18, 26, 44, 52].map((x) => `<rect x="${x}" y="46" width="5" height="20" fill="#B08A5A"/>`).join('')}
      <circle cx="60" cy="28" r="10" fill="#C9A06A"/><ellipse cx="56" cy="20" rx="4" ry="7" fill="#8a6a4a"/><circle cx="63" cy="27" r="1.6" fill="#111"/><circle cx="69" cy="31" r="2" fill="#2a1a1a"/>
      <path d="M14 36 q-12 -8 -8 -18" stroke="#C9A06A" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  },
  birdtarget: {
    hi: ['चिड़िया की आँख', 'पक्षी की आँख'], layer: 'back', motion: 'float',
    place: { left: 640, top: 600, width: 360, height: 360 },
    svg: `<svg viewBox="0 0 100 100"><rect x="44" y="40" width="10" height="60" fill="#6A4A2A"/><ellipse cx="50" cy="38" rx="44" ry="28" fill="#2F6B3A"/>
      <g transform="translate(58 26)"><ellipse cx="0" cy="0" rx="9" ry="6" fill="#E05A2A"/><circle cx="7" cy="-3" r="4" fill="#E05A2A"/><circle cx="8" cy="-4" r="1.4" fill="#111"/><polygon points="11,-3 15,-2 11,-1" fill="#F2C230"/>
      <circle cx="8" cy="-4" r="6" fill="none" stroke="#C8102E" stroke-width="1"/></g></svg>`,
  },
  fishtarget: {
    hi: ['मछली की आँख', 'घूमती मछली', 'मत्स्य भेद'], layer: 'back', motion: 'spin',
    place: { left: 390, top: 560, width: 300, height: 300 },
    svg: `<svg viewBox="0 0 100 100"><rect x="48" y="50" width="4" height="50" fill="#8a5a2a"/><g class="swirl"><circle cx="50" cy="40" r="24" fill="none" stroke="#C9962A" stroke-width="3"/>
      <g transform="translate(50 18)"><ellipse cx="0" cy="0" rx="9" ry="4" fill="#4FA3C7"/><polygon points="-9,0 -14,-4 -14,4" fill="#4FA3C7"/><circle cx="5" cy="-1" r="1.4" fill="#111"/></g></g></svg>`,
  },
  mongoose: {
    hi: ['नेवला', 'सुनहरा नेवला'], layer: 'front', motion: 'glow',
    place: { left: 640, top: 1470, width: 300, height: 160 },
    svg: `<svg viewBox="0 0 100 52"><defs><linearGradient id="mgGold" x1="0" x2="1"><stop offset=".5" stop-color="#8a7a6a"/><stop offset=".5" stop-color="#F2C230"/></linearGradient></defs>
      <ellipse cx="46" cy="30" rx="30" ry="10" fill="url(#mgGold)"/><path d="M16 30 q-14 -2 -14 12" stroke="#8a7a6a" stroke-width="6" fill="none" stroke-linecap="round"/>
      <ellipse cx="80" cy="26" rx="10" ry="7" fill="#F2C230"/><circle cx="84" cy="24" r="1.4" fill="#111"/>${[30, 40, 54, 62].map((x) => `<rect x="${x}" y="36" width="3.5" height="12" fill="${x < 46 ? '#7a6a5a' : '#C9962A'}"/>`).join('')}</svg>`,
  },
  vimana: {
    hi: ['पुष्पक', 'पुष्पक विमान', 'विमान'], layer: 'back', motion: 'float',
    place: { left: 120, top: 560, width: 840, height: 420 },
    svg: `<svg viewBox="0 0 200 100"><path d="M10 70 Q100 100 190 70 L176 58 L24 58 Z" fill="#C9962A"/><rect x="40" y="40" width="120" height="20" rx="4" fill="#F2C230"/>
      <polygon points="70,40 100,8 130,40" fill="#E8A317"/><polygon points="96,10 100,0 104,10" fill="#C8402A"/>${[50, 74, 126, 150].map((x) => `<rect x="${x}" y="44" width="10" height="12" rx="5" fill="#7a3a22"/>`).join('')}
      ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${30 + i * 35}" cy="80" r="6" fill="#FFF6D6" opacity=".7"/>`).join('')}</svg>`,
  },
  setu: {
    hi: ['रामसेतु', 'राम सेतु', 'सेतु', 'पुल'], layer: 'back', motion: 'none',
    place: { left: -60, top: 1380, width: 1200, height: 220 },
    svg: `<svg viewBox="0 0 300 55">${Array.from({ length: 20 }, (_, i) => `<ellipse cx="${8 + i * 15}" cy="${30 + (i % 2) * 4}" rx="9" ry="6" fill="${i % 3 ? '#9a9aa8' : '#8a8a96'}"/><text x="${4 + i * 15}" y="${33 + (i % 2) * 4}" font-size="6" fill="#C8402A">राम</text>`).join('')}
      <rect y="40" width="300" height="15" fill="#3E7FB0" opacity=".8"/></svg>`,
  },
  crow: {
    hi: ['कौआ', 'कौवा', 'काक'], layer: 'back', motion: 'float',
    place: { left: 620, top: 760, width: 260, height: 200 },
    svg: `<svg viewBox="0 0 80 60"><ellipse cx="38" cy="32" rx="18" ry="10" fill="#1a1a22"/><circle cx="56" cy="24" r="8" fill="#1a1a22"/><polygon points="62,24 72,26 62,28" fill="#3a3a42"/>
      <circle cx="58" cy="22" r="1.6" fill="#fff"/><path d="M28 26 q-10 -22 -24 -16 q12 4 18 20 z" fill="#2a2a32"/><path d="M20 34 l-12 6 l14 -2 z" fill="#1a1a22"/></svg>`,
  },
  sudarshan: {
    hi: ['सुदर्शन', 'सुदर्शन चक्र'], layer: 'front', motion: 'spin',
    place: { left: 560, top: 560, width: 300, height: 300 },
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#FFE9A8" opacity=".3"/><g class="swirl"><circle cx="50" cy="50" r="30" fill="none" stroke="#F2C230" stroke-width="6"/>
      ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<polygon points="${(50 + 30 * Math.cos(a)).toFixed(1)},${(50 + 30 * Math.sin(a)).toFixed(1)} ${(50 + 42 * Math.cos(a + 0.12)).toFixed(1)},${(50 + 42 * Math.sin(a + 0.12)).toFixed(1)} ${(50 + 30 * Math.cos(a + 0.26)).toFixed(1)},${(50 + 30 * Math.sin(a + 0.26)).toFixed(1)}" fill="#F2C230"/>`; }).join('')}
      ${[0, 45, 90, 135].map((a) => `<line x1="${(50 + 30 * Math.cos(a * Math.PI / 180)).toFixed(1)}" y1="${(50 + 30 * Math.sin(a * Math.PI / 180)).toFixed(1)}" x2="${(50 - 30 * Math.cos(a * Math.PI / 180)).toFixed(1)}" y2="${(50 - 30 * Math.sin(a * Math.PI / 180)).toFixed(1)}" stroke="#E8A317" stroke-width="3"/>`).join('')}</g>
      <circle cx="50" cy="50" r="7" fill="#C8402A"/></svg>`,
  },
  chakravyuh: {
    hi: ['चक्रव्यूह'], layer: 'back', motion: 'spin',
    place: { left: 140, top: 540, width: 800, height: 800 },
    svg: `<svg viewBox="0 0 100 100"><g class="swirl">${[44, 36, 28, 20, 12].map((r, i) => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${i % 2 ? '#8B1E2B' : '#5a1a2a'}" stroke-width="4" stroke-dasharray="${2 + i} 2" opacity=".85"/>`).join('')}</g>
      <path d="M50 6 L50 50" stroke="#F2C230" stroke-width="2" stroke-dasharray="3 3"/><circle cx="50" cy="50" r="5" fill="#F2C230"/></svg>`,
  },
  diceboard: {
    hi: ['द्यूत', 'चौसर', 'पासे', 'जुआ', 'द्यूत क्रीड़ा'], layer: 'front', motion: 'glow', wideScale: 0.9,
    place: { left: 300, top: 1380, width: 480, height: 260 },
    svg: `<svg viewBox="0 0 160 86"><rect x="10" y="30" width="140" height="50" rx="6" fill="#7a3a22"/><rect x="10" y="26" width="140" height="8" fill="#C9962A"/>
      <path d="M80 34 v46 M20 57 h120" stroke="#F2C230" stroke-width="3"/>${[[50, 44], [110, 64]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="12" rx="2" fill="#F2EEE6"/><circle cx="${x + 4}" cy="${y + 4}" r="1.5" fill="#C8402A"/><circle cx="${x + 8}" cy="${y + 8}" r="1.5" fill="#C8402A"/>`).join('')}</svg>`,
  },
  vanarsena: {
    hi: ['वानर सेना', 'वानरसेना', 'वानरों की सेना', 'वानर'], layer: 'back', motion: 'float',
    place: { left: -40, top: 1180, width: 1160, height: 420 },
    svg: `<svg viewBox="0 0 300 108">${Array.from({ length: 16 }, (_, i) => { const x = 10 + i * 18; const y = 40 + (i % 3) * 14; const c = ['#C9783A', '#B05A2A', '#D98A4A'][i % 3]; return `<g opacity=".9"><circle cx="${x}" cy="${y}" r="8" fill="${c}"/><ellipse cx="${x}" cy="${y + 3}" rx="5" ry="3.5" fill="#E8B07A"/><rect x="${x - 6}" y="${y + 7}" width="12" height="22" rx="4" fill="${c}"/><path d="M${x + 6} ${y + 24} q8 6 4 -10" stroke="${c}" stroke-width="2" fill="none"/>${i % 4 === 0 ? `<line x1="${x + 7}" y1="${y + 6}" x2="${x + 7}" y2="${y - 14}" stroke="#8a5a2a" stroke-width="2"/><circle cx="${x + 7}" cy="${y - 16}" r="3.5" fill="#F2C230"/>` : ''}</g>`; }).join('')}</svg>`,
  },
  manger: {
    hi: ['चरनी', 'गौशाला'], en: ['manger', 'stable'], layer: 'back', motion: 'glow', wideScale: 0.9,
    place: { left: 280, top: 1220, width: 520, height: 420 },
    svg: `<svg viewBox="0 0 130 105"><polygon points="6,40 65,6 124,40" fill="#8a5a2a"/><rect x="14" y="40" width="102" height="62" fill="#6a4a2a" opacity=".6"/>
      <path d="M40 80 L52 98 L78 98 L90 80 Z" fill="#B08A5A"/><path d="M44 80 q21 -10 42 0" fill="#E8C070"/><ellipse cx="65" cy="78" rx="12" ry="7" fill="#F2EEE6"/><circle cx="58" cy="76" r="4" fill="#E9C8A8"/>
      <circle cx="65" cy="78" r="20" fill="#FFF1A8" opacity=".25"/></svg>`,
  },
  star: {
    hi: ['तारा', 'सितारा'], en: ['star'], layer: 'back', motion: 'glow',
    place: { left: 640, top: 380, width: 260, height: 260 },
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#FFF6D6" opacity=".25"/><polygon points="50,6 59,40 94,50 59,60 50,94 41,60 6,50 41,40" fill="#FFF1CF"/><circle cx="50" cy="50" r="8" fill="#FFFFFF"/></svg>`,
  },
  cross: {
    hi: ['क्रूस', 'सूली'], en: ['cross', 'crucified', 'crucifixion', 'Golgotha', 'Calvary'], layer: 'back', motion: 'none', wideScale: 0.8,
    place: { left: 140, top: 560, width: 800, height: 760 },
    svg: `<svg viewBox="0 0 200 190"><path d="M0 190 Q100 130 200 190 Z" fill="#8a6a4a"/>${[[100, 30, 1], [48, 70, .75], [152, 70, .75]].map(([x, y, k]) => `<rect x="${x - 4 * k}" y="${y}" width="${8 * k}" height="${150 - y}" fill="#5a3a1a"/><rect x="${x - 26 * k}" y="${y + 18 * k}" width="${52 * k}" height="${8 * k}" fill="#5a3a1a"/>`).join('')}
      <circle cx="100" cy="40" r="22" fill="#FFF1A8" opacity=".25"/></svg>`,
  },
  tomb: {
    hi: ['कब्र', 'समाधि'], en: ['tomb', 'grave'], layer: 'back', motion: 'glow', wideScale: 0.9,
    place: { left: 160, top: 1080, width: 760, height: 560 },
    svg: `<svg viewBox="0 0 160 118"><path d="M10 118 Q10 20 80 14 Q150 20 150 118 Z" fill="#9a8a7a"/><path d="M52 118 Q52 64 80 62 Q108 64 108 118 Z" fill="#2a2018"/>
      <circle cx="80" cy="90" r="22" fill="#FFF6D6" opacity=".35"/><circle cx="132" cy="100" r="18" fill="#8a7a6a"/><circle cx="132" cy="100" r="18" fill="none" stroke="#6a5a4a" stroke-width="2"/></svg>`,
  },
  loaves: {
    hi: ['पाँच रोटियाँ', 'रोटियाँ'], en: ['loaves', 'five loaves', 'bread and fish', 'two fish'], layer: 'front', motion: 'glow',
    place: { left: 400, top: 1430, width: 300, height: 200 },
    svg: `<svg viewBox="0 0 100 66"><path d="M10 34 Q50 70 90 34 Z" fill="#B08A5A"/>${[[30, 30], [46, 26], [62, 30]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="6" fill="#E2B070"/>`).join('')}
      <path d="M68 24 q10 -6 18 0 q-8 6 -18 0 z" fill="#9AB0C0"/><path d="M70 30 q10 -6 18 0 q-8 6 -18 0 z" fill="#9AB0C0"/></svg>`,
  },
  jars: {
    hi: ['घड़े', 'मटके'], en: ['jars', 'water into wine'], layer: 'front', motion: 'glow',
    place: { left: 340, top: 1400, width: 400, height: 230 },
    svg: `<svg viewBox="0 0 120 70">${[20, 50, 80, 105].map((x, i) => `<path d="M${x - 10} 22 q-4 30 4 44 h12 q8 -14 4 -44 z" fill="#C9A87A"/><ellipse cx="${x}" cy="22" rx="10" ry="3" fill="${i % 2 ? '#8B1E2B' : '#9AD3F0'}"/>`).join('')}</svg>`,
  },
  dove: {
    hi: ['कबूतर'], en: ['dove', 'Spirit descends', 'like a dove'], layer: 'back', motion: 'float',
    place: { left: 440, top: 520, width: 220, height: 180 },
    svg: `<svg viewBox="0 0 80 64"><circle cx="40" cy="32" r="30" fill="#FFF6D6" opacity=".35"/><ellipse cx="40" cy="36" rx="16" ry="8" fill="#FFFFFF"/><circle cx="54" cy="30" r="6" fill="#FFFFFF"/><polygon points="59,30 65,31 59,33" fill="#F2C230"/>
      <path d="M34 34 Q20 6 6 14 Q22 18 30 38 Z" fill="#F2F2F2"/><path d="M44 34 Q54 6 70 12 Q54 18 48 38 Z" fill="#F2F2F2"/></svg>`,
  },
  supper: {
    hi: ['अंतिम भोज'], en: ['Last Supper', 'supper', 'bread and the cup', 'the cup'], layer: 'front', motion: 'none', wideScale: 0.95,
    place: { left: 60, top: 1380, width: 960, height: 260 },
    svg: `<svg viewBox="0 0 300 80"><rect x="10" y="30" width="280" height="12" fill="#8a5a2a"/><rect x="10" y="40" width="280" height="6" fill="#F2EEE6"/>${[40, 260].map((x) => `<rect x="${x}" y="46" width="8" height="34" fill="#6a4a2a"/>`).join('')}
      ${[[80, 22], [150, 18], [220, 22]].map(([x, y]) => `<ellipse cx="${x}" cy="${y + 8}" rx="14" ry="5" fill="#E2B070"/>`).join('')}<path d="M142 6 h16 l-3 18 h-10 z" fill="#C9962A"/><rect x="148" y="24" width="4" height="6" fill="#C9962A"/></svg>`,
  },
  palms: {
    hi: ['खजूर की डालियाँ'], en: ['palm branches', 'palm', 'Hosanna'], layer: 'front', motion: 'float',
    place: { left: -20, top: 1150, width: 1120, height: 480 },
    svg: `<svg viewBox="0 0 300 130">${[20, 70, 230, 280].map((x, i) => `<path d="M${x} 130 Q${x + (i < 2 ? 10 : -10)} 70 ${x + (i < 2 ? 30 : -30)} 20" fill="none" stroke="#5E8A3A" stroke-width="3"/>${Array.from({ length: 7 }, (_, k) => { const y = 120 - k * 14; const xx = x + (i < 2 ? 1 : -1) * k * 4; return `<path d="M${xx} ${y} l${(i < 2 ? 1 : -1) * 16} -8 M${xx} ${y} l${(i < 2 ? -1 : 1) * 12} -10" stroke="#7FB04A" stroke-width="3"/>`; }).join('')}`).join('')}</svg>`,
  },
  net: {
    hi: ['जाल'], en: ['nets', 'net', 'catch of fish', 'fishing'], layer: 'front', motion: 'float',
    place: { left: 220, top: 1400, width: 640, height: 230 },
    svg: `<svg viewBox="0 0 200 72"><path d="M10 10 Q100 80 190 10" fill="none" stroke="#C9A87A" stroke-width="2"/>${Array.from({ length: 9 }, (_, i) => `<line x1="${20 + i * 20}" y1="12" x2="${30 + i * 16}" y2="58" stroke="#C9A87A" stroke-width="1.2"/>`).join('')}
      ${[[60, 40], [90, 50], [120, 46], [140, 36]].map(([x, y]) => `<path d="M${x} ${y} q8 -5 16 0 q-8 5 -16 0 z" fill="#9AB0C0"/>`).join('')}</svg>`,
  },
  crowd: {
    hi: ['भीड़'], en: ['crowd', 'crowds', 'five thousand', 'the people'], layer: 'back', motion: 'none',
    place: { left: -40, top: 1180, width: 1160, height: 420 },
    svg: `<svg viewBox="0 0 300 108">${Array.from({ length: 18 }, (_, i) => { const x = 8 + i * 16.5; const y = 40 + (i % 3) * 12; const c = ['#C9B08A', '#8a7a9a', '#B07A5A', '#6A8A9A'][i % 4]; return `<g opacity=".85"><circle cx="${x}" cy="${y}" r="7" fill="#C99A72"/><path d="M${x - 8} ${y + 2} Q${x} ${y - 12} ${x + 8} ${y + 2}" fill="${c}"/><rect x="${x - 7}" y="${y + 7}" width="14" height="34" rx="4" fill="${c}"/></g>`; }).join('')}</svg>`,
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
    if ([...p.hi, ...(p.en || [])].some((name) => {
      const parts = name.split(/\s+/);
      return tokens.some((_, i) => parts.every((w, j) => tokens[i + j] === w));
    })) out.push(key);
  }
  return out.slice(0, 2);
}

module.exports = { PROPS, PROP_KEYS, propsIn };
