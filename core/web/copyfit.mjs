// Longest-copy check: opens the real page (so its fonts are the ones the render uses), wraps every string listed in
// <dir>/layout.json with core/web/copyfit.js and flags wraps beyond maxLines / overflow. Writes out/copyfit.png
// (each box at its true width, red = fails) + out/copyfit.json. Exit 1 when anything fails.
//   node core/web/copyfit.mjs <piece-dir | episode-dir> [--web <episode build/web dir>] [--fmt sq]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, routeCdn, args, WEB } from './browser.mjs';

const a = args(process.argv.slice(2));
const dir = path.resolve(a._[0] || '.');
const spec = JSON.parse(fs.readFileSync(path.join(dir, 'layout.json'), 'utf8'));
const isPiece = !a.web;
const html = isPiece ? path.join(dir, 'index.html') : path.join(path.resolve(a.web), 'index.html');
const [W, H] = spec.size || [1080, 1080];
const br = await launch(isPiece ? 'piece' : 'episode');
const page = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
if (isPiece) await routeCdn(page);
page.on('pageerror', (e) => console.error('[page]', e.message));
await page.goto(pathToFileURL(html).href + (isPiece ? `?t=0&fmt=${a.fmt || 'sq'}` : ''));
if (isPiece) await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
else await page.evaluate(() => window.READY);
await page.addScriptTag({ path: path.join(WEB, 'copyfit.js') });
const res = await page.evaluate((spec) => {
  const cv = document.createElement('canvas'); const g = cv.getContext('2d');
  const rows = [], missing = [];
  for (const b of spec.boxes) {
    const fam = b.font.replace(/^.*?\d+(\.\d+)?px\s*/, '').split(',')[0].replace(/['"]/g, '').trim();
    if (![...document.fonts].some((ff) => ff.family.replace(/['"]/g, '') === fam && ff.status === 'loaded')) missing.push(`${b.name}: ${fam}`);
    const strings = [...new Set([b.current, ...(b.longest || [])].filter(Boolean))];
    for (const r of CopyFit.check(g, b, strings)) rows.push({ box: b.name, ...r, maxLines: b.maxLines, w: b.w });
  }
  // sheet: every row drawn at the box's true width, the box outline at maxLines height
  const S = 1, pad = 40, lab = 34;
  const hs = rows.map((r) => { const b = spec.boxes.find((x) => x.name === r.box); const lh = CopyFit.px(b.font) * (b.lineHeight || 1.15);
    return Math.max(r.n, b.maxLines || r.n) * lh; });
  const maxW = Math.max(...spec.boxes.map((b) => b.w)) + pad * 2 + 40;
  cv.width = Math.max(900, maxW); cv.height = hs.reduce((s, h) => s + h + lab + pad, pad);
  g.fillStyle = spec.sheetBg || '#16181d'; g.fillRect(0, 0, cv.width, cv.height);
  let y = pad;
  rows.forEach((r, i) => {
    const b = spec.boxes.find((x) => x.name === r.box); const lh = CopyFit.px(b.font) * (b.lineHeight || 1.15);
    g.font = '600 22px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = r.ok ? '#7bd88f' : '#ff6b6b';
    g.fillText(`${r.ok ? 'PASS' : 'FAIL'}  ${r.box}  ${r.n}/${b.maxLines ?? '-'} lines  widest ${r.widest}/${b.w} px${r.why ? '  — ' + r.why : ''}`, pad, y);
    y += lab;
    g.strokeStyle = r.ok ? '#7bd88f' : '#ff6b6b'; g.lineWidth = 2; g.setLineDash([8, 6]);
    g.strokeRect(pad, y, b.w, (b.maxLines || r.n) * lh); g.setLineDash([]);
    g.fillStyle = spec.sheetText || '#f2f2f2';
    CopyFit.draw(g, r.text, { ...b, x: pad, y });
    if (!r.ok) { g.fillStyle = 'rgba(255,80,80,0.25)'; const over = Math.max(0, r.n - (b.maxLines || r.n)); if (over) g.fillRect(pad, y + b.maxLines * lh, b.w, over * lh); }
    y += hs[i] + pad;
  });
  return { rows: rows.map(({ lines, ...r }) => ({ ...r, lines })), png: cv.toDataURL('image/png'), missing };
}, spec);
await br.close();
const out = path.join(dir, 'out'); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'copyfit.png'), Buffer.from(res.png.split(',')[1], 'base64'));
fs.writeFileSync(path.join(out, 'copyfit.json'), JSON.stringify({ limits: spec.limits || {}, rows: res.rows }, null, 1));
let fails = 0;
for (const m of res.missing) { console.log(`FAIL  font not loaded by the page (${m}) — the check would measure a fallback font`); fails++; }
for (const r of res.rows) { if (!r.ok) fails++; console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.box.padEnd(12)} ${String(r.n).padStart(2)}/${r.maxLines ?? '-'} lines  widest ${String(r.widest).padStart(4)}/${r.w}  "${r.text}"${r.why ? '  <- ' + r.why : ''}`); }
console.log(`copy fit: ${res.rows.length - fails}/${res.rows.length} pass -> ${path.join(out, 'copyfit.png')}`);
process.exit(fails ? 1 : 0);
