// Step 3 - render frames headless at exactly 1080x1920, DPR 1 (no scaling = sharp hairlines), then dump CUES -> cues.json.
// usage: node render.mjs <episode_dir> <page.html> [fps=30] [workers=4] [--frames 0,90,300] [--wide]  (--wide = 1920x1080)
// The page must load vm.js with data-tl="tl.json" (narrated) and define setT(t). Serves <episode_dir>; vm.js is resolved via /vm/.
import fs from 'fs'; import path from 'path'; import http from 'http'; import {createRequire} from 'module';
const [,, ep, page, FPS = '30', NW = '4', ...rest] = process.argv; const fps = +FPS;
const WIDE = rest.includes('--wide'); const VW = WIDE ? 1920 : 1080, VH = WIDE ? 1080 : 1920;
const req = createRequire(import.meta.url); let chromium;
for (const p of [process.env.PLAYWRIGHT_PATH, path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../../node_modules/playwright/index.js'), path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../../engine/node_modules/playwright/index.js'), path.join(process.cwd(), 'node_modules/playwright/index.js'), 'playwright'].filter(Boolean)) { try { ({chromium} = req(p)); break } catch {} }
if (!chromium) { console.error('playwright not found: npm i playwright && npx playwright install chromium (or set PLAYWRIGHT_PATH)'); process.exit(1) }
const web = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../web');
const mime = f => f.endsWith('.js') ? 'text/javascript; charset=utf-8' : f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8';
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u.startsWith('/vm/') ? path.join(web, u.slice(4)) : path.join(path.resolve(ep), u);
  let d; try { d = fs.readFileSync(f) } catch { r.writeHead(404); return r.end() } r.writeHead(200, {'Content-Type': mime(f)}); r.end(d) }).listen(0);
const port = srv.address().port; const out = path.join(ep, 'frames'); fs.mkdirSync(out, {recursive: true});
const b = await chromium.launch(); const open = async () => { const p = await b.newPage({viewport: {width: VW, height: VH}, deviceScaleFactor: 1});
  p.on('pageerror', e => console.log('ERR', e.message)); await p.goto(`http://localhost:${port}/${page}`); await p.waitForFunction('window.ready'); await p.evaluate(() => document.fonts.ready); return p };
const p0 = await open(); const info = await p0.evaluate(() => ({dur: TL.dur, cues: window.CUES || [], w: document.getElementById('c').width, dpr: devicePixelRatio}));
if (info.w !== VW || info.dpr !== 1) { console.error(`canvas must be ${VW} wide at DPR 1 (use --wide for 1920x1080 + vm.js data-w/data-h)`, info); process.exit(2) }
fs.writeFileSync(path.join(ep, 'cues.json'), JSON.stringify({dur: info.dur, cues: info.cues}, null, 1));
const fi = rest.indexOf('--frames'); const N = Math.round(info.dur * fps);
const sel = fi >= 0 ? rest[fi + 1].split(',').map(Number) : [...Array(N).keys()];
const pages = [p0, ...await Promise.all([...Array(Math.max(0, +NW - 1))].map(open))];
await Promise.all(pages.map(async (p, w) => { for (let i = w; i < sel.length; i += pages.length) { const f = sel[i]; await p.evaluate(t => setT(t), f / fps);
  await p.locator('#c').screenshot({path: `${out}/f${String(f).padStart(5, '0')}.png`}) } }));
await b.close(); srv.close(); console.log(`frames ${sel.length} -> ${out} (dur ${info.dur}s, ${info.cues.length} cues)`);
