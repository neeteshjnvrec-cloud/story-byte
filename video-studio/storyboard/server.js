// Local storyboard dashboard. Run: node server.js  ->  http://localhost:4300
// Saves notes to notes.json and logs every approved beat into ../Brand Kit/brand-kit.md.
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname, deities = path.join(root, '..', '..', 'assets', 'deities');
const notesFile = path.join(root, 'notes.json');
const kit = path.join(root, '..', 'Brand Kit', 'brand-kit.md');
// The video being storyboarded: VIDEO=<folder under Raw/> (default: the first one made here).
const VIDEO = process.env.VIDEO || 'lakshman-ravan-samvaad';
const vo = path.join(root, '..', 'Raw', VIDEO, 'vo');
const types = { '.wav': 'audio/wav', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };
const readNotes = () => { try { return JSON.parse(fs.readFileSync(notesFile, 'utf8')); } catch { return {}; } };

function logApproval(beat, draft) {
  const sb = JSON.parse(fs.readFileSync(path.join(root, 'storyboard.json'), 'utf8'));
  const b = sb.beats.find(x => x.id === beat); if (!b) return;
  const line = `- Draft ${draft}, beat ${b.id} approved: caption "${b.caption}"; bg ${b.bg}; motion: ${b.motion}; transition: ${b.transition}.`;
  const md = fs.readFileSync(kit, 'utf8');
  if (md.includes(`Draft ${draft}, beat ${b.id} approved`)) return;
  fs.writeFileSync(kit, md.replace(/\s*$/, '\n') + line + '\n');
}

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (req.method === 'GET' && url === '/notes.json') { res.setHeader('Content-Type', types['.json']); return res.end(JSON.stringify(readNotes())); }
  if (req.method === 'POST' && url === '/notes') {
    let body = ''; req.on('data', c => body += c); return req.on('end', () => {
      try {
        const { beat, status, feedback, draft } = JSON.parse(body);
        const notes = readNotes();
        const prev = notes[beat] || {};
        notes[beat] = { status, feedback: String(feedback || ''), draft, updated: new Date().toISOString() };
        fs.writeFileSync(notesFile, JSON.stringify(notes, null, 2));
        if (status === 'approved' && prev.status !== 'approved') logApproval(beat, draft);
        res.end('{"ok":true}');
      } catch (e) { res.statusCode = 400; res.end('{"ok":false}'); }
    });
  }
  let file = null;
  if (url === '/') file = path.join(root, 'index.html');
  else if (url === '/storyboard.json') file = path.join(root, 'storyboard.json');
  else if (url === '/app-icon.png') file = path.join(root, '..', '..', 'assets', 'icon.png');
  else if (url.startsWith('/vo/')) file = path.join(vo, path.basename(url));
  else if (url.startsWith('/deities/')) file = path.join(deities, path.basename(url));
  if (!file || !fs.existsSync(file)) { res.statusCode = 404; return res.end('not found'); }
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
}).listen(4300, '127.0.0.1', () => console.log('Storyboard: http://localhost:4300'));
