// whiteboard.js — theme + helpers for the "whiteboard" style. Loaded after motion.js, before scenes.js.
// White paper, drawings appear stroke by stroke as if drawn with a marker, handwriting reveals left to right,
// an optional hand + marker follows the pen tip. Everything is a pure function of time (deterministic).
//
// Scene pattern (cumulative board): one scene can build up a whole drawing with WB.seq:
//   draw(g, lt) {
//     const tip = WB.seq(g, lt, [
//       [0.0, 1.2, (p) => WB.shape(g, 'bulb', 300, 230, 110, p)],
//       [1.0, 0.9, (p) => WB.write(g, '아이디어', 420, 250, p, { size: 84 })],
//       [2.2, 0.6, (p) => WB.underline(g, 420, 700, 290, p, { color: WB.C.red })],
//     ]);
//     WB.hand(g, tip);                 // optional hand + marker at the active pen tip
//   }
// Coordinates are stage units (1080x608, same in shorts and landscape). Keep key drawings in y 80..440.
(function () {
const M = window.MS; if (!M) throw new Error('load motion.js before whiteboard.js');
const { clamp, lerp, prog, E, rnd, measure } = M;
const WB = (window.WB = {});
WB.C = { ink: '#1d2433', blue: '#1f5fd6', red: '#e23b2e', green: '#1f9d55', orange: '#f08a24', purple: '#7a4fd6',
  yel: '#ffd34d', gray: '#8a94a6', paper: '#fbfbf8' };
WB.PEN = "'Pen', 'Pret', sans-serif";      // Nanum Pen Script (handwriting)
WB.KR = "'Pret', sans-serif";
WB.penScale = 1.3;                         // Nanum Pen Script runs small: size 72 ≈ a 72px Pretendard line

// ---------- paper ----------
const _tex = {};
function paperTex(w, h, seed = 5) {
  const k = `${w}x${h}:${seed}`; if (_tex[k]) return _tex[k];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = WB.C.paper; g.fillRect(0, 0, w, h);
  // faint ghost smudges (old erased marker)
  for (let i = 0; i < 9; i++) {
    const x = rnd(i, seed) * w, y = rnd(i, seed + 1) * h, r = 80 + rnd(i, seed + 2) * 220;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(120,130,150,0.05)'); gr.addColorStop(1, 'rgba(120,130,150,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  g.lineCap = 'round';
  for (let i = 0; i < 14; i++) {               // ghost strokes
    const x = rnd(i, seed + 3) * w, y = rnd(i, seed + 4) * h, L = 60 + rnd(i, seed + 5) * 200, a = rnd(i, seed + 6) * Math.PI;
    g.strokeStyle = 'rgba(110,120,140,0.035)'; g.lineWidth = 10 + rnd(i, 9) * 14;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + 30, y + Math.sin(a) * L * 0.5 - 20, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
  // fine paper speckle
  const img = g.getImageData(0, 0, w, h); const d = img.data; let s = 99991 + seed;
  for (let i = 0; i < d.length; i += 4) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const v = ((s >>> 24) - 128) * 0.035; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
  g.putImageData(img, 0, 0);
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,70,90,0.08)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  return (_tex[k] = c);
}
WB.paper = (g, w = 1080, h = 608) => g.drawImage(paperTex(1080, 608, 7), 0, 0, w, h);

// ---------- marker strokes ----------
const _rough = {};
function rough(pts, seed, jitter) {
  const k = seed + ':' + jitter + ':' + pts.length + ':' + pts[0] + ':' + pts[pts.length - 1];
  if (_rough[k]) return _rough[k];
  return (_rough[k] = jitter > 0 ? M.roughen(pts, seed, jitter, 18) : pts);
}
// partial polyline: returns [drawn points, tip]
function partial(P, p) {
  const L = M.polyLen(P); let left = L * clamp(p); const out = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1], [bx, by] = P[i]; const d = Math.hypot(bx - ax, by - ay);
    if (d <= left) { out.push(P[i]); left -= d; } else { if (d > 0) out.push([ax + (bx - ax) * left / d, ay + (by - ay) * left / d]); break; }
  }
  return [out, out[out.length - 1]];
}
// One marker stroke drawn to progress p (0..1). Returns the pen tip [x, y] (or null when p <= 0).
function stroke(g, pts, p = 1, { color = WB.C.ink, width = 7, alpha = 0.95, seed = 1, jitter = 1.6 } = {}) {
  if (p <= 0 || !pts || pts.length < 2) return null;
  const P = rough(pts, seed, jitter); const [D, tip] = partial(P, p);
  if (D.length < 2) return tip;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = color;
  const path = () => { g.beginPath(); g.moveTo(D[0][0], D[0][1]); for (let i = 1; i < D.length; i++) g.lineTo(D[i][0], D[i][1]); };
  g.globalAlpha = alpha; g.lineWidth = width; path(); g.stroke();
  g.globalAlpha = alpha * 0.25; g.lineWidth = width * 0.55; g.translate(0.8, -0.6); path(); g.stroke();   // felt-tip texture
  g.restore();
  return tip;
}
// Several strokes in order, sharing progress p by length. strokes: [pts] or [{pts, color, width}].
// Every drawing helper returns the pen tip (null before it starts) so WB.seq can place the hand.
function draw(g, strokes, p = 1, opts = {}) {
  const S = strokes.map((s, i) => (Array.isArray(s) ? { pts: s } : s)).filter((s) => s.pts && s.pts.length > 1);
  const lens = S.map((s) => M.polyLen(s.pts) + 40);           // +40 = pen lift between strokes
  const tot = lens.reduce((a, b) => a + b, 0) || 1; let acc = 0, tip = null;
  S.forEach((s, i) => {
    const a = acc / tot, b = (acc + lens[i] - 40) / tot; acc += lens[i];
    const q = clamp((p - a) / Math.max(1e-6, b - a));
    const t2 = stroke(g, s.pts, q, { ...opts, ...s, seed: (opts.seed || 1) + i * 13 });
    if (q > 0) tip = t2;
  });
  return p > 0 ? tip : null;
}
// A library shape (MS.shapes: circle, box, person, door, house, building, bulb, gear, clock, doc, key, chip, chat,
// star, arrowR) drawn as marker strokes: outline first, then details.
function shape(g, name, cx, cy, size, p = 1, opts = {}) {
  const s = M.shape(name, cx, cy, size, opts.rot || 0);
  const strokes = [...s.outline.map((pts) => ({ pts })), ...s.details.map((pts) => ({ pts, width: (opts.width || 7) * 0.75 }))];
  return draw(g, strokes, p, opts);
}
// Handwriting: the text appears left to right behind a soft-edged reveal. Returns the pen tip.
function write(g, text, x, y, p = 1, { size = 72, color = WB.C.ink, align = 'left', font, alpha = 1 } = {}) {
  if (p <= 0) return null;
  const fnt = font || `400 ${Math.round(size * WB.penScale)}px ${WB.PEN}`; const w = measure(g, text, fnt);
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const rw = w * clamp(p);
  g.save(); g.beginPath(); g.rect(x0 - 10, y - size, rw + 10, size * 2); g.clip();
  g.globalAlpha *= alpha; g.font = fnt; g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(text, x0, y); g.restore();
  return [x0 + rw, y + size * 0.25];
}
// Lines of handwriting, one after another (p shared by length). lines: [string] or [{s, color, size}]
function writeLines(g, lines, x, y, p = 1, { size = 64, lh = 1.25, color = WB.C.ink, align = 'left' } = {}) {
  const L = lines.map((l) => (typeof l === 'string' ? { s: l } : l));
  const tot = L.reduce((a, l) => a + [...l.s].length + 3, 0); let acc = 0, tip = null;
  L.forEach((l, i) => {
    const n = [...l.s].length + 3; const q = clamp((p * tot - acc) / (n - 3)); acc += n;
    const t2 = write(g, l.s, x, y + i * size * lh, q, { size: l.size || size, color: l.color || color, align });
    if (q > 0) tip = t2;
  });
  return tip;
}
// ---------- marks ----------
function underline(g, x1, x2, y, p = 1, o = {}) { return stroke(g, [[x1, y], [lerp(x1, x2, 0.5), y + 4], [x2, y - 2]], p, { width: 8, ...o }); }
function circleAround(g, cx, cy, rx, ry, p = 1, o = {}) {
  const pts = []; for (let i = 0; i <= 44; i++) { const a = -2.2 + i / 40 * Math.PI * 2; const r = 1 + (i / 44) * 0.08; pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
  return stroke(g, pts, p, { color: WB.C.red, width: 7, jitter: 2.5, ...o });
}
function box(g, x, y, w, h, p = 1, o = {}) { return stroke(g, [[x, y], [x + w, y + 2], [x + w - 2, y + h], [x + 2, y + h - 1], [x, y - 3]], p, { width: 6, ...o }); }
// arrow with optional bend (curve = px sideways); head drawn after the body
function arrow(g, x1, y1, x2, y2, p = 1, { curve = 0, head = 26, ...o } = {}) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  const cx = mx - dy / L * curve, cy = my + dx / L * curve; const pts = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([(1 - u) ** 2 * x1 + 2 * (1 - u) * u * cx + u * u * x2, (1 - u) ** 2 * y1 + 2 * (1 - u) * u * cy + u * u * y2]); }
  const a = Math.atan2(y2 - pts[22][1], x2 - pts[22][0]);
  const h1 = [[x2 - head * Math.cos(a - 0.5), y2 - head * Math.sin(a - 0.5)], [x2, y2], [x2 - head * Math.cos(a + 0.5), y2 - head * Math.sin(a + 0.5)]];
  return draw(g, [{ pts }, { pts: h1 }], p, { width: 7, ...o });
}
function check(g, x, y, s = 40, p = 1, o = {}) { return stroke(g, [[x - s * 0.6, y], [x - s * 0.15, y + s * 0.5], [x + s * 0.7, y - s * 0.6]], p, { color: WB.C.green, width: 9, ...o }); }
function cross(g, x, y, s = 36, p = 1, o = {}) { return draw(g, [[[x - s, y - s], [x + s, y + s]], [[x + s, y - s], [x - s, y + s]]], p, { color: WB.C.red, width: 9, ...o }); }
// translucent highlighter sweep behind text
function highlight(g, x, y, w, h, p = 1, { color = 'rgba(255,211,77,0.55)' } = {}) {
  if (p <= 0) return; g.save(); g.fillStyle = color; g.beginPath();
  const ww = w * E.outCubic(clamp(p)); g.moveTo(x, y + 3); g.lineTo(x + ww, y); g.lineTo(x + ww + 4, y + h); g.lineTo(x - 2, y + h - 2); g.closePath(); g.fill(); g.restore();
}
// scribble fill inside a polygon (zigzag marker hatching), p = progress
function fill(g, poly, p = 1, { color = 'rgba(31,95,214,0.35)', gap = 14, width = 9, angle = -0.6 } = {}) {
  if (p <= 0) return; const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  g.save(); g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
  const D = Math.hypot(x1 - x0, y1 - y0); const c = Math.cos(angle), s = Math.sin(angle); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const pts = []; let k = 0; for (let u = -D / 2; u <= D / 2; u += gap, k++) { const v = (k % 2 ? 1 : -1) * D / 2; pts.push([cx + u * c - v * s, cy + u * s + v * c]); }
  const [Dp] = partial(pts, p); g.beginPath(); Dp.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore();
}
// ---------- hand + marker cursor ----------
// tip = [x, y] pen tip (from draw/write/seq) or null (hidden). Pen points down-left; hand sits above-right.
function hand(g, tip, { color = WB.C.ink, alpha = 1, scale = 1 } = {}) {
  if (!tip) return;
  const [x, y] = tip; g.save(); g.translate(x, y); g.scale(scale, scale); g.rotate(-0.6); g.globalAlpha *= alpha;
  g.shadowColor = 'rgba(0,0,0,0.18)'; g.shadowBlur = 14; g.shadowOffsetX = 8; g.shadowOffsetY = 10;
  // marker: tip, cap ring, barrel
  g.fillStyle = color; g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.lineTo(9, -18); g.lineTo(-9, -18); g.closePath(); g.fill();
  g.fillStyle = '#2a2f3a'; g.beginPath(); g.roundRect(-14, -150, 28, 134, 8); g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = color; g.fillRect(-14, -46, 28, 12);
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(-9, -146, 5, 120);
  // hand (stylized): palm behind, fingers wrapped over the barrel
  g.fillStyle = '#f1c7a1'; g.strokeStyle = '#c99772'; g.lineWidth = 2.5;
  g.beginPath(); g.ellipse(38, -118, 46, 62, 0.25, 0, Math.PI * 2); g.fill(); g.stroke();
  for (const [fx, fy, rw, rh] of [[6, -92, 22, 13], [8, -70, 21, 12], [12, -112, 21, 12]]) { g.beginPath(); g.ellipse(fx, fy, rw, rh, -0.15, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(-12, -84, 13, 26, 0.5, 0, Math.PI * 2); g.fill(); g.stroke();      // thumb
  g.restore();
}
// ---------- sequencing ----------
// items: [[start, dur, (p) => tip], ...] in scene-local seconds. Draws each with its progress; returns the tip of
// the stroke being drawn now (kept 0.25 s after it ends so the hand does not flicker between items).
function seq(g, lt, items, { hold = 0.25 } = {}) {
  let tip = null, best = -1;
  for (const [a, d, fn] of items) {
    const p = prog(lt, a, a + d); const t2 = fn(p);
    if (t2 && lt >= a && lt < a + d + hold && a >= best) { tip = t2; best = a; }
  }
  return tip;
}
// handwritten sticky note (yellow square with text), appears by drawing its border then writing
function note(g, x, y, w, h, text, p = 1, { color = '#fff3a8', size = 52, rot = -0.03 } = {}) {
  if (p <= 0) return null;
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.translate(-w / 2, -h / 2);
  g.globalAlpha *= clamp(p * 4); g.shadowColor = 'rgba(0,0,0,0.15)'; g.shadowBlur = 10; g.shadowOffsetY = 6;
  g.fillStyle = color; g.fillRect(0, 0, w, h); g.restore();
  return writeLines(g, text.split('\n'), x + w / 2, y + h / 2 - (text.split('\n').length - 1) * size * 0.6, prog(p, 0.2, 1), { size, align: 'center' });
}
Object.assign(WB, { paperTex, stroke, draw, shape, write, writeLines, underline, circleAround, box, arrow, check, cross,
  highlight, fill, hand, seq, note, partial });

// ---------- theme for the engine + overlay ----------
M.theme = {
  frameBg(ctx, t, W, H, L) {
    ctx.drawImage(paperTex(W === 1920 ? 1920 : 1080, W === 1920 ? 1080 : 1920, 3), 0, 0, W, H);
    if (M.format !== 'landscape') {     // shorts: a thin board edge around the stage
      ctx.save(); ctx.strokeStyle = 'rgba(29,36,51,0.10)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(24, L.sy - 14, W - 48, L.sh + 28, 18); ctx.stroke(); ctx.restore();
    }
  },
  stageBg(g, t, sw, sh) { WB.paper(g, sw, sh); },
  feather: false, vignette: false, shade: false, grain: 0.035, grainComp: 'multiply',
  overlay: { title: '#1d2433', key: '#e23b2e', stroke: '#fbfbf8', sub: '#1d2433', subKey: '#1f5fd6', subStroke: '#ffffff',
    footer: '#6b7487', notice: '#9aa2b1', label: '#4a5468', chapterBg: 'rgba(29,36,51,0.92)', chapterText: '#ffffff', chapterNum: '#ffd34d' },
};
})();
