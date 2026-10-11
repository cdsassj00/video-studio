// scrapbook.js — theme + helpers for the "scrapbook" style. Loaded after motion.js, before scenes.js.
// Paper background, engraving/woodcut-like paper cutouts (hatched with ink lines, white cut border, drop shadow),
// typewriter text, masking tape, paper labels, rubber stamps. Pure functions of time (deterministic).
//
//   draw(g, lt) {
//     SB.cutout(g, 'door', 300, 250, 150, prog(lt, 0, 0.5), { rot: -0.05, tint: SB.C.cream });
//     SB.tape(g, 300, 105, 120, 0.1, prog(lt, 0.4, 0.6));
//     SB.typewriter(g, '1883년, 영국 선덜랜드', 520, 200, prog(lt, 0.6, 2.0), { size: 44 });
//   }
// Coordinates are stage units (1080x608 in both formats). Keep key content in y 80..440.
(function () {
const M = window.MS; if (!M) throw new Error('load motion.js before scrapbook.js');
const { clamp, lerp, prog, E, rnd, measure } = M;
const SB = (window.SB = {});
SB.C = { paper: '#eadcbf', page: '#f3ead6', kraft: '#c9ad82', ink: '#2b2118', red: '#a8322a', blue: '#2e4a7d',
  green: '#3d6b45', cream: '#f6eedc', mustard: '#d9a441', tape: 'rgba(240,229,190,0.78)' };
SB.MONO = "'Mono', 'Pret', monospace";      // Nanum Gothic Coding (typewriter)
SB.SERIF = "'Serif', 'Pret', serif";        // Nanum Myeongjo ExtraBold (headings)

// ---------- paper ----------
const _tex = {};
function paperTex(w, h, { base = SB.C.page, seed = 11, fibers = 900, dark = 0.16 } = {}) {
  const k = `${w}x${h}:${base}:${seed}`; if (_tex[k]) return _tex[k];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {                     // blotches (uneven aging)
    const x = rnd(i, seed) * w, y = rnd(i, seed + 1) * h, r = 60 + rnd(i, seed + 2) * 260;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(120,85,40,${0.03 + rnd(i, seed + 3) * 0.05})`); gr.addColorStop(1, 'rgba(120,85,40,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  g.lineCap = 'round';
  for (let i = 0; i < fibers; i++) {                 // paper fibers
    const x = rnd(i, seed + 4) * w, y = rnd(i, seed + 5) * h, a = rnd(i, seed + 6) * Math.PI, L = 4 + rnd(i, seed + 7) * 14;
    g.strokeStyle = rnd(i, seed + 8) > 0.5 ? 'rgba(90,60,30,0.10)' : 'rgba(255,255,255,0.25)'; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
  const img = g.getImageData(0, 0, w, h); const d = img.data; let s = 4242 + seed;
  for (let i = 0; i < d.length; i += 4) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const v = ((s >>> 24) - 128) * 0.05; d[i] += v; d[i + 1] += v; d[i + 2] += v * 0.8; }
  g.putImageData(img, 0, 0);
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(70,45,15,${dark})`); g.fillStyle = v; g.fillRect(0, 0, w, h);
  return (_tex[k] = c);
}
SB.paperTex = paperTex;
SB.paper = (g, w = 1080, h = 608) => g.drawImage(paperTex(1080, 608), 0, 0, w, h);

// ---------- engraving ----------
// Hatch the inside of `path` (Path2D) with parallel ink lines whose width follows a light direction
// (light from the top-left: lit side thin lines, shadow side thick lines), plus cross-hatching in the darkest part.
function engrave(g, path, bbox, { ink = SB.C.ink, angle = -0.75, gap = 6.5, light = [-0.6, -0.8], min = 0.35, max = 2.9, cross = 0.62, seed = 1 } = {}) {
  const [x0, y0, x1, y1] = bbox; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; const R = Math.hypot(x1 - x0, y1 - y0) / 2;
  const [lx, ly] = light; const ll = Math.hypot(lx, ly) || 1;
  const shade = (x, y) => clamp(0.5 - 0.55 * (((x - cx) * lx + (y - cy) * ly) / (R * ll)) + 0.06 * Math.sin(x * 0.05 + y * 0.07 + seed));
  g.save(); g.clip(path); g.strokeStyle = ink; g.lineCap = 'butt';
  const layer = (ang, thr, gp) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    for (let u = -R; u <= R; u += gp) {
      let prev = null;
      for (let v = -R; v <= R; v += 10) {
        const x = cx + u * c - v * s, y = cy + u * s + v * c; const sh = shade(x, y);
        if (prev) { const w = sh < thr ? 0 : lerp(min, max, (sh - thr) / (1 - thr)); if (w > 0.05) { g.lineWidth = w; g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(x, y); g.stroke(); } }
        prev = [x, y];
      }
    }
  };
  layer(angle, 0.0, gap);
  layer(angle + Math.PI / 2, cross, gap * 1.15);
  g.restore();
}
function pathOf(polys) { const p = new Path2D(); for (const poly of polys) { poly.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); } return p; }
function bboxOf(polys) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of polys) for (const [x, y] of q) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; }
// slightly irregular cut edge (scissors)
function scissor(poly, seed, amp = 2.2) { return M.roughen(poly, seed, amp, 14); }

