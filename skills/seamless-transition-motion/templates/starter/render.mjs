// 결정론적 프레임 렌더러. 같은 t는 항상 같은 그림이라 프레임 단위로 다시 찍을 수 있어요.
//   node render.mjs [--scale 1] [--from 0] [--to N-1] [--step 1] [--workers 6] [--blur 3] [--tag final] [--times 1,2.5] [--encode]
// 길이·fps 는 main.js 의 window.META 에서 읽어요(여기 고치지 않아도 돼요).
// 크롬 경로: 환경변수 CHROME_PATH → 흔한 위치 자동 탐색 → 없으면 playwright 가 받은 chromium.
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const A = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((s) => { const [k, ...v] = s.trim().split(/\s+/); return [k, v.join(' ') || true]; }));
const scale = +(A.scale || 1), W = Math.round(1920 * scale / 2) * 2, H = Math.round(1080 * scale / 2) * 2;
const tag = A.tag || 'final', workers = +(A.workers || 4), blur = +(A.blur || 1);
const chromePath = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
const outDir = path.join(ROOT, 'renders', tag), frameDir = path.join(outDir, 'frames'); fs.mkdirSync(frameDir, { recursive: true });
const lock = path.join(outDir, '.lock');
if (fs.existsSync(lock)) { console.error('같은 태그로 다른 렌더가 돌고 있어요:', outDir, '(죽은 잠금이면 .lock 을 지우세요)'); process.exit(2); }
fs.writeFileSync(lock, String(process.pid)); const unlock = () => { try { fs.unlinkSync(lock); } catch {} };
process.on('exit', unlock); process.on('SIGINT', () => process.exit(130));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${srv.address().port}/index.html?t=0&w=${W}&h=${H}`;
const launch = () => chromium.launch({ executablePath: chromePath, args: ['--force-color-profile=srgb', '--disable-background-timer-throttling', '--font-render-hinting=none'] });
async function open() { // 한 창에서 META 읽고 준비 대기
  const br = await launch(); const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await pg.goto(url); await pg.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }).catch(() => { throw new Error('준비 안 됨(main.js 문법/이미지 오류?): ' + errs.join(' | ')); });
  return { br, pg, errs };
}
const first = await open(); const META = await first.pg.evaluate(() => window.META); await first.br.close();
const FPS = META.fps, N = Math.round(META.duration * FPS);
let jobs;
if (A.times) jobs = A.times.split(',').map((s) => ({ t: +s, file: path.join(outDir, `t_${(+s).toFixed(2)}.png`) }));
else { const f0 = +(A.from || 0), f1 = +(A.to ?? N - 1), st = +(A.step || 1); jobs = []; for (let f = f0; f <= f1; f += st) jobs.push({ t: f / FPS, file: path.join(frameDir, `f_${String(f).padStart(5, '0')}.png`) }); }
jobs = jobs.filter((j) => !fs.existsSync(j.file));
const t0 = Date.now(); let done = 0;
await Promise.all(Array.from({ length: workers }, async (_, w) => {
  const list = jobs.filter((_, i) => i % workers === w); if (!list.length) return;
  const { br, pg, errs } = await open();
  for (const j of list) {
    const e = await pg.evaluate(([t, n]) => { try { window.renderBlur(t, n); return null; } catch (e) { return String(e.stack || e); } }, [j.t, blur]);
    if (e) { console.error(`t=${j.t}: ${e}`); process.exitCode = 1; }
    await pg.screenshot({ path: j.file + '.tmp.png' }); fs.renameSync(j.file + '.tmp.png', j.file);
    if (++done % 30 === 0) process.stdout.write(`\r${done}/${jobs.length}  ${((Date.now() - t0) / done / 1000).toFixed(2)} s/frame  `);
  }
  if (errs.length) console.error('[page errors]', [...new Set(errs)].join(' | '));
  await br.close();
}));
srv.close();
console.log(`\nrendered ${jobs.length} in ${((Date.now() - t0) / 1000).toFixed(1)} s -> ${outDir}`);
if (A.encode) {
  const mp4 = path.join(ROOT, 'final', `out_${W}x${H}.mp4`); fs.mkdirSync(path.dirname(mp4), { recursive: true });
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(frameDir, 'f_%05d.png'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-crf', '16', '-preset', 'slow', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', mp4]);
  if (r.status) { console.error(r.stderr.toString()); process.exit(1); } console.log('wrote', mp4);
}
