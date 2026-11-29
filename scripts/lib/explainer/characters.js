/**
 * Code-drawn flat characters for the explainer Shorts, in the paper-cut look
 * of the reference reels (video-studio/References) and the Lakshman-Ravan
 * reel: geometric limbs, no outlines, solid colours, a round face with big
 * white eyes, a gold crown.
 *
 * Every figure is an SVG on a 120x220 box with its feet at the bottom. One
 * parametric builder draws the people and deities from a spec (skin,
 * clothes, crown, head type, arms, what they hold, extras); a few figures
 * that aren't people (Gajendra, Nandi, Kaliya) have their own drawers.
 *
 * `ids` names the parts the renderer animates: `mouth` (talking), `arm`
 * (the raised arm of the talk pose). Everything is deterministic.
 */

const GOLD = '#F2C230';
const DARK = '#1a1230';

// ---------- small parts ----------
function eyes(cx, cy, r, { angry = false } = {}) {
  const brow = angry
    ? `<line x1="${cx - r * .6}" y1="${cy - r * .42}" x2="${cx - r * .12}" y2="${cy - r * .25}" stroke="#111" stroke-width="1.6"/><line x1="${cx + r * .6}" y1="${cy - r * .42}" x2="${cx + r * .12}" y2="${cy - r * .25}" stroke="#111" stroke-width="1.6"/>`
    : '';
  return `<ellipse cx="${cx - r * .35}" cy="${cy}" rx="${r * .22}" ry="${r * .27}" fill="#fff"/><ellipse cx="${cx + r * .35}" cy="${cy}" rx="${r * .22}" ry="${r * .27}" fill="#fff"/>
  <circle cx="${cx - r * .3}" cy="${cy + 1}" r="${r * .11}" fill="#111"/><circle cx="${cx + r * .4}" cy="${cy + 1}" r="${r * .11}" fill="#111"/>${brow}`;
}
const mouth = (cx, y, w, id) => `<rect${id ? ` id="${id}"` : ''} x="${cx - w / 2}" y="${y}" width="${w}" height="1.4" rx=".7" fill="#5a1a1a"/>`;

function crown(kind, cx, cy, r, { color = GOLD, hair = DARK } = {}) {
  switch (kind) {
    case 'mukut': case 'tall':
      return `<polygon points="${cx - r * .8},${cy - r * .85} ${cx + r * .8},${cy - r * .85} ${cx + r * .55},${cy - r * (kind === 'tall' ? 2.1 : 1.75)} ${cx},${cy - r * (kind === 'tall' ? 2.7 : 2.25)} ${cx - r * .55},${cy - r * (kind === 'tall' ? 2.1 : 1.75)}" fill="${color}"/>
        <circle cx="${cx}" cy="${cy - r * 1.35}" r="${r * .18}" fill="#C8402A"/>`;
    case 'jata': // Shiva's matted hair bun
      return `<ellipse cx="${cx}" cy="${cy - r * 1.35}" rx="${r * .55}" ry="${r * .7}" fill="${hair}"/><rect x="${cx - r * .6}" y="${cy - r * 1.05}" width="${r * 1.2}" height="${r * .22}" fill="#8a6a3a"/>`;
    case 'bun':
      return `<circle cx="${cx}" cy="${cy - r * 1.1}" r="${r * .42}" fill="${hair}"/>`;
    case 'turban':
      return `<ellipse cx="${cx}" cy="${cy - r * .9}" rx="${r * 1.05}" ry="${r * .55}" fill="${color}"/><circle cx="${cx + r * .3}" cy="${cy - r * 1.1}" r="${r * .15}" fill="#C8402A"/>`;
    case 'veil': // a saree end over the head
      return `<path d="M${cx - r * 1.15} ${cy + r * 1.3} Q${cx - r * 1.3} ${cy - r * 1.5} ${cx} ${cy - r * 1.25} Q${cx + r * 1.3} ${cy - r * 1.5} ${cx + r * 1.15} ${cy + r * 1.3} Z" fill="${color}"/>`;
    case 'headcloth': // a draped head cloth with a band (first-century Judea)
      return `<path d="M${cx - r * 1.2} ${cy + r * 1.6} Q${cx - r * 1.35} ${cy - r * 1.4} ${cx} ${cy - r * 1.2} Q${cx + r * 1.35} ${cy - r * 1.4} ${cx + r * 1.2} ${cy + r * 1.6} L${cx + r * .9} ${cy + r * .2} Q${cx} ${cy - r * .9} ${cx - r * .9} ${cy + r * .2} Z" fill="${color}"/><rect x="${cx - r * .95}" y="${cy - r * .9}" width="${r * 1.9}" height="${r * .22}" fill="#6a4a2a"/>`;
    case 'priesthat':
      return `<path d="M${cx - r * .9} ${cy - r * .8} Q${cx} ${cy - r * 2.4} ${cx + r * .9} ${cy - r * .8} Z" fill="#F2F2F2"/><rect x="${cx - r * .9}" y="${cy - r * 1.05}" width="${r * 1.8}" height="${r * .3}" fill="${GOLD}"/>`;
    case 'laurel':
      return `<path d="M${cx - r} ${cy - r * .55} Q${cx} ${cy - r * 1.4} ${cx + r} ${cy - r * .55}" fill="none" stroke="#5E8A3A" stroke-width="3" stroke-dasharray="2 1.5"/>`;
    case 'helmet':
      return `<path d="M${cx - r * 1.05} ${cy - r * .2} Q${cx - r} ${cy - r * 1.5} ${cx} ${cy - r * 1.4} Q${cx + r} ${cy - r * 1.5} ${cx + r * 1.05} ${cy - r * .2} Z" fill="#9a9aa8"/><path d="M${cx - r * .4} ${cy - r * 1.4} Q${cx} ${cy - r * 2.5} ${cx + r * .4} ${cy - r * 1.4} Z" fill="#B0283A"/>`;
    case 'tiara':
      return `<polygon points="${cx - r * .7},${cy - r * .85} ${cx + r * .7},${cy - r * .85} ${cx + r * .45},${cy - r * 1.4} ${cx},${cy - r * 1.7} ${cx - r * .45},${cy - r * 1.4}" fill="${color}"/>`;
    default:
      return '';
  }
}

