#!/usr/bin/env node
// motion-lab renderer: freezes a pure-function-of-t HTML piece at t = i/fps, one PNG per frame,
// optional subframe motion blur averaged in linear light, then H.264 High yuv420p CRF 18 +faststart.
//
//   node render.mjs pieces/<name> --fmt sq|vt [--fps 60] [--scale 1] [--blur 1] [--shutter 0.5]
//                   [--workers 4] [--frames a-b] [--step 1] [--stills-only] [--no-encode] [--tag final]
//
// Contract the page must honour (see templates/render-contract.md):
//   window.renderAt(t)  draws the frame for time t (seconds), synchronously, no side effects
//   window.__ready      true once fonts + bakes are done
//   window.META         { fps, duration, loop, stills:{name:frame}, cues:[{f,kind,gain?}], bpm? }
//   ?t=<sec> freezes on that time; the page must never start requestAnimationFrame when ?t is present
//   ?fmt=sq|vt&w=&h=    composition + pixel size (design units are 1080-wide)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const VENDOR = path.join(ROOT, 'vendor');
const FORMATS = { sq: [1080, 1080], vt: [1080, 1920], ls: [1920, 1080], mb: [1080, 1350] };

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const n = argv[i + 1];
      if (n === undefined || n.startsWith('--')) o[k] = true; else { o[k] = n; i++; }
    } else o._.push(a);
  }
  return o;
}

// Serve pinned CDN files from vendor/ (cached on first use) so renders are fast and offline-safe.
async function routeCdn(page) {
  await page.route(/^https:\/\/cdn\.jsdelivr\.net\//, async (route) => {
    const u = new URL(route.request().url());
    const local = path.join(VENDOR, u.host, decodeURIComponent(u.pathname));
    if (!fs.existsSync(local)) {
      const r = await fetch(u.href);
      if (!r.ok) return route.abort();
      fs.mkdirSync(path.dirname(local), { recursive: true });
      fs.writeFileSync(local, Buffer.from(await r.arrayBuffer()));
    }
    const ext = path.extname(local);
    const type = ext === '.js' ? 'text/javascript' : ext === '.json' ? 'application/json' : 'application/octet-stream';
    route.fulfill({ status: 200, contentType: type, body: fs.readFileSync(local), headers: { 'access-control-allow-origin': '*' } });
  });
}

export async function openPage(browser, html, fmt, w, h, extra = '') {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await routeCdn(page);
  const url = pathToFileURL(html).href + `?t=0&fmt=${fmt}&w=${w}&h=${h}${extra}`;
  await page.goto(url);
  try {
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000, polling: 100 });
  } catch (e) {
    throw new Error(`page never set __ready. errors: ${errors.join(' | ')}`);
  }
  if (errors.length) console.warn('[page errors]', errors.join(' | '));
  return page;
}

export async function launch() {
  return chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
      '--enable-gpu-rasterization', '--disable-background-timer-throttling', '--force-color-profile=srgb'],
  });
}

