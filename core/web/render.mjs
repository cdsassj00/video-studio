// video-studio core renderer. Episode contract (canvas styles: motion, whiteboard, scrapbook, capture, chart) below;
// piece contract (--piece / --probe, motion pieces with renderAt(t)) in piece.mjs; Chromium launch + CDN cache in browser.mjs.
// Opens <webdir>/index.html in headless Chromium, calls window.seek(t) per frame, pulls the canvas as a data URL
// and pipes it to ffmpeg -> silent MP4 (H.264 Main, yuv420p, 30fps). The page must define window.READY (promise),
// window.seek(t) and either window.EPISODE (motion) or window.CHART (chart) = {duration, fps, hits[, scenes]}.
//
//   node core/web/render.mjs <webdir> <out.mp4> [--workers 2]
//   node core/web/render.mjs <webdir> <outdir> --stills 1,6.5,13          # full-size PNG stills
//   node core/web/render.mjs <webdir> <sheet.png> --sheet 24              # contact sheet, N evenly spaced frames
//   node core/web/render.mjs <webdir> <sheet.png> --sheet 16.0,16.3,16.6  # contact sheet at given times
//   node core/web/render.mjs <webdir> <clip.mp4> --range 180-249          # partial range (global frames, inclusive)
//   node core/web/render.mjs <webdir> --info                              # only write <webdir>/timeline.json
//
// Env: CHROMIUM_PATH (use a specific Chromium), FORMAT=jpeg (faster, lossy), FFMPEG (ffmpeg binary).
// After a full render the encoded frame count is checked with ffprobe; a short render exits with code 3.
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';
import { launch } from './browser.mjs';

// One renderer, two page contracts. Pieces (window.renderAt + META, core/rules/render-contract.md) go to piece.mjs.
if (process.argv[2] === '--piece' || process.argv[2] === '--probe') {
  const P = await import('./piece.mjs');
  const rc = process.argv[2] === '--piece' ? (await P.render(process.argv.slice(3)), 0) : await P.probe(process.argv.slice(3));
  process.exit(rc ? 1 : 0);
}