// Heads: a human face, or the animal head of Ganesha, Hanuman, Narasimha, Garuda, Varaha.
function head(spec, cx, cy, r, mouthId) {
  const skin = spec.skin;
  const hair = spec.hair || DARK;
  const angry = !!spec.angry;
  switch (spec.head) {
    case 'elephant':
      return `<ellipse cx="${cx - r * 1.05}" cy="${cy}" rx="${r * .55}" ry="${r * .75}" fill="${skin}" opacity=".9"/><ellipse cx="${cx + r * 1.05}" cy="${cy}" rx="${r * .55}" ry="${r * .75}" fill="${skin}" opacity=".9"/>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="${skin}"/>
        <path d="M${cx - r * .22} ${cy + r * .3} Q${cx - r * .3} ${cy + r * 1.6} ${cx + r * .35} ${cy + r * 1.9}" fill="none" stroke="${skin}" stroke-width="${r * .42}" stroke-linecap="round"/>
        <path d="M${cx + r * .3} ${cy + r * .55} l${r * .5} ${r * .35}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
        ${eyes(cx, cy - r * .15, r * .8)}${mouth(cx + r * .35, cy + r * .75, r * .3, mouthId)}`;
    case 'monkey':
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${skin}"/><ellipse cx="${cx}" cy="${cy + r * .4}" rx="${r * .72}" ry="${r * .5}" fill="#E8B07A"/>
        <circle cx="${cx - r * 1.02}" cy="${cy}" r="${r * .3}" fill="${skin}"/><circle cx="${cx + r * 1.02}" cy="${cy}" r="${r * .3}" fill="${skin}"/>
        ${eyes(cx, cy - r * .2, r)}${mouth(cx, cy + r * .55, r * .5, mouthId)}`;
    case 'lion':
      return `<circle cx="${cx}" cy="${cy}" r="${r * 1.45}" fill="#B8641E"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${skin}"/>
        <ellipse cx="${cx}" cy="${cy + r * .45}" rx="${r * .5}" ry="${r * .35}" fill="#F3D6A0"/>${eyes(cx, cy - r * .2, r, { angry: true })}
        ${mouth(cx, cy + r * .6, r * .55, mouthId)}<polygon points="${cx - r * .2},${cy + r * .62} ${cx - r * .1},${cy + r * .9} ${cx},${cy + r * .62}" fill="#fff"/>`;
    case 'eagle':
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#F3EDE2"/>${eyes(cx, cy - r * .2, r, { angry: true })}
        <polygon points="${cx - r * .2},${cy + r * .1} ${cx + r * .25},${cy + r * .1} ${cx + r * .05},${cy + r * .95}" fill="#E8A317"/>${mouth(cx, cy + r * .6, r * .2, mouthId)}`;
    case 'boar':
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${skin}"/><ellipse cx="${cx}" cy="${cy + r * .55}" rx="${r * .45}" ry="${r * .32}" fill="#8a7a8a"/>
        <circle cx="${cx - r * .15}" cy="${cy + r * .55}" r="1.2" fill="#222"/><circle cx="${cx + r * .15}" cy="${cy + r * .55}" r="1.2" fill="#222"/>
        <path d="M${cx - r * .5} ${cy + r * .7} q-3 -6 -1 -9 M${cx + r * .5} ${cy + r * .7} q3 -6 1 -9" stroke="#fff" stroke-width="2" fill="none"/>${eyes(cx, cy - r * .2, r)}${mouth(cx, cy + r * .9, r * .3, mouthId)}`;
    default: {
      const longHair = ''; // drawn behind the body by person()
      const beard = spec.beard ? `<path d="M${cx - r * .75} ${cy + r * .35} Q${cx} ${cy + r * 2} ${cx + r * .75} ${cy + r * .35} Q${cx} ${cy + r * .9} ${cx - r * .75} ${cy + r * .35} Z" fill="${spec.beard === 'white' ? '#F2F2F2' : '#2a2030'}"/>` : '';
      const tilak = spec.tilak ? `<rect x="${cx - .8}" y="${cy - r * .75}" width="1.6" height="${r * .45}" fill="${spec.tilak}"/>` : '';
      const fangs = spec.fangs ? `<polygon points="${cx - r * .3},${cy + r * .55} ${cx - r * .2},${cy + r * .85} ${cx - r * .1},${cy + r * .55}" fill="#fff"/><polygon points="${cx + r * .1},${cy + r * .55} ${cx + r * .2},${cy + r * .85} ${cx + r * .3},${cy + r * .55}" fill="#fff"/>` : '';
      const third = spec.thirdEye ? `<ellipse cx="${cx}" cy="${cy - r * .55}" rx="1.1" ry="2.2" fill="#C8402A"/>` : '';
      return `${longHair}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${skin}"/>
        <path d="M${cx - r} ${cy - 2} q0 -${r} ${r} -${r} q${r} 0 ${r} ${r}" fill="${hair}" opacity=".95"/>
        ${eyes(cx, cy, r, { angry })}${tilak}${third}${beard}${mouth(cx, cy + r * .5, r * .5, spec.beard ? null : mouthId)}${spec.beard ? mouth(cx, cy + r * .55, r * .4, mouthId) : ''}${fangs}`;
    }
  }
}

// Things held in a hand at (x, y).
function held(item, x, y) {
  switch (item) {
    case 'flute': return `<line x1="${x - 18}" y1="${y - 4}" x2="${x + 6}" y2="${y + 2}" stroke="#8a5a2a" stroke-width="3" stroke-linecap="round"/>`;
    case 'bow': return `<path d="M${x - 2} ${y - 50} q-14 50 0 100" fill="none" stroke="#6b3a1a" stroke-width="3"/><line x1="${x - 2}" y1="${y - 50}" x2="${x - 2}" y2="${y + 50}" stroke="#ddd" stroke-width=".8"/>`;
    case 'trident': return `<line x1="${x}" y1="${y - 70}" x2="${x}" y2="${y + 60}" stroke="#7a6a5a" stroke-width="2.5"/><path d="M${x - 9} ${y - 78} v10 q9 8 18 0 v-10 M${x} ${y - 84} v16" fill="none" stroke="#C9C9C9" stroke-width="2.5"/><circle cx="${x}" cy="${y - 50}" r="3.5" fill="#8a5a2a"/>`;
    case 'mace': return `<line x1="${x}" y1="${y - 40}" x2="${x}" y2="${y + 18}" stroke="#8a5a2a" stroke-width="3"/><circle cx="${x}" cy="${y - 46}" r="10" fill="${GOLD}"/><circle cx="${x}" cy="${y - 46}" r="10" fill="none" stroke="#B8860B" stroke-width="1.5"/>`;
    case 'discus': return `<circle cx="${x}" cy="${y - 6}" r="9" fill="none" stroke="${GOLD}" stroke-width="3"/>${[0, 45, 90, 135].map((a) => `<line x1="${x}" y1="${y - 6}" x2="${(x + 9 * Math.cos(a * Math.PI / 180)).toFixed(1)}" y2="${(y - 6 + 9 * Math.sin(a * Math.PI / 180)).toFixed(1)}" stroke="${GOLD}" stroke-width="1.5"/>`).join('')}`;
    case 'conch': return `<path d="M${x - 6} ${y - 2} q6 -14 13 -2 q-3 9 -13 2 z" fill="#FBF6EA" stroke="#d8cfb8" stroke-width="1"/>`;
    case 'lotus': return `<path d="M${x} ${y - 14} q-9 7 0 14 q9 -7 0 -14 z M${x} ${y} q-13 -3 -12 -10 q7 2 12 10 z M${x} ${y} q13 -3 12 -10 q-7 2 -12 10 z" fill="#F28AB2"/>`;
    case 'sword': return `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - 52}" stroke="#D9D9D9" stroke-width="4" stroke-linecap="round"/><rect x="${x - 7}" y="${y - 2}" width="14" height="3" fill="${GOLD}"/>`;
    case 'damru': return `<polygon points="${x - 7},${y - 12} ${x + 7},${y - 12} ${x},${y - 4}" fill="#B5523B"/><polygon points="${x - 7},${y + 4} ${x + 7},${y + 4} ${x},${y - 4}" fill="#B5523B"/>`;
    case 'pot': return `<ellipse cx="${x}" cy="${y - 2}" rx="9" ry="8" fill="#B5523B"/><rect x="${x - 5}" y="${y - 12}" width="10" height="4" fill="#9a3f2b"/><ellipse cx="${x}" cy="${y - 12}" rx="5" ry="2" fill="#fff"/>`;
    case 'modak': return `<path d="M${x - 7} ${y} q7 -16 14 0 z" fill="#FFF1CF" stroke="#E2C48A" stroke-width="1"/>`;
    case 'axe': return `<line x1="${x}" y1="${y + 14}" x2="${x}" y2="${y - 40}" stroke="#8a5a2a" stroke-width="3"/><path d="M${x} ${y - 40} q14 4 12 18 q-8 -6 -12 -4 z" fill="#C9C9C9"/>`;
    case 'veena': return `<line x1="${x - 24}" y1="${y + 18}" x2="${x + 14}" y2="${y - 22}" stroke="#8a5a2a" stroke-width="3"/><circle cx="${x - 22}" cy="${y + 16}" r="8" fill="#B5523B"/><circle cx="${x + 12}" cy="${y - 20}" r="5" fill="#B5523B"/>`;
    case 'book': return `<rect x="${x - 8}" y="${y - 10}" width="16" height="11" rx="1" fill="#C8402A"/><line x1="${x}" y1="${y - 10}" x2="${x}" y2="${y + 1}" stroke="#7a1a1a" stroke-width="1"/>`;
    case 'staff': return `<line x1="${x}" y1="${y - 60}" x2="${x}" y2="${y + 60}" stroke="#8a5a2a" stroke-width="2.5"/>`;
    case 'noose': return `<circle cx="${x}" cy="${y - 4}" r="9" fill="none" stroke="#C9A06A" stroke-width="2.5"/>`;
    case 'garland': return `<path d="M${x - 8} ${y - 10} q8 22 16 0" fill="none" stroke="#F28A2A" stroke-width="4" stroke-dasharray="2 1.5"/>`;
    case 'kamandal': return `<ellipse cx="${x}" cy="${y}" rx="7" ry="6" fill="#8a5a2a"/><path d="M${x + 5} ${y - 4} q6 -8 10 -6" fill="none" stroke="#8a5a2a" stroke-width="2"/>`;
    case 'rice': return `<path d="M${x - 8} ${y - 6} q8 -8 16 0 q-2 10 -8 10 q-6 0 -8 -10 z" fill="#E6DCC4"/>`;
    case 'sugarcane': return `<path d="M${x - 2} ${y - 50} q-14 50 0 100" fill="none" stroke="#7FB04A" stroke-width="3.5"/><line x1="${x - 2}" y1="${y - 50}" x2="${x - 2}" y2="${y + 50}" stroke="#F28AB2" stroke-width="1"/>`;
    case 'amrit': return `<ellipse cx="${x}" cy="${y - 4}" rx="9" ry="8" fill="${GOLD}"/><rect x="${x - 4}" y="${y - 14}" width="8" height="5" fill="#B8860B"/><circle cx="${x}" cy="${y - 18}" r="3" fill="#9AD3F0"/>`;
    case 'coins': return `<ellipse cx="${x}" cy="${y}" rx="10" ry="7" fill="#8a5a2a"/>${[-5, 0, 5].map((d) => `<circle cx="${x + d}" cy="${y - 7}" r="3.5" fill="${GOLD}"/>`).join('')}`;
    case 'flag': return `<line x1="${x}" y1="${y - 60}" x2="${x}" y2="${y + 40}" stroke="#8a5a2a" stroke-width="2.5"/><path d="M${x} ${y - 60} q14 6 28 0 v14 q-14 6 -28 0 z" fill="#9AD3F0"/>`;
    case 'fire': return `<path d="M${x} ${y} q-12 -8 -4 -24 q2 8 6 4 q0 -10 6 -14 q10 18 -8 34 z" fill="#FFB347"/>`;
    case 'dice': return `<rect x="${x - 8}" y="${y - 8}" width="9" height="9" rx="2" fill="#F2EEE6" transform="rotate(-12 ${x - 4} ${y - 4})"/><rect x="${x}" y="${y - 6}" width="9" height="9" rx="2" fill="#F2EEE6" transform="rotate(14 ${x + 4} ${y - 2})"/><circle cx="${x - 4}" cy="${y - 4}" r="1.2" fill="#C8402A"/><circle cx="${x + 4}" cy="${y - 2}" r="1.2" fill="#C8402A"/>`;
    case 'scales': return `<line x1="${x}" y1="${y - 22}" x2="${x}" y2="${y + 6}" stroke="#8a6a3a" stroke-width="2"/><line x1="${x - 12}" y1="${y - 20}" x2="${x + 12}" y2="${y - 20}" stroke="#8a6a3a" stroke-width="2"/>`;
    default: return '';
  }
}

