// shorts-studio motion engine — narrated motion-graphics video, shorts 1080x1920 or landscape 1920x1080.
// Everything is a pure function of time: window.seek(t) draws "the frame at t seconds".
// No Math.random / Date.now / rAF state: use MS.rnd(i, salt) and MS.sim() (precomputed) instead,
// so frame-by-frame capture (scripts/render.mjs) is exact and repeatable.
(function () {
const W = 1080, H = 1920;
const MS = (window.MS = {});
MS.W = W; MS.H = H;

// ---------- math / easing (catalog: cubic-bezier, render(t)) ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, p) => a + (b - a) * p;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  lin: (p) => p,
  outCubic: (p) => 1 - Math.pow(1 - p, 3),
  inCubic: (p) => p * p * p,
  inOutCubic: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  outQuint: (p) => 1 - Math.pow(1 - p, 5),
  outExpo: (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  inExpo: (p) => (p <= 0 ? 0 : Math.pow(2, 10 * p - 10)),
  inOutSine: (p) => -(Math.cos(Math.PI * p) - 1) / 2,
  outBack: (p, s = 1.70158) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2),
  outElastic: (p) => (p === 0 || p === 1 ? p : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
};
// deterministic pseudo-random in [0,1)
function rnd(i, salt = 0) {
  let h = Math.imul((i | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((salt | 0) + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
Object.assign(MS, { clamp, lerp, prog, E, rnd });

// ---------- shared timing (core/web/timing.js, staged before this file): springs + beat grid ----------
// Opt-in only: nothing below changes a frame unless a scene/component asks for it (old episodes stay byte-identical).
const TM = window.Timing || null;
if (TM) {
  E.spring = TM.springEase('snappy'); E.springSnappy = E.spring; E.springGentle = TM.springEase('gentle'); E.springBouncy = TM.springEase('bouncy');
  Object.assign(MS, { spring: TM.spring, springAt: TM.springAt, springEase: TM.springEase, SPRINGS: TM.SPRINGS });
}
// beat grid: episode.json "beat": {"bpm": 120, "offset": 0, "snap": false, "div": 1}
//   MS.beat(n) -> seconds of beat n; MS.snapStart(t, snap) -> t snapped to the grid when snap === true
//   (or episode beat.snap and snap !== false); time specs 'b12' / 'b12+0.1' in MS.at; sound.json "b:12".
const BEAT = (window.EPISODE_DATA && window.EPISODE_DATA.beat) || null;
MS.BEAT = BEAT;
MS.beat = (n) => { if (!BEAT || !TM) throw new Error('episode.json has no "beat": {"bpm": ...}'); return TM.beatTime(n, BEAT.bpm, BEAT.offset || 0); };
MS.snapStart = (t, snap) => {
  if (!BEAT || !TM || !isFinite(t) || t <= 0) return t;
  const on = snap === true || (BEAT.snap && snap !== false);
  return on ? TM.snapBeat(t, BEAT.bpm, BEAT.offset || 0, BEAT.div || 1, BEAT.mode || 'round') : t;
};
// design tokens (core/rules/design-tokens.md): episode.json "tokens": "design-tokens.json" -> MS.T (null when absent)
MS.T = (window.EPISODE_DATA && window.EPISODE_DATA.tokens) || null;

// ---------- palette & fonts ----------
MS.C = { bg: '#090e17', panel: '#0f1827', line: '#e9eef5', dim: '#5d6b80', grid: 'rgba(140,170,210,0.07)',
  yel: '#ffd628', green: '#33d17a', red: '#ff5a4e', blue: '#5aa9ff', white: '#ffffff', gray: '#969696' };
const BH = "'BH', 'Pret', sans-serif";       // Black Han Sans: title + subtitles (same as story shorts)
const KR = "'Pret', sans-serif";              // Pretendard: labels, diagrams
const NUM = "'Inter Display', 'Inter', 'Pret', sans-serif";
const f = (w, s, fam = KR) => `${w} ${s}px ${fam}`;
Object.assign(MS, { BH, KR, NUM, f });

// ---------- text helpers (shared with the chart style: core/web/overlay.js) ----------
if (!window.Overlay) throw new Error('load overlay.js before motion.js');
const { txt, measure, richLine, tagParts } = window.Overlay;
// typing (catalog: typewriter cursor)
function typewriter(s, p, cursorT) {
  const chars = [...s]; const n = Math.floor(chars.length * clamp(p) + 1e-6);
  const cur = cursorT === undefined ? '' : (Math.floor(cursorT * 2.2) % 2 === 0 || p < 1 ? '▍' : ' ');
  return chars.slice(0, n).join('') + cur;
}
// scramble decode (catalog: 스크램블 디코드). Deterministic per frame.
function scramble(s, p, t, pool = '0123456789#%&@$ABCDEFXYZ') {
  const chars = [...s];
  return chars.map((ch, i) => {
    if (ch === ' ') return ' ';
    const lock = (i + 1) / chars.length;
    if (p >= lock) return ch;
    return pool[Math.floor(rnd(i, Math.floor(t * 20)) * pool.length)];
  }).join('');
}
// counter
function counter(from, to, p) { return Math.round(lerp(from, to, p)); }
const comma = (n) => Math.round(n).toLocaleString('en-US');
// kinetic typography (catalog: split + stagger): words rise in one by one; returns nothing
function kinetic(ctx, words, x, y, lt, { font = f(800, 72), stagger = 0.08, dur = 0.45, align = 'center', gap = 18, colors } = {}) {
  const ws = words.map((w) => measure(ctx, w, font));
  const tot = ws.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
  let cx = align === 'center' ? x - tot / 2 : x;
  words.forEach((w, i) => {
    const p = prog(lt, i * stagger, i * stagger + dur);
    const e = E.outBack(p);
    txt(ctx, w, cx + ws[i] / 2, y + (1 - e) * 40, { font, color: colors ? colors[i] : '#fff', alpha: clamp(p * 2) });
    cx += ws[i] + gap;
  });
}
// highlight bar sweeping behind a word (catalog: kinetic highlight)
function sweepBar(ctx, x, y, w, h, p, color = MS.C.yel) {
  ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = 0.9;
  ctx.fillRect(x, y, w * E.outCubic(clamp(p)), h); ctx.restore();
}
Object.assign(MS, { txt, measure, richLine, tagParts, typewriter, scramble, counter, comma, kinetic, sweepBar });

// ---------- line drawing (catalog: stroke-dashoffset, Rough.js) ----------
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
// draw the first p (0..1) of a polyline, like a pen
function drawPoly(ctx, pts, p = 1, { color = MS.C.line, width = 4, closed = false, dash = null, alpha = 1, glow = 0, cap = 'round' } = {}) {
  if (p <= 0) return;
  const P = closed ? [...pts, pts[0]] : pts;
  const L = polyLen(P);
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = cap; ctx.lineJoin = 'round';
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
  let left = L * clamp(p);
  for (let i = 1; i < P.length && left > 0; i++) {
    const [ax, ay] = P[i - 1], [bx, by] = P[i]; const d = Math.hypot(bx - ax, by - ay);
    if (d <= left) { ctx.lineTo(bx, by); left -= d; } else { ctx.lineTo(ax + (bx - ax) * left / d, ay + (by - ay) * left / d); left = 0; }
  }
  ctx.stroke(); ctx.restore();
}
function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
function arcPts(cx, cy, r, a0, a1, n = 40) { const o = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; }
// hand-drawn jitter (Rough.js-like, deterministic)
function roughen(pts, seed = 1, amp = 3, step = 24) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 0; k < n; k++) { const q = k / n; out.push([lerp(ax, bx, q) + (rnd(out.length, seed) - .5) * amp, lerp(ay, by, q) + (rnd(out.length, seed + 7) - .5) * amp]); }
  }
  out.push(pts[pts.length - 1]); return out;
}
// animated arrow: grows from (x1,y1) to (x2,y2)
function arrow(ctx, x1, y1, x2, y2, p = 1, { color = MS.C.yel, width = 8, head = 26, alpha = 1, glow = 0 } = {}) {
  p = clamp(p); if (p <= 0) return;
  const x = lerp(x1, x2, p), y = lerp(y1, y2, p); const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x - Math.cos(a) * head * 0.6, y - Math.sin(a) * head * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - head * Math.cos(a - 0.45), y - head * Math.sin(a - 0.45));
  ctx.lineTo(x - head * Math.cos(a + 0.45), y - head * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill(); ctx.restore();
}
// expanding ring ping
function ping(ctx, x, y, lt, { color = MS.C.yel, r0 = 10, r1 = 90, dur = 0.8, width = 5, every = 0 } = {}) {
  const t = every ? ((lt % every) + every) % every : lt; const p = prog(t, 0, dur); if (lt < 0 || p >= 1) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width * (1 - p); ctx.globalAlpha = 1 - p;
  ctx.beginPath(); ctx.arc(x, y, lerp(r0, r1, E.outCubic(p)), 0, 7); ctx.stroke(); ctx.restore();
}
// freeze-frame stamp (catalog: 프리즈 + 도장)
function stamp(ctx, s, x, y, lt, { color = MS.C.red, size = 64, rot = -0.12, font } = {}) {
  if (lt < 0) return; const p = prog(lt, 0, 0.28); const sc = lerp(2.4, 1, E.outCubic(p));
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = clamp(p * 3);
  const fnt = font || f(900, size); const w = measure(ctx, s, fnt) + size * 0.8, h = size * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 12); ctx.stroke();
  txt(ctx, s, 0, 4, { font: fnt, color }); ctx.restore();
}
Object.assign(MS, { polyLen, drawPoly, rect, arcPts, roughen, arrow, ping, stamp });

// ---------- particles (catalog: getImageData 입자 글자, Canvas 2D) ----------
const _ptsCache = {};
// points that form text: sample an offscreen canvas
function textPoints(s, font, { step = 7, w = 1080, h = 400 } = {}) {
  const k = s + font + step; if (_ptsCache[k]) return _ptsCache[k];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(s, w / 2, h / 2);
  const d = g.getImageData(0, 0, w, h).data; const o = [];
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 128) o.push([x - w / 2, y - h / 2]);
  return (_ptsCache[k] = o);
}
// particles fly from scattered positions into a text shape (p: 0 scattered -> 1 formed)
function particleText(ctx, s, font, cx, cy, p, { step = 7, color = '#fff', r = 2.6, spread = 700, seed = 3 } = {}) {
  const pts = textPoints(s, font, { step });
  ctx.save(); ctx.fillStyle = color;
  pts.forEach(([x, y], i) => {
    const d = clamp(p * 1.4 - rnd(i, seed) * 0.4); const e = E.inOutCubic(d);
    const sx = (rnd(i, seed + 1) - .5) * spread * 1.6, sy = (rnd(i, seed + 2) - .5) * spread;
    ctx.globalAlpha = 0.35 + 0.65 * e;
    ctx.beginPath(); ctx.arc(cx + lerp(sx, x, e), cy + lerp(sy, y, e), r, 0, 7); ctx.fill();
  });
  ctx.restore();
}
// Tiny deterministic crowd/physics sim, precomputed once at a fixed dt (catalog: Matter.js-style physics).
//   spec: {n, dur, fps=30, seed, init(i)->{x,y,r}, goal(i,t)->[gx,gy,strength], walls(t)->[[x1,y1,x2,y2],...], bounds:[x0,y0,x1,y1]}
function sim(spec) {
  const fps = spec.fps || 30, steps = Math.ceil(spec.dur * fps) + 1, sub = 4, dt = 1 / (fps * sub);
  const P = []; for (let i = 0; i < spec.n; i++) { const o = spec.init(i); P.push({ x: o.x, y: o.y, r: o.r || 7, vx: 0, vy: 0 }); }
  const frames = [];
  for (let s = 0; s < steps; s++) {
    frames.push(P.map((q) => [q.x, q.y, Math.hypot(q.vx, q.vy)]));
    for (let k = 0; k < sub; k++) {
      const t = (s * sub + k) * dt; const walls = spec.walls ? spec.walls(t) : [];
      for (let i = 0; i < P.length; i++) {
        const q = P[i]; const [gx, gy, gk = 1] = spec.goal(i, t, q);
        let ax = gx - q.x, ay = gy - q.y; const d = Math.hypot(ax, ay) || 1; const sp = (spec.speed || 140) * gk;
        ax = (ax / d) * sp - q.vx; ay = (ay / d) * sp - q.vy;           // steer toward desired velocity
        q.vx += ax * 4 * dt; q.vy += ay * 4 * dt;
        q.vx += (rnd(i * 977 + s, 11) - .5) * 30 * dt * 4; q.vy += (rnd(i * 977 + s, 13) - .5) * 30 * dt * 4;
      }
      for (const q of P) { q.x += q.vx * dt; q.y += q.vy * dt; }
      for (let it = 0; it < 2; it++) {
        for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
          const a = P[i], b = P[j]; const dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy), m = a.r + b.r;
          if (d < m && d > 1e-6) { const o = (m - d) / 2, ux = dx / d, uy = dy / d; a.x -= ux * o; a.y -= uy * o; b.x += ux * o; b.y += uy * o; }
        }
        for (const q of P) {
          for (const [x1, y1, x2, y2] of walls) {
            const vx = x2 - x1, vy = y2 - y1; const L2 = vx * vx + vy * vy || 1;
            const u = clamp(((q.x - x1) * vx + (q.y - y1) * vy) / L2); const cx = x1 + vx * u, cy = y1 + vy * u;
            const dx = q.x - cx, dy = q.y - cy; const d = Math.hypot(dx, dy);
            if (d < q.r && d > 1e-6) { q.x = cx + dx / d * q.r; q.y = cy + dy / d * q.r; const vn = q.vx * dx / d + q.vy * dy / d; if (vn < 0) { q.vx -= vn * dx / d; q.vy -= vn * dy / d; } }
          }
          if (spec.bounds) { const [x0, y0, x1, y1] = spec.bounds; q.x = clamp(q.x, x0 + q.r, x1 - q.r); q.y = clamp(q.y, y0 + q.r, y1 - q.r); }
        }
      }
    }
  }
  return { frames, fps, at(lt) { const i = clamp(lt * fps, 0, frames.length - 1); const a = Math.floor(i), b = Math.min(frames.length - 1, a + 1), q = i - a;
    return frames[a].map((p, k) => [lerp(p[0], frames[b][k][0], q), lerp(p[1], frames[b][k][1], q), p[2]]); } };
}
Object.assign(MS, { textPoints, particleText, sim });

