// capture.js — theme + components for the "capture" style (트윗·기사 캡처형). Loaded after motion.js + kit.js.
// Real sources (articles, official announcements, statements, X posts) are RE-TYPESET as clean light cards on a
// dark backdrop — no screenshots, no logos (outlet / company names are plain text). The chosen sentence gets a
// yellow highlighter swipe while the camera pans/zooms into it; cards stack in from below; a source label is always
// visible. Everything is a pure function of time (deterministic).
//
// Text rules (also in styles/capture/NOTES.md): card text must be VERBATIM from the source (keep curly quotes and
// punctuation); mark skipped text with a separate '[…]' paragraph; X cards only for posts verified through the x tools,
// metrics only as fetched (+ note the fetch time). Korean goes in the translation chip (kr), with the short original
// English phrase (en) kept under it.
//
// Scene pattern (scenes.js):
//   const CARDS = { inq: { kind: 'article', outlet: 'The Philadelphia Inquirer', headline: '…', body: ['…'] }, … };
//   scenes: (M) => CAP.scenes(M, [
//     { start: 's0', source: 'The Philadelphia Inquirer · 2026.10.09', card: CARDS.inq,
//       marks: [{ text: 'exact substring of the card', at: 'w2', kr: '한국어 번역', en: 'short original phrase' }] },
//     { start: 's1', card: CARDS.inq, cont: true, marks: [...] },   // cont: same card keeps going (camera scrolls)
//     { start: 's13', fan: ['inq', 'ppd', ...], kr: '출처 5곳' },     // finale: all sources fanned out
//   ])
// Card kinds: article | blog (company announcement / report) | tweet | statement (press release) | quote.
// Times (start / at) use MS.at specs from kit.js: 'w44' word, 's3' sentence (0-based), 'word#1', seconds, offsets.
(function () {
const M = window.MS; if (!M) throw new Error('load motion.js before capture.js');
const { clamp, lerp, prog, E } = M;
const CAP = (window.CAP = {});
CAP.C = { bg: '#0c0e12', stage: '#14171d', paper: '#fbfaf6', white: '#ffffff', ink: '#16181d', body: '#24272e', gray: '#6b7079',
  light: '#9aa0a8', rule: '#e3e1da', chrome: '#eceae4', hl: 'rgba(255,214,10,0.62)', yel: '#ffd60a', link: '#1d64c8',
  navy: '#1e2836', chip: 'rgba(14,16,21,0.94)' };
const PRET = (w, s) => `${w} ${s}px 'Pret', sans-serif`;
const SERIF = (s) => `400 ${s}px 'Serif', 'Pret', serif`;
CAP.W = 900;                                     // card width in world units (tweet / quote cards are narrower)

// ---------- text layout ----------
let _mc = null;
const mctx = () => (_mc = _mc || document.createElement('canvas').getContext('2d'));
function mw(font, s) { const g = mctx(); g.font = font; return g.measureText(s).width; }
// wrap text into lines; each line keeps its start index in the paragraph string (for highlights)
function wrap(text, font, maxw) {
  const words = text.split(' '); const lines = []; let cur = '', start = 0, pos = 0;
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (cur && mw(font, test) > maxw) { lines.push({ text: cur, start }); start = pos; cur = w; } else cur = test;
    pos += w.length + 1;
  }
  if (cur) lines.push({ text: cur, start });
  return lines;
}
// Layout builder: items are drawn in order; `flow` blocks are searchable for marks.
function LB(w) {
  const o = { w, y: 0, items: [], blocks: [] };
  o.text = (s, x, y, font, color, align = 'left') => o.items.push({ t: 'text', s, x, y, font, color, align });
  o.rect = (x, y, w2, h, color, r = 0) => o.items.push({ t: 'rect', x, y, w: w2, h, color, r });
  o.fn = (f) => o.items.push({ t: 'fn', f });
  o.flow = (s, x, maxw, font, size, lh, color, extra = {}) => {
    const lines = wrap(s, font, maxw); const b = { s, font, size, lines: [] };
    for (const ln of lines) { o.y += lh; b.lines.push({ ...ln, x, y: o.y - (lh - size) * 0.5 - size * 0.18 }); }
    for (const ln of b.lines) o.text(ln.text, ln.x, ln.y, font, color);
    if (extra.bar) o.rect(x - 22, b.lines[0].y - size * 0.95, 5, (b.lines.length - 1) * lh + size * 1.25, extra.bar, 2);
    o.blocks.push(b); return b;
  };
  o.gap = (h) => { o.y += h; };
  o.hr = (x0, x1, color = CAP.C.rule, th = 2) => { o.rect(x0, o.y, x1 - x0, th, color); o.y += th; };
  return o;
}
function chromeBar(o, url) {
  o.rect(0, 0, o.w, 58, CAP.C.chrome);
  for (let i = 0; i < 3; i++) o.fn((g) => { g.fillStyle = '#c9c6bd'; g.beginPath(); g.arc(30 + i * 24, 29, 7, 0, 7); g.fill(); });
  o.rect(120, 13, o.w - 150, 32, '#fff', 16);
  o.fn((g) => {            // padlock glyph (generic)
    g.strokeStyle = '#8b8f97'; g.lineWidth = 2.2; g.beginPath(); g.arc(146, 25, 5, Math.PI, 0); g.stroke();
    g.fillStyle = '#8b8f97'; g.fillRect(139.5, 25, 13, 10);
  });
  o.text(url || '', 164, 36, PRET(500, 19), '#5b6069');
  o.y = 58;
}
function paras(o, list, x, maxw, font, size, lh, color, gap) {
  for (const p of list || []) {
    if (p === '[…]' || p === '…') { o.gap(gap * 0.6); o.text('[…]', o.w / 2, o.y + size, PRET(600, size * 0.85), CAP.C.light, 'center'); o.y += size * 1.3 + gap * 0.6; continue; }
    if (p.startsWith('> ')) { o.flow(p.slice(2), x + 24, maxw - 24, font, size, lh, CAP.C.ink, { bar: CAP.C.light }); o.gap(gap); continue; }
    o.flow(p, x, maxw, font, size, lh, color); o.gap(gap);
  }
}
const KIND = {
  article(c) {
    const o = LB(c.w || CAP.W); const P = 54, mx = o.w - 2 * P; chromeBar(o, c.url);
    o.gap(46); o.text(c.outlet || '', o.w / 2, o.y, SERIF(30), CAP.C.ink, 'center'); o.gap(20); o.hr(P, o.w - P, CAP.C.ink, 2);
    if (c.section) { o.gap(34); o.text(c.section.toUpperCase(), P, o.y, PRET(800, 17), CAP.C.gray); }
    o.gap(14); o.flow(c.headline || '', P, mx, SERIF(c.hsize || 44), c.hsize || 44, (c.hsize || 44) * 1.32, CAP.C.ink);
    if (c.deck) { o.gap(10); o.flow(c.deck, P, mx, PRET(500, 25), 25, 37, CAP.C.gray); }
    o.gap(26);
    if (c.byline) { o.text(c.byline, P, o.y + 20, PRET(700, 21), CAP.C.ink); }
    if (c.date) { const bx = c.byline ? P + mw(PRET(700, 21), c.byline) + 18 : P; o.text(c.date, bx, o.y + 20, PRET(500, 21), CAP.C.gray); }
    o.gap(42); o.hr(P, o.w - P); o.gap(14);
    paras(o, c.body, P, mx, PRET(400, 27), 27, 42, CAP.C.body, 18);
    o.gap(30); return o;
  },
  blog(c) {
    const o = LB(c.w || CAP.W); const P = 58, mx = o.w - 2 * P; chromeBar(o, c.url);
    o.gap(52); o.text(c.org || '', P, o.y, PRET(800, 25), CAP.C.ink);
    if (c.kicker) { const x = P + mw(PRET(800, 25), c.org || '') + 16; o.text('·  ' + c.kicker, x, o.y, PRET(600, 22), CAP.C.gray); }
    o.gap(18); o.flow(c.title || '', P, mx, PRET(800, c.tsize || 42), c.tsize || 42, (c.tsize || 42) * 1.25, CAP.C.ink);
    if (c.date) { o.gap(14); o.text(c.date, P, o.y + 20, PRET(500, 21), CAP.C.gray); o.gap(24); }
    o.gap(24); o.hr(P, o.w - P); o.gap(14);
    paras(o, c.body, P, mx, PRET(400, 27), 27, 42, CAP.C.body, 18);
    o.gap(30); return o;
  },
  statement(c) {
    const o = LB(c.w || CAP.W); const P = 58, mx = o.w - 2 * P;
    o.rect(0, 0, o.w, 112, CAP.C.navy);
    o.text((c.org || '').toUpperCase(), P, 52, PRET(800, 24), '#ffffff');
    o.text(c.title || 'Statement', P, 88, PRET(500, 21), 'rgba(255,255,255,0.72)');
    if (c.date) o.text(c.date, o.w - P, 88, PRET(500, 21), 'rgba(255,255,255,0.72)', 'right');
    o.y = 112; o.gap(24);
    if (c.headline) { o.flow(c.headline, P, mx, PRET(800, 32), 32, 42, CAP.C.ink); o.gap(18); o.hr(P, o.w - P); o.gap(10); }
    paras(o, c.body, P, mx, PRET(400, 27), 27, 42, CAP.C.body, 18);
    if (c.via) { o.gap(4); o.hr(P, o.w - P); o.text(c.via, P, o.y + 36, PRET(500, 19), CAP.C.gray); o.gap(52); }
    o.gap(20); return o;
  },
  quote(c) {
    const o = LB(c.w || 860); const P = 64, mx = o.w - 2 * P;
    o.text('“', P - 8, 118, SERIF(150), '#d8d4c8'); o.y = 76;
    o.flow(c.quote || '', P, mx, SERIF(c.qsize || 36), c.qsize || 36, (c.qsize || 36) * 1.45, CAP.C.ink);
    o.gap(30); o.rect(P, o.y, 46, 4, CAP.C.ink); o.gap(40);
    o.text('— ' + (c.who || ''), P, o.y, PRET(800, 25), CAP.C.ink);
    if (c.role) { o.gap(32); o.text(c.role, P, o.y, PRET(500, 21), CAP.C.gray); }
    o.gap(44); return o;
  },
  tweet(c) {
    const o = LB(c.w || 860); const P = 40, mx = o.w - 2 * P;
    o.fn((g) => {           // generic avatar: initial in a circle (no profile image, no logo)
      g.fillStyle = c.avatar || '#2a2d33'; g.beginPath(); g.arc(P + 34, 70, 34, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = PRET(800, 32); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((c.name || '?').trim()[0], P + 34, 72);
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    });
    o.text(c.name || '', P + 84, 64, PRET(800, 27), '#0f1419');
    if (c.verified) {
      const x = P + 84 + mw(PRET(800, 27), c.name || '') + 18;
      o.fn((g) => { g.fillStyle = c.verified === 'business' ? '#c9a227' : '#1d9bf0'; g.beginPath(); g.arc(x, 55, 12, 0, 7); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 5.5, 55); g.lineTo(x - 1.5, 59.5); g.lineTo(x + 6, 50.5); g.stroke(); });
    }
    o.text('@' + (c.handle || ''), P + 84, 96, PRET(500, 23), '#536471');
    o.y = 118;
    const tx = String(c.text || '').split(/\n\s*\n/);
    for (const p of tx) {
      if (c.link && p.includes(c.link.url)) {
        const pre = p.replace(c.link.url, '').trimEnd(); o.y += 4;
        const f = PRET(500, 28); o.text(pre, P, o.y + 30, f, '#0f1419'); o.text(c.link.display, P + mw(f, pre + ' '), o.y + 30, f, CAP.C.link);
        o.blocks.push({ s: pre, font: f, size: 28, lines: [{ text: pre, start: 0, x: P, y: o.y + 30 }] }); o.y += 42 + 16; continue;
      }
      o.flow(p.trim(), P, mx, PRET(500, 28), 28, 41, '#0f1419'); o.gap(16);
    }
    o.gap(4); o.text(c.date || '', P, o.y + 24, PRET(500, 21), '#536471'); o.gap(44);
    if (c.metrics) {
      o.hr(P, o.w - P, '#e6e9ec'); o.gap(16); let x = P;
      for (const [k, v] of c.metrics) { o.text(v, x, o.y + 22, PRET(800, 22), '#0f1419'); x += mw(PRET(800, 22), v) + 8; o.text(k, x, o.y + 22, PRET(500, 21), '#536471'); x += mw(PRET(500, 21), k) + 26; }
      o.gap(34); if (c.metricsNote) { o.text(c.metricsNote, P, o.y + 18, PRET(500, 17), '#8b98a5'); o.gap(26); }
    }
    o.gap(18); return o;
  },
};
const _lay = new WeakMap();
CAP.layout = (c) => { let o = _lay.get(c); if (!o) { o = (KIND[c.kind] || KIND.article)(c); o.h = Math.ceil(o.y); _lay.set(c, o); } return o; };

// highlight rectangles (card coords) for an exact substring; nth = which occurrence
CAP.find = (c, needle, nth = 0) => {
  const o = CAP.layout(c); let n = 0;
  for (const b of o.blocks) {
    let from = 0, i;
    while ((i = b.s.indexOf(needle, from)) >= 0) {
      if (n++ === nth) {
        const a = i, z = i + needle.length; const rs = [];
        for (const ln of b.lines) {
          const ls = ln.start, le = ln.start + ln.text.length; if (z <= ls || a >= le) continue;
          const a1 = Math.max(a, ls) - ls, z1 = Math.min(z, le) - ls;
          const x0 = ln.x + mw(b.font, ln.text.slice(0, a1)), x1 = ln.x + mw(b.font, ln.text.slice(0, z1));
          rs.push({ x: x0 - 5, y: ln.y - b.size * 0.86, w: x1 - x0 + 10, h: b.size * 1.16 });
        }
        return rs;
      }
      from = i + 1;
    }
  }
  console.warn('CAP.find: not on card:', needle); return [];
};
const bbox = (rs) => { if (!rs.length) return null; const x0 = Math.min(...rs.map((r) => r.x)), y0 = Math.min(...rs.map((r) => r.y));
  return { x: x0, y: y0, w: Math.max(...rs.map((r) => r.x + r.w)) - x0, h: Math.max(...rs.map((r) => r.y + r.h)) - y0 }; };

// ---------- drawing ----------
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
// highlighter swipe over rects, p 0..1 (swipes line by line, slightly uneven edges)
CAP.swipe = (g, rs, p, { color = CAP.C.hl, seed = 3 } = {}) => {
  if (p <= 0 || !rs.length) return; const tot = rs.reduce((s, r) => s + r.w, 0); let left = p * tot;
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = color;
  rs.forEach((r, i) => {
    const w = Math.min(r.w, left); left -= w; if (w <= 0) return;
    const j = (k) => (M.rnd ? (M.rnd(i * 7 + k, seed) - 0.5) * 5 : 0);
    g.beginPath(); g.moveTo(r.x + j(1), r.y + j(2)); g.lineTo(r.x + w + j(3), r.y + 2 + j(4)); g.lineTo(r.x + w + j(5), r.y + r.h + j(6)); g.lineTo(r.x + j(7), r.y + r.h - 2 + j(8)); g.closePath(); g.fill();
  });
  g.restore();
};
// draw a whole card at the current transform (card coords), with marks [{rs, p}]
CAP.card = (g, c, marks = [], { shadow = true } = {}) => {
  const o = CAP.layout(c);
  g.save();
  if (shadow) { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 40; g.shadowOffsetY = 14; }
  g.fillStyle = c.kind === 'tweet' || c.kind === 'quote' ? CAP.C.white : CAP.C.paper; rr(g, 0, 0, o.w, o.h, 22); g.fill();
  g.restore();
  g.save(); rr(g, 0, 0, o.w, o.h, 22); g.clip();
  for (const it of o.items) {
    if (it.t === 'text') { g.font = it.font; g.fillStyle = it.color; g.textAlign = it.align; g.textBaseline = 'alphabetic'; g.fillText(it.s, it.x, it.y); }
    else if (it.t === 'rect') { g.fillStyle = it.color; if (it.r) { rr(g, it.x, it.y, it.w, it.h, it.r); g.fill(); } else g.fillRect(it.x, it.y, it.w, it.h); }
    else it.f(g);
  }
  for (const m of marks) CAP.swipe(g, m.rs, m.p, { seed: m.seed || 3 });
  g.restore(); g.textAlign = 'left';
};

// ---------- camera ----------
// viewport on the stage (stage units). marks leave room for the translation chip below.
CAP.V = { full: { x: 40, y: 34, w: 1000, h: 414 }, mark: { x: 40, y: 30, w: 1000, h: 300 } };
CAP.overview = (c, y = 0) => { const o = CAP.layout(c); const w = o.w + 90; return { x: -45, y: y - 40, w, h: w * CAP.V.full.h / CAP.V.full.w, v: 'full' }; };
CAP.focus = (c, rs, { minW = 560, pad = 40 } = {}) => {
  const o = CAP.layout(c); const b = bbox(rs); if (!b) return CAP.overview(c);
  const V = CAP.V.mark; const ar = V.w / V.h;
  let w = Math.max(minW, b.w + 2 * pad), h = w / ar; if (b.h + 2 * pad > h) { h = b.h + 2 * pad; w = h * ar; }
  w = Math.min(w, o.w + 90); h = Math.max(h, w / ar);
  let cx = b.x + b.w / 2; cx = clamp(cx, w / 2 - 45, o.w + 45 - w / 2);
  return { x: cx - w / 2, y: b.y + b.h / 2 - h / 2, w, h, v: 'mark' };
};
function mixRect(a, b, e) {
  const la = Math.log(a.w), lb = Math.log(b.w); const w = Math.exp(lerp(la, lb, e));
  const cx = lerp(a.x + a.w / 2, b.x + b.w / 2, e), cy = lerp(a.y + a.h / 2, b.y + b.h / 2, e);
  const va = CAP.V[a.v || 'full'], vb = CAP.V[b.v || 'full'];
  const V = { x: lerp(va.x, vb.x, e), y: lerp(va.y, vb.y, e), w: lerp(va.w, vb.w, e), h: lerp(va.h, vb.h, e) };
  return { cx, cy, w, V };
}
// apply camera so that world rect maps into its viewport; drift = slow extra zoom factor (1 = none)
function applyCam(g, cam, drift = 1) {
  const s = (cam.V.w / cam.w) * drift; g.translate(cam.V.x + cam.V.w / 2, cam.V.y + cam.V.h / 2); g.scale(s, s); g.translate(-cam.cx, -cam.cy);
}
// camera track: keys [{t, rect}] -> moves over `dur` ending at each key time
function camAt(keys, lt, dur = 0.6) {
  let cur = keys[0].rect, t0 = keys[0].t;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i]; const e = E.inOutCubic(prog(lt, k.t - dur, k.t));
    if (e <= 0) break; cur = e >= 1 ? k.rect : { __mix: [cur, k.rect, e] }; t0 = k.t; if (e < 1) break;
  }
  const m = cur.__mix ? mixRect(cur.__mix[0], cur.__mix[1], cur.__mix[2]) : mixRect(cur, cur, 0);
  return { cam: m, since: lt - t0 };
}