// ---------- the parametric person/deity ----------
function person(spec, pose, ids = {}) {
  const s = { skin: '#E9B48A', lower: { type: 'dhoti', color: '#E8842A' }, ...spec };
  const child = s.body === 'child';
  const stout = s.body === 'stout';
  const woman = s.body === 'woman';
  const skin = s.skin;
  const torsoW = stout ? 52 : 40;
  const tx = 60 - torsoW / 2;
  const parts = [];

  // Behind the body: halo, wings, tail, extra arms.
  if (s.extras?.includes('halo')) parts.push(`<circle cx="60" cy="50" r="30" fill="#FFE9A8" opacity=".35"/>`);
  if (s.extras?.includes('wings')) parts.push(`<path d="M40 78 Q4 60 8 120 Q28 104 42 112 Z" fill="${s.wingColor || '#C9962A'}"/><path d="M80 78 Q116 60 112 120 Q92 104 78 112 Z" fill="${s.wingColor || '#C9962A'}"/>`);
  if (s.extras?.includes('tail')) parts.push(`<path d="M44 160 Q8 170 14 120 Q16 98 30 96" fill="none" stroke="${skin}" stroke-width="5" stroke-linecap="round"/>`);
  if (s.hairLong) {
    // Long hair hangs behind the shoulders, drawn before the body.
    const hr0 = child ? 20 : 17;
    const hc = child ? 52 : 50;
    parts.push(`<path d="M${60 - hr0 * 1.1} ${hc} Q${60 - hr0 * 1.5} ${hc + 62} ${60 - hr0 * .9} ${hc + 70} L${60 + hr0 * .9} ${hc + 70} Q${60 + hr0 * 1.5} ${hc + 62} ${60 + hr0 * 1.1} ${hc} Z" fill="${s.hair || DARK}"/>`);
  }
  if (s.arms === 4) {
    // The back pair raised up and out from the shoulders, each holding its item in the hand.
    const hl = [tx - 18, 46];
    const hr = [tx + torsoW + 18, 46];
    parts.push(`<path d="M${tx + 4} 80 L${hl[0]} ${hl[1]}" stroke="${skin}" stroke-width="8" stroke-linecap="round"/><path d="M${tx + torsoW - 4} 80 L${hr[0]} ${hr[1]}" stroke="${skin}" stroke-width="8" stroke-linecap="round"/>`);
    if (s.backHeld?.[0]) parts.push(held(s.backHeld[0], hl[0], hl[1]));
    if (s.backHeld?.[1]) parts.push(held(s.backHeld[1], hr[0], hr[1]));
  }
  if (s.extras?.includes('tenHeads')) {
    parts.push([1, 2, 3, 4].map((i) => {
      const r = 10;
      const side = (dx) => `<circle cx="${60 + dx}" cy="${52 + i}" r="${r}" fill="${skin}"/><path d="M${60 + dx - r} ${50 + i} q0 -${r} ${r} -${r} q${r} 0 ${r} ${r}" fill="${s.hair || DARK}"/>${eyes(60 + dx, 52 + i, r)}${crown('mukut', 60 + dx, 52 + i, r)}`;
      return side(-i * 13) + side(i * 13);
    }).join(''));
  }

  // Legs and lower garment.
  const lower = s.lower || {};
  if (lower.type === 'fish') {
    parts.push(`<path d="M38 120 L82 120 Q86 170 62 200 L74 216 L46 216 L58 200 Q34 170 38 120 Z" fill="${lower.color || '#4FA3C7'}"/>`);
  } else if (lower.type === 'turtle') {
    parts.push(`<ellipse cx="60" cy="182" rx="44" ry="26" fill="${lower.color || '#5E8A4A'}"/><ellipse cx="60" cy="176" rx="34" ry="18" fill="#7FA866"/><circle cx="18" cy="190" r="7" fill="${skin}"/>`);
  } else if (lower.type === 'robe') {
    // A long tunic to the ankles (biblical figures), with sandalled feet.
    parts.push(`<polygon points="37,118 83,118 88,212 32,212" fill="${lower.color || '#EDE6D6'}"/><polygon points="57,118 63,118 64,212 56,212" fill="#0001"/>`);
    parts.push(`<rect x="45" y="209" width="11" height="8" rx="2" fill="${skin}"/><rect x="64" y="209" width="11" height="8" rx="2" fill="${skin}"/><line x1="45" y1="213" x2="56" y2="213" stroke="#6a4a2a" stroke-width="1.5"/><line x1="64" y1="213" x2="75" y2="213" stroke="#6a4a2a" stroke-width="1.5"/>`);
  } else if (woman || lower.type === 'saree' || lower.type === 'lehenga') {
    parts.push(`<polygon points="38,118 82,118 92,214 28,214" fill="${lower.color || '#C8402A'}"/>`);
    if (lower.border) parts.push(`<rect x="28" y="208" width="64" height="6" fill="${lower.border}"/>`);
    parts.push(`<rect x="47" y="212" width="10" height="5" fill="${skin}"/><rect x="63" y="212" width="10" height="5" fill="${skin}"/>`);
  } else {
    parts.push(`<rect x="45" y="175" width="11" height="42" fill="${skin}"/><rect x="64" y="175" width="11" height="42" fill="${skin}"/>`);
    const lw = stout ? 52 : 44;
    const dhoti = lower.type === 'tiger'
      ? `<polygon points="${60 - lw / 2},120 ${60 + lw / 2},120 ${66 + lw / 2},172 ${54 - lw / 2},172" fill="#E8A040"/>${[0, 1, 2, 3].map((i) => `<path d="M${42 + i * 10} 128 l4 10 l-3 10" stroke="#3a2010" stroke-width="2.5" fill="none"/>`).join('')}`
      : `<polygon points="${60 - lw / 2},120 ${60 + lw / 2},120 ${66 + lw / 2},185 ${54 - lw / 2},185" fill="${lower.color || '#E8842A'}"/><polygon points="56,120 64,120 66,185 54,185" fill="#0002"/>`;
    parts.push(dhoti);
  }

  // Torso, sash, garland.
  parts.push(`<rect x="${tx}" y="70" width="${torsoW}" height="54" rx="${stout ? 16 : 6}" fill="${s.top || skin}"/>`);
  if (stout) parts.push(`<ellipse cx="60" cy="108" rx="24" ry="18" fill="${s.top || skin}"/>`);
  if (woman && s.top) parts.push(`<path d="M${tx} 72 L${tx + torsoW} 120 L${tx + torsoW} 128 L${tx} 82 Z" fill="${lower.color || '#C8402A'}" opacity=".95"/>`);
  // A broad mantle over one shoulder (Jesus's red, the apostles' cloaks).
  if (s.mantle) parts.push(`<path d="M${tx - 2} 70 L${tx + 16} 70 L${tx + torsoW + 4} 150 L${tx + torsoW - 14} 160 Z" fill="${s.mantle}"/>`);
  if (s.sash !== null && !s.mantle) parts.push(`<line x1="${tx + 3}" y1="72" x2="${tx + torsoW - 2}" y2="118" stroke="${s.sash || GOLD}" stroke-width="5"/>`);
  if (s.garland) parts.push(`<path d="M${tx + 6} 72 Q60 ${stout ? 128 : 116} ${tx + torsoW - 6} 72" fill="none" stroke="${s.garland}" stroke-width="4" stroke-dasharray="3 2"/>`);
  else if (lower.type !== 'robe') parts.push(`<path d="M48 72 q12 10 24 0" fill="none" stroke="${GOLD}" stroke-width="2"/>`);
  if (s.extras?.includes('snakeNeck')) parts.push(`<path d="M46 70 q14 12 28 0" fill="none" stroke="#3E7A4A" stroke-width="4"/><circle cx="74" cy="68" r="3" fill="#3E7A4A"/>`);
  if (s.extras?.includes('sacredThread')) parts.push(`<line x1="${tx + 3}" y1="72" x2="${tx + torsoW - 2}" y2="118" stroke="#FFF" stroke-width="1.2"/>`);

  // Arms by pose; the right hand holds `s.held`, the left `s.heldLeft`.
  const lx = tx - 8;
  const rx = tx + torsoW - 1;
  let armL = `<rect x="${lx}" y="74" width="9" height="50" rx="4" fill="${skin}"/>`;
  let armR = `<rect x="${rx}" y="74" width="9" height="50" rx="4" fill="${skin}"/>`;
  let handR = [rx + 4, 124];
  if (pose === 'namaste') {
    armL = `<polygon points="${tx + 2},76 ${tx + 10},76 62,104 56,108" fill="${skin}"/>`;
    armR = `<polygon points="${tx + torsoW - 2},76 ${tx + torsoW - 10},76 58,104 64,108" fill="${skin}"/>`;
    handR = null;
  } else if (pose === 'talk' || pose === 'bless') {
    armR = `<g${ids.arm ? ` id="${ids.arm}"` : ''}><rect x="${rx}" y="40" width="9" height="40" rx="4" fill="${skin}" transform="rotate(20 ${rx + 4} 78)"/>${pose === 'bless' ? `<circle cx="${rx + 18}" cy="44" r="5" fill="${skin}"/>` : ''}</g>`;
    handR = null;
  } else if (pose === 'point') {
    armR = `<rect x="${rx - 1}" y="74" width="40" height="9" rx="4" fill="${skin}"/>`;
    handR = [rx + 38, 80];
  }
  parts.push(armL, armR);
  if (s.heldLeft && pose !== 'namaste') parts.push(held(s.heldLeft, lx + 4, 124));
  if (s.held && handR) parts.push(held(s.held, handR[0], handR[1]));

  // Head.
  const r = child ? 20 : 17;
  const cy = child ? 52 : 50;
  if (s.crown === 'veil') parts.push(crown('veil', 60, cy, r, { color: s.veil || lower.color || '#C8402A' }));
  parts.push(head(s, 60, cy, r, ids.mouth));
  if (s.crown && s.crown !== 'veil') {
    parts.push(crown(s.crown, 60, cy - (s.head === 'elephant' ? 4 : 0), r, { color: s.crownColor || GOLD, hair: s.hair || DARK }));
  }
  if (s.extras?.includes('feather')) parts.push(`<path d="M66 ${cy - r * 1.9} q8 -14 2 -24 q-8 10 -2 24 z" fill="#2E8B57"/><circle cx="68" cy="${cy - r * 2.5}" r="3" fill="#1E3A8A"/>`);
  if (s.extras?.includes('moon')) parts.push(`<path d="M68 ${cy - r * 1.7} a6 6 0 1 0 6 -6 a4.5 4.5 0 1 1 -6 6 z" fill="#FFF6D6"/>`);
  if (s.extras?.includes('ganga')) parts.push(`<path d="M60 ${cy - r * 1.9} q-6 -10 2 -18" fill="none" stroke="#9AD3F0" stroke-width="3"/>`);
  if (s.extras?.includes('horns')) parts.push(`<path d="M${60 - r * .7} ${cy - r * .6} q-10 -6 -8 -18 q4 8 12 10 z M${60 + r * .7} ${cy - r * .6} q10 -6 8 -18 q-4 8 -12 10 z" fill="#E8E0D0"/>`);
  if (s.extras?.includes('blindfold')) parts.push(`<rect x="${60 - r * 1.05}" y="${cy - r * .32}" width="${r * 2.1}" height="${r * .62}" rx="2" fill="#3a1a1a"/>`);
  if (s.extras?.includes('blind')) parts.push(`<rect x="${60 - r * .62}" y="${cy - r * .05}" width="${r * .5}" height="1.6" fill="#555"/><rect x="${60 + r * .12}" y="${cy - r * .05}" width="${r * .5}" height="1.6" fill="#555"/>`);
  if (s.extras?.includes('gem')) parts.push(`<circle cx="60" cy="${cy - r * .62}" r="${r * .17}" fill="#9AF0F0"/><circle cx="60" cy="${cy - r * .62}" r="${r * .32}" fill="#9AF0F0" opacity=".3"/>`);
  if (s.extras?.includes('crownRays')) parts.push(`<circle cx="60" cy="${cy}" r="${r * 2}" fill="none" stroke="#F5A623" stroke-width="3" stroke-dasharray="4 4" opacity=".8"/>`);

  const wrap = (inner) => child ? `<g transform="translate(60 217) scale(.74) translate(-60 -217)">${inner}</g>` : inner;
  return `<svg viewBox="0 0 120 220">${wrap(parts.join(''))}</svg>`;
}

// ---------- figures that aren't people ----------
function quadruped(kind, ids = {}) {
  if (kind === 'elephant') {
    return `<svg viewBox="0 0 120 220"><g transform="translate(0 40)">
      <rect x="20" y="100" width="70" height="50" rx="22" fill="#8C8C9A"/><rect x="26" y="140" width="12" height="36" fill="#7A7A88"/><rect x="72" y="140" width="12" height="36" fill="#7A7A88"/>
      <circle cx="92" cy="104" r="22" fill="#8C8C9A"/><ellipse cx="80" cy="104" rx="12" ry="16" fill="#7A7A88"/>
      <path d="M108 112 Q118 146 104 166" fill="none" stroke="#8C8C9A" stroke-width="9" stroke-linecap="round"/>
      <path d="M102 120 l10 8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>${eyes(96, 100, 9)}${mouth(98, 116, 4, ids.mouth)}
      <rect x="40" y="96" width="34" height="12" fill="#C8402A"/></g></svg>`;
  }
  // Nandi the bull.
  return `<svg viewBox="0 0 120 220"><g transform="translate(0 40)">
    <rect x="18" y="104" width="72" height="44" rx="18" fill="#F2EEE6"/><rect x="24" y="140" width="11" height="36" fill="#E2DCD0"/><rect x="74" y="140" width="11" height="36" fill="#E2DCD0"/>
    <ellipse cx="44" cy="100" rx="12" ry="9" fill="#F2EEE6"/><circle cx="96" cy="108" r="16" fill="#F2EEE6"/>
    <path d="M86 94 q-6 -10 2 -14 M106 94 q6 -10 -2 -14" stroke="#C9A06A" stroke-width="3" fill="none"/>${eyes(96, 106, 8)}
    <ellipse cx="98" cy="118" rx="7" ry="5" fill="#E8B8A8"/>${mouth(98, 121, 4, ids.mouth)}<path d="M40 112 q16 10 32 0" stroke="${GOLD}" stroke-width="3" fill="none"/></g></svg>`;
}