// Pre-rendered cutouts (offscreen at 2x so they stay sharp when the landscape stage is scaled up).
const _cut = {};
function cutoutCanvas(name, size, o) {
  const key = JSON.stringify([typeof name === 'string' ? name : 'custom:' + (o.key || ''), size, o]);
  if (_cut[key]) return _cut[key];
  const S = 2, pad = o.border + 30; const sh = M.shape(name, 0, 0, size);
  const outline = sh.outline.map((q) => scissor(q, o.seed));
  const bb = bboxOf(outline); const w = (bb[2] - bb[0]) + 2 * pad, h = (bb[3] - bb[1]) + 2 * pad;
  const c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
  const g = c.getContext('2d'); g.scale(S, S); g.translate(pad - bb[0], pad - bb[1]);
  const P = pathOf(outline);
  // white cut border = the paper the shape was cut from
  g.save(); g.lineJoin = 'round'; g.strokeStyle = o.paper; g.lineWidth = o.border * 2; g.stroke(P); g.fillStyle = o.paper; g.fill(P); g.restore();
  // body tint + engraving
  g.fillStyle = o.tint; g.fill(P);
  engrave(g, P, bb, { ink: o.ink, angle: o.hatch, gap: o.gap, seed: o.seed, cross: o.cross });
  g.save(); g.strokeStyle = o.ink; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(P);
  g.lineCap = 'round'; g.lineWidth = 3.4;
  for (const d of sh.details) { g.beginPath(); scissor(d, o.seed + 3, 1.0).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  g.restore();
  return (_cut[key] = { c, ox: bb[0] - pad, oy: bb[1] - pad, w, h, S });
}
// A library shape (MS.shapes: person, door, house, building, bulb, gear, clock, doc, key, chip, chat, star, circle,
// box, arrowR) as an engraved paper cutout. p = appear progress (drops onto the page: scale+rotate settle, shadow).
function cutout(g, name, cx, cy, size, p = 1, { rot = 0, tint = SB.C.cream, paper = '#fbf6ea', ink = SB.C.ink, hatch = -0.75,
  gap = 6.5, cross = 0.62, border = 9, seed = 1, shadow = true, from = 'drop' } = {}) {
  if (p <= 0) return;
  const o = { tint, paper, ink, hatch, gap, cross, border, seed };
  const cc = cutoutCanvas(name, size, o);
  const e = E.outBack(clamp(p), 1.4); const q = clamp(p * 2.2);
  const sc = from === 'drop' ? lerp(1.25, 1, e) : 1; const r = rot + (1 - e) * 0.18;
  const lift = (1 - e) * 22;
  g.save(); g.translate(cx, cy - (from === 'slide' ? 0 : lift)); g.rotate(r); g.scale(sc, sc); g.globalAlpha *= q;
  if (shadow) { g.shadowColor = 'rgba(50,30,10,0.38)'; g.shadowBlur = 10 + lift * 0.6; g.shadowOffsetX = 5 + lift * 0.4; g.shadowOffsetY = 7 + lift * 0.6; }
  g.drawImage(cc.c, cc.ox, cc.oy, cc.w, cc.h);
  g.restore();
}
// ---------- typewriter ----------
// Types `text` up to progress p (0..1). Per-character baseline jitter and ink variation, wraps at maxw,
// caret while typing. Returns the number of characters shown (for sync) .
function typewriter(g, text, x, y, p = 1, { size = 40, color = SB.C.ink, maxw = 900, lh = 1.45, caret = true, align = 'left', t = 0 } = {}) {
  const chars = [...text]; const n = Math.floor(chars.length * clamp(p) + 1e-6);
  const fnt = `400 ${size}px ${SB.MONO}`; g.save(); g.font = fnt; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  // layout lines (wrap on spaces when possible)
  const lines = []; let cur = [];
  const W = (arr) => measure(g, arr.join(''), fnt);
  for (const ch of chars) {
    if (ch === '\n') { lines.push(cur); cur = []; continue; }
    cur.push(ch);
    if (W(cur) > maxw) { const sp = cur.lastIndexOf(' '); if (sp > 0) { lines.push(cur.slice(0, sp)); cur = cur.slice(sp + 1); } else { const last = cur.pop(); lines.push(cur); cur = [last]; } }
  }
  lines.push(cur);
  let k = 0, cx = x, cyy = y;
  lines.forEach((ln, li) => {
    const lw = W(ln); let xx = align === 'center' ? x - lw / 2 : align === 'right' ? x - lw : x; const yy = y + li * size * lh;
    for (const ch of ln) {
      if (k >= n) break;
      const j = rnd(k, 31), a = 0.78 + 0.22 * rnd(k, 37);
      g.globalAlpha = a; g.fillStyle = color; g.fillText(ch, xx, yy + (j - 0.5) * size * 0.05);
      g.globalAlpha = a * 0.25; g.fillText(ch, xx + 0.7, yy + 0.4);              // ink spread
      xx += measure(g, ch, fnt); k++;
    }
    if (k < n) k++;                                                                    // the wrapped space
    if (k <= n) { cx = xx; cyy = yy; }
  });
  if (caret && (p < 1 || Math.floor(t * 2) % 2 === 0) && p > 0) { g.globalAlpha = 0.85; g.fillStyle = color; g.fillRect(cx + 2, cyy - size * 0.82, size * 0.1, size * 0.95); }
  g.restore();
  return n;
}
SB.typeDur = (text, cps = 14) => [...text].length / cps;       // seconds to type at cps characters/second
// ---------- paper bits ----------
function torn(g, x, y, w, h, { color = SB.C.cream, seed = 5, rot = 0, shadow = true } = {}) {
  const pts = [[0, 0], [w, 0], [w, h], [0, h], [0, 0]];
  const P = M.roughen(pts, seed, 5, 10);
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.translate(-w / 2, -h / 2);
  if (shadow) { g.shadowColor = 'rgba(50,30,10,0.3)'; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 5; }
  g.fillStyle = color; g.beginPath(); P.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill();
  g.shadowColor = 'transparent'; g.clip();
  g.globalAlpha = 0.5; g.drawImage(paperTex(256, 128, { base: color, seed, fibers: 120, dark: 0.08 }), 0, 0, w, h);   // texture
  g.restore();
}
// masking tape strip centered at (x, y): width w, rotation rot, appears with p
function tape(g, x, y, w = 130, rot = 0, p = 1, { color = SB.C.tape, h = 34 } = {}) {
  if (p <= 0) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= clamp(p * 2); const ww = w * E.outCubic(clamp(p));
  g.fillStyle = color; g.beginPath(); g.moveTo(-ww / 2, -h / 2);
  for (let i = 0; i <= 6; i++) g.lineTo(-ww / 2 + ww * i / 6, -h / 2 + (i % 2 ? 2 : 0));
  for (let i = 0; i <= 5; i++) g.lineTo(ww / 2 + (i % 2 ? 4 : 0), -h / 2 + h * i / 5);
  for (let i = 6; i >= 0; i--) g.lineTo(-ww / 2 + ww * i / 6, h / 2 - (i % 2 ? 2 : 0));
  for (let i = 5; i >= 0; i--) g.lineTo(-ww / 2 - (i % 2 ? 4 : 0), -h / 2 + h * i / 5);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(160,140,90,0.25)'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-ww / 2, -h / 2 + h * i / 4); g.lineTo(ww / 2, -h / 2 + h * i / 4); g.stroke(); }
  g.restore();
}
// typed label on a torn paper strip, drops in with p, types with q (defaults to p)
function label(g, text, x, y, p = 1, { size = 36, rot = -0.03, color = SB.C.cream, ink = SB.C.ink, q, t = 0, padX = 26 } = {}) {
  if (p <= 0) return;
  g.save(); g.font = `400 ${size}px ${SB.MONO}`; const w = measure(g, text, g.font) + padX * 2; const h = size * 1.7; g.restore();
  const e = E.outBack(clamp(p * 1.6), 1.2);
  g.save(); g.translate(x, y); g.rotate(rot + (1 - e) * 0.12); g.scale(lerp(1.15, 1, e), lerp(1.15, 1, e)); g.globalAlpha *= clamp(p * 3);
  torn(g, -w / 2, -h / 2, w, h, { color, seed: [...text].length + 3 });
  typewriter(g, text, -w / 2 + padX, size * 0.36, q ?? clamp(p * 1.4 - 0.2), { size, color: ink, caret: false, maxw: 9999, t });
  g.restore();
}
// rubber stamp with uneven ink
function stamp(g, text, x, y, lt, { color = SB.C.red, size = 60, rot = -0.14 } = {}) {
  if (lt < 0) return; const p = prog(lt, 0, 0.25); const sc = lerp(2.0, 1, E.outCubic(p));
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.globalAlpha *= clamp(p * 3) * 0.88;
  const fnt = `400 ${size}px ${SB.SERIF}`; const w = measure(g, text, fnt) + size * 0.9, h = size * 1.55;
  g.strokeStyle = color; g.lineWidth = 6; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 8); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.roundRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 5); g.stroke();
  g.fillStyle = color; g.font = fnt; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 4);
  g.globalCompositeOperation = 'destination-out';                       // worn ink
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.5; g.beginPath(); g.arc((rnd(i, 3) - 0.5) * w, (rnd(i, 4) - 0.5) * h, 1 + rnd(i, 5) * 3, 0, 7); g.fill(); }
  g.restore();
}
// big serif headline with a letterpress double-print, rises in with p
function headline(g, text, x, y, p = 1, { size = 84, color = SB.C.ink, align = 'center' } = {}) {
  if (p <= 0) return; const e = E.outCubic(clamp(p));
  g.save(); g.globalAlpha *= e; g.font = `400 ${size}px ${SB.SERIF}`; g.textAlign = align; g.textBaseline = 'middle';
  g.fillStyle = color; g.fillText(text, x, y + (1 - e) * 20);
  g.globalAlpha *= 0.18; g.fillText(text, x + 2, y + (1 - e) * 20 + 1.5); g.restore();
}
// photo / polaroid frame with custom content (drawn by fn(g, w, h) inside, clipped), taped at the top
function photo(g, x, y, w, h, p = 1, fn = null, { rot = 0.03, border = 16, bottom = 46, caption = '', t = 0 } = {}) {
  if (p <= 0) return; const e = E.outBack(clamp(p), 1.3);
  g.save(); g.translate(x, y); g.rotate(rot + (1 - e) * 0.15); g.scale(lerp(1.2, 1, e), lerp(1.2, 1, e)); g.globalAlpha *= clamp(p * 2.5);
  g.shadowColor = 'rgba(50,30,10,0.35)'; g.shadowBlur = 12; g.shadowOffsetX = 5; g.shadowOffsetY = 8;
  g.fillStyle = '#fbf8f0'; g.fillRect(-w / 2 - border, -h / 2 - border, w + border * 2, h + border + bottom); g.shadowColor = 'transparent';
  g.save(); g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip(); g.fillStyle = SB.C.paper; g.fillRect(-w / 2, -h / 2, w, h);
  g.translate(-w / 2, -h / 2); if (fn) fn(g, w, h); g.restore();
  if (caption) typewriter(g, caption, 0, h / 2 + bottom * 0.62, 1, { size: 26, align: 'center', caret: false, t });
  g.restore();
  tape(g, x + Math.sin(rot) * 0, y - h / 2 - border + 4, w * 0.45, -rot * 2 + 0.04, prog(p, 0.5, 1));
}
// crowd of small engraved person cutouts in a grid (people abstracted; no faces)
function crowd(g, x, y, cols, rows, gapX, gapY, size, p = 1, opts = {}) {
  let i = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
    const d = rnd(i, 71) * 0.5; const q = clamp((p - d) / 0.5);
    cutout(g, 'person', x + c * gapX + (r % 2) * gapX * 0.5, y + r * gapY, size, q, { shadow: false, border: 4, gap: 5, seed: 1, ...opts });
  }
}
Object.assign(SB, { engrave, pathOf, cutout, typewriter, torn, tape, label, stamp, headline, photo, crowd });

// ---------- theme for the engine + overlay ----------
M.theme = {
  frameBg(ctx, t, W, H, L) {
    const land = W > H;
    ctx.drawImage(paperTex(land ? 1920 : 1080, land ? 1080 : 1920, { base: land ? SB.C.page : SB.C.kraft, seed: 3, fibers: 2500, dark: 0.22 }), 0, 0, W, H);
  },
  stageBg(g, t, sw, sh) {
    if (M.format === 'landscape') { SB.paper(g, sw, sh); return; }
    g.clearRect(0, 0, sw, sh);                       // shorts: a torn page lying on the kraft board
    torn(g, 18, 10, sw - 36, sh - 20, { color: SB.C.page, seed: 9, shadow: true });
  },
  feather: false, vignette: false, shade: false, grain: 0.05, grainComp: 'multiply',
  overlay: { title: '#2b2118', key: '#a8322a', stroke: '#f6eedc', sub: '#2b2118', subKey: '#a8322a', subStroke: '#f6eedc',
    footer: '#5a4632', notice: '#7a6650', label: '#4a3a28', chapterBg: 'rgba(43,33,24,0.9)', chapterText: '#f6eedc', chapterNum: '#d9a441' },
};
})();