// ---------- translation chip (stage space) ----------
CAP.chip = (g, kr, en, p, { y = 446, maxw = 1000 } = {}) => {
  if (p <= 0) return; const e = E.outCubic(clamp(p));
  const f1 = PRET(800, 40), f2 = PRET(600, 26);
  const krL = wrap(kr || '', f1, maxw - 70); const enS = en ? `“${en}”` : '';
  const w = Math.min(maxw, Math.max(...krL.map((l) => mw(f1, l.text)), enS ? mw(f2, enS) : 0) + 70);
  const h = krL.length * 50 + (enS ? 38 : 0) + 28; const x = 540 - w / 2, y0 = y - h + (1 - e) * 16;
  g.save(); g.globalAlpha = e;
  g.fillStyle = CAP.C.chip; rr(g, x, y0, w, h, 14); g.fill(); g.fillStyle = CAP.C.yel; rr(g, x, y0, 8, h, [14, 0, 0, 14]); g.fill();
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  krL.forEach((l, i) => { g.font = f1; g.fillStyle = '#fff'; g.fillText(l.text, x + 38, y0 + 54 + i * 50); });
  if (enS) { g.font = f2; g.fillStyle = CAP.C.yel; g.fillText(enS, x + 38, y0 + 54 + krL.length * 50 - 6); }
  g.restore();
};