function animal(kind, ids = {}) {
  if (kind === 'mouse') {
    return `<svg viewBox="0 0 120 220"><g transform="translate(0 120)">
      <ellipse cx="58" cy="70" rx="30" ry="20" fill="#8a8a96"/><circle cx="86" cy="58" r="13" fill="#8a8a96"/><circle cx="82" cy="45" r="7" fill="#C9A0A8"/>
      ${eyes(90, 56, 7)}<circle cx="99" cy="61" r="2.5" fill="#E8889A"/>${mouth(94, 66, 4, ids.mouth)}
      <path d="M28 72 q-22 6 -18 -14" fill="none" stroke="#8a8a96" stroke-width="3"/><rect x="44" y="84" width="7" height="10" fill="#7a7a86"/><rect x="66" y="84" width="7" height="10" fill="#7a7a86"/>
      <path d="M78 46 l6 -10 l6 10 z" fill="${GOLD}"/></g></svg>`;
  }
  if (kind === 'donkey') {
    return `<svg viewBox="0 0 120 220"><g transform="translate(0 50)">
      <rect x="18" y="104" width="70" height="40" rx="14" fill="#8A8278"/>${[24, 38, 64, 76].map((x) => `<rect x="${x}" y="136" width="9" height="34" fill="#7A7268"/>`).join('')}
      <path d="M84 110 q10 -20 16 -24" stroke="#8A8278" stroke-width="13" stroke-linecap="round" fill="none"/><ellipse cx="102" cy="90" rx="10" ry="8" fill="#8A8278"/>
      <path d="M96 82 l-4 -16 l6 12 M104 82 l4 -16 l-2 14" fill="#8A8278" stroke="#6A6258" stroke-width="2"/>${eyes(103, 88, 7)}<ellipse cx="108" cy="95" rx="5" ry="4" fill="#C9C0B0"/>${mouth(107, 97, 4, ids.mouth)}
      <rect x="40" y="98" width="30" height="10" fill="#B0283A"/></g></svg>`;
  }
  if (kind === 'sheep') {
    return `<svg viewBox="0 0 120 220"><g transform="translate(0 110)">
      ${[[34, 44], [48, 38], [62, 40], [76, 46], [42, 56], [58, 58], [72, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#F7F4EC"/>`).join('')}
      ${[38, 50, 66, 76].map((x) => `<rect x="${x}" y="64" width="5" height="22" fill="#2a2a2a"/>`).join('')}
      <ellipse cx="92" cy="44" rx="10" ry="8" fill="#2a2a2a"/><circle cx="95" cy="42" r="1.6" fill="#fff"/>${mouth(97, 48, 3, ids.mouth)}</g></svg>`;
  }
  if (kind === 'cow') {
    return `<svg viewBox="0 0 120 220"><g transform="translate(0 50)">
      <rect x="16" y="104" width="74" height="42" rx="16" fill="#F7F2EA"/><ellipse cx="40" cy="118" rx="12" ry="8" fill="#8a5a3a"/><ellipse cx="70" cy="132" rx="9" ry="6" fill="#8a5a3a"/>
      <rect x="22" y="138" width="10" height="32" fill="#EDE6DA"/><rect x="74" y="138" width="10" height="32" fill="#EDE6DA"/>
      <circle cx="98" cy="108" r="15" fill="#F7F2EA"/><path d="M88 96 q-5 -9 1 -12 M108 96 q5 -9 -1 -12" stroke="#C9A06A" stroke-width="3" fill="none"/>
      ${eyes(98, 106, 8)}<ellipse cx="100" cy="118" rx="7" ry="5" fill="#E8B8A8"/>${mouth(100, 121, 4, ids.mouth)}<circle cx="96" cy="128" r="3" fill="${GOLD}"/></g></svg>`;
  }
  // The lion Durga rides.
  return `<svg viewBox="0 0 120 220"><g transform="translate(0 40)">
    <rect x="16" y="106" width="72" height="40" rx="18" fill="#E8A040"/><rect x="22" y="138" width="11" height="36" fill="#D9903A"/><rect x="72" y="138" width="11" height="36" fill="#D9903A"/>
    <path d="M18 118 q-16 -4 -12 -22" fill="none" stroke="#E8A040" stroke-width="4"/><circle cx="6" cy="96" r="4" fill="#8a4a1a"/>
    <circle cx="96" cy="104" r="24" fill="#A85A1E"/><circle cx="96" cy="104" r="15" fill="#E8A040"/>${eyes(96, 100, 12, { angry: true })}
    <ellipse cx="97" cy="112" rx="6" ry="4" fill="#F3D6A0"/>${mouth(97, 116, 5, ids.mouth)}</g></svg>`;
}

function serpent(ids = {}) {
  const hood = (dx, dy, s) => `<ellipse cx="${60 + dx}" cy="${60 + dy}" rx="${12 * s}" ry="${16 * s}" fill="#1f2a2a"/>${eyes(60 + dx, 58 + dy, 9 * s, { angry: true })}`;
  return `<svg viewBox="0 0 120 220"><path d="M60 80 Q90 120 50 150 Q20 175 60 200 Q96 214 108 212" fill="none" stroke="#1f2a2a" stroke-width="18" stroke-linecap="round"/>
    ${hood(-26, 8, .8)}${hood(26, 8, .8)}${hood(-13, -2, .9)}${hood(13, -2, .9)}${hood(0, -10, 1.1)}${mouth(60, 66, 6, ids.mouth)}
    <path d="M58 70 l2 6 l2 -6" fill="#C8402A"/></svg>`;
}

function silhouette() {
  return `<svg viewBox="0 0 120 220"><g fill="#000" opacity=".6"><circle cx="60" cy="50" r="17"/><rect x="40" y="70" width="40" height="110" rx="8"/><rect x="44" y="175" width="12" height="42"/><rect x="64" y="175" width="12" height="42"/></g></svg>`;
}

// ---------- the cast ----------
// hi: the Hindi names the narration uses (to find who is speaking/shown).
const BLUE = '#4A6FD6';
const CAST = {
  // Krishna and Vrindavan
  balkrishna: { hi: ['बाल कृष्ण', 'कान्हा', 'लड्डू गोपाल', 'बालकृष्ण', 'माखन चोर', 'गोपाल'], spec: { body: 'child', skin: BLUE, lower: { color: '#F2C230' }, crown: 'tiara', extras: ['feather'], held: 'pot', sash: null } },
  krishna: { hi: ['कृष्ण', 'श्रीकृष्ण', 'श्याम', 'गोविंद', 'मुरारी', 'केशव', 'मोहन', 'कन्हैया', 'वासुदेव'], spec: { skin: BLUE, lower: { color: '#F2C230' }, crown: 'mukut', extras: ['feather'], held: 'flute', garland: '#F28A2A', tilak: '#F2C230' } },
  radha: { hi: ['राधा', 'राधे', 'राधारानी'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'lehenga', color: '#C8402A', border: GOLD }, top: '#E05A8A', crown: 'veil', veil: '#F28AB2', hairLong: true } },
  yashoda: { hi: ['यशोदा', 'मैया यशोदा'], spec: { body: 'woman', skin: '#E9B48A', lower: { type: 'saree', color: '#E8842A', border: '#C8402A' }, top: '#E8842A', crown: 'veil', veil: '#E8842A' } },
  sudama: { hi: ['सुदामा'], spec: { skin: '#D9A07A', lower: { color: '#EDE6D6' }, top: null, sash: '#EDE6D6', crown: 'bun', held: 'rice', tilak: '#C8402A' } },
  draupadi: { hi: ['द्रौपदी', 'पांचाली'], spec: { body: 'woman', skin: '#A8704A', lower: { type: 'saree', color: '#C8102E', border: GOLD }, top: '#C8102E', crown: 'tiara', hairLong: true } },
  kaliya: { hi: ['कालिया', 'कालिय नाग'], draw: 'serpent' },
  // Shiva's family
  shiva: { hi: ['शिव', 'महादेव', 'भोलेनाथ', 'शंकर', 'भोले', 'नीलकंठ', 'महाकाल', 'शिवजी', 'शिव जी'], spec: { skin: '#9FB6D8', lower: { type: 'tiger' }, top: null, sash: null, crown: 'jata', hair: '#2a2030', extras: ['moon', 'ganga', 'snakeNeck'], thirdEye: true, held: 'trident', heldLeft: 'damru' } },
  parvati: { hi: ['पार्वती', 'गौरी', 'उमा', 'माता पार्वती'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#C8402A', border: GOLD }, top: '#C8402A', crown: 'tiara', hairLong: true, tilak: '#C8102E' } },
  ganesha: { hi: ['गणेश', 'गणपति', 'विनायक', 'गजानन', 'लंबोदर', 'गणेशजी', 'गणेश जी'], spec: { body: 'stout', head: 'elephant', skin: '#F0A868', lower: { color: '#E8842A' }, top: null, crown: 'mukut', arms: 4, held: 'modak', heldLeft: 'lotus', backHeld: ['axe', 'noose'] } },
  kartikeya: { hi: ['कार्तिकेय', 'स्कंद', 'मुरुगन', 'कुमार'], spec: { skin: '#F0B880', lower: { color: '#C8402A' }, crown: 'mukut', held: 'staff' } },
  nandi: { hi: ['नंदी', 'नन्दी'], draw: 'bull' },
  ganga: { hi: ['गंगा', 'माँ गंगा', 'गंगा मैया'], spec: { body: 'woman', skin: '#F2D6C0', lower: { type: 'saree', color: '#7EC8E3', border: '#FFFFFF' }, top: '#7EC8E3', crown: 'tiara', held: 'kamandal', hairLong: true } },
  markandeya: { hi: ['मार्कंडेय'], spec: { body: 'child', skin: '#E9B48A', lower: { color: '#F2C230' }, crown: 'bun', sash: '#fff', tilak: '#fff' } },
  yama: { hi: ['यमराज', 'यम', 'धर्मराज'], spec: { skin: '#3E4A7A', lower: { color: '#7A1F1F' }, top: '#5a1a2a', crown: 'mukut', held: 'mace', heldLeft: 'noose', angry: true, beard: 'black' } },
  // Ramayan
  hanuman: { hi: ['हनुमान', 'बजरंगबली', 'पवनपुत्र', 'मारुति', 'अंजनीपुत्र', 'हनुमानजी', 'हनुमान जी', 'केसरीनंदन'], spec: { head: 'monkey', skin: '#D9783A', lower: { color: '#C8402A' }, top: null, crown: 'mukut', held: 'mace', extras: ['tail'], sash: GOLD } },
  ram: { hi: ['राम', 'श्रीराम', 'रघुनंदन', 'रघुपति', 'दशरथनंदन', 'प्रभु राम', 'रामजी', 'राम जी'], spec: { skin: BLUE, lower: { color: '#F2C230' }, crown: 'mukut', held: 'bow', tilak: '#C8402A' } },
  sita: { hi: ['सीता', 'जानकी', 'वैदेही', 'सिया', 'मैथिली'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#E8A317', border: '#C8402A' }, top: '#C8402A', crown: 'tiara', hairLong: true, tilak: '#C8102E' } },
  lakshman: { hi: ['लक्ष्मण', 'लखन', 'सौमित्र'], spec: { skin: '#E9B48A', lower: { color: '#E8842A' }, crown: 'mukut', held: 'bow' } },
  ravana: { hi: ['रावण', 'लंकेश', 'दशानन', 'लंकापति'], spec: { skin: '#7A4A2E', lower: { color: '#3a1a24' }, top: '#8B1E2B', crown: 'mukut', extras: ['tenHeads'], hair: '#0d0810', held: 'sword', angry: true } },
  vibhishan: { hi: ['विभीषण'], spec: { skin: '#7A5A3E', lower: { color: '#3a3a6a' }, top: '#4a4a8a', crown: 'mukut' } },
  jambavan: { hi: ['जामवंत', 'जाम्बवान'], spec: { head: 'boar', skin: '#4A3A30', lower: { color: '#7A5A3E' }, top: null, crown: 'none', beard: 'white' } },
  bhima: { hi: ['भीम'], spec: { body: 'stout', skin: '#C08060', lower: { color: '#7A1F1F' }, top: null, crown: 'tiara', held: 'mace' } },
  // Vishnu and his avatars
  matsya: { hi: ['मत्स्य'], spec: { skin: BLUE, lower: { type: 'fish', color: '#4FA3C7' }, crown: 'tall', arms: 4, held: 'conch', heldLeft: 'lotus', backHeld: ['discus', 'mace'] } },
  kurma: { hi: ['कूर्म', 'कच्छप'], spec: { skin: BLUE, lower: { type: 'turtle' }, crown: 'tall', arms: 4, backHeld: ['discus', 'conch'] } },
  narasimha: { hi: ['नरसिंह', 'नृसिंह'], spec: { head: 'lion', skin: '#E8A040', lower: { color: '#F2C230' }, top: null, crown: 'tall', arms: 4, backHeld: ['discus', 'conch'], angry: true } },
  prahlad: { hi: ['प्रह्लाद', 'प्रहलाद'], spec: { body: 'child', skin: '#E9B48A', lower: { color: '#F2C230' }, crown: 'bun', sash: '#fff', tilak: '#fff' } },
  vamana: { hi: ['वामन'], spec: { body: 'child', skin: BLUE, lower: { color: '#F2C230' }, crown: 'bun', held: 'kamandal', extras: ['sacredThread'], sash: null } },
  bali: { hi: ['राजा बलि', 'बलि'], spec: { skin: '#C08060', lower: { color: '#7A1F1F' }, top: '#B5523B', crown: 'mukut', beard: 'black' } },
  varaha: { hi: ['वराह'], spec: { head: 'boar', skin: '#6E7A8A', lower: { color: '#F2C230' }, top: null, crown: 'tall', arms: 4, backHeld: ['discus', 'conch'] } },
  kalki: { hi: ['कल्कि'], spec: { skin: BLUE, lower: { color: '#F2F2F2' }, top: '#E0E0E0', crown: 'mukut', held: 'sword' } },
  dhruva: { hi: ['ध्रुव'], spec: { body: 'child', skin: '#E9B48A', lower: { color: '#F2C230' }, crown: 'tiara' } },
  gajendra: { hi: ['गजेंद्र', 'गजराज'], draw: 'elephant' },
  vishnu: { hi: ['विष्णु', 'नारायण', 'श्रीहरि', 'हरि', 'विष्णुजी', 'विष्णु जी', 'जगन्नाथ'], spec: { skin: BLUE, lower: { color: '#F2C230' }, crown: 'tall', arms: 4, held: 'lotus', heldLeft: 'mace', backHeld: ['discus', 'conch'], garland: '#F28A2A', tilak: '#F2C230' } },
  manu: { hi: ['मनु'], spec: { skin: '#E9B48A', lower: { color: '#F2F2F2' }, crown: 'turban', crownColor: '#E8842A', beard: 'white' } },
  lakshmi: { hi: ['लक्ष्मी', 'महालक्ष्मी', 'माँ लक्ष्मी', 'लक्ष्मीजी'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#C8102E', border: GOLD }, top: '#C8102E', crown: 'tiara', arms: 4, held: 'lotus', backHeld: ['lotus', 'lotus'], hairLong: true } },
  // Devi
  durga: { hi: ['दुर्गा', 'माँ दुर्गा', 'जगदंबा', 'अंबे', 'भवानी', 'माता रानी', 'शेरावाली', 'देवी'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#C8102E', border: GOLD }, top: '#C8102E', crown: 'tall', arms: 4, held: 'trident', heldLeft: 'lotus', backHeld: ['sword', 'discus'], hairLong: true, tilak: '#C8102E' } },
  mahishasura: { hi: ['महिषासुर'], spec: { skin: '#3a2a30', lower: { color: '#5a1a1a' }, top: null, crown: 'none', angry: true, extras: ['horns'], held: 'sword' } },
  kalaratri: { hi: ['कालरात्रि'], spec: { body: 'woman', skin: '#2a2a3a', lower: { type: 'saree', color: '#1a1a1a' }, crown: 'none', hairLong: true, angry: true, held: 'sword' } },
  kali: { hi: ['काली', 'महाकाली', 'माँ काली'], spec: { body: 'woman', skin: '#1E2A5A', lower: { type: 'saree', color: '#7A1F1F' }, top: null, sash: null, crown: 'tiara', hairLong: true, angry: true, arms: 4, held: 'sword', backHeld: ['trident', 'lotus'], garland: '#F2F2F2' } },
  saraswati: { hi: ['सरस्वती', 'शारदा', 'माँ सरस्वती'], spec: { body: 'woman', skin: '#F7E2D0', lower: { type: 'saree', color: '#FFFFFF', border: GOLD }, top: '#FFFFFF', crown: 'tiara', held: 'veena', heldLeft: 'book', hairLong: true } },
  shailputri: { hi: ['शैलपुत्री'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#E05A2A', border: GOLD }, top: '#E05A2A', crown: 'tiara', held: 'trident', heldLeft: 'lotus', extras: ['moon'] } },
  brahmacharini: { hi: ['ब्रह्मचारिणी'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#FFFFFF' }, top: '#FFFFFF', crown: 'bun', held: 'garland', heldLeft: 'kamandal' } },
  chandraghanta: { hi: ['चंद्रघंटा'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#E8A317', border: '#C8402A' }, top: '#E8A317', crown: 'tiara', arms: 4, extras: ['moon'], held: 'sword', backHeld: ['trident', 'mace'] } },
  kushmanda: { hi: ['कूष्मांडा', 'कुष्मांडा'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#2F7A3A', border: GOLD }, top: '#2F7A3A', crown: 'tiara', arms: 4, held: 'kamandal', backHeld: ['lotus', 'discus'], extras: ['halo'] } },
  skandamata: { hi: ['स्कंदमाता'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#F2F2F2', border: GOLD }, top: '#F28A2A', crown: 'tiara', held: 'lotus', heldLeft: 'lotus' } },
  katyayani: { hi: ['कात्यायनी'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#C8102E', border: GOLD }, top: '#C8102E', crown: 'tall', arms: 4, held: 'sword', backHeld: ['lotus', 'lotus'] } },
  mahagauri: { hi: ['महागौरी'], spec: { body: 'woman', skin: '#FBEFE6', lower: { type: 'saree', color: '#FFFFFF', border: GOLD }, top: '#FFFFFF', crown: 'tiara', arms: 4, held: 'trident', backHeld: ['damru', 'lotus'] } },
  siddhidatri: { hi: ['सिद्धिदात्री'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#C8102E', border: GOLD }, top: '#C8102E', crown: 'tiara', arms: 4, held: 'lotus', backHeld: ['discus', 'conch'] } },
  // Others
  shani: { hi: ['शनि', 'शनिदेव', 'शनि देव', 'शनिदेवजी'], spec: { skin: '#2E3550', lower: { color: '#1a1a2a' }, top: '#2a2a4a', crown: 'mukut', held: 'sword', heldLeft: 'staff', angry: true } },
  surya: { hi: ['सूर्य', 'सूर्यदेव', 'सूर्य देव', 'भास्कर', 'आदित्य'], spec: { skin: '#F0A040', lower: { color: '#C8402A' }, top: null, crown: 'tall', held: 'lotus', heldLeft: 'lotus', extras: ['crownRays', 'halo'] } },
  vikramaditya: { hi: ['विक्रमादित्य', 'राजा विक्रम'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#7A1F1F', crown: 'turban', crownColor: '#E8A317', held: 'sword', beard: 'black' } },
  harishchandra: { hi: ['हरिश्चंद्र', 'राजा हरिश्चंद्र'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#2F7A3A', crown: 'mukut', beard: 'black' } },
  brahma: { hi: ['ब्रह्मा', 'ब्रह्माजी', 'ब्रह्मा जी'], spec: { skin: '#E8A060', lower: { color: '#F2C230' }, top: null, crown: 'tall', arms: 4, held: 'book', heldLeft: 'kamandal', backHeld: ['lotus', 'garland'], beard: 'white' } },
  indra: { hi: ['इंद्र', 'देवराज इंद्र', 'इन्द्र'], spec: { skin: '#E9B48A', lower: { color: '#F2C230' }, top: '#F2F2F2', crown: 'tall', held: 'staff' } },
  garuda: { hi: ['गरुड़', 'गरुड'], spec: { head: 'eagle', skin: '#E8A040', lower: { color: '#C8402A' }, top: null, crown: 'mukut', extras: ['wings'], wingColor: '#C9962A' } },
  narada: { hi: ['नारद', 'नारद मुनि', 'देवर्षि नारद'], spec: { skin: '#E9B48A', lower: { color: '#F2F2F2' }, top: null, sash: '#fff', crown: 'bun', held: 'veena', beard: 'white', extras: ['sacredThread'] } },
  // Generic roles for everyone else in a katha.
  sage: { hi: ['ऋषि', 'मुनि', 'संत', 'साधु', 'महर्षि', 'तपस्वी', 'गुरु'], spec: { skin: '#D9A07A', lower: { color: '#E8842A' }, top: null, sash: '#fff', crown: 'bun', held: 'staff', heldLeft: 'kamandal', beard: 'white', tilak: '#fff' } },
  king: { hi: ['राजा', 'महाराज', 'सम्राट', 'नरेश'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#7A1F1F', crown: 'mukut', beard: 'black' } },
  queen: { hi: ['रानी', 'महारानी'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#7A1F8A', border: GOLD }, top: '#7A1F8A', crown: 'tiara', hairLong: true } },
  devotee: { hi: ['भक्त', 'व्यक्ति', 'आदमी', 'किसान', 'ब्राह्मण', 'पुजारी'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#E8842A', crown: 'none', tilak: '#C8402A' } },
  devotee_woman: { hi: ['भक्तिन', 'स्त्री', 'महिला', 'माँ', 'माता', 'बेटी'], spec: { body: 'woman', skin: '#E9B48A', lower: { type: 'saree', color: '#E8842A', border: '#C8402A' }, top: '#E8842A', crown: 'veil', veil: '#E8842A' } },
  child: { hi: ['बालक', 'बच्चा', 'बेटा', 'बच्चे'], spec: { body: 'child', skin: '#E9B48A', lower: { color: '#3B4FA3' }, top: '#F2C230', crown: 'none' } },
  demon: { hi: ['राक्षस', 'असुर', 'दैत्य', 'दानव'], spec: { skin: '#5A3A5A', lower: { color: '#2a1a2a' }, top: null, crown: 'none', angry: true, held: 'mace' } },
  // Side characters of particular kathas (the 2026-2027 calendar).
  kansa: { hi: ['कंस', 'राजा कंस'], spec: { skin: '#B07A5A', lower: { color: '#2a1a2a' }, top: '#7A1F1F', crown: 'mukut', crownColor: '#9a9a9a', held: 'sword', angry: true, beard: 'black' } },
  putana: { hi: ['पूतना'], spec: { body: 'woman', skin: '#5A6A4A', lower: { type: 'saree', color: '#3a1a3a' }, top: '#3a1a3a', crown: 'none', hairLong: true, angry: true, fangs: true } },
  devaki: { hi: ['देवकी'], spec: { body: 'woman', skin: '#E9B48A', lower: { type: 'saree', color: '#E8A317', border: '#C8402A' }, top: '#E8A317', crown: 'veil', veil: '#E8A317' } },
  nanda: { hi: ['नंद बाबा', 'नंदबाबा', 'नंद'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#E8842A', crown: 'turban', crownColor: '#E8A317', beard: 'white' } },
  balram: { hi: ['बलराम', 'बलदाऊ', 'दाऊ'], spec: { skin: '#F2EEE6', lower: { color: '#3B4FA3' }, crown: 'mukut', held: 'mace', heldLeft: 'staff' } },
  subhadra: { hi: ['सुभद्रा'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#2F7A3A', border: GOLD }, top: '#2F7A3A', crown: 'tiara', hairLong: true } },
  arjuna: { hi: ['अर्जुन', 'पांडव', 'पांडवों', 'पाण्डव'], spec: { skin: '#C08060', lower: { color: '#F2F2F2' }, top: '#3B4FA3', crown: 'mukut', held: 'bow' } },
  drona: { hi: ['द्रोणाचार्य', 'द्रोण', 'गुरु द्रोण'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: null, sash: '#fff', crown: 'bun', held: 'bow', beard: 'white', tilak: '#fff' } },
  eklavya: { hi: ['एकलव्य'], spec: { skin: '#7A5A3E', lower: { color: '#8a5a2a' }, top: null, sash: null, crown: 'none', held: 'bow', extras: ['feather'] } },
  sati: { hi: ['सती', 'माता सती'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#C8102E', border: GOLD }, top: '#C8102E', crown: 'tiara', hairLong: true, tilak: '#C8102E' } },
  daksha: { hi: ['दक्ष', 'राजा दक्ष', 'प्रजापति दक्ष'], spec: { skin: '#D9A07A', lower: { color: '#F2C230' }, top: '#7A1F1F', crown: 'mukut', beard: 'white', angry: true } },
  himavan: { hi: ['हिमवान', 'हिमालय राज', 'पर्वतराज'], spec: { skin: '#E9DCD0', lower: { color: '#F2F2F2' }, top: '#6A8AC8', crown: 'mukut', beard: 'white' } },
  raktabeej: { hi: ['रक्तबीज'], spec: { skin: '#9A2A2A', lower: { color: '#2a1a1a' }, top: null, crown: 'none', angry: true, fangs: true, extras: ['horns'], held: 'sword' } },
  tarakasura: { hi: ['तारकासुर', 'तारकासुर राक्षस'], spec: { skin: '#3A4A3A', lower: { color: '#1a2a1a' }, top: '#5a1a1a', crown: 'mukut', crownColor: '#9a9a9a', angry: true, fangs: true, held: 'mace' } },
  narakasura: { hi: ['नरकासुर'], spec: { skin: '#4A3A5A', lower: { color: '#2a1a2a' }, top: '#3a1a3a', crown: 'mukut', crownColor: '#9a9a9a', angry: true, fangs: true, held: 'sword' } },
  holika: { hi: ['होलिका'], spec: { body: 'woman', skin: '#6A4A4A', lower: { type: 'saree', color: '#5a1a3a' }, top: '#5a1a3a', crown: 'veil', veil: '#E8842A', angry: true } },
  bhairavnath: { hi: ['भैरवनाथ'], spec: { skin: '#5A4A4A', lower: { color: '#2a1a1a' }, top: null, sash: null, crown: 'jata', hair: '#1a1a1a', beard: 'black', angry: true, held: 'trident' } },
  vaishno: { hi: ['वैष्णो देवी', 'माता वैष्णो', 'वैष्णो'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#C8102E', border: GOLD }, top: '#C8102E', crown: 'tall', held: 'trident', heldLeft: 'lotus', hairLong: true, tilak: '#C8102E' } },
  vishwamitra: { hi: ['विश्वामित्र', 'ऋषि विश्वामित्र'], spec: { skin: '#C08060', lower: { color: '#E8842A' }, top: null, sash: '#fff', crown: 'jata', hair: '#F2F2F2', beard: 'white', held: 'staff', tilak: '#fff' } },
  agastya: { hi: ['अगस्त्य', 'अगस्त्य मुनि', 'ऋषि अगस्त्य'], spec: { body: 'stout', skin: '#B07A5A', lower: { color: '#E8842A' }, top: null, sash: '#fff', crown: 'bun', hair: '#F2F2F2', beard: 'white', heldLeft: 'kamandal' } },
  vyasa: { hi: ['वेदव्यास', 'व्यास', 'महर्षि व्यास'], spec: { skin: '#6A4A3A', lower: { color: '#F2F2F2' }, top: null, sash: '#fff', crown: 'jata', beard: 'black', held: 'book' } },
  jamadagni: { hi: ['जमदग्नि', 'ऋषि जमदग्नि'], spec: { skin: '#D9A07A', lower: { color: '#E8842A' }, top: null, sash: '#fff', crown: 'jata', hair: '#F2F2F2', beard: 'white', held: 'staff' } },
  renuka: { hi: ['रेणुका'], spec: { body: 'woman', skin: '#E9B48A', lower: { type: 'saree', color: '#E8842A', border: '#C8402A' }, top: '#E8842A', crown: 'veil', veil: '#E8842A' } },
  parashurama: { hi: ['परशुराम', 'भगवान परशुराम'], spec: { skin: '#E09060', lower: { color: '#E8842A' }, top: null, sash: '#fff', crown: 'jata', beard: 'black', held: 'axe', heldLeft: 'bow', angry: true } },
  janak: { hi: ['जनक', 'राजा जनक', 'जनक जी'], spec: { skin: '#E9B48A', lower: { color: '#F2F2F2' }, top: '#F2C230', crown: 'mukut', beard: 'white' } },
  ahalya: { hi: ['अहिल्या', 'अहल्या'], spec: { body: 'woman', skin: '#EDE6E0', lower: { type: 'saree', color: '#F2F2F2', border: GOLD }, top: '#F2F2F2', crown: 'veil', veil: '#F2F2F2' } },
  bhagiratha: { hi: ['भगीरथ', 'राजा भगीरथ'], spec: { skin: '#D9A07A', lower: { color: '#F2C230' }, top: null, crown: 'mukut', beard: 'black' } },
  savitri: { hi: ['सावित्री'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#C8102E', border: GOLD }, top: '#C8102E', crown: 'veil', veil: '#E05A2A', tilak: '#C8102E' } },
  satyavan: { hi: ['सत्यवान'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: null, sash: '#8a5a2a', crown: 'none', held: 'axe' } },
  rantidev: { hi: ['रंतिदेव', 'राजा रंतिदेव'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#E8842A', crown: 'mukut', held: 'rice' } },
  kubera: { hi: ['कुबेर', 'धनपति कुबेर'], spec: { body: 'stout', skin: '#E8C090', lower: { color: '#F2C230' }, top: '#2F7A3A', crown: 'tall', held: 'coins', heldLeft: 'mace' } },
  kamadeva: { hi: ['कामदेव', 'कामदेव जी'], spec: { skin: '#7FB07A', lower: { color: '#F28AB2' }, top: null, crown: 'mukut', held: 'sugarcane', garland: '#F28AB2' } },
  rati: { hi: ['रति'], spec: { body: 'woman', skin: '#F7D0C0', lower: { type: 'saree', color: '#F28AB2', border: GOLD }, top: '#F28AB2', crown: 'tiara', hairLong: true } },
  indrani: { hi: ['इंद्राणी', 'शची'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#3B4FA3', border: GOLD }, top: '#3B4FA3', crown: 'tall', hairLong: true } },
  chhaya: { hi: ['छाया देवी', 'माता छाया'], spec: { body: 'woman', skin: '#5A4A5A', lower: { type: 'saree', color: '#2a2a4a', border: '#9a9a9a' }, top: '#2a2a4a', crown: 'veil', veil: '#3a3a5a' } },
  dhanvantari: { hi: ['धन्वंतरि', 'भगवान धन्वंतरि'], spec: { skin: BLUE, lower: { color: '#F2C230' }, crown: 'tall', arms: 4, held: 'amrit', heldLeft: 'book', backHeld: ['discus', 'conch'] } },
  vayu: { hi: ['वायुदेव', 'वायु देव', 'पवनदेव', 'पवन देव'], spec: { skin: '#BFDCEB', lower: { color: '#F2F2F2' }, top: null, crown: 'mukut', held: 'flag' } },
  bhudevi: { hi: ['पृथ्वी माता', 'धरती माता', 'भूदेवी', 'धरती माँ'], spec: { body: 'woman', skin: '#C08A5A', lower: { type: 'saree', color: '#2F7A3A', border: GOLD }, top: '#2F7A3A', crown: 'tiara', held: 'lotus', hairLong: true } },
  mooshak: { hi: ['मूषक', 'मूषकराज', 'चूहा', 'मूषक राज'], draw: 'mouse' },
  cow: { hi: ['गाय', 'गौ माता', 'गौमाता', 'कामधेनु', 'गायें'], draw: 'cow' },
  lion: { hi: ['शेर', 'सिंह'], draw: 'lion' },
  // The Ramayan's cast (scripts/epics/ramayan.js).
  dasharath: { hi: ['दशरथ', 'राजा दशरथ', 'महाराज दशरथ'], spec: { skin: '#E9B48A', lower: { color: '#F2F2F2' }, top: '#B0283A', crown: 'tall', beard: 'white', garland: '#F28A2A' } },
  kaushalya: { hi: ['कौशल्या', 'माता कौशल्या'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#E8A317', border: '#C8402A' }, top: '#E8A317', crown: 'tiara', hairLong: true } },
  kaikeyi: { hi: ['कैकेयी', 'रानी कैकेयी'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#6A1F6A', border: GOLD }, top: '#6A1F6A', crown: 'tiara', hairLong: true, angry: true } },
  sumitra: { hi: ['सुमित्रा', 'माता सुमित्रा'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#2F7A3A', border: GOLD }, top: '#2F7A3A', crown: 'tiara', hairLong: true } },
  bharat: { hi: ['भरत'], spec: { skin: '#5A6FC0', lower: { color: '#E8842A' }, crown: 'mukut', held: 'bow' } },
  shatrughna: { hi: ['शत्रुघ्न'], spec: { skin: '#E9B48A', lower: { color: '#3B4FA3' }, crown: 'mukut', held: 'bow' } },
  urmila: { hi: ['उर्मिला'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#F28AB2', border: GOLD }, top: '#F28AB2', crown: 'tiara', hairLong: true } },
  vasishtha: { hi: ['वशिष्ठ', 'गुरु वशिष्ठ', 'ऋषि वशिष्ठ'], spec: { skin: '#E9B48A', lower: { color: '#F2F2F2' }, top: null, sash: '#fff', crown: 'jata', hair: '#F2F2F2', beard: 'white', held: 'staff', heldLeft: 'kamandal', tilak: '#fff' } },
  shringi: { hi: ['ऋष्यशृंग', 'श्रृंगी ऋषि', 'श्रृंगी'], spec: { skin: '#D9A07A', lower: { color: '#E8842A' }, top: null, sash: '#fff', crown: 'jata', beard: 'black', extras: ['horns'] } },
  agni: { hi: ['अग्नि देव', 'अग्निदेव'], spec: { skin: '#E0503A', lower: { color: '#F2C230' }, top: null, crown: 'tall', extras: ['crownRays'], held: 'fire' } },
  tataka: { hi: ['ताड़का', 'ताटका'], spec: { body: 'woman', skin: '#4A3A3A', lower: { type: 'saree', color: '#2a1a1a' }, crown: 'none', hairLong: true, angry: true, fangs: true } },
  mareech: { hi: ['मारीच'], spec: { skin: '#5A4A3A', lower: { color: '#3a2a1a' }, top: null, crown: 'none', angry: true, fangs: true, held: 'sword' } },
  subahu: { hi: ['सुबाहु'], spec: { skin: '#3A4A5A', lower: { color: '#1a1a2a' }, top: null, crown: 'none', angry: true, fangs: true, held: 'mace' } },
  manthara: { hi: ['मंथरा'], spec: { body: 'woman', skin: '#C9A08A', lower: { type: 'saree', color: '#7A6A5A' }, top: '#7A6A5A', crown: 'veil', veil: '#7A6A5A', hair: '#F2F2F2', held: 'staff', angry: true } },
  sumantra: { hi: ['सुमंत', 'सुमंत्र', 'मंत्री सुमंत'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#3B4FA3', crown: 'turban', crownColor: '#F2F2F2', beard: 'white' } },
  guh: { hi: ['निषादराज गुह', 'निषादराज', 'गुह'], spec: { skin: '#7A5A3E', lower: { color: '#2F7A3A' }, top: null, crown: 'turban', crownColor: '#C8402A', held: 'bow', beard: 'black' } },
  kevat: { hi: ['केवट'], spec: { skin: '#8A6A4E', lower: { color: '#F2F2F2' }, top: null, sash: null, crown: 'turban', crownColor: '#E8842A', held: 'staff' } },
  valmiki: { hi: ['वाल्मीकि', 'महर्षि वाल्मीकि'], spec: { skin: '#B07A5A', lower: { color: '#E8842A' }, top: null, sash: '#fff', crown: 'jata', hair: '#F2F2F2', beard: 'white', held: 'book' } },
  jayant: { hi: ['जयंत'], spec: { skin: '#E9B48A', lower: { color: '#F2C230' }, top: '#3B4FA3', crown: 'mukut' } },
  anasuya: { hi: ['अनसूया', 'माता अनसूया'], spec: { body: 'woman', skin: '#E9B48A', lower: { type: 'saree', color: '#F2F2F2', border: '#E8842A' }, top: '#F2F2F2', crown: 'veil', veil: '#E8842A', hair: '#F2F2F2' } },
  viradh: { hi: ['विराध'], spec: { body: 'stout', skin: '#4A5A3A', lower: { color: '#2a1a1a' }, top: null, crown: 'none', angry: true, fangs: true, extras: ['horns'], held: 'trident' } },
  jatayu: { hi: ['जटायु'], spec: { head: 'eagle', skin: '#8A6A4A', lower: { color: '#5A4A3A' }, top: '#8A6A4A', sash: null, crown: 'mukut', extras: ['wings'], wingColor: '#6A5A4A', beard: null } },
  sampati: { hi: ['सम्पाति', 'संपाति'], spec: { head: 'eagle', skin: '#7A6A5A', lower: { color: '#4A3A2A' }, top: '#7A6A5A', sash: null, crown: 'none', extras: ['wings'], wingColor: '#4A3A2A' } },
  shurpanakha: { hi: ['शूर्पणखा', 'सूर्पणखा'], spec: { body: 'woman', skin: '#6A4A5A', lower: { type: 'saree', color: '#5a1a3a', border: GOLD }, top: '#5a1a3a', crown: 'tiara', hairLong: true, angry: true, fangs: true } },
  khar: { hi: ['खर'], spec: { skin: '#5A3A3A', lower: { color: '#2a1a1a' }, top: '#5a1a1a', crown: 'mukut', crownColor: '#9a9a9a', angry: true, fangs: true, held: 'sword' } },
  dushan: { hi: ['दूषण'], spec: { skin: '#3A3A5A', lower: { color: '#1a1a2a' }, top: '#3a1a3a', crown: 'mukut', crownColor: '#9a9a9a', angry: true, fangs: true, held: 'mace' } },
  kabandh: { hi: ['कबंध'], spec: { body: 'stout', skin: '#3A2A2A', lower: { color: '#1a1a1a' }, top: null, crown: 'none', angry: true, fangs: true } },
  shabari: { hi: ['शबरी', 'माता शबरी'], spec: { body: 'woman', skin: '#8A6A4E', lower: { type: 'saree', color: '#C9A06A' }, top: '#C9A06A', crown: 'veil', veil: '#C9A06A', hair: '#F2F2F2', held: 'pot' } },
  sugriv: { hi: ['सुग्रीव'], spec: { head: 'monkey', skin: '#C9783A', lower: { color: '#3B4FA3' }, top: null, crown: 'mukut', held: 'mace', extras: ['tail'] } },
  vali: { hi: ['बालि', 'वानरराज बालि'], spec: { head: 'monkey', skin: '#B05A2A', lower: { color: '#7A1F1F' }, top: null, crown: 'tall', held: 'mace', extras: ['tail'], angry: true } },
  tara: { hi: ['रानी तारा', 'तारा रानी'], spec: { body: 'woman', head: 'monkey', skin: '#D9A07A', lower: { type: 'saree', color: '#2F7A3A', border: GOLD }, top: '#2F7A3A', crown: 'tiara', extras: ['tail'] } },
  angad: { hi: ['अंगद'], spec: { head: 'monkey', skin: '#D98A4A', lower: { color: '#2F7A3A' }, top: null, crown: 'tiara', held: 'mace', extras: ['tail'] } },
  nal: { hi: ['नल'], spec: { head: 'monkey', skin: '#A86A3A', lower: { color: '#E8842A' }, top: null, crown: 'none', extras: ['tail'] } },
  neel: { hi: ['नील', 'वानर नील'], spec: { head: 'monkey', skin: '#6A7A9A', lower: { color: '#E8842A' }, top: null, crown: 'none', extras: ['tail'] } },
  sushen: { hi: ['सुषेण', 'सुषेण वैद्य', 'वैद्य सुषेण'], spec: { head: 'monkey', skin: '#B08A6A', lower: { color: '#F2F2F2' }, top: null, crown: 'none', beard: null, held: 'pot', extras: ['tail'] } },
  surasa: { hi: ['सुरसा'], draw: 'serpent' },
  lankini: { hi: ['लंकिनी'], spec: { body: 'woman', skin: '#5A3A4A', lower: { type: 'saree', color: '#3a1a2a' }, top: '#3a1a2a', crown: 'tall', crownColor: '#9a9a9a', angry: true, fangs: true, held: 'mace' } },
  trijata: { hi: ['त्रिजटा'], spec: { body: 'woman', skin: '#6A5A6A', lower: { type: 'saree', color: '#3B4FA3' }, top: '#3B4FA3', crown: 'none', hairLong: true } },
  mandodari: { hi: ['मंदोदरी'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#8B1E2B', border: GOLD }, top: '#8B1E2B', crown: 'tall', hairLong: true } },
  meghnad: { hi: ['मेघनाद', 'इंद्रजीत', 'इन्द्रजीत'], spec: { skin: '#6A4A3A', lower: { color: '#2a1a3a' }, top: '#5a1a3a', crown: 'tall', held: 'bow', angry: true } },
  kumbhakarna: { hi: ['कुंभकर्ण', 'कुम्भकर्ण'], spec: { body: 'stout', skin: '#4A3A2A', lower: { color: '#2a1a1a' }, top: '#5a3a1a', crown: 'mukut', crownColor: '#9a9a9a', angry: true, fangs: true, held: 'mace' } },
  samudra: { hi: ['समुद्र देव', 'सागर देव', 'समुद्रदेव'], spec: { skin: '#4FA3C7', lower: { color: '#2A5A8A' }, top: null, crown: 'tall', held: 'conch', heldLeft: 'lotus', garland: '#9AD3F0' } },
  kalanemi: { hi: ['कालनेमि'], spec: { skin: '#6A4A3A', lower: { color: '#E8842A' }, top: null, sash: '#fff', crown: 'jata', beard: 'black', angry: true, fangs: true, held: 'staff' } },
  matali: { hi: ['मातलि'], spec: { skin: '#E9B48A', lower: { color: '#F2F2F2' }, top: '#F2C230', crown: 'turban', crownColor: '#F2F2F2', held: 'staff' } },
  // The Mahabharat's cast (scripts/epics/mahabharat.js).
  yudhishthira: { hi: ['युधिष्ठिर', 'धर्मराज युधिष्ठिर'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#F2C230', crown: 'mukut', beard: 'black', held: 'staff' } },
  nakula: { hi: ['नकुल'], spec: { skin: '#E9B48A', lower: { color: '#2F7A3A' }, crown: 'mukut', held: 'sword' } },
  sahadeva: { hi: ['सहदेव'], spec: { skin: '#E9B48A', lower: { color: '#3B4FA3' }, crown: 'mukut', held: 'book' } },
  kunti: { hi: ['कुंती', 'माता कुंती', 'कुन्ती'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#F2F2F2', border: GOLD }, top: '#F2F2F2', crown: 'veil', veil: '#F2F2F2' } },
  madri: { hi: ['माद्री'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#2F7A3A', border: GOLD }, top: '#2F7A3A', crown: 'tiara', hairLong: true } },
  pandu: { hi: ['पांडु', 'राजा पांडु', 'पाण्डु'], spec: { skin: '#F2E6DA', lower: { color: '#F2C230' }, top: '#B0283A', crown: 'mukut', held: 'bow' } },
  dhritarashtra: { hi: ['धृतराष्ट्र'], spec: { skin: '#D9A07A', lower: { color: '#7A1F1F' }, top: '#7A1F1F', crown: 'tall', beard: 'white', extras: ['blind'] } },
  gandhari: { hi: ['गांधारी', 'गान्धारी'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#7A1F1F', border: GOLD }, top: '#7A1F1F', crown: 'tiara', hairLong: true, extras: ['blindfold'] } },
  duryodhana: { hi: ['दुर्योधन'], spec: { skin: '#C08A6A', lower: { color: '#2a1a2a' }, top: '#8B1E2B', crown: 'tall', held: 'mace', angry: true, beard: 'black' } },
  dushasana: { hi: ['दुःशासन', 'दुशासन'], spec: { skin: '#B07A5A', lower: { color: '#3a1a1a' }, top: '#5a1a2a', crown: 'mukut', angry: true, beard: 'black', held: 'sword' } },
  karna: { hi: ['कर्ण', 'अंगराज कर्ण', 'दानवीर कर्ण'], spec: { skin: '#E8B070', lower: { color: '#F2C230' }, top: '#E8A317', crown: 'tall', held: 'bow', extras: ['halo'] } },
  bhishma: { hi: ['भीष्म', 'भीष्म पितामह', 'पितामह'], spec: { skin: '#E9DCD0', lower: { color: '#F2F2F2' }, top: '#F2F2F2', crown: 'tall', crownColor: '#C9C9C9', hair: '#F2F2F2', beard: 'white', held: 'bow' } },
  // Bhishma before his vow (Mahabharat episodes 1-2): a young prince, not the white-bearded grandsire.
  devavrata: { hi: ['देवव्रत', 'गंगापुत्र देवव्रत'], spec: { skin: '#E9B48A', lower: { color: '#F2F2F2' }, top: '#3B7FB0', crown: 'tall', held: 'bow' } },
  kripa: { hi: ['कृपाचार्य'], spec: { skin: '#D9A07A', lower: { color: '#E8842A' }, top: null, sash: '#fff', crown: 'bun', hair: '#F2F2F2', beard: 'white', held: 'staff' } },
  ashwatthama: { hi: ['अश्वत्थामा'], spec: { skin: '#B07A5A', lower: { color: '#E8842A' }, top: null, crown: 'jata', beard: 'black', held: 'bow', angry: true, extras: ['gem'] } },
  shakuni: { hi: ['शकुनि', 'मामा शकुनि'], spec: { skin: '#C9A08A', lower: { color: '#3a2a4a' }, top: '#4a2a5a', crown: 'turban', crownColor: '#3a2a4a', beard: 'black', held: 'dice', angry: true } },
  vidura: { hi: ['विदुर', 'महात्मा विदुर'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#F2F2F2', crown: 'none', hair: '#9a9a9a', beard: 'white' } },
  shantanu: { hi: ['शांतनु', 'राजा शांतनु', 'शान्तनु'], spec: { skin: '#E9B48A', lower: { color: '#F2C230' }, top: '#3B4FA3', crown: 'tall', beard: 'black' } },
  satyavati: { hi: ['सत्यवती'], spec: { body: 'woman', skin: '#C08A5A', lower: { type: 'saree', color: '#3B7FB0', border: GOLD }, top: '#3B7FB0', crown: 'tiara', hairLong: true } },
  amba: { hi: ['अंबा', 'अम्बा'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#C8102E', border: GOLD }, top: '#C8102E', crown: 'tiara', hairLong: true, angry: true } },
  shikhandi: { hi: ['शिखंडी', 'शिखण्डी'], spec: { skin: '#E9B48A', lower: { color: '#A8366B' }, top: '#A8366B', crown: 'mukut', hairLong: true, held: 'bow' } },
  drupada: { hi: ['द्रुपद', 'राजा द्रुपद'], spec: { skin: '#C08A6A', lower: { color: '#F2F2F2' }, top: '#2F7A3A', crown: 'tall', beard: 'black' } },
  dhrishtadyumna: { hi: ['धृष्टद्युम्न'], spec: { skin: '#B07A5A', lower: { color: '#C8402A' }, top: '#E8842A', crown: 'mukut', held: 'sword', extras: ['crownRays'] } },
  hidimbi: { hi: ['हिडिम्बा', 'हिडिंबा', 'हिडिम्बी'], spec: { body: 'woman', skin: '#5A4A3A', lower: { type: 'saree', color: '#4E7A3A' }, top: '#4E7A3A', crown: 'none', hairLong: true } },
  ghatotkacha: { hi: ['घटोत्कच'], spec: { body: 'stout', skin: '#4A3A3A', lower: { color: '#2a1a1a' }, top: null, crown: 'none', hair: '#2a1a1a', held: 'mace', fangs: true } },
  abhimanyu: { hi: ['अभिमन्यु'], spec: { body: 'child', skin: '#E9B48A', lower: { color: '#F2C230' }, top: '#B0283A', crown: 'mukut', held: 'bow' } },
  jarasandha: { hi: ['जरासंध'], spec: { body: 'stout', skin: '#7A5A3E', lower: { color: '#7A1F1F' }, top: null, crown: 'mukut', beard: 'black', angry: true } },
  shishupala: { hi: ['शिशुपाल'], spec: { skin: '#C08A6A', lower: { color: '#3a1a3a' }, top: '#6A1F6A', crown: 'mukut', beard: 'black', angry: true } },
  durvasa: { hi: ['दुर्वासा', 'दुर्वासा ऋषि', 'ऋषि दुर्वासा'], spec: { skin: '#D9A07A', lower: { color: '#E8842A' }, top: null, sash: '#fff', crown: 'jata', hair: '#F2F2F2', beard: 'white', angry: true, held: 'kamandal' } },
  kichaka: { hi: ['कीचक'], spec: { body: 'stout', skin: '#B07A5A', lower: { color: '#3a2a1a' }, top: '#5a3a1a', crown: 'none', beard: 'black', angry: true } },
  virata: { hi: ['राजा विराट', 'महाराज विराट'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#3B4FA3', crown: 'tall', beard: 'white' } },
  uttar: { hi: ['राजकुमार उत्तर'], spec: { body: 'child', skin: '#E9B48A', lower: { color: '#3B4FA3' }, top: '#F2C230', crown: 'tiara' } },
  uttara: { hi: ['उत्तरा'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#F28AB2', border: GOLD }, top: '#F28AB2', crown: 'tiara', hairLong: true } },
  barbarik: { hi: ['बर्बरीक', 'खाटू श्याम', 'श्याम बाबा'], spec: { skin: '#3F5FA8', lower: { color: '#F2C230' }, top: null, crown: 'tall', held: 'bow', extras: ['halo'] } },
  jayadratha: { hi: ['जयद्रथ'], spec: { skin: '#C08A6A', lower: { color: '#2a2a4a' }, top: '#4a4a6a', crown: 'mukut', beard: 'black', held: 'sword' } },
  shalya: { hi: ['शल्य', 'राजा शल्य'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#5A6A3A', crown: 'mukut', beard: 'white', held: 'staff' } },
  sanjaya: { hi: ['संजय'], spec: { skin: '#D9A07A', lower: { color: '#F2F2F2' }, top: '#F2F2F2', crown: 'turban', crownColor: '#F2F2F2' } },
  mandavya: { hi: ['मांडव्य', 'मांडव्य ऋषि', 'माण्डव्य'], spec: { skin: '#C08A6A', lower: { color: '#E8842A' }, top: null, sash: '#fff', crown: 'jata', hair: '#F2F2F2', beard: 'white' } },
  nahusha: { hi: ['नहुष', 'अजगर'], draw: 'serpent' },
  chitrasena: { hi: ['चित्रसेन'], spec: { skin: '#F2D6C0', lower: { color: '#9AD3F0' }, top: '#7FB0E8', crown: 'tall', held: 'veena', extras: ['halo'] } },
  dushala: { hi: ['दुःशला', 'दुशला'], spec: { body: 'woman', skin: '#F2C9A8', lower: { type: 'saree', color: '#7A1F1F', border: GOLD }, top: '#7A1F1F', crown: 'tiara', hairLong: true } },
  ulupi: { hi: ['उलूपी', 'उलुपी'], spec: { body: 'woman', skin: '#D9E8D0', lower: { type: 'saree', color: '#2F7A3A', border: GOLD }, top: '#2F7A3A', crown: 'tall', crownColor: '#3E7A4A', hairLong: true, extras: ['gem'] } },
  iravan: { hi: ['इरावान', 'अरावन', 'इरावत'], spec: { skin: '#C08A6A', lower: { color: '#2F7A3A' }, top: '#B0283A', crown: 'mukut', held: 'sword' } },
  alambusha: { hi: ['अलंबुष', 'अलम्बुष'], spec: { skin: '#3A2A3A', lower: { color: '#1a1a1a' }, top: null, crown: 'none', angry: true, fangs: true, extras: ['horns'], held: 'mace' } },
  bhagadatta: { hi: ['भगदत्त'], spec: { skin: '#D9A07A', lower: { color: '#F2C230' }, top: '#5A6A3A', crown: 'tall', hair: '#F2F2F2', beard: 'white', held: 'staff' } },
  babhruvahana: { hi: ['बभ्रुवाहन'], spec: { skin: '#C08A6A', lower: { color: '#C8402A' }, top: '#F2C230', crown: 'mukut', held: 'bow' } },
  chitrangada: { hi: ['चित्रांगदा'], spec: { body: 'woman', skin: '#D9A07A', lower: { type: 'saree', color: '#C8102E', border: GOLD }, top: '#C8102E', crown: 'tiara', hairLong: true, held: 'bow' } },
  // The Life of Jesus (scripts/epics/life-of-jesus.js): long robes, head cloths. `en` names match English narration.
  jesus: { hi: ['यीशु', 'ईसा मसीह'], en: ['Jesus', 'Jesus Christ'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#F2EEE6' }, top: '#F2EEE6', mantle: '#B0283A', crown: 'none', hair: '#4a2e1a', hairLong: true, beard: 'black', extras: ['halo'] } },
  mother_mary: { hi: ['मरियम', 'माता मरियम'], en: ['Mother Mary', 'Virgin Mary'], spec: { body: 'woman', skin: '#C99A72', lower: { type: 'saree', color: '#EDE6D6' }, top: '#EDE6D6', crown: 'veil', veil: '#6A9AD8' } },
  joseph_carpenter: { hi: ['यूसुफ़', 'यूसुफ'], en: ['Joseph'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#8a6a4a' }, top: '#8a6a4a', crown: 'headcloth', crownColor: '#C9A06A', beard: 'black', held: 'staff' } },
  gabriel: { hi: ['गेब्रियल', 'जिब्राईल'], en: ['Gabriel', 'the angel', 'an angel', 'angels'], spec: { skin: '#F2D6C0', lower: { type: 'robe', color: '#FFFFFF' }, top: '#FFFFFF', crown: 'none', hair: '#E8C070', extras: ['wings', 'halo'], wingColor: '#F2F2F2' } },
  elizabeth: { hi: ['एलीशिबा'], en: ['Elizabeth'], spec: { body: 'woman', skin: '#C99A72', lower: { type: 'saree', color: '#C9A06A' }, top: '#C9A06A', crown: 'veil', veil: '#E2C48A', hair: '#E2E2E2' } },
  zechariah: { hi: ['जकरयाह'], en: ['Zechariah'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#F2F2F2' }, top: '#F2F2F2', crown: 'priesthat', beard: 'white', hair: '#E2E2E2' } },
  john_baptist: { hi: ['यूहन्ना बपतिस्मा देने वाला'], en: ['John the Baptist'], spec: { skin: '#B07A5A', lower: { type: 'robe', color: '#8a6a3a' }, top: '#8a6a3a', crown: 'none', hair: '#2a1a1a', hairLong: true, beard: 'black', held: 'staff' } },
  king_herod: { hi: ['हेरोदेस'], en: ['King Herod'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#6A1F6A' }, top: '#6A1F6A', mantle: '#F2C230', crown: 'mukut', beard: 'black', angry: true } },
  herod_antipas: { hi: [], en: ['Herod Antipas'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#3a1a4a' }, top: '#3a1a4a', mantle: '#C9962A', crown: 'tiara', beard: 'black' } },
  herodias: { hi: [], en: ['Herodias'], spec: { body: 'woman', skin: '#C99A72', lower: { type: 'saree', color: '#7A1F4A', border: GOLD }, top: '#7A1F4A', crown: 'tiara', hairLong: true, angry: true } },
  simeon: { hi: [], en: ['Simeon'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#F2F2F2' }, top: '#F2F2F2', crown: 'headcloth', crownColor: '#F2F2F2', beard: 'white' } },
  satan: { hi: ['शैतान'], en: ['Satan', 'the devil'], spec: { skin: '#5a4a5a', lower: { type: 'robe', color: '#1a1a22' }, top: '#1a1a22', crown: 'headcloth', crownColor: '#1a1a22', angry: true } },
  peter: { hi: ['पतरस'], en: ['Peter', 'Simon Peter'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#C9A06A' }, top: '#C9A06A', mantle: '#3B4FA3', crown: 'none', hair: '#9a9a9a', beard: 'white' } },
  andrew: { hi: ['अन्द्रियास'], en: ['Andrew'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#B0A080' }, top: '#B0A080', mantle: '#2F7A3A', crown: 'none', beard: 'black' } },
  james: { hi: ['याकूब'], en: ['James'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#D9C9A6' }, top: '#D9C9A6', mantle: '#8B1E2B', crown: 'none', beard: 'black' } },
  apostle_john: { hi: ['प्रेरित यूहन्ना'], en: ['Apostle John'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#EDE6D6' }, top: '#EDE6D6', mantle: '#2F7A3A', crown: 'none', hair: '#4a2e1a' } },
  philip: { hi: ['फिलिप्पुस'], en: ['Philip'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#C9B08A' }, top: '#C9B08A', mantle: '#E8842A', crown: 'none', beard: 'black' } },
  nathanael: { hi: ['नतनएल'], en: ['Nathanael'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#D9C9A6' }, top: '#D9C9A6', mantle: '#6A1F6A', crown: 'none', beard: 'black' } },
  matthew: { hi: ['मत्ती'], en: ['Matthew'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#3B4FA3' }, top: '#3B4FA3', mantle: '#F2C230', crown: 'headcloth', crownColor: '#C9A06A', beard: 'black', held: 'coins' } },
  thomas: { hi: ['थोमा'], en: ['Thomas'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#B0A080' }, top: '#B0A080', mantle: '#5A6A3A', crown: 'none', beard: 'black' } },
  judas: { hi: ['यहूदा इस्करियोती'], en: ['Judas'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#7a6a3a' }, top: '#7a6a3a', mantle: '#4a4a2a', crown: 'headcloth', crownColor: '#5a4a2a', beard: 'black', held: 'coins' } },
  nicodemus: { hi: ['नीकुदेमुस'], en: ['Nicodemus'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#3a3a6a' }, top: '#3a3a6a', crown: 'headcloth', crownColor: '#F2F2F2', beard: 'white' } },
  mary_magdalene: { hi: ['मरियम मगदलीनी'], en: ['Mary Magdalene'], spec: { body: 'woman', skin: '#C99A72', lower: { type: 'saree', color: '#A8366B' }, top: '#A8366B', crown: 'veil', veil: '#C9566B', hairLong: true } },
  martha: { hi: ['मार्था'], en: ['Martha'], spec: { body: 'woman', skin: '#C99A72', lower: { type: 'saree', color: '#8a6a4a' }, top: '#8a6a4a', crown: 'veil', veil: '#C9A06A' } },
  mary_bethany: { hi: [], en: ['Mary of Bethany'], spec: { body: 'woman', skin: '#C99A72', lower: { type: 'saree', color: '#5A8A6A' }, top: '#5A8A6A', crown: 'veil', veil: '#8AB09A' } },
  lazarus: { hi: ['लाज़र'], en: ['Lazarus'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#F2F2F2' }, top: '#F2F2F2', crown: 'headcloth', crownColor: '#F2F2F2', beard: 'black' } },
  jairus: { hi: [], en: ['Jairus'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#3B4FA3' }, top: '#3B4FA3', crown: 'headcloth', crownColor: '#D9C9A6', beard: 'black' } },
  zacchaeus: { hi: ['जक्कई'], en: ['Zacchaeus'], spec: { body: 'child', skin: '#C99A72', lower: { type: 'robe', color: '#6A1F6A' }, top: '#6A1F6A', crown: 'headcloth', crownColor: '#C9962A', beard: 'black', held: 'coins' } },
  bartimaeus: { hi: [], en: ['Bartimaeus'], spec: { skin: '#B07A5A', lower: { type: 'robe', color: '#8a7a6a' }, top: '#8a7a6a', crown: 'headcloth', crownColor: '#6a5a4a', beard: 'black', held: 'staff', extras: ['blind'] } },
  moses: { hi: ['मूसा'], en: ['Moses'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#C8402A' }, top: '#C8402A', crown: 'none', hair: '#F2F2F2', hairLong: true, beard: 'white', held: 'staff', extras: ['halo'] } },
  elijah: { hi: ['एलिय्याह'], en: ['Elijah'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#8a6a3a' }, top: '#8a6a3a', crown: 'none', hair: '#F2F2F2', hairLong: true, beard: 'white', extras: ['halo'] } },
  caiaphas: { hi: ['कैफ़ा'], en: ['Caiaphas', 'high priest'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#3B4FA3' }, top: '#3B4FA3', mantle: '#F2C230', crown: 'priesthat', beard: 'black', angry: true } },
  pilate: { hi: ['पिलातुस'], en: ['Pilate', 'Pontius Pilate'], spec: { skin: '#E9C8A8', lower: { type: 'robe', color: '#F2F2F2' }, top: '#F2F2F2', mantle: '#8B1E2B', crown: 'laurel', hair: '#4a3a2a' } },
  barabbas: { hi: ['बरअब्बा'], en: ['Barabbas'], spec: { skin: '#B07A5A', lower: { type: 'robe', color: '#5a4a3a' }, top: '#5a4a3a', crown: 'none', hair: '#1a1a1a', beard: 'black', angry: true } },
  simon_cyrene: { hi: [], en: ['Simon of Cyrene'], spec: { skin: '#7A5A3E', lower: { type: 'robe', color: '#C9A06A' }, top: '#C9A06A', crown: 'headcloth', crownColor: '#E8842A', beard: 'black' } },
  joseph_arimathea: { hi: [], en: ['Joseph of Arimathea'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#2a4a3a' }, top: '#2a4a3a', mantle: '#C9962A', crown: 'headcloth', crownColor: '#F2F2F2', beard: 'white' } },
  // Unnamed biblical roles.
  shepherd: { hi: ['चरवाहा', 'गड़रिया'], en: ['shepherd', 'shepherds'], spec: { skin: '#B07A5A', lower: { type: 'robe', color: '#C9B08A' }, top: '#C9B08A', crown: 'headcloth', crownColor: '#8a6a4a', beard: 'black', held: 'staff' } },
  magus: { hi: ['ज्योतिषी'], en: ['wise men', 'Magi'], spec: { skin: '#8A5A3E', lower: { type: 'robe', color: '#3B2A6A' }, top: '#3B2A6A', mantle: '#F2C230', crown: 'tall', crownColor: '#F2C230', beard: 'black', held: 'pot' } },
  roman_soldier: { hi: ['सिपाही'], en: ['soldiers', 'soldier', 'centurion'], spec: { skin: '#E9C8A8', lower: { type: 'robe', color: '#8B1E2B' }, top: '#9a9aa8', crown: 'helmet', held: 'staff' } },
  pharisee: { hi: ['फरीसी'], en: ['Pharisees', 'Pharisee', 'priests', 'scribes'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#2a2a4a' }, top: '#2a2a4a', mantle: '#F2F2F2', crown: 'headcloth', crownColor: '#F2F2F2', beard: 'black', angry: true } },
  bible_man: { hi: [], en: ['man', 'leper', 'servant', 'Samaritan'], spec: { skin: '#C99A72', lower: { type: 'robe', color: '#C9B08A' }, top: '#C9B08A', crown: 'headcloth', crownColor: '#E2C48A', beard: 'black' } },
  bible_woman: { hi: [], en: ['woman', 'widow'], spec: { body: 'woman', skin: '#C99A72', lower: { type: 'saree', color: '#8a7a9a' }, top: '#8a7a9a', crown: 'veil', veil: '#B0A0C0' } },
  donkey: { hi: ['गधा'], en: ['donkey', 'colt'], draw: 'donkey' },
  sheep: { hi: ['भेड़', 'मेमना'], en: ['sheep', 'lamb'], draw: 'sheep' },
  silhouette: { hi: [], draw: 'silhouette' },
};

/** SVG for `key` in `pose` (stand | talk | point | namaste | bless | fallen —
 *  fallen is drawn standing and rotated by the renderer). */
function characterSVG(key, pose = 'stand', ids = {}) {
  const c = CAST[key] || CAST.devotee;
  if (c.draw === 'elephant') return quadruped('elephant', ids);
  if (c.draw === 'bull') return quadruped('bull', ids);
  if (c.draw === 'serpent') return serpent(ids);
  if (['mouse', 'cow', 'lion', 'donkey', 'sheep'].includes(c.draw)) return animal(c.draw, ids);
  if (c.draw === 'silhouette') return silhouette();
  return person(c.spec, pose === 'fallen' ? 'stand' : pose, ids);
}

/** Cast keys named in `text` (Hindi), longest names first, in order of appearance. */
function castIn(text) {
  // Whole words only: "मनु" must not match inside "मनुष्यों", nor "राम" inside "रामायण".
  const tokens = String(text || '').split(/\s+/).map((w) => w.replace(/["'“”‘’…।॥:;,.?!()\-—]/g, '')).filter(Boolean);
  const hits = [];
  for (const [key, c] of Object.entries(CAST)) {
    for (const name of [...c.hi, ...(c.en || [])]) {
      const parts = name.split(/\s+/);
      for (let i = 0; i + parts.length <= tokens.length; i++) {
        if (parts.every((p, j) => tokens[i + j] === p)) {
          hits.push({ key, i, len: parts.length });
          break;
        }
      }
    }
  }
  hits.sort((a, b) => a.i - b.i || b.len - a.len);
  const out = [];
  for (const h of hits) if (!out.includes(h.key)) out.push(h.key);
  return out;
}

const CAST_KEYS = Object.keys(CAST);

module.exports = { characterSVG, castIn, CAST, CAST_KEYS };
