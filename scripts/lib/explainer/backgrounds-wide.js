/**
 * The 15 explainer backdrops redrawn for 16:9 long videos, on a 320x180 grid
 * (scaled x6 to 1920x1080). Same keys, palette and paper-cut look as
 * backgrounds.js; the floor line sits at y ~150 so characters stand on it.
 * `id` prefixes gradient ids and the animated `<id>-rays` group (sunburst,
 * rotated about 160 110).
 */
function rng(seed) {
  let r = seed;
  return () => (r = (r * 9301 + 49297) % 233280) / 233280;
}
function stars(n, seed, maxY = 120) {
  const R = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${(R() * 320).toFixed(1)}" cy="${(R() * maxY).toFixed(1)}" r="${i % 3 ? 0.45 : 0.8}" fill="#fff" opacity=".85"/>`;
  return s;
}
const lin = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rad = (id, cx, cy, r, stops) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
const moon = (x = 232, y = 40) => `<circle cx="${x}" cy="${y}" r="10" fill="#FFF6D6"/><circle cx="${x}" cy="${y}" r="20" fill="#FFF6D6" opacity=".12"/>`;

const WIDE = {
  night: (id) => `<defs>${rad(`${id}g`, '75%', '20%', '90%', [[0, '#4B2A86'], [.65, '#140F3A']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/>${stars(90, 7)}${moon()}
    <polygon points="0,140 60,120 130,136 200,114 260,132 320,118 320,180 0,180" fill="#1d1540"/><rect y="150" width="320" height="30" fill="#120d30"/>`,
  dusk: (id) => `<defs>${lin(`${id}g`, [[0, '#C77B5A'], [.6, '#D9906A'], [1, '#D9A760']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/><polygon points="30,120 100,40 170,120" fill="#A8706A"/><polygon points="88,40 100,40 96,48 90,50" fill="#F3E1D6"/>
    <polygon points="140,120 220,58 300,120" fill="#9a6662"/><polygon points="250,120 300,80 340,120" fill="#A8706A"/>
    ${Array.from({ length: 22 }, (_, i) => `<line x1="${6 + i * 15}" y1="112" x2="${6 + i * 15}" y2="128" stroke="#7a4a3a" stroke-width="1"/><polygon points="${6 + i * 15},112 ${13 + i * 15},115 ${6 + i * 15},118" fill="${i % 2 ? '#E0A030' : '#C8402A'}"/>`).join('')}
    <rect y="128" width="320" height="52" fill="#D4A266"/>`,
  battlefield: (id) => `<defs>${lin(`${id}g`, [[0, '#5a2c3c'], [.7, '#B5523B']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/><polygon points="0,128 70,100 150,120 230,96 320,116 320,180 0,180" fill="#7a3a2e"/>
    <rect y="138" width="320" height="42" fill="#B98552"/><circle cx="280" cy="34" r="9" fill="#F2B56B" opacity=".8"/>
    <line x1="30" y1="170" x2="55" y2="152" stroke="#4a2c18" stroke-width="2"/><line x1="250" y1="172" x2="276" y2="158" stroke="#4a2c18" stroke-width="2"/><path d="M200 170 q12 -14 24 0" fill="none" stroke="#5a341c" stroke-width="2"/>`,
  palace: () => `<rect width="320" height="180" fill="#7a3a22"/><rect width="320" height="10" fill="#E0A030"/>
    ${Array.from({ length: 22 }, (_, i) => `<polygon points="${i * 15},10 ${i * 15 + 15},10 ${i * 15 + 7.5},18" fill="${i % 2 ? '#C8402A' : '#F2C230'}"/>`).join('')}
    ${[16, 80, 228, 292].map((x) => `<rect x="${x - 7}" y="18" width="14" height="132" fill="#A8643A"/><rect x="${x - 9}" y="18" width="18" height="6" fill="#C9962A"/>`).join('')}
    <rect y="148" width="320" height="32" fill="#5c2c18"/><polygon points="140,148 180,148 214,180 106,180" fill="#B0283A"/>
    <rect x="138" y="96" width="44" height="52" rx="4" fill="#C9962A"/><rect x="144" y="84" width="32" height="16" rx="6" fill="#B0283A"/>`,
  glow: (id) => `<defs>${rad(`${id}g`, '50%', '45%', '65%', [[0, '#B5523B'], [.6, '#4a1d2c'], [1, '#2a1022']])}</defs><rect width="320" height="180" fill="url(#${id}g)"/>`,
  sunburst: (id) => `<defs>${rad(`${id}g`, '50%', '60%', '75%', [[0, '#FFF1CF'], [1, '#E8964F']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/><g id="${id}-rays">${Array.from({ length: 22 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 22;
      return `<polygon points="160,110 ${(160 + 400 * Math.cos(a)).toFixed(1)},${(110 + 400 * Math.sin(a)).toFixed(1)} ${(160 + 400 * Math.cos(a + 0.14)).toFixed(1)},${(110 + 400 * Math.sin(a + 0.14)).toFixed(1)}" fill="#F7D9A0" opacity=".6"/>`;
    }).join('')}</g><rect y="150" width="320" height="30" fill="#C9783E" opacity=".5"/>`,
  lanka: () => `<rect width="320" height="180" fill="#140F3A"/>${stars(60, 3)}
    ${[[10, 110, 24, 40], [38, 92, 20, 58], [62, 80, 28, 70], [94, 64, 22, 86], [120, 84, 26, 66], [150, 70, 30, 80], [184, 90, 22, 60], [210, 76, 26, 74], [240, 96, 22, 54], [266, 86, 26, 64], [296, 104, 22, 46]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#C9962A"/><polygon points="${x},${y} ${x + w / 2},${y - 12} ${x + w},${y}" fill="#F2C230"/>`).join('')}
    <rect y="150" width="320" height="30" fill="#3a2a0a"/>`,
  kailash: (id) => `<defs>${lin(`${id}g`, [[0, '#1B2350'], [1, '#3E4E8A']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/>${stars(60, 5, 80)}${moon(50, 30)}
    <polygon points="90,150 170,34 250,150" fill="#5C6BA8"/><polygon points="156,54 170,34 184,54 176,50 166,56" fill="#F3F6FF"/>
    <polygon points="-20,154 50,88 120,154" fill="#4A5890"/><polygon points="220,154 290,84 360,154" fill="#4A5890"/><rect y="148" width="320" height="32" fill="#2A3366"/>`,
  forest: (id) => `<defs>${lin(`${id}g`, [[0, '#2E5A4A'], [1, '#7FB07A']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/>
    ${[[14, 70, 26], [56, 56, 30], [100, 72, 26], [222, 60, 30], [266, 74, 26], [306, 58, 28]].map(([x, y, r]) => `<rect x="${x - 4}" y="${y}" width="8" height="${150 - y}" fill="#5A3A22"/><circle cx="${x}" cy="${y}" r="${r}" fill="#2F6B3A"/><circle cx="${x + 8}" cy="${y - 10}" r="${r * .6}" fill="#3E8A4A"/>`).join('')}
    <rect y="146" width="320" height="34" fill="#4E7A3A"/>`,
  river: (id) => `<defs>${lin(`${id}g`, [[0, '#F2B56B'], [.6, '#F7D9A0']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/><circle cx="250" cy="42" r="14" fill="#FFF1CF"/>
    <polygon points="0,100 90,84 190,98 320,80 320,116 0,116" fill="#C9A06A"/><rect y="112" width="320" height="32" fill="#3E7FB0"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<line x1="${10 + i * 54}" y1="${122 + (i % 2) * 10}" x2="${40 + i * 54}" y2="${122 + (i % 2) * 10}" stroke="#9AD3F0" stroke-width="2"/>`).join('')}
    <rect y="142" width="320" height="38" fill="#B98552"/>${[30, 80, 230, 280].map((x) => `<rect x="${x}" y="138" width="14" height="5" fill="#8a6a3a"/>`).join('')}`,
  temple: (id) => `<defs>${lin(`${id}g`, [[0, '#E8964F'], [1, '#F7D9A0']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/>
    <polygon points="130,150 130,80 160,30 190,80 190,150" fill="#F2EEE6"/><polygon points="142,80 160,46 178,80" fill="#E2C48A"/>
    <rect x="150" y="116" width="20" height="34" fill="#7a3a22"/><polygon points="156,30 160,12 164,30" fill="#F2C230"/><polygon points="160,12 174,16 160,20" fill="#E8842A"/>
    <polygon points="70,150 70,110 88,86 106,110 106,150" fill="#EDE6DA"/><polygon points="214,150 214,110 232,86 250,110 250,150" fill="#EDE6DA"/>
    <rect y="148" width="320" height="32" fill="#C9A06A"/>`,
  ocean: (id) => `<defs>${lin(`${id}g`, [[0, '#2A2A6A'], [1, '#6A7AC8']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/>${stars(50, 9, 90)}
    <rect y="118" width="320" height="62" fill="#EAF2FF"/>${[0, 1, 2].map((i) => `<path d="M0 ${126 + i * 16} q26 -8 53 0 t53 0 t53 0 t53 0 t53 0 t53 0" fill="none" stroke="#C9DAF5" stroke-width="3"/>`).join('')}`,
  heaven: (id) => `<defs>${rad(`${id}g`, '50%', '30%', '80%', [[0, '#FFF6D6'], [.6, '#F7C873'], [1, '#E8964F']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/>
    ${[[30, 140, 30], [90, 150, 36], [160, 140, 32], [230, 150, 36], [295, 140, 30], [60, 168, 30], [200, 170, 34]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFFFFF" opacity=".92"/>`).join('')}<rect y="160" width="320" height="20" fill="#FFFFFF"/>`,
  village: (id) => `<defs>${lin(`${id}g`, [[0, '#9FD0E8'], [1, '#F2E2B8']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/><circle cx="270" cy="34" r="13" fill="#FFE08A"/>
    ${[[14, 104], [70, 96], [216, 102], [270, 98]].map(([x, y]) => `<rect x="${x}" y="${y}" width="40" height="44" fill="#D9A760"/><polygon points="${x - 6},${y} ${x + 20},${y - 22} ${x + 46},${y}" fill="#8a5a2a"/><rect x="${x + 15}" y="${y + 20}" width="10" height="24" fill="#5c3418"/>`).join('')}
    <rect y="146" width="320" height="34" fill="#A8C46A"/>`,
  sea: (id) => `<defs>${lin(`${id}g`, [[0, '#F2B56B'], [.5, '#7FB0D8'], [1, '#2E6FA8']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/><circle cx="60" cy="36" r="13" fill="#FFF1CF"/>
    <polygon points="210,92 238,74 262,84 292,70 330,92" fill="#5A6A8A" opacity=".7"/>
    <rect y="90" width="320" height="52" fill="#2E6FA8"/>${[0, 1, 2].map((i) => `<path d="M0 ${102 + i * 13} q26 -6 53 0 t53 0 t53 0 t53 0 t53 0 t53 0" fill="none" stroke="#9AD3F0" stroke-width="2" opacity=".8"/>`).join('')}
    <path d="M0 146 Q160 136 320 146 L320 180 L0 180 Z" fill="#E2C48A"/>`,
  jerusalem: (id) => `<defs>${lin(`${id}g`, [[0, '#E8A060'], [.6, '#F2D0A0'], [1, '#E2C48A']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/><circle cx="250" cy="34" r="12" fill="#FFF1CF"/>
    <rect y="100" width="320" height="48" fill="#D9C09A"/>${Array.from({ length: 22 }, (_, i) => `<rect x="${i * 15 + 2}" y="94" width="9" height="8" fill="#D9C09A"/>`).join('')}
    <rect x="120" y="50" width="80" height="52" fill="#EDE0C8"/><rect x="128" y="40" width="64" height="12" fill="#F2C230"/><polygon points="122,50 160,24 198,50" fill="#E8D6B0"/>
    ${[134, 150, 166, 182].map((x) => `<rect x="${x - 2}" y="58" width="5" height="34" fill="#C9B08A"/>`).join('')}
    ${[[30, 70], [70, 80], [240, 74], [280, 82]].map(([x, y]) => `<rect x="${x}" y="${y}" width="18" height="${100 - y}" fill="#E2D2B0"/><rect x="${x + 6}" y="${y + 6}" width="5" height="7" fill="#8a6a4a"/>`).join('')}
    <rect y="146" width="320" height="34" fill="#C9A87A"/>`,
  desert: (id) => `<defs>${lin(`${id}g`, [[0, '#F2B56B'], [1, '#F7D9A0']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/><circle cx="240" cy="40" r="16" fill="#FFF6D6"/>
    <path d="M0 118 Q80 96 160 116 T320 108 L320 180 L0 180 Z" fill="#E2B070"/><path d="M0 146 Q100 130 200 146 T320 140 L320 180 L0 180 Z" fill="#D9A060"/>`,
  yamlok: (id) => `<defs>${rad(`${id}g`, '50%', '55%', '70%', [[0, '#7A1F1F'], [1, '#1a0a14']])}</defs>
    <rect width="320" height="180" fill="url(#${id}g)"/>${[20, 70, 250, 300].map((x) => `<rect x="${x - 7}" y="30" width="14" height="120" fill="#2a1420"/>`).join('')}
    <path d="M130 150 v-70 a30 30 0 0 1 60 0 v70 z" fill="#3a1a24"/><path d="M140 150 v-62 a20 20 0 0 1 40 0 v62 z" fill="#FF8A3A" opacity=".55"/><rect y="150" width="320" height="30" fill="#1a0a14"/>`,
};

function backgroundWideSVG(key, id) {
  return (WIDE[key] || WIDE.night)(id);
}

module.exports = { backgroundWideSVG };