// ---------- source label (frame space, always visible) ----------
CAP.sourceTrack = [];
CAP.sourceAt = (t) => { let s = null; for (const x of CAP.sourceTrack) if (x.t <= t + 1e-6) s = x; return s; };
CAP.drawSource = (ctx, t, L) => {
  const cur = CAP.sourceAt(t); if (!cur || !cur.text) return;
  const p = E.outCubic(prog(t, cur.t, cur.t + 0.3)); const land = M.format === 'landscape';
  const f1 = PRET(800, land ? 24 : 30), f2 = PRET(600, land ? 24 : 30);
  const lab = '출처', w1 = mw(f1, lab), w2 = mw(f2, cur.text); const pad = land ? 18 : 22, gap = land ? 14 : 18;
  const w = pad * 2 + w1 + gap + w2, h = land ? 46 : 58;
  const x = land ? 40 : 540 - w / 2, y = land ? L.H - 40 - h : (L.label || 1224) - h / 2;
  ctx.save(); ctx.globalAlpha = 0.25 + 0.75 * p;
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = f1; ctx.fillStyle = CAP.C.yel; ctx.fillText(lab, x + pad, y + h / 2 + 1);
  ctx.font = f2; ctx.fillStyle = '#f2f2f2'; ctx.fillText(cur.text, x + pad + w1 + gap, y + h / 2 + 1 + (1 - p) * 6);
  ctx.restore();
};