// ---------- film grain (catalog: feTurbulence texture) ----------
let _grain;
function grain(ctx, t, alpha = 0.05, comp = 'overlay') {
  if (alpha <= 0) return;
  if (!_grain) {
    _grain = document.createElement('canvas'); _grain.width = 540; _grain.height = 960; const g = _grain.getContext('2d');
    const img = g.createImageData(540, 960); let s = 1234567;
    for (let i = 0; i < img.data.length; i += 4) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const v = s >>> 24; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
  }
  const FW = ctx.canvas.width, FH = ctx.canvas.height;
  const k = Math.floor(t * 12); const ox = rnd(k, 1) * FW * 0.5, oy = rnd(k, 2) * FH * 0.5;
  // tile at 2x scale of the 540x960 noise (portrait) or rotated aspect for landscape: keep grain size ~2 px
  const tw = 1080, th = 1920;
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = comp;
  ctx.translate(-ox, -oy);
  for (let dx = 0; dx < FW + ox; dx += tw) for (let dy = 0; dy < FH + oy; dy += th) ctx.drawImage(_grain, dx, dy, tw, th);
  ctx.restore();
}
MS.grain = grain;

// ---------- shapes (shared by motion, whiteboard, scrapbook) ----------
// Shapes: circle box bar person door house building bulb gear clock doc key chip chat star arrowR.
// Each shape lives in a unit box (-1..1): {outline: [polygon, ...] closed silhouettes, details: [polyline, ...]}.
// Whiteboard draws outline+details as marker strokes; scrapbook fills the outline as an engraved paper cutout.
// MS.shape(name, cx, cy, size, rot) -> same structure in canvas coordinates.
const SH = {};
const circ = (cx, cy, r, n = 36, a0 = 0, a1 = Math.PI * 2) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
SH.circle = { outline: [circ(0, 0, 1, 48)], details: [] };
SH.box = { outline: [[[-1, -0.75], [1, -0.75], [1, 0.75], [-1, 0.75], [-1, -0.75]]], details: [] };
SH.person = { outline: [circ(0, -0.62, 0.3, 28), [[-0.55, 1], [-0.5, 0.05], [-0.3, -0.22], [0.3, -0.22], [0.5, 0.05], [0.55, 1], [-0.55, 1]]], details: [[[-0.28, 0.25], [-0.25, 0.95]], [[0.28, 0.25], [0.25, 0.95]]] };
SH.door = { outline: [[[-0.6, 1], [-0.6, -1], [0.6, -1], [0.6, 1], [-0.6, 1]]], details: [[[-0.45, 1], [-0.45, -0.85], [0.45, -0.85], [0.45, 1]], [[0.3, 0.05], [0.3, 0.12]], [[-0.45, -0.2], [0.45, -0.2]]] };
SH.house = { outline: [[[-0.85, 1], [-0.85, -0.1], [0, -0.95], [0.85, -0.1], [0.85, 1], [-0.85, 1]]], details: [[[-0.25, 1], [-0.25, 0.4], [0.25, 0.4], [0.25, 1]], [[0.4, 0.05], [0.7, 0.05], [0.7, 0.3], [0.4, 0.3], [0.4, 0.05]]] };
SH.building = { outline: [[[-0.6, 1], [-0.6, -1], [0.6, -1], [0.6, 1], [-0.6, 1]]], details: [].concat(...[-0.7, -0.35, 0, 0.35].map((y) => [[[-0.4, y], [-0.15, y], [-0.15, y + 0.2], [-0.4, y + 0.2], [-0.4, y]], [[0.15, y], [0.4, y], [0.4, y + 0.2], [0.15, y + 0.2], [0.15, y]]])) };
SH.bulb = { outline: [[...circ(0, -0.25, 0.62, 30, Math.PI * 0.75, Math.PI * 2.25), [0.28, 0.55], [-0.28, 0.55]], [[-0.28, 0.6], [0.28, 0.6], [0.24, 0.95], [-0.24, 0.95], [-0.28, 0.6]]], details: [[[-0.15, 0.5], [-0.1, -0.15], [0, 0.05], [0.1, -0.15], [0.15, 0.5]], [[-0.26, 0.72], [0.26, 0.72]], [[-0.25, 0.84], [0.25, 0.84]]] };
SH.gear = (() => { const o = []; const n = 10; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, d = Math.PI / n;
  for (const [aa, r] of [[a - d * 0.55, 0.78], [a - d * 0.35, 1], [a + d * 0.35, 1], [a + d * 0.55, 0.78]]) o.push([r * Math.cos(aa), r * Math.sin(aa)]); }
  o.push(o[0]); return { outline: [o], details: [circ(0, 0, 0.32, 24)] }; })();