async function main() {
  const a = args(process.argv.slice(2));
  const target = path.resolve(a._[0] || '.');
  const pieceDir = fs.statSync(target).isDirectory() ? target : path.dirname(target);
  const html = fs.statSync(target).isDirectory() ? path.join(target, 'index.html') : target;
  const name = path.basename(pieceDir);
  const fmt = a.fmt || 'sq';
  const scale = parseFloat(a.scale || '1');
  const [W0, H0] = FORMATS[fmt];
  const W = Math.round(W0 * scale / 2) * 2, H = Math.round(H0 * scale / 2) * 2;
  const S = parseInt(a.blur || '1', 10);
  const shutter = parseFloat(a.shutter || '0.5');
  const workers = parseInt(a.workers || '4', 10);
  const tag = a.tag || (scale < 1 ? 'preview' : 'final');
  const outDir = path.join(pieceDir, 'out', `${fmt}_${tag}`);
  const frameDir = path.join(outDir, 'frames');
  fs.mkdirSync(frameDir, { recursive: true });

  const b0 = await launch();
  const p0 = await openPage(b0, html, fmt, W, H);
  const meta = await p0.evaluate(() => window.META);
  const fps = parseInt(a.fps || meta.fps || 60, 10);
  const N = Math.round(meta.duration * fps);
  fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify({ ...meta, fps, N, W, H, fmt, blur: S, shutter, scale }, null, 2));
  await p0.close(); await b0.close();

  let frames = [];
  if (a['stills-only']) frames = Object.values(meta.stills || {}).map((f) => Math.round(f * fps / (meta.fps || fps)));
  else {
    let [f0, f1] = a.frames ? a.frames.split('-').map(Number) : [0, N - 1];
    const step = parseInt(a.step || '1', 10);
    for (let f = f0; f <= f1; f += step) frames.push(f);
  }
  frames = [...new Set(frames)].sort((x, y) => x - y);

  // subframe times: centered on t, spanning `shutter` of a frame (0.5 = 180 degree shutter)
  const subT = (f, k) => (S === 1 ? f / fps : (f + shutter * ((k + 0.5) / S - 0.5)) / fps);
  const wrap = (t) => (meta.loop ? ((t % meta.duration) + meta.duration) % meta.duration : Math.max(0, t));

  const t0 = Date.now();
  const chunks = Array.from({ length: workers }, (_, w) => frames.filter((_, i) => i % workers === w));
  let done = 0;
  await Promise.all(chunks.map(async (list) => {
    if (!list.length) return;
    const br = await launch();
    const page = await openPage(br, html, fmt, W, H);
    for (const f of list) {
      if (fs.existsSync(path.join(frameDir, `f_${String(f).padStart(5, '0')}.png`))) { done++; continue; }   // resume
      for (let k = 0; k < S; k++) {
        await page.evaluate((t) => window.renderAt(t), wrap(subT(f, k)));
        const file = S === 1 ? path.join(frameDir, `f_${String(f).padStart(5, '0')}.png`)
          : path.join(frameDir, `s_${String(f).padStart(5, '0')}_${k}.png`);
        if (S > 1 && fs.existsSync(file) && fs.statSync(file).size > 0) continue;                              // resume
        await page.screenshot({ path: file + '.tmp.png', type: 'png', timeout: 0 });                               // heavy raymarch subframes can exceed 30 s on CPU
        fs.renameSync(file + '.tmp.png', file);
      }
      done++;
      if (done % 20 === 0 || done === frames.length) {
        const el = (Date.now() - t0) / 1000;
        process.stdout.write(`\r[${name}/${fmt}] ${done}/${frames.length} frames  ${(el / done).toFixed(2)} s/frame  eta ${Math.round(el / done * (frames.length - done))} s   `);
      }
    }
    await br.close();
  }));
  console.log(`\nrendered ${frames.length} frames x ${S} subframes in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

  if (S > 1) {
    // average subframes in linear light (sRGB -> linear float -> mean -> sRGB)
    for (const f of frames) {
      const id = String(f).padStart(5, '0');
      if (fs.existsSync(path.join(frameDir, `f_${id}.png`)) && !fs.existsSync(path.join(frameDir, `s_${id}_0.png`))) continue;   // resume
      const ins = Array.from({ length: S }, (_, k) => ['-i', path.join(frameDir, `s_${id}_${k}.png`)]).flat();
      const lin = Array.from({ length: S }, (_, k) => `[${k}:v]zscale=tin=iec61966-2-1:t=linear:min=gbr:m=gbr,format=gbrpf32le[l${k}]`).join(';');
      const mix = Array.from({ length: S }, (_, k) => `[l${k}]`).join('') + `mix=inputs=${S}[m];[m]zscale=tin=linear:t=iec61966-2-1:min=gbr:m=gbr,format=rgb24`;
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...ins, '-filter_complex', `${lin};${mix}`, path.join(frameDir, `f_${id}.png`)]);
      if (r.status !== 0) throw new Error(r.stderr.toString());
      for (let k = 0; k < S; k++) fs.unlinkSync(path.join(frameDir, `s_${id}_${k}.png`));
    }
  }

  const full = frames.length === N && !a['stills-only'] && !a['no-encode'];
  if (full) {
    const mp4 = path.join(outDir, `${name}_${fmt}_silent.mp4`);
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(frameDir, 'f_%05d.png'),
      '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int', '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', mp4]);
    if (r.status !== 0) throw new Error(r.stderr.toString());
    console.log('wrote', mp4);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e); process.exit(1); });
