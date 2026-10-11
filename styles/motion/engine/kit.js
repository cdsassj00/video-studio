// shorts-studio motion component kit (MS.K) — reusable, parameterized scene pieces.
// Loaded after motion.js and before scenes.js for every canvas style (motion, whiteboard, scrapbook).
// Every component is a pure function of time: K.name(g, lt, opts). `lt` = seconds since the scene start; every
// event time in opts (tClick, tLand, ...) is ALSO relative to the scene start (use `M.wi(i) - start`).
// Stage units: 1080x608; components keep key content above y≈440 (subtitles cover y≈480-570).
// First used in episodes/ai_fake_tip (AI-news preset, templates/motion/presets/ainews). Catalog: CATALOG.md "Components".
(function () {
const MS = window.MS; if (!MS) throw new Error('load motion.js before kit.js');
const { C, E, prog, lerp, clamp, txt, f, drawPoly, ping, stamp, typewriter, scramble, counter, rnd, NUM, kinetic } = MS;
const K = (MS.K = {});

// ---------- sentence helper: start time of the i-th sentence (0-based; ends at . ? !) ----------
MS.sent = (i) => {
  const W = window.EPISODE_DATA.words; const st = [0];
  W.forEach((w, k) => { if (/[.?!]$/.test(w.word) && W[k + 1]) st.push(W[k + 1].start); });
  return st[Math.max(0, Math.min(i, st.length - 1))];
};
// MS.sentences() -> [{start, end, text, words: [{word, start, end, i}]}] (i = index in words.json)
MS.sentences = () => { const W = window.EPISODE_DATA.words; const o = []; let cur = []; W.forEach((w, i) => { cur.push({ ...w, i }); if (/[.?!]$/.test(w.word)) { o.push(cur); cur = []; } }); if (cur.length) o.push(cur);
  return o.map((ws) => ({ start: ws[0].start, end: ws[ws.length - 1].end, text: ws.map((w) => w.word).join(' '), words: ws })); };
// MS.at(spec) -> absolute seconds. spec: number (seconds) | 'w44' word #44 | 's3' start of sentence 3 (0-based) |
// 'e3' last word of sentence 3 | 'm3' middle word of sentence 3 | '스팸' first word containing it ('스팸#1' = 2nd) ;
// 'b12' beat 12 of the episode beat grid (episode.json "beat"); any of these + offset: 'w44+0.2', 'e0-0.1'.
// Out-of-range indices clamp to the last sentence/word.
MS.at = (spec) => {
  if (typeof spec === 'number') return spec;
  if (spec == null) return NaN;
  const W = window.EPISODE_DATA.words;
  let m = String(spec).trim().match(/^(.*?)([+-]\d+(?:\.\d+)?)?$/); let base = m[1].trim(); const off = parseFloat(m[2] || 0);
  let r = base.match(/^([wsem])(\d+)$/), t;
  const bm = base.match(/^b(\d+(?:\.\d+)?)$/);
  if (bm) t = MS.beat(+bm[1]);
  else if (r) { const k = r[1], i = +r[2];
    if (k === 'w') t = W[Math.min(i, W.length - 1)].start;
    else { const S = MS.sentences(); const sn = S[Math.min(i, S.length - 1)];
      t = k === 's' ? sn.start : k === 'e' ? sn.words[sn.words.length - 1].start : sn.words[Math.floor(sn.words.length / 2)].start; } }
  else { const q = base.match(/^(.*?)(?:#(\d+))?$/); t = MS.w(q[1], +(q[2] || 0)); }
  return t + off;
};

// ---------- plan -> scenes: MS.planScenes(PLAN) ----------
// PLAN entry: { id, kind: 'formSubmit' | ['nightClock', 'envelopeIn'] | (g, lt, o, S) => {...}, start: spec, key: spec,
//   label, tr, ease ('spring' | 'springGentle' | any MS.E name), trd, snap (beat grid), opts: {...}, flash: true, shake: [dur, px] }. Every opts field whose name starts with 't' + Capital
//   (tClick, tLand, ...) is a time spec (see MS.at) and is converted to scene-relative seconds. `key` (default:
//   the first such field, else start) is the impact moment: flashes/shakes/hits use it, sound.json can use "k:<id>".
const isT = (k) => /^t[A-Z]/.test(k);
MS.planScenes = (PLAN) => {
  const out = PLAN.map((p) => {
    const start = MS.snapStart(MS.at(p.start ?? 0), p.snap); const o = {};   // snap: beat grid (opt-in)
    for (const [k, v] of Object.entries(p.opts || {})) o[k] = isT(k) && (typeof v === 'string' || typeof v === 'number') ? MS.at(v) - start : v;
    const tk = Object.keys(p.opts || {}).find(isT);
    const key = p.key != null ? MS.at(p.key) : tk ? start + o[tk] : start;
    const kinds = Array.isArray(p.kind) ? p.kind : [p.kind];
    const draw = (g, lt, S) => kinds.forEach((k) => { const fn = typeof k === 'function' ? k : K[k]; if (!fn) throw new Error('unknown component ' + k); g.save(); fn(g, lt, o, S); g.restore(); });
    return { id: p.id, start, key, label: p.label || '', tr: p.tr || 'fade', ...(p.ease ? { ease: p.ease } : {}), ...(p.trd ? { trd: p.trd } : {}), draw, flash: p.flash, shake: p.shake, hit: p.hit, ...(p.irisX != null ? { irisX: p.irisX, irisY: p.irisY } : {}) };
  });
  return out;
};
MS.planFlashes = (PLAN) => MS.planScenes(PLAN).filter((s) => s.flash).map((s) => s.key);
MS.planShakes = (PLAN) => MS.planScenes(PLAN).filter((s) => s.shake).map((s) => [s.key, s.shake[0], s.shake[1]]);
MS.planHits = (PLAN) => MS.planScenes(PLAN).filter((s) => s.flash || s.shake || s.hit).map((s) => s.key);

// ---------- primitives ----------
K.panel = (g, x, y, w, h, { fill = 'rgba(15,24,39,0.92)', stroke = C.line, lw = 3, r = 14, a = 1 } = {}) => {
  g.save(); g.globalAlpha *= a; g.fillStyle = fill; g.strokeStyle = stroke; g.lineWidth = lw;
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.stroke(); g.restore(); };
// browser window with traffic lights + URL bar; p = pop-in progress (outBack), a = alpha
K.browser = (g, x, y, w, h, url, p = 1, a = 1) => {
  const s = E.outBack(clamp(p)); if (s <= 0) return;
  g.save(); g.translate(x + w / 2, y + h / 2); g.scale(s, s); g.translate(-(x + w / 2), -(y + h / 2));
  K.panel(g, x, y, w, h, { a });
  g.save(); g.globalAlpha *= a; g.fillStyle = '#1c2840'; g.beginPath(); g.roundRect(x, y, w, 46, [14, 14, 0, 0]); g.fill();
  ['#ff5a4e', '#ffd628', '#33d17a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x + 24 + i * 22, y + 23, 7, 0, 7); g.fill(); });
  g.fillStyle = '#0b1220'; g.beginPath(); g.roundRect(x + 100, y + 10, w - 120, 26, 13); g.fill(); g.restore();
  if (url) txt(g, url, x + 116, y + 24, { font: f(600, 18), color: C.dim, align: 'left', alpha: a });
  g.restore();
};
// AI chip icon (label inside), glow 0..1
K.chip = (g, cx, cy, s, glow = 0, col = C.blue, label = 'AI') => {
  const sh = MS.shape('chip', cx, cy, s);
  g.save(); if (glow) { g.shadowColor = col; g.shadowBlur = 30 * glow; }
  g.fillStyle = 'rgba(90,169,255,0.15)'; g.beginPath(); sh.outline[0].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill();
  sh.outline.forEach((o) => drawPoly(g, o, 1, { width: 5, color: col }));
  sh.details.forEach((o) => drawPoly(g, o, 1, { width: 4, color: col }));
  g.restore(); txt(g, label, cx, cy + 2, { font: f(900, s * 0.45, NUM), color: col });
};
K.cursor = (g, x, y, s = 1, col = C.white) => {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.strokeStyle = '#000'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 34); g.lineTo(9, 26); g.lineTo(16, 40); g.lineTo(22, 37); g.lineTo(15, 23); g.lineTo(27, 23); g.closePath(); g.fill(); g.stroke(); g.restore();
};
// cursor press (core/rules/scene-boundaries.md): scale 1 -> 0.92 AT the press time -> 1; down 2 frames, up 4 frames
// (at 30 fps; time-based so 60 fps pieces match). Pure in lt. Use as K.cursor(g, x, y, s * K.pressScale(lt, tPress)).
K.pressScale = (lt, tPress, depth = 0.92, down = 2 / 30, up = 4 / 30) => {
  const d = lt - tPress; if (d < -down || d > up) return 1;
  return d <= 0 ? lerp(1, depth, (d + down) / down) : lerp(depth, 1, E.outCubic(d / up));
};
K.button = (g, cx, cy, w, h, label, press = 0, col = C.yel) => {
  g.save(); g.translate(cx, cy + press * 4); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 18 * (1 - press * 0.5);
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 12); g.fill(); g.restore();
  txt(g, label, cx, cy + press * 4 + 2, { font: f(800, h * 0.5), color: '#111' });
};
K.envelope = (g, cx, cy, s = 1, rot = 0) => {
  g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(s, s);
  g.fillStyle = '#e9eef5'; g.strokeStyle = '#0f1827'; g.lineWidth = 3;
  g.beginPath(); g.rect(-40, -26, 80, 52); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-40, -26); g.lineTo(0, 6); g.lineTo(40, -26); g.stroke(); g.restore();
};
K.moon = (g, cx, cy, r) => { g.save(); g.fillStyle = C.yel; g.shadowColor = C.yel; g.shadowBlur = 20; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.shadowBlur = 0; g.beginPath(); g.arc(cx + r * 0.45, cy - r * 0.3, r * 0.85, 0, 7); g.fill(); g.restore(); };
K.pill = (g, cx, cy, label, { w = 150, h = 44, color = C.red, text = '#fff', size = 26 } = {}) => {
  K.panel(g, cx - w / 2, cy - h / 2, w, h, { fill: color, stroke: color, r: h / 2 }); txt(g, label, cx, cy + 1, { font: f(800, size), color: text }); };

// ---------- 1. formSubmit: AI chip moves a cursor to a form's submit button, click -> ping + stamp ----------
K.formSubmit = (g, lt, { title = '제보하기', url = 'web form', text = '…', button = '제출', tClick = 2.4, stampText = '가짜',
  stampColor = C.red, chip = true, chipLabel = 'AI', pressCursor = false } = {}) => {
  K.browser(g, 250, 40, 700, 390, url, prog(lt, 0, 0.4));
  txt(g, title, 600, 120, { font: f(900, 40), color: C.line, alpha: prog(lt, 0.2, 0.5) });
  K.panel(g, 300, 160, 600, 130, { fill: '#0b1220', stroke: C.dim, lw: 2, a: prog(lt, 0.25, 0.5) });
  txt(g, typewriter(text, prog(lt, 0.5, tClick - 0.5), lt), 325, 225, { font: f(600, 32), color: C.line, align: 'left', alpha: prog(lt, 0.25, 0.5) });
  const press = prog(lt, tClick - 0.08, tClick) * (1 - prog(lt, tClick + 0.1, tClick + 0.3));
  K.button(g, 600, 360, 200, 64, button, press);
  if (chip) K.chip(g, 130, 230, 70, 0.6 + 0.4 * Math.sin(lt * 6), C.blue, chipLabel);
  const cp = E.inOutCubic(prog(lt, 0.4, tClick - 0.1));
  K.cursor(g, lerp(170, 640, cp), lerp(240, 370, cp), 1.1 * (pressCursor ? K.pressScale(lt, tClick) : 1));
  if (lt > tClick && stampText) { ping(g, 600, 360, lt - tClick, { r1: 220, color: stampColor }); stamp(g, stampText, 600, 225, lt - tClick - 0.05, { color: stampColor, size: 80 }); }
};

// ---------- 2. cityPin: line skyline + typed city name + pin drop + optional site chip at tSite ----------
K.cityPin = (g, lt, { city = 'CITY', site = '', tSite = 1e9, xs = [120, 210, 290, 380, 470, 560, 650, 730, 820, 910], seed = 4, pinColor = C.red } = {}) => {
  for (let i = 0; i < xs.length; i++) { const x = xs[i]; const h = 110 + rnd(i, seed) * 170; const sh = MS.shape('building', x, 420 - h / 2, h / 2);
    drawPoly(g, sh.outline[0], prog(lt, 0.05 * i, 0.05 * i + 0.6), { width: 3, color: C.dim }); }
  drawPoly(g, [[40, 420], [1040, 420]], prog(lt, 0, 0.5), { width: 3, color: C.dim });
  txt(g, typewriter(city, prog(lt, 0.2, 0.9)), 540, 70, { font: f(900, 64, NUM), color: C.line, ls: 6 });
  const pd = E.outBack(prog(lt, 0.5, 0.9)); const py = lerp(-60, 200, pd);
  g.save(); g.fillStyle = pinColor; g.shadowColor = pinColor; g.shadowBlur = 20; g.beginPath(); g.arc(540, py, 26, Math.PI, 0); g.lineTo(540, py + 52); g.closePath(); g.fill(); g.restore();
  g.fillStyle = C.panel; g.beginPath(); g.arc(540, py, 10, 0, 7); g.fill();
  ping(g, 540, 252, lt - 0.9, { r1: 120, color: pinColor });
  if (site && lt > tSite - 0.2) { K.panel(g, 250, 285, 580, 80, { fill: '#0b1220', stroke: C.yel, a: prog(lt, tSite - 0.2, tSite + 0.1) });
    txt(g, typewriter(site, prog(lt, tSite, tSite + 0.7)), 540, 327, { font: f(800, 40), color: C.yel }); }
};

// ---------- 3. nightClock: scrambled time locks in under a moon + twinkling stars ----------
K.nightClock = (g, lt, { time = '23:27', x = 400, y = 170, lock = 0.9, moon = true, stars = 22 } = {}) => {
  if (moon) K.moon(g, 870, 110, 46);
  for (let i = 0; i < stars; i++) { const a = 0.3 + 0.7 * Math.abs(Math.sin(lt * 2 + i)); g.fillStyle = `rgba(233,238,245,${0.35 * a})`; g.beginPath(); g.arc(rnd(i, 1) * 1080, rnd(i, 2) * 260, 2, 0, 7); g.fill(); }
  const clk = prog(lt, 0.0, lock);
  txt(g, scramble(time, clk, lt), x, y, { font: f(900, 170, NUM), color: clk >= 1 ? C.line : C.dim, ls: 4 });
};

// ---------- 4. envelopeIn: envelope flies in from the right at tArrive, badge + ping ----------
K.envelopeIn = (g, lt, { tArrive = 1, x = 540, y = 350, s = 1.4, badge = '', badgeColor = C.red } = {}) => {
  if (lt <= tArrive - 0.3) return;
  const e = E.outBack(prog(lt, tArrive - 0.3, tArrive + 0.1));
  K.envelope(g, lerp(1200, x, e), y, s, (1 - e) * 0.5);
  if (badge && lt > tArrive) K.pill(g, x + 135, y - 28, badge, { color: badgeColor });
  ping(g, x, y, lt - tArrive, { r1: 160 });
};

// ---------- 5. quoteBubble: chat bubble, two typed lines (2nd in yellow) + optional dashed "who?" person ----------
K.quoteBubble = (g, lt, { lines = ['“…', '…”'], who = '?', size = 48 } = {}) => {
  const sh = MS.shape('chat', 540, 190, 330);
  g.save(); g.globalAlpha = prog(lt, 0, 0.3); g.fillStyle = 'rgba(15,24,39,0.95)'; g.beginPath(); sh.outline[0].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); g.restore();
  drawPoly(g, sh.outline[0], prog(lt, 0, 0.5), { width: 4, color: C.line });
  txt(g, typewriter(lines[0] || '', prog(lt, 0.2, 0.9)), 540, 110, { font: f(800, size), color: C.line });
  if (lines[1]) txt(g, typewriter(lines[1], prog(lt, 0.9, 1.6), lt), 540, 180, { font: f(800, size), color: C.yel });
  if (who) { const ps = MS.shape('person', 900, 380, 55);
    ps.outline.forEach((o) => drawPoly(g, o, prog(lt, 0.8, 1.5), { width: 4, color: C.dim, dash: [8, 8] }));
    txt(g, who, 900, 360, { font: f(900, 60, NUM), color: C.yel, alpha: prog(lt, 1.3, 1.6) }); }
};

// ---------- 6. senderReveal: "heading" card, A scrambles in at tA, B pops (with ping) at tB ----------
K.senderReveal = (g, lt, { heading = '보낸 사람', a = 'COMPANY', b = 'AI', tA = 0.5, tB = 1.5, color = C.blue } = {}) => {
  K.panel(g, 200, 70, 680, 320, { fill: '#0b1220', stroke: lt > tB ? color : C.dim, lw: 4 });
  txt(g, heading, 540, 120, { font: f(700, 32), color: C.dim });
  const p = prog(lt, tA - 0.3, tA + 0.5);
  txt(g, scramble(a, p, lt), 540, 200, { font: f(900, 70, NUM), color: p >= 1 ? C.line : C.dim, ls: 6 });
  if (lt > tB - 0.1) { const e = E.outBack(prog(lt, tB - 0.1, tB + 0.25));
    g.save(); g.translate(540, 310); g.scale(e, e); txt(g, b, 0, 0, { font: f(900, 76, NUM), color }); g.restore();
    ping(g, 540, 310, lt - tB, { r1: 300, color }); }
  else txt(g, scramble('?????', 0, lt), 540, 310, { font: f(900, 76, NUM), color: C.dim });
};

// ---------- 7. browserGrid: grid of mini browser windows, a cursor hops to a random one every `hop` s ----------
K.browserGrid = (g, lt, { cols = 5, rows = 3, hop = 0.42, seed = 21, tStamp = 1e9, stampText = '', stampColor = C.yel } = {}) => {
  const W0 = 170, H0 = 110, gx = 30, gy = 26, x0 = 540 - (cols * W0 + (cols - 1) * gx) / 2, y0 = 40;
  const tiles = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) tiles.push([x0 + c * (W0 + gx), y0 + r * (H0 + gy)]);
  const k = Math.floor(lt / hop); const cur = Math.floor(rnd(k, seed) * tiles.length);
  tiles.forEach(([x, y], i) => { const a = prog(lt, i * 0.03, i * 0.03 + 0.3);
    K.browser(g, x, y, W0, H0, '', a, 1);
    for (let j = 0; j < 3; j++) { g.fillStyle = `rgba(93,107,128,${0.6 * a})`; g.fillRect(x + 16, y + 60 + j * 14, (W0 - 40) * (0.4 + 0.6 * rnd(i * 3 + j, 8)), 6); }
    if (i === cur && lt > 0.3) { g.save(); g.strokeStyle = C.yel; g.lineWidth = 5; g.shadowColor = C.yel; g.shadowBlur = 16; g.beginPath(); g.roundRect(x - 4, y - 4, W0 + 8, H0 + 8, 16); g.stroke(); g.restore(); }
  });
  const [cx, cy] = tiles[cur]; const prev = tiles[Math.floor(rnd(k - 1, seed) * tiles.length)];
  const mp = E.outCubic(prog(lt - k * hop, 0, 0.25));
  K.cursor(g, lerp(prev[0], cx, mp) + W0 * 0.6, lerp(prev[1], cy, mp) + H0 * 0.55, 1);
  if (stampText && lt > tStamp) stamp(g, stampText, 540, 408, lt - tStamp, { color: stampColor, size: 46, rot: -0.05 });
};

// ---------- 8. recordFlash: a record page (rows key/value); row `flashRow` blinks red at tFlash, empty value + stamp at tStamp ----------
K.recordFlash = (g, lt, { url = 'record', rows = [['항목', '값']], flashRow = rows.length - 1, tFlash = 1, tStamp = 1.5,
  empty = '— 없음 —', stampText = '없음', color = C.red } = {}) => {
  K.browser(g, 240, 30, 600, 400, url, prog(lt, 0, 0.35));
  rows.forEach(([k, v], i) => { const y = 130 + i * 90; const a = prog(lt, 0.2 + i * 0.15, 0.5 + i * 0.15);
    txt(g, k, 280, y, { font: f(700, 32), color: C.dim, align: 'left', alpha: a });
    if (v) txt(g, v, 800, y, { font: f(800, 34), color: C.line, align: 'right', alpha: a });
    drawPoly(g, [[280, y + 32], [800, y + 32]], a, { width: 2, color: 'rgba(93,107,128,0.5)' }); });
  const fy = 130 + flashRow * 90;
  if (lt > tFlash - 0.1) { g.save(); g.globalAlpha = prog(lt, tFlash - 0.1, tFlash + 0.2) * (0.5 + 0.5 * Math.sin(lt * 10) ** 2); g.strokeStyle = color; g.lineWidth = 5; g.beginPath(); g.roundRect(268, fy - 30, 545, 64, 10); g.stroke(); g.restore(); }
  if (lt > tStamp) { if (empty) txt(g, empty, 700, fy, { font: f(900, 38), color }); if (stampText) stamp(g, stampText, 900, 120, lt - tStamp, { color, size: 70, rot: 0.12 }); }
};

// ---------- 9. versus: card A pops at tA, red X at tX, card B (highlighted) pops at tB ----------
K.versus = (g, lt, { heading = '', a = ['A', ''], b = ['B', ''], tA = 0.5, tX = 1, tB = 1.5, bColor = C.yel } = {}) => {
  const a1 = E.outBack(prog(lt, tA - 0.2, tA + 0.15)), a2 = E.outBack(prog(lt, tB - 0.2, tB + 0.15));
  if (a1 > 0) { g.save(); g.translate(300, 220); g.scale(a1, a1); K.panel(g, -200, -110, 400, 220, { fill: '#0b1220', stroke: C.dim });
    txt(g, a[0], 0, -30, { font: f(800, 46), color: C.line }); txt(g, a[1] || '', 0, 35, { font: f(800, 46), color: C.line }); g.restore(); }
  if (tX != null && lt > tX) { drawPoly(g, [[160, 120], [440, 320]], prog(lt, tX, tX + 0.25), { width: 12, color: C.red }); drawPoly(g, [[440, 120], [160, 320]], prog(lt, tX + 0.1, tX + 0.35), { width: 12, color: C.red }); }
  if (a2 > 0) { g.save(); g.translate(780, 220); g.scale(a2, a2); K.panel(g, -200, -110, 400, 220, { fill: '#0b1220', stroke: bColor, lw: 4 });
    txt(g, b[0], 0, -30, { font: f(800, 46), color: C.line }); txt(g, b[1] || '', 0, 35, { font: f(900, 46), color: bColor }); g.restore(); }
  if (heading) txt(g, heading, 540, 40, { font: f(700, 30), color: C.dim, alpha: prog(lt, 0, 0.3) });
};

// ---------- 10. folderDrop: an envelope sways down into a folder at tLand; glow + ping + typed note ----------
K.folderDrop = (g, lt, { folder = '스팸함', tLand = 1, note = '', color = C.green } = {}) => {
  const fx = 540, fy = 300; const glow = prog(lt, tLand, tLand + 0.2) * (1 - prog(lt, tLand + 0.6, tLand + 1.2));
  g.save(); g.shadowColor = color; g.shadowBlur = 40 * glow; g.fillStyle = '#1c2840'; g.strokeStyle = C.line; g.lineWidth = 4;
  g.beginPath(); g.moveTo(fx - 170, fy - 70); g.lineTo(fx - 70, fy - 70); g.lineTo(fx - 45, fy - 95); g.lineTo(fx + 170, fy - 95); g.lineTo(fx + 170, fy + 90); g.lineTo(fx - 170, fy + 90); g.closePath(); g.fill(); g.stroke(); g.restore();
  txt(g, folder, fx, fy + 10, { font: f(900, 56), color: C.line });
  const e = E.inCubic(prog(lt, 0.1, tLand)); const ey = lerp(-40, fy - 40, e);
  if (lt < tLand + 0.05) K.envelope(g, fx + Math.sin(lt * 5) * 30 * (1 - e), ey, 1.2, Math.sin(lt * 4) * 0.3 * (1 - e));
  if (lt > tLand) { ping(g, fx, fy, lt - tLand, { r1: 260, color }); if (note) txt(g, typewriter(note, prog(lt, tLand + 0.3, tLand + 0.9)), fx, 70, { font: f(800, 40), color }); }
};
K.spamDrop = K.folderDrop;   // alias

// ---------- 11. dateCounter: date A -> date B bar fills while a big number counts 0 -> value, lands at tLand ----------
K.dateCounter = (g, lt, { from = '시작', to = '끝', value = 72, unit = '일', tLand = 1.5, start = 0.2 } = {}) => {
  const p = E.inOutCubic(prog(lt, start, tLand + 0.2));
  drawPoly(g, [[140, 330], [940, 330]], prog(lt, 0, 0.3), { width: 4, color: C.dim });
  g.fillStyle = C.yel; g.fillRect(140, 318, 800 * p, 24);
  txt(g, from, 140, 380, { font: f(700, 30), color: C.line, align: 'left' });
  txt(g, to, 940, 380, { font: f(700, 30), color: p >= 1 ? C.red : C.dim, align: 'right' });
  const n = counter(0, value, p);
  g.save(); g.translate(540, 175); const b = 1 + 0.1 * Math.sin(Math.PI * prog(lt, tLand + 0.2, tLand + 0.5)); g.scale(b, b);
  txt(g, MS.comma(n) + unit, 0, 0, { font: f(900, 170, NUM), color: p >= 1 ? C.yel : C.line }); g.restore();
};

// ---------- 12. policeStamp: flashing red/blue light bar, a line, a big stamp at tStamp ----------
K.policeStamp = (g, lt, { line = '', stampText = '용납 불가', tStamp = 0.5, color = C.red } = {}) => {
  for (let i = 0; i < 2; i++) { const on = Math.floor(lt * 6 + i) % 2 === 0; g.save(); g.fillStyle = i ? C.blue : C.red; g.globalAlpha = on ? 0.95 : 0.25; g.shadowColor = g.fillStyle; g.shadowBlur = on ? 50 : 0;
    g.beginPath(); g.roundRect(380 + i * 170, 60, 150, 50, 20); g.fill(); g.restore(); }
  if (line) txt(g, line, 540, 180, { font: f(800, 44), color: C.line, alpha: prog(lt, 0, 0.3) });
  if (lt > tStamp) stamp(g, stampText, 540, 300, lt - tStamp, { color, size: 78, rot: -0.06 });
};

// ---------- 13. cableSnap: node A box —(data dots)— globe B; the cable snaps at tCut, stamp ----------
K.cableSnap = (g, lt, { a = '내부 테스트', b = '인터넷', tCut = 1.5, stampText = '차단', color = C.red } = {}) => {
  K.panel(g, 90, 150, 300, 150, { fill: '#0b1220', stroke: C.blue });
  txt(g, a, 240, 225, { font: f(800, 40), color: C.line });
  const gx = 830, gy = 225, R = 95; drawPoly(g, MS.circ(gx, gy, R, 48), prog(lt, 0, 0.5), { width: 4 });
  [[-0.5, 0.5], [0, 0], [0.5, -0.5]].forEach((q) => drawPoly(g, MS.circ(gx, gy, R * (1 - Math.abs(q[0])), 30, -Math.PI, 0).map(([x, y]) => [x, gy + (y - gy) * 0.35 + q[0] * R * 0.9]), prog(lt, 0.2, 0.6), { width: 2, color: C.dim }));
  drawPoly(g, [[gx, gy - R], [gx, gy + R]], prog(lt, 0.2, 0.6), { width: 2, color: C.dim });
  txt(g, b, gx, gy + R + 40, { font: f(700, 32), color: C.dim });
  const cut = lt > tCut; const gap = cut ? E.outBack(prog(lt, tCut, tCut + 0.3)) * 60 : 0;
  drawPoly(g, [[390, 225], [610 - gap, 225]], prog(lt, 0.1, 0.5), { width: 8, color: cut ? C.dim : C.blue });
  drawPoly(g, [[610 + gap, 225], [735, 225]], prog(lt, 0.1, 0.5), { width: 8, color: cut ? C.dim : C.blue });
  if (!cut) for (let i = 0; i < 6; i++) { const x = 390 + (((lt * 220 + i * 60) % 345)); g.fillStyle = C.yel; g.beginPath(); g.arc(x, 225, 6, 0, 7); g.fill(); }
  else { if (stampText) stamp(g, stampText, 540, 380, lt - tCut - 0.1, { color, size: 60, rot: -0.04 }); ping(g, 610, 225, lt - tCut, { r1: 150, color }); }
};

// ---------- 14. questionButton: AI chip, cursor glides to a big button, button pulses from tPress; question on top ----------
K.questionButton = (g, lt, { question = '여러분이라면?', button = '제출', tPress = 1.4, chipLabel = 'AI', pressCursor = false } = {}) => {
  K.chip(g, 250, 230, 90, 0.5 + 0.5 * Math.sin(lt * 5), C.blue, chipLabel);
  const press = 0.5 + 0.5 * Math.sin(lt * 7);
  K.button(g, 680, 230, 300, 100, button, lt > tPress ? press * 0.6 : 0);
  if (lt > tPress) ping(g, 680, 230, lt - tPress, { r1: 260, every: 0.9 });
  const cp = E.inOutCubic(prog(lt, 0.2, tPress));
  K.cursor(g, lerp(300, 700, cp), 250, 1.4 * (pressCursor ? K.pressScale(lt, tPress) : 1));
  txt(g, question, 540, 80, { font: f(900, 56), color: C.yel, alpha: prog(lt, 0.1, 0.4) });
};

// ---------- 15. commentPoll: glowing comment bubble with kinetic "A vs B" ----------
K.commentPoll = (g, lt, { options = ['예', 'vs', '아니오'], colors = [C.green, C.dim, C.red], delay = 0.2, size = 60 } = {}) => {
  const sh = MS.shape('chat', 540, 210, 230);
  drawPoly(g, sh.outline[0], prog(lt, 0, 0.5), { width: 6, color: C.yel, glow: 12 });
  kinetic(g, options, 540, 180, lt - delay, { font: f(900, size), colors });
};
// ---------- 16. morphCard: ONE rounded card morphs between UI states (search bar -> modal -> chart -> button) ----------
// Geometry (x, y, w, h, radius) follows a closed-form spring from core/web/timing.js (opts.spring: 'snappy' | 'gentle' |
// 'bouncy' | {zeta, f} | 'cubic' = old inOutCubic over 0.45 s, for comparisons); the contents crossfade inside the card
// (old out over 0.15 s, new in 0.08-0.30 s after the switch) and never move while readable. State i starts at opts.tS<i>
// (time spec, scene-relative after planScenes; default i * 1.4 s). Colours: design tokens (MS.T.roles) when present;
// MS.T.radius (number) replaces the corner radius of box states (modal, chart), pills keep theirs.
// opts: { states: ['search', 'modal', 'chart', 'button'] | [{kind, w, h, r, cx, cy, ...content opts}], tS1, tS2, tS3,
//         spring, query, title, lines, bars, label, enter (seconds of the pop-in, default 0.35) }
const MORPH_GEO = { search: { w: 640, h: 96, r: 48 }, modal: { w: 720, h: 330, r: 28 }, chart: { w: 720, h: 330, r: 20 },
  button: { w: 340, h: 110, r: 55 }, chip: { w: 220, h: 72, r: 36 } };
const MORPH_DRAW = {
  search: (g, b, a, lt, o, P) => {
    const cy = b.y + b.h / 2, x0 = b.x + 34;
    g.globalAlpha = a; g.strokeStyle = P.muted; g.lineWidth = 5;
    g.beginPath(); g.arc(x0 + 14, cy - 4, 14, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x0 + 24, cy + 6); g.lineTo(x0 + 36, cy + 18); g.stroke();
    const q = o.query || 'AI에게 물어보기…'; const n = Math.floor(clamp((lt - 0.2) / 0.9) * q.length);
    txt(g, q.slice(0, Math.max(n, 0)), x0 + 60, cy, { font: f(600, 34), color: P.text, align: 'left', alpha: a });
    g.font = f(600, 34); const tw = g.measureText(q.slice(0, Math.max(n, 0))).width;
    if (Math.floor(lt * 2.5) % 2 === 0) { g.globalAlpha = a; g.fillStyle = P.accent; g.fillRect(x0 + 64 + tw, cy - 20, 4, 40); }   // caret (pure in lt)
  },
  modal: (g, b, a, lt, o, P) => {
    g.globalAlpha = a; g.fillStyle = P.accent; g.beginPath(); g.roundRect(b.x, b.y, b.w, 64, [b.r, b.r, 0, 0]); g.fill();
    txt(g, o.title || '답변', b.x + 32, b.y + 33, { font: f(800, 30), color: P.onAccent, align: 'left', alpha: a });
    txt(g, '×', b.x + b.w - 36, b.y + 31, { font: f(700, 40), color: P.onAccent, alpha: a });
    const L = o.lines || [0.92, 0.78, 0.86, 0.55];
    L.forEach((w, i) => { const k = clamp((lt - 0.12 - i * 0.07) / 0.25); g.globalAlpha = a * k; g.fillStyle = P.muted;
      g.beginPath(); g.roundRect(b.x + 32, b.y + 96 + i * 52, (b.w - 64) * w, 22, 11); g.fill(); });
  },
  chart: (g, b, a, lt, o, P) => {
    const V = o.bars || [0.35, 0.55, 0.48, 0.8, 1.0]; const n = V.length; const pad = 44, bw = (b.w - pad * 2) / n * 0.62;
    const base = b.y + b.h - 40, top = b.y + 56;
    g.globalAlpha = a; g.strokeStyle = P.muted; g.lineWidth = 3; g.beginPath(); g.moveTo(b.x + pad, base); g.lineTo(b.x + b.w - pad, base); g.stroke();
    if (o.chartTitle) txt(g, o.chartTitle, b.x + pad, b.y + 34, { font: f(800, 26), color: P.text, align: 'left', alpha: a });
    V.forEach((v, i) => { const k = MS.springAt ? MS.springAt(lt, 0.1 + i * 0.08, 'snappy') : clamp((lt - 0.1 - i * 0.08) / 0.4);
      const h = (base - top) * v * k; const x = b.x + pad + (i + 0.19) * (b.w - pad * 2) / n;
      g.fillStyle = i === n - 1 ? P.accent : P.muted; g.beginPath(); g.roundRect(x, base - h, bw, h, [8, 8, 0, 0]); g.fill(); });
  },
  button: (g, b, a, lt, o, P) => {
    g.globalAlpha = a; g.fillStyle = P.accent; g.beginPath(); g.roundRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12, Math.max(0, b.r - 6)); g.fill();
    txt(g, o.label || '실행', b.x + b.w / 2, b.y + b.h / 2 + 2, { font: f(900, 40), color: P.onAccent, alpha: a });
  },
  chip: (g, b, a, lt, o, P) => { txt(g, o.chip || 'AI', b.x + b.w / 2, b.y + b.h / 2 + 2, { font: f(900, 34, NUM), color: P.accent, alpha: a }); },
};
const PILL = { search: 1, button: 1, chip: 1 };
K.MORPH_DRAW = MORPH_DRAW; K.MORPH_GEO = MORPH_GEO;   // extend with your own states
K.morphCard = (g, lt, o = {}) => {
  const R = (MS.T && MS.T.roles) || {};
  const P = { surface: R.surface || '#eef2f7', text: R.text || '#0f1827', muted: R.muted || '#9aa7ba', accent: R.accent || C.blue,
    onAccent: R.onAccent || '#ffffff', border: R.border || 'rgba(255,255,255,0)' };
  const TR = MS.T && typeof MS.T.radius === 'number' ? MS.T.radius : null;   // tokens radius: box states only, pills stay pills
  const st = (o.states || ['search', 'modal', 'chart', 'button']).map((s) => (typeof s === 'string' ? { kind: s } : s))
    .map((s) => ({ cx: o.cx ?? 540, cy: o.cy ?? 250, ...MORPH_GEO[s.kind], ...(TR != null && !PILL[s.kind] ? { r: TR } : {}), ...s }));
  const T = st.map((s, i) => (i === 0 ? 0 : o['tS' + i] ?? i * 1.4));
  let i = 0; for (let k = 1; k < st.length; k++) if (lt >= T[k]) i = k;
  const sp = o.spring || 'snappy';
  const ease = (t0) => (sp === 'cubic' ? E.inOutCubic(prog(lt, t0, t0 + 0.45)) : MS.springAt(lt, t0, sp));
  const A = st[Math.max(0, i - 1)], B = st[i], k = i === 0 ? 1 : ease(T[i]);
  const L = (key) => lerp(A[key], B[key], k);
  const pop = sp === 'cubic' ? E.outCubic(prog(lt, 0, o.enter ?? 0.35)) : MS.springAt(lt, 0, sp);   // entrance scale
  const w = L('w') * (0.85 + 0.15 * pop), h = L('h') * (0.85 + 0.15 * pop), r = Math.max(0, Math.min(L('r'), w / 2, h / 2));
  const b = { x: L('cx') - w / 2, y: L('cy') - h / 2, w, h, r };
  g.save(); g.globalAlpha = clamp(lt / 0.12);
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.roundRect(b.x + 6, b.y + 12, w, h, r); g.fill();   // flat drop shadow, no glow
  g.fillStyle = P.surface; g.beginPath(); g.roundRect(b.x, b.y, w, h, r); g.fill();
  g.clip();
  const sw = i === 0 ? -1 : T[i];
  const aOut = i === 0 ? 0 : 1 - prog(lt, sw, sw + 0.15), aIn = i === 0 ? 1 : prog(lt, sw + 0.08, sw + 0.3);
  const cur = { ...b, w: B.w, h: B.h, x: B.cx - B.w / 2, y: B.cy - B.h / 2, r: B.r };   // contents are laid out on the TARGET box (no squish)
  if (aOut > 0) { g.save(); MORPH_DRAW[A.kind](g, { ...b, w: A.w, h: A.h, x: A.cx - A.w / 2, y: A.cy - A.h / 2, r: A.r }, aOut, lt - (i > 1 ? T[i - 1] : 0), { ...o, ...A }, P); g.restore(); }
  if (aIn > 0) { g.save(); MORPH_DRAW[B.kind](g, cur, aIn, lt - (i === 0 ? 0 : T[i]), { ...o, ...B }, P); g.restore(); }
  g.restore();
};
})();