SH.clock = { outline: [circ(0, 0, 1, 48)], details: [[[0, 0], [0, -0.62]], [[0, 0], [0.42, 0.18]], ...[0, 1, 2, 3].map((k) => { const a = k * Math.PI / 2; return [[0.82 * Math.cos(a), 0.82 * Math.sin(a)], [0.95 * Math.cos(a), 0.95 * Math.sin(a)]]; })] };
SH.doc = { outline: [[[-0.7, -1], [0.35, -1], [0.7, -0.65], [0.7, 1], [-0.7, 1], [-0.7, -1]]], details: [[[0.35, -1], [0.35, -0.65], [0.7, -0.65]], ...[-0.35, -0.05, 0.25, 0.55].map((y) => [[-0.45, y], [0.45, y]])] };
SH.key = { outline: [[...circ(-0.55, 0, 0.42, 30, 0.35, Math.PI * 2 - 0.35), [0.95, -0.12], [0.95, 0.12], [0.75, 0.12], [0.75, 0.38], [0.55, 0.38], [0.55, 0.12], [-0.17, 0.12]]], details: [circ(-0.6, 0, 0.14, 16)] };
SH.chip = { outline: [[[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [-0.7, -0.7]]], details: [[[-0.35, -0.35], [0.35, -0.35], [0.35, 0.35], [-0.35, 0.35], [-0.35, -0.35]], ...[-0.4, 0, 0.4].flatMap((v) => [[[v, -0.7], [v, -0.95]], [[v, 0.7], [v, 0.95]], [[-0.7, v], [-0.95, v]], [[0.7, v], [0.95, v]]])] };
SH.chat = { outline: [[[-1, -0.7], [1, -0.7], [1, 0.4], [-0.2, 0.4], [-0.6, 0.85], [-0.55, 0.4], [-1, 0.4], [-1, -0.7]]], details: [[[-0.6, -0.35], [0.6, -0.35]], [[-0.6, 0.02], [0.3, 0.02]]] };
SH.star = { outline: [Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.42 : 1; return [r * Math.cos(a), r * Math.sin(a)]; })], details: [] };
SH.bar = { outline: [[[-1, -0.16], [1, -0.16], [1, 0.16], [-1, 0.16], [-1, -0.16]]], details: [] };
SH.arrowR = { outline: [[[-1, -0.25], [0.3, -0.25], [0.3, -0.6], [1, 0], [0.3, 0.6], [0.3, 0.25], [-1, 0.25], [-1, -0.25]]], details: [] };
function shape(name, cx, cy, size, rot = 0) {
  const s = typeof name === 'string' ? SH[name] : name; if (!s) throw new Error('unknown shape ' + name);
  const c = Math.cos(rot), si = Math.sin(rot);
  const tf = (pts) => pts.map(([x, y]) => [cx + (x * c - y * si) * size, cy + (x * si + y * c) * size]);
  return { outline: s.outline.map(tf), details: s.details.map(tf) };
}
Object.assign(MS, { shapes: SH, shape, circ });

