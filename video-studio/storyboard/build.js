const beats = require('./beats.js');
const fs = require('fs'), path = require('path');
// Real timings from the edge-tts voice-over (Raw/<video>/vo): speech length + the pause after it.
const VIDEO = process.env.VIDEO || 'lakshman-ravan-samvaad';
const VO = path.join(__dirname, '..', 'Raw', VIDEO, 'vo');
const read = f => fs.existsSync(path.join(VO, f)) ? fs.readFileSync(path.join(VO, f), 'utf8').trim().split('\n').map(l => l.split(/\s+/)) : [];
const speech = Object.fromEntries(read('durations.txt').map(([f, d]) => [+f.match(/\d+/)[0], +d]));
const gaps = Object.fromEntries(read('gaps.txt').map(([i, g]) => [+i, +g]));
const WPS = 2.8; // fallback estimate when a beat has no voice-over yet
let t = 0;
const out = beats.map((b, i) => {
  const words = b.text.split(/\s+/).filter(Boolean).length;
  const spoken = speech[i + 1] || +(words / WPS).toFixed(2);
  const dur = +(spoken + (gaps[i + 1] || 0)).toFixed(2);
  const beat = { id: i + 1, start: +t.toFixed(2), duration: dur, spoken, audio: speech[i + 1] ? `/vo/b${String(i + 1).padStart(2, '0')}.wav` : null, words, ...b };
  t += dur;
  return beat;
});
require('fs').writeFileSync(__dirname + '/storyboard.json', JSON.stringify({ title: 'लक्ष्मण–रावण संवाद', draft: 1, voice: { summary: 'पुरुष कथावाचक, नाटकीय और भावपूर्ण (सवाल पर आवाज़ ऊपर, खुलासे पर नीचे), लगभग बिना रुके, पास से रिकॉर्ड की हुई तेज़ आवाज़, संगीत बहुत धीमा या नहीं। StoryByte के लिए: hi-IN-MadhurNeural, गति +5-10%। ड्राफ़्ट वॉइस-ओवर: edge-tts hi-IN-MadhurNeural, गति +30% (रेफ़रेंस जितनी तेज़), 0.2 से. से लंबी चुप्पी हटाई गई; समय अब असली है।' }, totalSeconds: +t.toFixed(1), beats: out }, null, 2));
console.log(out.length, 'beats', t.toFixed(1), 's');