const FF = process.env.FFMPEG || 'ffmpeg';
const FP = process.env.FFPROBE || 'ffprobe';
const [dir, out, ...rest] = process.argv.slice(2);
if (!dir || !out) { console.error('usage: node core/web/render.mjs <webdir> <out.mp4 | outdir --stills t,.. | out.png --sheet N>'); process.exit(1); }
const opt = (k) => (rest.includes(k) ? rest[rest.indexOf(k) + 1] : undefined);
const html = pathToFileURL(path.resolve(dir, 'index.html')).href;
const browser = await launch('episode');   // core/web/browser.mjs (same flags as before)
async function openPage() {
  const [vw, vh] = (process.env.SIZE || '1080x1920').split('x').map(Number);   // canvas size (shorts / landscape)
  const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[page]', e.message));
  page.on('console', (m) => m.type() === 'error' && console.error('[page]', m.text()));
  await page.goto(html); await page.evaluate(() => window.READY);
  return page;
}
// canvas -> image bytes inside the page, shipped back as a base64 data URL (fast; avoids a screenshot round-trip).
// FORMAT=jpeg (q .95) is ~2x faster than png on big grainy frames; png is lossless.
const FMT = process.env.FORMAT === 'jpeg' ? 'jpeg' : 'png';
const grab = (page, t) => page.evaluate(({ t, fmt }) => { window.seek(t); return document.getElementById('c').toDataURL('image/' + fmt, 0.95); }, { t, fmt: FMT })
  .then((u) => Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'));

const page0 = await openPage();
const { duration, fps = 30, hits = [], scenes = [] } = await page0.evaluate(() => window.EPISODE || window.CHART);

const [CW, CH] = await page0.evaluate(() => { const c = document.getElementById('c'); return [c.width, c.height]; });
const tl = JSON.stringify({ duration, fps, hits, scenes, width: CW, height: CH }, null, 1);
fs.writeFileSync(path.join(dir, 'timeline.json'), tl);   // scene start/end times for the sound script
if (rest.includes('--info') || out === '--info') { console.log(tl); await browser.close(); process.exit(0); }

if (opt('--stills') || opt('--sheet')) {
  const sheetArg = opt('--sheet');
  let times;
  if (opt('--stills')) times = opt('--stills').split(',').map(Number);
  else if (sheetArg.includes(',')) times = sheetArg.split(',').map(Number);
  else { const n = Number(sheetArg); times = Array.from({ length: n }, (_, i) => Math.round(((i + 0.5) * duration / n) * 100) / 100); }
  const tmp = opt('--stills') ? out : fs.mkdtempSync(path.join(os.tmpdir(), 'msheet-'));
  fs.mkdirSync(tmp, { recursive: true });
  const files = [];
  for (const t of times) { const f = path.join(tmp, `f_${t.toFixed(2).padStart(6, '0')}.${FMT === 'jpeg' ? 'jpg' : 'png'}`); fs.writeFileSync(f, await grab(page0, t)); files.push(f); }
  if (sheetArg) {
    const land = CW > CH; const TW = land ? 480 : 270, TH = land ? 270 : 480;     // tile size keeps the aspect
    const cols = Math.min(land ? 4 : 6, files.length); const rows = Math.ceil(files.length / cols);
    // label each tile with its time, tile at 270x480
    const args = ['-y', '-v', 'error'];
    files.forEach((f) => args.push('-i', f));
    const fl = files.map((f, i) => `[${i}:v]scale=${TW}:${TH},drawtext=text='${times[i].toFixed(2)}s':x=6:y=6:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6[v${i}]`);
    const pad = cols * rows - files.length;
    for (let i = 0; i < pad; i++) fl.push(`color=black:s=${TW}x${TH}:d=1[p${i}]`);
    const ins = files.map((_, i) => `[v${i}]`).join('') + Array.from({ length: pad }, (_, i) => `[p${i}]`).join('');
    const layout = Array.from({ length: cols * rows }, (_, i) => `${(i % cols) * TW}_${Math.floor(i / cols) * TH}`).join('|');
    fl.push(cols * rows === 1 ? `${ins}null[o]` : `${ins}xstack=inputs=${cols * rows}:layout=${layout}[o]`);   // xstack needs >= 2 inputs
    try { execFileSync(FF, [...args, '-filter_complex', fl.join(';'), '-map', '[o]', '-frames:v', '1', out], { stdio: 'pipe' }); }
    catch { // ffmpeg without fontconfig/drawtext: same sheet without time labels
      const fl2 = fl.map((x) => x.replace(/,drawtext=[^\[]*/, ''));
      execFileSync(FF, [...args, '-filter_complex', fl2.join(';'), '-map', '[o]', '-frames:v', '1', out]);
    }
    console.log(`✓ contact sheet ${out} (${files.length} frames)`);
  } else console.log(`✓ ${files.length} stills in ${out}`);
  await browser.close(); process.exit(0);
}

// partial range: global frames a..b inclusive, one page, silent clip (scene-boundary review; core/rules/scene-boundaries.md)
if (opt('--range')) {
  const total = Math.round(duration * fps);
  let [a, b] = opt('--range').split('-').map(Number); b = Math.min(b, total - 1);
  if (!(a >= 0 && b >= a)) { console.error(`bad --range ${opt('--range')} (frames 0-${total - 1})`); process.exit(1); }
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  const ff = spawn(FF, ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', FMT === 'jpeg' ? 'mjpeg' : 'png', '-i', '-',
    '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', out],
  { stdio: ['pipe', 'ignore', 'inherit'] });
  for (let i = a; i <= b; i++) { const buf = await grab(page0, i / fps); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end(); const code = await new Promise((r) => ff.on('close', r)); await browser.close();
  if (code !== 0) process.exit(1);
  console.log(`✓ range ${a}-${b} (${b - a + 1} frames, ${(a / fps).toFixed(2)}-${((b + 1) / fps).toFixed(2)} s) -> ${out}`);
  process.exit(0);
}

// full render: split frames across workers, each encodes a segment, then concat (stream copy)
const total = Math.round(duration * fps);
const nW = Math.max(1, Number(opt('--workers') || 2));
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const segDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mseg-'));
const per = Math.ceil(total / nW);
const t0 = Date.now(); const done = new Array(nW).fill(0);
const tick = () => process.stdout.write(`\r  frames ${done.reduce((a, b) => a + b, 0)}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)}s   `);
async function worker(w) {
  const a = w * per, b = Math.min(total, a + per); if (a >= b) return null;
  const page = w === 0 ? page0 : await openPage();
  const seg = path.join(segDir, `seg${w}.mp4`);
  const ff = spawn(FF, ['-y', '-v', 'error', '-nostats', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', FMT === 'jpeg' ? 'mjpeg' : 'png', '-i', '-',
    '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(fps), seg],
  { stdio: ['pipe', 'ignore', 'inherit'] });
  for (let i = a; i < b; i++) {
    const buf = await grab(page, i / fps);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    done[w]++; if (i % 30 === 0) tick();
  }
  ff.stdin.end(); const code = await new Promise((r) => ff.on('close', r));
  if (code !== 0) throw new Error(`ffmpeg exited ${code} on segment ${w}`);
  return seg;
}
const segs = (await Promise.all(Array.from({ length: nW }, (_, w) => worker(w)))).filter(Boolean);
await browser.close();
const list = path.join(segDir, 'list.txt'); fs.writeFileSync(list, segs.map((s) => `file '${s.split(path.sep).join('/')}'`).join('\n'));
execFileSync(FF, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out]);
fs.rmSync(segDir, { recursive: true, force: true });
tick();
// verify: renders have silently come out short before
const got = Number(execFileSync(FP, ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out]).toString().trim().split(',')[0]);
if (Math.abs(got - total) > 1) { console.error(`\n✗ ${out}: ${got} frames encoded, expected ${total} (truncated render)`); process.exit(3); }
console.log(`\n✓ ${out} (${(fs.statSync(out).size / 1e6).toFixed(1)}MB, ${duration}s, ${total} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s)`);
