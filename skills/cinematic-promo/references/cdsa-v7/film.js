import { clamp, seg, expoOut, backOut, lerp, hash, noise1 } from '/films/_r2/kit.js';
const P = await (await fetch('plan.json')).json(); const CH = P.chunks, FR = P.frames;
const W = innerWidth, H = innerHeight, cv = document.getElementById('c'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
const U = Math.min(W, H) / 1080, F = 'PBK';
const WHT = '#FFFFFF', AMB = '#FFB547', RED = '#FF3B30', DIM = 'rgba(255,255,255,.55)';
window.DUR = P.dur; window.EV = CH.map(c => ({ t: c.a, type: c.style }));
const ACC = ['에이전트로', '컨텍스트로', '하네스로', '아사리판', '4년의', '시간', '부채를', '원데이', '클래스', '골목길', '조합하는', '찐교육', '네이티브', '직원이', '지름길', '600여', '경험과', '체득으로'];
// ---- frames ----
const cache = new Map();
function loadImg(src) { if (cache.has(src)) return cache.get(src); const im = new Image(); im.src = src; const p = im.decode().then(() => im).catch(() => null); cache.set(src, p); if (cache.size > 60) cache.delete(cache.keys().next().value); return p; }
async function frame(src, sec) { const n = FR[src]; if (!n) return null; let i = Math.max(0, Math.min(n - 1, Math.floor(sec * 30)));
  const [k, name] = src.split('/'); return loadImg(k === 'bl' ? `bl/${name}/${String(i + 1).padStart(4, '0')}.jpg` : `clips/${name}/${String(i + 1).padStart(4, '0')}.jpg`); }
function cover(im, z = 1, ox = 0, oy = 0) { if (!im) return; const s = Math.max(W / im.width, H / im.height) * z; const dw = im.width * s, dh = im.height * s; x.imageSmoothingQuality = 'high'; x.drawImage(im, (W - dw) / 2 + ox, (H - dh) / 2 + oy, dw, dh); }
// ---- grain / vignette / bars ----
const gn = document.createElement('canvas'); gn.width = gn.height = 256; { const g = gn.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }
function post(t) { x.save(); x.globalAlpha = .09; x.globalCompositeOperation = 'overlay'; x.translate(hash(Math.floor(t * 30)) * 256, hash(Math.floor(t * 30) + 3) * 256); x.fillStyle = x.createPattern(gn, 'repeat'); x.fillRect(-256, -256, W + 512, H + 512); x.restore();
  const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
function shade(cy, h, a = .55) { const g = x.createLinearGradient(0, cy - h, 0, cy + h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, cy - h, W, h * 2); }
// ---- text (flat, crisp, drawn last) ----
const texts = [];
const isAcc = w => ACC.includes(w);
// words: [{w,a}] ; each word revealed exactly at its spoken time
function layout(words, size, maxW) { x.font = `900 ${size}px ${F}`; const L = []; let cur = [], cw = 0; const sp = x.measureText(' ').width;
  for (const w of words) { const ww = x.measureText(w.w).width; if (cur.length && cw + sp + ww > maxW) { L.push(cur); cur = []; cw = 0; } cur.push({ ...w, ww }); cw += (cw ? sp : 0) + ww; } if (cur.length) L.push(cur); return L; }
function fitL(words, size, maxW, maxLines) { for (let s = size; s > 40 * U; s -= 4 * U) { const L = layout(words, s, maxW); if (L.length <= maxLines) return [s, L]; } return [40 * U, layout(words, 40 * U, maxW)]; }
function say(words, t, cy, size, o = {}) { const [sz, L] = fitL(words, size * U, W * (o.mw || .84), o.lines || 3); const lh = sz * 1.22; const y0 = cy - (L.length - 1) * lh / 2; const sp = (x.font = `900 ${sz}px ${F}`, x.measureText(' ').width);
  if (o.shade !== false) shade(cy, (L.length * lh) / 2 + sz * 1.2, o.shadeA ?? .6);
  x.save(); x.textBaseline = 'middle'; x.font = `900 ${sz}px ${F}`; const boxes = [];
  L.forEach((line, li) => { const lw = line.reduce((s, w) => s + w.ww, 0) + sp * (line.length - 1); let xx = W / 2 - lw / 2; const yy = y0 + li * lh;
    for (const w of line) { const lt = t - w.a + .03; if (lt >= 0) { const u = expoOut(clamp(lt / .2)); const big = o.slam ? lerp(1.35, 1, expoOut(clamp(lt / .16))) : 1;
        x.save(); x.globalAlpha = clamp(lt / .06); x.translate(xx + w.ww / 2, yy + (1 - u) * sz * .25); x.scale(big, big); x.textAlign = 'center';
        x.fillStyle = o.col || (isAcc(w.w) && !o.noacc ? AMB : WHT); x.fillText(w.w, 0, 0); x.restore(); texts.push({ text: w.w }); }
      boxes.push({ w: w.w, x0: xx, x1: xx + w.ww, y: yy, a: w.a }); xx += w.ww + sp; } });
  x.restore(); return { sz, lh, boxes, y0, n: L.length }; }
function strike(boxes, t, t0, sz) { const u = expoOut(clamp((t - t0) / .25)); if (u <= 0) return; const x0 = Math.min(...boxes.map(b => b.x0)), x1 = Math.max(...boxes.map(b => b.x1));
  const ys = [...new Set(boxes.map(b => b.y))]; x.save(); x.fillStyle = RED; ys.forEach((y, i) => { const bs = boxes.filter(b => b.y === y); const a = Math.min(...bs.map(b => b.x0)) - 10 * U, b = Math.max(...bs.map(b => b.x1)) + 10 * U; const uu = clamp(u * ys.length - i); x.fillRect(a, y - sz * .06, (b - a) * uu, sz * .12); }); x.restore(); }
// ---- background per chunk ----
const grade = src => src === 'bl/field' ? 'brightness(.5) contrast(1.1)' : src.startsWith('clip') ? 'saturate(.45) contrast(1.35) brightness(.72) sepia(.18)' : 'contrast(1.06) brightness(1.02)';
const RS = ['clip/city', 'bl/field', 'bl/monolith', 'bl/tunnel', 'clip/hook', 'bl/tower', 'bl/logo'];
async function bg(c, t) { const lt = t - c.a, len = c.b - c.a; if (c.src === 'black') return;
  if (c.style === 'roll') { let j = 0; for (let i = 0; i < c.names.length; i++) if (t >= c.names[i].a - .03) j = i; const src = RS[j % RS.length]; const nl = t - c.names[j].a; const im = await frame(src, 1.0 + j * .37 + nl);
    x.save(); x.filter = (grade(src)) + ' brightness(.55)'; cover(im, 1.15 + nl * .2 - (1 - expoOut(clamp(nl / .15))) * -.12, 0, 0); x.restore(); return; }
  // sub-cuts every ~1.1s inside long chunks (alternate framing)
  const nsub = Math.max(1, Math.round(len / 1.1)), si = Math.min(nsub - 1, Math.floor(lt / (len / nsub))), slt = lt - si * len / nsub;
  const st = (c.off || 0) + lt * c.sp + (c.src.startsWith('clip') && si ? si * .35 : 0);
  const im = await frame(c.src, st); const z = (si % 2 ? 1.28 : 1.06) + slt * .035 + (1 - expoOut(clamp(slt / .3))) * .08;
  const ox = si % 2 ? (hash(c.k * 7 + si) - .5) * W * .12 : 0;
  x.save(); x.filter = grade(c.src); cover(im, z, ox, 0); x.restore(); }
// ---- chunk text renderers ----
function text(c, t) { const lt = t - c.a, ws = c.words, st = c.style;
  if (st === 'big') return say(ws, t, H * .5, 150, { slam: true });
  if (st === 'huge') return say(ws, t, H * .5, 220, { slam: true, lines: 2 });
  if (st === 'mid') return say(ws, t, H * .62, 96);
  if (st === 'pair') { const r1 = say([ws[0]], t, H * .43, 84, { col: DIM, shade: false }); if (t >= ws[1].a - .03) strike(r1.boxes, t, ws[1].a - .03, r1.sz); return say([ws[1]], t, H * .53, 168, { slam: true }); }
  if (st === 'strike') { const r = say(ws, t, H * .55, 108); const t0 = ws.at(-1).a + .35; strike(r.boxes, t, t0, r.sz); return r; }
  if (st === 'strike2') { const r = say(ws.slice(0, 3), t, H * .46, 120, { shade: false }); say([ws[3]], t, H * .58, 120, { shade: false, col: RED }); strike(r.boxes, t, ws[3].a, r.sz); return r; }
  if (st === 'bul') { const r = say([ws[0]], t, H * .44, 250, { slam: true, shade: false }); const w = ws[1]; const lt2 = t - w.a + .03;
    if (lt2 >= 0) { const u = expoOut(clamp(lt2 / .14)); x.save(); x.font = `900 ${170 * U}px ${F}`; const tw = x.measureText(w.w).width; const bw = tw + 70 * U, bh = 220 * U, cy = H * .6;
      x.translate(W / 2, cy); x.scale(lerp(1.5, 1, u), lerp(1.5, 1, u)); x.globalAlpha = clamp(lt2 / .05); x.fillStyle = RED; x.fillRect(-bw / 2, -bh / 2, bw, bh); x.fillStyle = WHT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(w.w, 0, 4 * U); x.restore(); texts.push({ text: w.w }); }
    return r; }
  if (st === 'roll') { const N = c.names; let j = -1; for (let i = 0; i < N.length; i++) if (t >= N[i].a - .03) j = i; if (j < 0) return; const nm = N[j]; const lt2 = t - nm.a + .03;
    x.save(); let sz = 215 * U; x.font = `900 ${sz}px ${F}`; const mw = W * .88; const tw = x.measureText(nm.w).width; if (tw > mw) { sz *= mw / tw; x.font = `900 ${sz}px ${F}`; }
    const u = expoOut(clamp(lt2 / .12)); x.translate(W / 2, H * .5); const s2 = lerp(1.45, 1, u); x.scale(s2, s2); x.globalAlpha = clamp(lt2 / .04);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = (nm.w === '삼성전자' || nm.w === '행정안전부') ? AMB : WHT; x.fillText(nm.w, 0, 0); x.restore(); texts.push({ text: nm.w });
    x.save(); x.fillStyle = AMB; x.fillRect(W / 2 - 60 * U, H * .5 + 150 * U, 120 * U * expoOut(clamp(lt2 / .15)), 6 * U); x.font = `900 ${44 * U}px ${F}`; x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText(String(j + 1).padStart(2, '0') + ' / ' + String(N.length).padStart(2, '0'), W / 2, H * .5 + 230 * U); x.restore(); return; }
  if (st === 'num') { const w6 = ws[0]; const lt2 = t - w6.a + .03; if (lt2 >= 0) { const n = Math.round(600 * expoOut(clamp(lt2 / .55))); shade(H * .45, 260 * U, .6); x.save(); x.font = `900 ${250 * U}px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = AMB; x.fillText(n + '여', W / 2, H * .45); x.restore(); texts.push({ text: '600여' }); }
    return say(ws.slice(1), t, H * .6, 100); }
  if (st === 'logo' || st === 'tag') { const L0 = CH.find(k => k.style === 'logo'); const lt0 = t - L0.words[0].a + .03; const u = expoOut(clamp(lt0 / .5)); const sz = 280 * U;
    x.save(); x.font = `900 ${sz}px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.globalAlpha = clamp(lt0 / .1); const cy = H * .36; x.translate(W / 2, cy); const s = lerp(1.12, 1, u); x.scale(s, s); x.fillStyle = WHT; x.fillText('CDSA', 0, 0); x.restore();
    x.save(); x.fillStyle = AMB; const lw = 420 * U * expoOut(clamp((lt0 - .3) / .6)); x.fillRect(W / 2 - lw / 2, H * .36 + 170 * U, lw, 8 * U); x.restore(); texts.push({ text: 'CDSA' });
    const tag = CH.find(k => k.style === 'tag'); return say([L0.words[0], ...tag.words], t, H * .6, 92, { shade: false, lines: 2 }); } }
window.TEXTS = () => texts.slice();
window.render = async t => { texts.length = 0; let i = CH.findIndex(c => t >= c.a && t < c.b); if (i < 0) i = CH.length - 1; const c = CH[i], lt = t - c.a;
  x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  // hit shake on slam styles
  let hit = ['big', 'huge', 'bul', 'pair', 'logo'].includes(c.style); let rlt = lt; if (c.style === 'roll') { let j = 0; for (let k = 0; k < c.names.length; k++) if (t >= c.names[k].a - .03) j = k; rlt = t - c.names[j].a + .03; hit = true; } const sk = hit ? Math.max(0, 1 - rlt / .25) * 16 * U : 0;
  x.save(); x.translate((noise1(t * 40) - .5) * 2 * sk, (noise1(t * 40 + 5) - .5) * 2 * sk); await bg(c, t); x.restore();
  if (c.style === 'bul') { x.fillStyle = '#0a0a0c'; x.fillRect(0, 0, W, H); const u = expoOut(clamp(lt / .3)); x.fillStyle = RED; x.fillRect(0, H * .3, W * u, 3 * U); x.fillRect(W * (1 - u), H * .74, W * u, 3 * U); }
  if (c.style === 'strike2') { x.fillStyle = '#060607'; x.fillRect(0, 0, W, H); }
  post(t);
  if ((lt < .05 && i > 0) || (c.style === 'roll' && rlt < .04)) { x.fillStyle = hit ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.6)'; x.fillRect(0, 0, W, H); }
  // intro fade & outro fade
  if (t < .25) { x.fillStyle = `rgba(0,0,0,${1 - t / .25})`; x.fillRect(0, 0, W, H); }
  x.save(); text(c, t); x.restore();
  const fo = seg(t, P.dur - 1.0, P.dur - .1); if (fo > 0) { x.fillStyle = `rgba(0,0,0,${fo})`; x.fillRect(0, 0, W, H); } };
await document.fonts.load(`900 100px PBK`); window.READY = true;
