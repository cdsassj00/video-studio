// video-studio core: piece renderer + probe (piece contract, core/rules/render-contract.md).
// Freezes a pure-function-of-t HTML piece at t = i/fps, one PNG per frame (resumable), optional subframe motion blur
// averaged in linear light, then H.264 High yuv420p CRF 18 BT.709 +faststart. Reached through render.mjs:
//
//   node core/web/render.mjs --piece <dir> --fmt sq|vt|ls [--fps 60] [--scale 1] [--blur 1] [--shutter 0.5]
//                    [--workers 4] [--frames a-b] [--step 1] [--list f1,f2,..] [--stills-only] [--no-encode] [--tag final]
//                    [--range a-b]   partial clip of global frames a..b (inclusive) -> out/<fmt>_<tag>/<name>_<fmt>_range_a-b.mp4,
//                                    with the matching slice of out/audio/<name>.wav when it exists (scene-boundary review)
//   node core/web/render.mjs --probe <dir> [--fmt sq]   window.probe(t) per frame + window.audit() -> out/probe_<fmt>.json
// (normally via `python -m studio piece render|preview|probe ...`)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { launch, routeCdn, args } from './browser.mjs';

export const FORMATS = { sq: [1080, 1080], vt: [1080, 1920], ls: [1920, 1080] };

async function openPage(browser, html, fmt, w, h, extra = '') {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await routeCdn(page);
  await page.goto(pathToFileURL(html).href + `?t=0&fmt=${fmt}&w=${w}&h=${h}${extra}`);
  try {
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000, polling: 100 });
  } catch (e) {
    throw new Error(`page never set __ready. errors: ${errors.join(' | ')}`);
  }
  if (errors.length) console.warn('[page errors]', errors.join(' | '));
  return page;
}

export async function probe(argv) {
  const a = args(argv);
  const dir = path.resolve(a._[0]); const fmt = a.fmt || 'sq';
  const w = 270, h = fmt === 'vt' ? 480 : fmt === 'ls' ? 152 : 270;
  const b = await launch('piece');
  const p = await openPage(b, path.join(dir, 'index.html'), fmt, w, h);
  const out = await p.evaluate(() => {
    const m = window.META, N = Math.round(m.duration * m.fps), frames = [];
    if (window.probe) for (let f = 0; f < N; f++) frames.push(window.probe(f / m.fps));
    return { meta: m, frames, audit: window.audit ? window.audit() : [] };
  });
  await b.close();
  fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'out', `probe_${fmt}.json`), JSON.stringify(out));
  let fails = 0;
  for (const x of out.audit) {
    const ok = Math.abs(x.actual - x.planned) <= (x.tol ?? 0);
    if (!ok) fails++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${x.name.padEnd(34)} planned ${String(x.planned).padStart(6)}  actual ${String(x.actual).padStart(6)}  tol ${x.tol ?? 0}`);
  }
  console.log(`audit: ${out.audit.length - fails}/${out.audit.length} pass`);
  return fails;
}

export async function render(argv) {
  const a = args(argv);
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

  const b0 = await launch('piece');
  const p0 = await openPage(b0, html, fmt, W, H);
  const meta = await p0.evaluate(() => window.META);
  const fps = parseInt(a.fps || meta.fps || 60, 10);
  const N = Math.round(meta.duration * fps);
  fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify({ ...meta, fps, N, W, H, fmt, blur: S, shutter, scale }, null, 2));
  await p0.close(); await b0.close();

  let frames = [];
  if (a.range) { const [r0, r1] = String(a.range).split('-').map(Number); for (let f = r0; f <= Math.min(r1, N - 1); f++) frames.push(f); }
  else if (a.list) frames = String(a.list).split(',').map((x) => parseInt(x, 10)).filter((x) => x >= 0 && x < N);   // checkpoint frames
  else if (a['stills-only']) frames = Object.values(meta.stills || {}).map((f) => Math.round(f * fps / (meta.fps || fps)));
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
    const br = await launch('piece');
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

  if (a.range) {
    const [r0] = String(a.range).split('-').map(Number); const r1 = frames[frames.length - 1];
    const clip = path.join(outDir, `${name}_${fmt}_range_${r0}-${r1}.mp4`);
    const wav = path.join(pieceDir, 'out', 'audio', `${name}.wav`);
    const au = fs.existsSync(wav) ? ['-ss', (r0 / fps).toFixed(4), '-t', ((r1 - r0 + 1) / fps).toFixed(4), '-i', wav, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k'] : [];
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-start_number', String(r0), '-i', path.join(frameDir, 'f_%05d.png'), ...au,
      '-frames:v', String(r1 - r0 + 1), '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-crf', '18', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-movflags', '+faststart', clip]);
    if (r.status !== 0) throw new Error(r.stderr.toString());
    console.log(`wrote ${clip} (frames ${r0}-${r1}${au.length ? ', with audio' : ''})`);
    return;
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

