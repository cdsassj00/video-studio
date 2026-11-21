// Capture a stick-scene film at exactly 1080x1920 (or 1920x1080 with --wide), 30 fps, DPR 1.
// usage: node render.mjs <episode_dir> <page.html> [fps=30] [workers=4] [--frames 0,90,300] [--wide]
// The page must define renderAt(t) or setT(t), wait until window.__ready or window.ready, and
// expose duration as window.META.duration or window.TL.dur. Optional META.cues: [t,type] or {t,type}.
// Serves the episode at /, this skill's runtime at /stick/, core/web/fonts at /fonts/.
import fs from 'fs';
import path from 'path';
import http from 'http';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const skill = path.resolve(here, '..');
const repo = path.resolve(skill, '../..');
const [,, ep, page, FPS = '30', NW = '4', ...rest] = process.argv;
if (!ep || !page) {
  console.error('usage: node render.mjs <episode_dir> <page.html> [fps=30] [workers=4] [--frames 0,90] [--wide]');
  process.exit(1);
}
const fps = +FPS;
const WIDE = rest.includes('--wide');
const VW = WIDE ? 1920 : 1080, VH = WIDE ? 1080 : 1920;

const req = createRequire(import.meta.url);
let chromium;
for (const p of [
  process.env.PLAYWRIGHT_PATH,
  path.join(repo, 'node_modules/playwright/index.js'),
  path.join(process.cwd(), 'node_modules/playwright/index.js'),
  'playwright'
].filter(Boolean)) {
  try { ({ chromium } = req(p)); break; } catch {}
}
if (!chromium) {
  console.error('playwright not found: npm i playwright && npx playwright install chromium (or set PLAYWRIGHT_PATH)');
  process.exit(1);
}

const mime = (f) => {
  if (f.endsWith('.js')) return 'text/javascript; charset=utf-8';
  if (f.endsWith('.mjs')) return 'text/javascript; charset=utf-8';
  if (f.endsWith('.json')) return 'application/json; charset=utf-8';
  if (f.endsWith('.css')) return 'text/css; charset=utf-8';
  if (f.endsWith('.html')) return 'text/html; charset=utf-8';
  if (f.endsWith('.woff2')) return 'font/woff2';
  if (f.endsWith('.woff')) return 'font/woff';
  if (f.endsWith('.ttf') || f.endsWith('.otf')) return 'font/otf';
  if (f.endsWith('.png')) return 'image/png';
  if (f.endsWith('.svg')) return 'image/svg+xml';
  return 'application/octet-stream';
};

function under(root, rel) {
  const f = path.resolve(root, String(rel || '').replace(/^\/+/, ''));
  const base = path.resolve(root) + path.sep;
  if (f !== path.resolve(root) && !f.startsWith(base)) return null;
  return f;
}
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent((q.url || '/').split('?')[0]);
  let f = null;
  if (u.startsWith('/stick/')) f = under(path.join(skill, 'runtime'), u.slice('/stick/'.length));
  else if (u.startsWith('/fonts/')) f = under(path.join(repo, 'core/web/fonts'), u.slice('/fonts/'.length));
  else f = under(path.resolve(ep), u);
  let d;
  try { if (!f) throw new Error('bad path'); d = fs.readFileSync(f); } catch { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': mime(f), 'Cache-Control': 'no-store' });
  r.end(d);
}).listen(0);

const port = srv.address().port;
const out = path.join(path.resolve(ep), 'frames');
fs.mkdirSync(out, { recursive: true });

const b = await chromium.launch();
const open = async () => {
  const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://localhost:${port}/${page}`);
  await p.waitForFunction('window.__ready === true || window.ready === true', null, { timeout: 30000 });
  await p.evaluate(() => document.fonts.ready);
  return p;
};

const p0 = await open();
const info = await p0.evaluate((want) => {
  const c = document.getElementById('c');
  const meta = window.META || {};
  const dur = meta.duration || (window.TL && window.TL.dur) || 0;
  const raw = meta.cues || window.CUES || [];
  const cues = raw.map((x) => Array.isArray(x) ? { t: x[0], type: x[1] } : x);
  return { dur, cues, w: c && c.width, h: c && c.height, dpr: devicePixelRatio, want };
}, { VW, VH });

if (!info.dur) { console.error('page did not expose META.duration or TL.dur'); process.exit(2); }
if (info.w !== VW || info.h !== VH || info.dpr !== 1) {
  console.error(`canvas must be ${VW}x${VH} at DPR 1 (use --wide for 1920x1080)`, info);
  process.exit(2);
}
fs.writeFileSync(path.join(ep, 'cues.json'), JSON.stringify({ dur: info.dur, cues: info.cues }, null, 1));
fs.writeFileSync(path.join(ep, 'meta.json'), JSON.stringify({ fps, duration: info.dur, wide: WIDE, cues: info.cues }, null, 1));

const fi = rest.indexOf('--frames');
const N = Math.round(info.dur * fps);
const sel = fi >= 0 ? rest[fi + 1].split(',').map(Number) : [...Array(N).keys()];
const pages = [p0, ...await Promise.all([...Array(Math.max(0, +NW - 1))].map(open))];
const t0 = Date.now();
let done = 0;
await Promise.all(pages.map(async (p, w) => {
  for (let i = w; i < sel.length; i += pages.length) {
    const f = sel[i];
    await p.evaluate((t) => { (window.renderAt || window.setT)(t); }, f / fps);
    await p.locator('#c').screenshot({ path: `${out}/f${String(f).padStart(5, '0')}.png` });
    if (++done % 150 === 0) console.log(done, '/', sel.length, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
}));
await b.close();
srv.close();
console.log(`frames ${sel.length} -> ${out} (dur ${info.dur}s, ${info.cues.length} cues)`);