// ---------- episode / layout ----------
// shorts (1080x1920): story-shorts template — fixed 2-line title, 16:9 stage band, word-timed subtitles over the
// stage's lower part, a per-scene label under the stage, footer. Keep key content inside stage y < 440.
// landscape (1920x1080): the SAME 1080x608 stage coordinates are scaled x16/9 to fill the frame, so one scenes.js
// works in both formats; subtitles sit over stage y≈540, chapter tag top-left (stage y<70), bug top-right.
// Key content: stage y 80..440 is safe in both formats.
const LAYOUT = {
  shorts: { W: 1080, H: 1920, sx: 0, sy: 560, sw: 1080, sh: 608, k: 1, feather: true, t1: 328, t2: 460, sub: 1086, label: 1224, foot: [1532, 1582] },
  landscape: { W: 1920, H: 1080, sx: 0, sy: 0, sw: 1080, sh: 608, k: 1920 / 1080, feather: false },
};
MS.L = LAYOUT.shorts;
// Theme hooks (whiteboard.js / scrapbook.js set MS.theme before scenes.js runs):
//   frameBg(ctx, t, W, H, L)  background of the full frame (shorts: around the stage)
//   stageBg(g, t, sw, sh)     background of the stage (logical 1080x608 units)
//   grain / grainComp         film grain amount and blend; vignette false = no stage vignette
//   overlay {...}             Overlay.theme overrides (title/subtitle/footer colors)
//   after(ctx, t, L)          optional final pass over the frame (e.g. paper texture multiply)
MS.theme = MS.theme || null;

