/**
 * Flat layered backdrops for the explainer Shorts, drawn on a 180x320 grid
 * (scaled x6 to 1080x1920), in the reference reels' look. `id` prefixes the
 * gradient ids and the animated groups (`<id>-rays` on sunburst).
 */

function rng(seed) {
  let r = seed;
  return () => (r = (r * 9301 + 49297) % 233280) / 233280;
}
function stars(n, seed, maxY = 200) {
  const R = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${(R() * 180).toFixed(1)}" cy="${(R() * maxY).toFixed(1)}" r="${i % 3 ? 0.5 : 0.9}" fill="#fff" opacity=".85"/>`;
  return s;
}
const lin = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rad = (id, cx, cy, r, stops) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
const moon = (x = 135, y = 70) => `<circle cx="${x}" cy="${y}" r="11" fill="#FFF6D6"/><circle cx="${x}" cy="${y}" r="22" fill="#FFF6D6" opacity=".12"/>`;
// Darkens the caption band at the top of light backdrops so captions stay readable.
const topBand = (id, c = '#5a1f0e') => `<defs>${lin(`${id}gT`, [[0, c, .92], [.75, c, .7], [1, c, 0]])}</defs><rect width="180" height="95" fill="url(#${id}gT)"/>`;

const BACKGROUNDS = {
  night: (id) => `<defs>${rad(`${id}g`, '70%', '25%', '80%', [[0, '#4B2A86'], [.65, '#140F3A']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/>${stars(60, 7)}${moon()}
    <polygon points="0,250 40,225 90,245 140,220 180,240 180,320 0,320" fill="#1d1540"/><rect y="262" width="180" height="58" fill="#120d30"/>`,
  dusk: (id) => `<defs>${lin(`${id}g`, [[0, '#C77B5A'], [.55, '#D9906A'], [1, '#D9A760']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/><polygon points="20,190 75,85 130,190" fill="#A8706A"/><polygon points="60,85 75,85 70,95 64,97" fill="#F3E1D6"/><polygon points="95,190 145,110 190,190" fill="#9a6662"/>
    ${Array.from({ length: 12 }, (_, i) => `<line x1="${8 + i * 15}" y1="178" x2="${8 + i * 15}" y2="200" stroke="#7a4a3a" stroke-width="1"/><polygon points="${8 + i * 15},178 ${16 + i * 15},181 ${8 + i * 15},184" fill="${i % 2 ? '#E0A030' : '#C8402A'}"/>`).join('')}
    <rect y="200" width="180" height="120" fill="#D4A266"/>${topBand(id)}`,
  battlefield: (id) => `<defs>${lin(`${id}g`, [[0, '#5a2c3c'], [.6, '#B5523B']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/><polygon points="0,215 50,180 100,205 150,175 180,195 180,320 0,320" fill="#7a3a2e"/>
    <rect y="228" width="180" height="92" fill="#B98552"/>
    <line x1="20" y1="290" x2="45" y2="270" stroke="#4a2c18" stroke-width="2"/><line x1="140" y1="300" x2="165" y2="285" stroke="#4a2c18" stroke-width="2"/>
    <path d="M120 296 q12 -14 24 0" fill="none" stroke="#5a341c" stroke-width="2"/><circle cx="160" cy="60" r="9" fill="#F2B56B" opacity=".8"/>`,
  palace: () => `<rect width="180" height="320" fill="#7a3a22"/><rect x="0" y="0" width="180" height="14" fill="#E0A030"/>
    ${Array.from({ length: 12 }, (_, i) => `<polygon points="${i * 15},14 ${i * 15 + 15},14 ${i * 15 + 7.5},24" fill="${i % 2 ? '#C8402A' : '#F2C230'}"/>`).join('')}
    <rect x="10" y="24" width="18" height="240" fill="#A8643A"/><rect x="152" y="24" width="18" height="240" fill="#A8643A"/>
    <rect y="250" width="180" height="70" fill="#5c2c18"/><polygon points="70,250 110,250 140,320 40,320" fill="#B0283A"/>`,
  glow: (id) => `<defs>${rad(`${id}g`, '50%', '40%', '60%', [[0, '#B5523B'], [.6, '#4a1d2c'], [1, '#2a1022']])}</defs><rect width="180" height="320" fill="url(#${id}g)"/>`,
  sunburst: (id) => `<defs>${rad(`${id}g`, '50%', '60%', '70%', [[0, '#FFF1CF'], [1, '#E8964F']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/><g id="${id}-rays">${Array.from({ length: 18 }, (_, i) => `<polygon points="90,190 ${(90 + 300 * Math.cos(i * 0.349)).toFixed(1)},${(190 + 300 * Math.sin(i * 0.349)).toFixed(1)} ${(90 + 300 * Math.cos(i * 0.349 + 0.17)).toFixed(1)},${(190 + 300 * Math.sin(i * 0.349 + 0.17)).toFixed(1)}" fill="#F7D9A0" opacity=".6"/>`).join('')}</g>
    <rect y="262" width="180" height="58" fill="#C9783E" opacity=".5"/>${topBand(id)}`,
  lanka: () => `<rect width="180" height="320" fill="#140F3A"/>${stars(40, 3)}
    ${[[10, 200, 22, 60], [34, 170, 18, 90], [54, 150, 26, 110], [82, 120, 20, 140], [104, 160, 24, 100], [130, 185, 20, 75], [152, 205, 24, 55]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#C9962A"/><polygon points="${x},${y} ${x + w / 2},${y - 14} ${x + w},${y}" fill="#F2C230"/>`).join('')}
    <rect y="260" width="180" height="60" fill="#3a2a0a"/>`,
  kailash: (id) => `<defs>${lin(`${id}g`, [[0, '#1B2350'], [1, '#3E4E8A']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/>${stars(40, 5, 120)}${moon(40, 60)}
    <polygon points="30,250 95,95 160,250" fill="#5C6BA8"/><polygon points="80,130 95,95 110,130 100,124 90,132" fill="#F3F6FF"/>
    <polygon points="-20,260 30,180 80,260" fill="#4A5890"/><polygon points="110,260 160,175 210,260" fill="#4A5890"/>
    <rect y="252" width="180" height="68" fill="#2A3366"/>`,
  forest: (id) => `<defs>${lin(`${id}g`, [[0, '#2E5A4A'], [1, '#7FB07A']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/>
    ${[[10, 150, 26], [40, 130, 30], [80, 145, 28], [118, 125, 32], [158, 150, 26]].map(([x, y, r]) => `<rect x="${x - 4}" y="${y}" width="8" height="${260 - y}" fill="#5A3A22"/><circle cx="${x}" cy="${y}" r="${r}" fill="#2F6B3A"/><circle cx="${x + 8}" cy="${y - 10}" r="${r * .6}" fill="#3E8A4A"/>`).join('')}
    <rect y="250" width="180" height="70" fill="#4E7A3A"/>${topBand(id, '#163024')}`,
  river: (id) => `<defs>${lin(`${id}g`, [[0, '#F2B56B'], [.5, '#F7D9A0'], [1, '#F7D9A0']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/><circle cx="130" cy="90" r="16" fill="#FFF1CF"/>
    <polygon points="0,190 60,170 120,185 180,165 180,215 0,215" fill="#C9A06A"/>
    <rect y="210" width="180" height="60" fill="#3E7FB0"/>${[0, 1, 2, 3].map((i) => `<line x1="${10 + i * 45}" y1="${228 + (i % 2) * 14}" x2="${40 + i * 45}" y2="${228 + (i % 2) * 14}" stroke="#9AD3F0" stroke-width="2"/>`).join('')}
    <rect y="268" width="180" height="52" fill="#B98552"/>${[20, 60, 100, 140].map((x) => `<rect x="${x}" y="262" width="14" height="6" fill="#8a6a3a"/>`).join('')}${topBand(id)}`,
  temple: (id) => `<defs>${lin(`${id}g`, [[0, '#E8964F'], [1, '#F7D9A0']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/>
    <polygon points="60,250 60,150 90,90 120,150 120,250" fill="#F2EEE6"/><polygon points="72,150 90,112 108,150" fill="#E2C48A"/>
    <rect x="80" y="200" width="20" height="50" fill="#7a3a22"/><polygon points="86,90 90,70 94,90" fill="#F2C230"/><polygon points="90,70 104,74 90,78" fill="#E8842A"/>
    <rect y="250" width="180" height="70" fill="#C9A06A"/>${[20, 40, 140, 160].map((x) => `<ellipse cx="${x}" cy="262" rx="5" ry="2.5" fill="#B5523B"/><path d="M${x} 258 q-2 -5 0 -8 q2 3 0 8 z" fill="#FFB347"/>`).join('')}${topBand(id)}`,
  ocean: (id) => `<defs>${lin(`${id}g`, [[0, '#2A2A6A'], [1, '#6A7AC8']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/>${stars(30, 9, 140)}
    <rect y="230" width="180" height="90" fill="#EAF2FF"/>${[0, 1, 2].map((i) => `<path d="M0 ${238 + i * 18} q22 -8 45 0 t45 0 t45 0 t45 0" fill="none" stroke="#C9DAF5" stroke-width="3"/>`).join('')}`,
  heaven: (id) => `<defs>${rad(`${id}g`, '50%', '35%', '75%', [[0, '#FFF6D6'], [.6, '#F7C873'], [1, '#E8964F']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/>
    ${[[30, 230, 30], [80, 245, 36], [140, 232, 32], [10, 270, 28], [110, 275, 40], [170, 268, 26]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFFFFF" opacity=".92"/>`).join('')}
    <rect y="270" width="180" height="50" fill="#FFFFFF"/>${topBand(id, '#6a3a10')}`,
  village: (id) => `<defs>${lin(`${id}g`, [[0, '#9FD0E8'], [1, '#F2E2B8']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/><circle cx="140" cy="70" r="14" fill="#FFE08A"/>
    ${[[14, 200], [70, 192], [128, 204]].map(([x, y]) => `<rect x="${x}" y="${y}" width="40" height="44" fill="#D9A760"/><polygon points="${x - 6},${y} ${x + 20},${y - 22} ${x + 46},${y}" fill="#8a5a2a"/><rect x="${x + 15}" y="${y + 20}" width="10" height="24" fill="#5c3418"/>`).join('')}
    <rect y="244" width="180" height="76" fill="#A8C46A"/>${topBand(id, '#2a3a5a')}`,
  sea: (id) => `<defs>${lin(`${id}g`, [[0, '#F2B56B'], [.45, '#7FB0D8'], [1, '#2E6FA8']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/><circle cx="40" cy="80" r="14" fill="#FFF1CF"/>
    <polygon points="110,158 130,140 150,150 172,136 190,158" fill="#5A6A8A" opacity=".7"/>
    <rect y="156" width="180" height="100" fill="#2E6FA8"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M0 ${172 + i * 16} q22 -7 45 0 t45 0 t45 0 t45 0" fill="none" stroke="#9AD3F0" stroke-width="2" opacity=".8"/>`).join('')}
    <path d="M0 262 Q90 246 180 262 L180 320 L0 320 Z" fill="#E2C48A"/>${topBand(id, '#5a2a10')}`,
  jerusalem: (id) => `<defs>${lin(`${id}g`, [[0, '#E8A060'], [.6, '#F2D0A0'], [1, '#E2C48A']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/><circle cx="140" cy="70" r="13" fill="#FFF1CF"/>
    <rect x="0" y="176" width="180" height="70" fill="#D9C09A"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 15 + 2}" y="168" width="9" height="10" fill="#D9C09A"/>`).join('')}
    <rect x="60" y="112" width="60" height="66" fill="#EDE0C8"/><rect x="66" y="100" width="48" height="14" fill="#F2C230"/><polygon points="62,112 90,84 118,112" fill="#E8D6B0"/>
    ${[70, 84, 98, 112].map((x) => `<rect x="${x - 2}" y="122" width="5" height="40" fill="#C9B08A"/>`).join('')}<rect x="80" y="196" width="20" height="30" rx="10" fill="#6a4a2a"/>
    ${[[16, 140], [150, 146]].map(([x, y]) => `<rect x="${x}" y="${y}" width="16" height="32" fill="#E2D2B0"/><rect x="${x + 5}" y="${y + 6}" width="5" height="7" fill="#8a6a4a"/>`).join('')}
    <rect y="246" width="180" height="74" fill="#C9A87A"/>${topBand(id, '#5a3a1a')}`,
  desert: (id) => `<defs>${lin(`${id}g`, [[0, '#F2B56B'], [1, '#F7D9A0']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/><circle cx="130" cy="80" r="18" fill="#FFF6D6"/>
    <path d="M0 210 Q50 180 100 205 T180 196 L180 320 L0 320 Z" fill="#E2B070"/><path d="M0 250 Q60 226 120 248 T180 240 L180 320 L0 320 Z" fill="#D9A060"/>
    <rect x="148" y="200" width="4" height="40" fill="#5E8A4A"/><rect x="142" y="210" width="16" height="4" rx="2" fill="#5E8A4A"/>${topBand(id, '#6a3a10')}`,
  yamlok: (id) => `<defs>${rad(`${id}g`, '50%', '55%', '70%', [[0, '#7A1F1F'], [1, '#1a0a14']])}</defs>
    <rect width="180" height="320" fill="url(#${id}g)"/>
    ${[18, 50, 130, 162].map((x) => `<rect x="${x - 7}" y="90" width="14" height="170" fill="#2a1420"/>`).join('')}
    <path d="M60 260 v-90 a30 30 0 0 1 60 0 v90 z" fill="#3a1a24"/><path d="M70 260 v-80 a20 20 0 0 1 40 0 v80 z" fill="#FF8A3A" opacity=".55"/>
    <rect y="260" width="180" height="60" fill="#1a0a14"/>`,
};

const BG_KEYS = Object.keys(BACKGROUNDS);
const LIGHT_BGS = new Set(['sunburst', 'forest', 'river', 'temple', 'heaven', 'village', 'dusk', 'sea', 'jerusalem', 'desert']);

function backgroundSVG(key, id) {
  return (BACKGROUNDS[key] || BACKGROUNDS.night)(id);
}

module.exports = { backgroundSVG, BG_KEYS, LIGHT_BGS };
