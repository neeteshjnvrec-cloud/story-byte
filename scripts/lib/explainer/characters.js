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
      const third = spec.thirdEye ? `<ellipse cx="${cx}" cy="${cy - r * .55}" rx="1.1" ry="2.2" fill="#C8402A"/>` : '';
      return `${longHair}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${skin}"/>
        <path d="M${cx - r} ${cy - 2} q0 -${r} ${r} -${r} q${r} 0 ${r} ${r}" fill="${hair}" opacity=".95"/>
        ${eyes(cx, cy, r, { angry })}${tilak}${third}${beard}${mouth(cx, cy + r * .5, r * .5, spec.beard ? null : mouthId)}${spec.beard ? mouth(cx, cy + r * .55, r * .4, mouthId) : ''}`;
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
  if (s.sash !== null) parts.push(`<line x1="${tx + 3}" y1="72" x2="${tx + torsoW - 2}" y2="118" stroke="${s.sash || GOLD}" stroke-width="5"/>`);
  if (s.garland) parts.push(`<path d="M${tx + 6} 72 Q60 ${stout ? 128 : 116} ${tx + torsoW - 6} 72" fill="none" stroke="${s.garland}" stroke-width="4" stroke-dasharray="3 2"/>`);
  else parts.push(`<path d="M48 72 q12 10 24 0" fill="none" stroke="${GOLD}" stroke-width="2"/>`);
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
  silhouette: { hi: [], draw: 'silhouette' },
};

/** SVG for `key` in `pose` (stand | talk | point | namaste | bless | fallen —
 *  fallen is drawn standing and rotated by the renderer). */
function characterSVG(key, pose = 'stand', ids = {}) {
  const c = CAST[key] || CAST.devotee;
  if (c.draw === 'elephant') return quadruped('elephant', ids);
  if (c.draw === 'bull') return quadruped('bull', ids);
  if (c.draw === 'serpent') return serpent(ids);
  if (c.draw === 'silhouette') return silhouette();
  return person(c.spec, pose === 'fallen' ? 'stand' : pose, ids);
}

/** Cast keys named in `text` (Hindi), longest names first, in order of appearance. */
function castIn(text) {
  // Whole words only: "मनु" must not match inside "मनुष्यों", nor "राम" inside "रामायण".
  const tokens = String(text || '').split(/\s+/).map((w) => w.replace(/["'“”‘’…।॥:;,.?!()\-—]/g, '')).filter(Boolean);
  const hits = [];
  for (const [key, c] of Object.entries(CAST)) {
    for (const name of c.hi) {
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