MS.episode = function (ep) {
  const D = window.EPISODE_DATA; // written by the build step (core/web.py)
  const FMT = D.format === 'landscape' ? 'landscape' : 'shorts';
  window.Overlay.setFormat(FMT);
  const L = (MS.L = LAYOUT[FMT]); const C = MS.C; const W = L.W, H = L.H;
  MS.FW = W; MS.FH = H; MS.format = FMT;
  const TH = Object.assign({ grain: 0.05, grainComp: 'overlay', vignette: true }, MS.theme || {}, ep.theme || {});
  if (TH.overlay) Object.assign(window.Overlay.theme, TH.overlay);
  const PW = Math.round(L.sw * L.k), PH = Math.round(L.sh * L.k);    // stage size in pixels
  const fps = ep.fps || 30; const tail = ep.tail ?? 0.6;
  const words = D.words; const total = ep.total || Math.round((words[words.length - 1].end + tail) * 100) / 100;
  const subs = window.Overlay.buildSubs(D, total);
  // word lookup helper for scenes: MS.w('1883년') -> start time (nth occurrence optional)
  // (scene objects may also set `key`: absolute time of the scene's impact moment -> timeline.json, sound "k:<id>")
  MS.w = (needle, nth = 0) => { const m = words.filter((w) => w.word.includes(needle)); return m.length ? m[Math.min(nth, m.length - 1)].start : NaN; };
  MS.wi = (i) => words[i].start;
  MS.ch = (i) => (D.chapters && D.chapters[i] ? D.chapters[i].start : NaN);   // chapter start (landscape)
  const scenes = ep.scenes(MS).map((s, i, a) => ({ tr: 'fade', trd: 0.3, ...s, end: s.end ?? (a[i + 1] ? a[i + 1].start : total) }));
  scenes[scenes.length - 1].end = total;
  const hits = (ep.hits ? ep.hits(MS) : []).map((h) => Math.round(h * 100) / 100);
  window.EPISODE = { duration: total, fps, hits, format: FMT, scenes: scenes.map((s) => ({ id: s.id, start: s.start, end: s.end, label: s.label, ...(s.key != null && isFinite(s.key) ? { key: Math.round(s.key * 1000) / 1000 } : {}) })) };

  const cv = document.getElementById('c'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
  const mk = () => { const c = document.createElement('canvas'); c.width = PW; c.height = PH; return c; };
  const A = mk(), B = mk(), M = mk();
  const ca = A.getContext('2d'), cb = B.getContext('2d'), cm = M.getContext('2d');
  // feather mask for the stage band (shorts only)
  const fm = cm.createLinearGradient(0, 0, 0, PH); fm.addColorStop(0, 'rgba(0,0,0,0)'); fm.addColorStop(0.06, '#000'); fm.addColorStop(0.94, '#000'); fm.addColorStop(1, 'rgba(0,0,0,0)');

  function stageBg(g, t) {
    if (TH.stageBg) return TH.stageBg(g, t, L.sw, L.sh);
    g.fillStyle = C.panel; g.fillRect(0, 0, L.sw, L.sh);
    g.strokeStyle = C.grid; g.lineWidth = 1.5; const off = (t * 6) % 40;
    g.beginPath(); for (let x = -40 + off; x < L.sw + 40; x += 40) { g.moveTo(x, 0); g.lineTo(x, L.sh); } for (let y = 0; y < L.sh; y += 40) { g.moveTo(0, y); g.lineTo(L.sw, y); } g.stroke();
    if (TH.vignette) { const v = g.createRadialGradient(L.sw / 2, L.sh * 0.45, 100, L.sw / 2, L.sh / 2, 700); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
      g.fillStyle = v; g.fillRect(0, 0, L.sw, L.sh); }
  }
  function frameBg(t) {
    if (TH.frameBg) return TH.frameBg(ctx, t, W, H, L);
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    const gl = ctx.createRadialGradient(W / 2, L.sy + PH / 2, 50, W / 2, L.sy + PH / 2, 900);
    gl.addColorStop(0, ep.glow || 'rgba(60,110,190,0.22)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(140,170,210,0.035)'; ctx.lineWidth = 1; ctx.beginPath(); const o = (t * 4) % 60;
    for (let x = -60 + o; x < W + 60; x += 60) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = -60 + o; y < H; y += 60) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
  }
  function renderScene(g, sc, t) {
    g.setTransform(L.k, 0, 0, L.k, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (sc.bg !== false) stageBg(g, t); else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, PW, PH); g.setTransform(L.k, 0, 0, L.k, 0, 0); }
    const lt = t - sc.start; const dur = sc.end - sc.start;
    g.save(); sc.draw(g, lt, { t, dur, p: clamp(lt / dur), w: L.sw, h: L.sh, sc, format: FMT }); g.restore();
  }
  function frame(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    frameBg(t);
    // stage with transitions (catalog: clip-path wipe/iris, view-transition-like crossfade)
    let k = 0; for (let i = 0; i < scenes.length; i++) if (scenes[i].start <= t + 1e-9) k = i;
    const sc = scenes[k]; renderScene(ca, sc, t);
    const tp = k > 0 && sc.tr !== 'cut' ? prog(t, sc.start, sc.start + sc.trd) : 1;
    if (tp < 1) {
      const pv = scenes[k - 1]; renderScene(cb, pv, t);
      const e = (sc.ease ? (typeof sc.ease === 'function' ? sc.ease : E[sc.ease]) : E.inOutCubic)(tp);   // scene `ease` opt-in (e.g. 'spring')
      cb.save(); cb.setTransform(1, 0, 0, 1, 0, 0); cb.globalAlpha = 1; cb.globalCompositeOperation = 'source-over';
      if (sc.tr === 'iris') { cb.beginPath(); cb.arc((sc.irisX ?? L.sw / 2) * L.k, (sc.irisY ?? L.sh / 2) * L.k, e * 1300 * L.k, 0, 7); cb.clip(); cb.drawImage(A, 0, 0); }
      else if (sc.tr === 'wipe') { cb.beginPath(); cb.rect(0, 0, PW * e, PH); cb.clip(); cb.drawImage(A, 0, 0); }
      else if (sc.tr === 'push') { cm.setTransform(1, 0, 0, 1, 0, 0); cm.clearRect(0, 0, PW, PH); cm.drawImage(B, -PW * e, 0); cm.drawImage(A, PW * (1 - e), 0); cb.clearRect(0, 0, PW, PH); cb.drawImage(M, 0, 0); }
      else { cb.globalAlpha = e; cb.drawImage(A, 0, 0); }
      cb.restore();
      ca.setTransform(1, 0, 0, 1, 0, 0); ca.clearRect(0, 0, PW, PH); ca.drawImage(B, 0, 0);
    }
    // flashes
    for (const ft of ep.flashes ? ep.flashes(MS) : []) if (t >= ft && t < ft + 0.25) { ca.save(); ca.setTransform(1, 0, 0, 1, 0, 0); ca.globalAlpha = 0.55 * (1 - (t - ft) / 0.25); ca.fillStyle = '#fff'; ca.fillRect(0, 0, PW, PH); ca.restore(); }
    if (L.feather && TH.feather !== false) { ca.save(); ca.setTransform(1, 0, 0, 1, 0, 0); ca.globalCompositeOperation = 'destination-in'; ca.fillStyle = fm; ca.fillRect(0, 0, PW, PH); ca.restore(); }
    // optional camera shake for the whole stage
    let sx = 0, sy = 0; for (const [a, d, amp] of ep.shakes ? ep.shakes(MS) : []) if (t >= a && t < a + d) { const q = 1 - (t - a) / d; sx += Math.sin(t * 91) * amp * q * L.k; sy += Math.cos(t * 73) * amp * q * L.k; }
    if (FMT === 'landscape' && (sx || sy)) { ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1.02, 1.02); ctx.translate(-W / 2, -H / 2); ctx.drawImage(A, sx, sy); ctx.restore(); }
    else ctx.drawImage(A, L.sx + sx, L.sy + sy);
    if (FMT === 'landscape' && TH.shade !== false) {           // soft bottom shade so subtitles read on any scene
      const g2 = ctx.createLinearGradient(0, H * 0.72, 0, H); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, TH.shadeColor || 'rgba(0,0,0,0.35)');
      ctx.fillStyle = g2; ctx.fillRect(0, H * 0.72, W, H * 0.28);
    }
    if (TH.after) { ctx.save(); TH.after(ctx, t, L); ctx.restore(); }
    // title / chapter / subtitles / footer (shared overlay, format-aware)
    window.Overlay.decorate(ctx, t, D, subs, { label: sc.label || '', labelStart: sc.start, labelY: L.label });
    grain(ctx, t, TH.grain, TH.grainComp);
    // global fade in/out
    let br = 1; if (t < 0.3) br = 0.35 + 0.65 * t / 0.3; if (t > total - 0.5) br = Math.max(0, (total - t) / 0.5);
    if (br < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - br})`; ctx.fillRect(0, 0, W, H); }
  }
  window.seek = (t) => frame(t);
  window.READY = (async () => {
    await window.Overlay.loadFonts(window.STUDIO_FONTS || 'fonts/');
    if (TH.prepare) await TH.prepare(MS);
    if (ep.prepare) await ep.prepare(MS);
    frame(0); return true;
  })();
  if (location.search.includes('play')) window.READY.then(() => {
    const au = new Audio('narration.mp3'); au.play().catch(() => {}); const t0 = performance.now();
    const loop = () => { frame(((performance.now() - t0) / 1000) % total); requestAnimationFrame(loop); }; loop();
  });
};
})();