// ---------- scenes from a plan ----------
// item: { start, card, source, marks:[{text, nth, at, kr, en, minW}], cont, enter (s, default 0.5; 0 = already there),
//         view: 'top' | number (card y for the opening view), hold (s after the last mark before chip hides: default keeps),
//         label } | finale: { start, fan: [card,...], kr, en, source }
CAP.scenes = (Mx, items) => {
  const out = []; CAP.sourceTrack = []; let prev = null;
  items.forEach((it, i) => {
    const start = M.at(it.start ?? 0);
    if (it.source !== undefined || !prev) CAP.sourceTrack.push({ t: start, text: it.source || '' });
    if (it.fan) {
      const under = prev; const kt = start + 0.3;
      out.push({ id: i + 1, start, label: it.label || '', tr: 'cut', key: kt, draw(g, lt) { CAP.fan(g, lt, it, under); } });
      prev = null; return;
    }
    const c = it.card; const marks = (it.marks || []).map((m) => ({ ...m, t: M.at(m.at) - start, rs: CAP.find(c, m.text, m.nth || 0) }));
    const carried = it.cont && prev && prev.card === c ? prev.allMarks : [];
    const open = it.cont && prev && prev.card === c ? prev.lastRect : CAP.overview(c, typeof it.view === 'number' ? it.view : 0);
    const keys = [{ t: 0, rect: open }, ...marks.map((m) => ({ t: m.t + 0.3, rect: CAP.focus(c, m.rs, { minW: m.minW || 560 }) }))];
    if (it.out != null) keys.push({ t: M.at(it.out) - start, rect: CAP.overview(c, typeof it.outY === 'number' ? it.outY : 0) });
    const under = it.cont && prev && prev.card === c ? null : prev;
    const enter = it.cont && !under ? 0 : (it.enter ?? (i === 0 ? 0 : 0.5));
    const base = it.cont && prev && prev.card === c ? prev.base + (start - prev.start) : 0;
    const next = items[i + 1]; const endT = base + (next ? M.at(next.start ?? 0) - start : 3);
    const me = { card: c, keys, start, base, endT, allMarks: [...carried, ...marks.map((m) => ({ ...m, full: true }))], lastRect: keys[keys.length - 1].rect };
    out.push({ id: i + 1, start, label: it.label || '', tr: 'cut', key: marks.length ? start + marks[0].t : start,
      draw(g, lt) { CAP.shot(g, lt, { card: c, keys, marks, carried, under, enter, base }); } });
    prev = me;
  });
  return out;
};
// one shot: optional previous card underneath (stack), card enters from below, camera track, swipes, chip
CAP.drift = (x) => Math.min(1.08, 1 + 0.012 * x);   // slow continuous push-in (never resets inside a card run)
CAP.shot = (g, lt, { card, keys, marks, carried = [], under = null, enter = 0.5, base = 0 }) => {
  const pe = enter > 0 ? E.outCubic(prog(lt, 0, enter)) : 1;
  if (under && pe < 1) {
    g.save(); const s = 1 - 0.07 * pe; g.translate(540, 260); g.scale(s, s); g.translate(-540, -260);
    applyCam(g, mixRect(under.lastRect, under.lastRect, 0), CAP.drift(under.endT)); CAP.card(g, under.card, under.allMarks.map((m) => ({ rs: m.rs, p: 1 })));
    g.restore(); g.fillStyle = `rgba(8,9,12,${0.6 * pe})`; g.fillRect(0, 0, 1080, 608);
  }
  const { cam } = camAt(keys, lt);
  const drift = CAP.drift(base + lt);
  g.save();
  if (pe < 1) { g.translate(540, 300 + (1 - pe) * 640); g.rotate((1 - pe) * -0.06); g.translate(-540, -300); }
  applyCam(g, cam, drift);
  const ms = [...carried.map((m) => ({ rs: m.rs, p: 1 })), ...marks.map((m, i) => ({ rs: m.rs, p: E.inOutSine(prog(lt, m.t + 0.15, m.t + 0.15 + (m.dur || 0.55))), seed: i + 5 }))];
  CAP.card(g, card, ms);
  g.restore();
  CAP.scrim(g);
  // translation chip: the latest mark whose chip time has come
  let cur = null; for (const m of marks) if (lt >= m.t + 0.5 && (m.kr || m.en)) cur = m;
  if (cur && cur.chip !== false) CAP.chip(g, cur.kr, cur.en, prog(lt, cur.t + 0.5, cur.t + 0.8));
};
// dark fade over the lower stage so the chip + subtitles never sit on card text
CAP.scrim = (g, y0 = 318, y1 = 452) => {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(16,18,23,0)'); gr.addColorStop(1, 'rgba(16,18,23,0.94)');
  g.fillStyle = gr; g.fillRect(0, y0, 1080, y1 - y0); g.fillStyle = 'rgba(16,18,23,0.94)'; g.fillRect(0, y1, 1080, 608 - y1);
};
// finale: all source cards fanned out, dropping in one by one, then a chip
CAP.fan = (g, lt, it, under) => {
  const cards = it.fan; const n = cards.length; const sc = it.scale || 0.34;
  if (under) { const pe = E.outCubic(prog(lt, 0, 0.4)); g.save(); applyCam(g, mixRect(under.lastRect, under.lastRect, 0), CAP.drift(under.endT)); CAP.card(g, under.card, under.allMarks.map((m) => ({ rs: m.rs, p: 1 }))); g.restore();
    g.fillStyle = `rgba(8,9,12,${0.93 * pe})`; g.fillRect(0, 0, 1080, 608); }
  cards.forEach((c, i) => {
    const o = CAP.layout(c); const p = E.outBack ? E.outBack(prog(lt, 0.08 * i, 0.08 * i + 0.45)) : E.outCubic(prog(lt, 0.08 * i, 0.08 * i + 0.45));
    if (p <= 0) return;
    const cx = n === 1 ? 540 : lerp(150, 930, i / (n - 1)); const rot = (i - (n - 1) / 2) * 0.07;
    g.save(); g.translate(cx, 210 + (1 - p) * 500); g.rotate(rot); g.scale(sc, sc); g.translate(-o.w / 2, -Math.min(o.h, 820) / 2 + 60);
    g.beginPath(); g.rect(-60, -60, o.w + 120, Math.min(o.h, 820) + 120); g.clip();
    CAP.card(g, c, []); g.restore();
  });
  if (it.kr || it.en) CAP.chip(g, it.kr, it.en, prog(lt, 0.08 * n + 0.3, 0.08 * n + 0.6));
};

// ---------- theme ----------
M.theme = {
  frameBg(ctx, t, W, H, L) {
    ctx.fillStyle = CAP.C.bg; ctx.fillRect(0, 0, W, H);
    const cy = M.format === 'landscape' ? H / 2 : L.sy + 300;
    const gl = ctx.createRadialGradient(W / 2, cy, 40, W / 2, cy, 1000); gl.addColorStop(0, 'rgba(255,236,170,0.07)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
  },
  stageBg(g, t, sw, sh) {
    g.fillStyle = CAP.C.stage; g.fillRect(0, 0, sw, sh);
    g.fillStyle = 'rgba(255,255,255,0.045)';
    for (let y = 12; y < sh; y += 28) for (let x = 12 + ((y / 28) % 2) * 14; x < sw; x += 28) g.fillRect(x, y, 2, 2);
    const v = g.createRadialGradient(sw / 2, sh * 0.42, 120, sw / 2, sh / 2, 720); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = v; g.fillRect(0, 0, sw, sh);
  },
  vignette: false, grain: 0.035, grainComp: 'overlay',
  overlay: { key: '#ffd60a', subKey: '#ffd60a' },
  after(ctx, t, L) { CAP.drawSource(ctx, t, L); },
};
})();
