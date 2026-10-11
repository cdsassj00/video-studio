// shorts-studio shared overlay for canvas styles (motion, whiteboard, scrapbook, chart-with-narration).
// Format-aware (window.EPISODE_DATA.format or Overlay.setFormat):
//   shorts    1080x1920: fixed 2-line top title with <y>yellow</y> key words, word-timed subtitles, 2-line footer
//             (same layout as the story style's Python renderer).
//   landscape 1920x1080: bottom word-timed subtitles, small chapter tag top-left (changes per chapter),
//             small channel bug top-right + notice bottom-right, a title card over the first seconds (hook).
// Everything is a pure function of t, so frame capture is exact and repeatable.
// Styles can recolor text through Overlay.theme (e.g. dark ink on a whiteboard).
(function () {
const O = (window.Overlay = {});
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const prog = (t, a, b) => clamp((t - a) / (b - a));
O.C = { yel: '#ffd628', white: '#ffffff', gray: '#969696', dim: '#6e6e6e' };
O.BH = "'BH', 'Pret', sans-serif";        // Black Han Sans: title + subtitles
O.KR = "'Pret', sans-serif";              // Pretendard
const f = (w, s, fam = O.KR) => `${w} ${s}px ${fam}`;
O.f = f;
// Positions (y of text centers). shorts = identical to the story renderer.
const LAYOUTS = {
  shorts: { W: 1080, H: 1920, t1: 328, t2: 460, sub: 1086, subSize: 84, subMaxw: 1010, subStroke: 9, foot: [1532, 1582] },
  landscape: { W: 1920, H: 1080, sub: 968, subSize: 64, subMaxw: 1640, subStroke: 7, chapter: [56, 62], bug: [1864, 62],
    notice: [1864, 1050], card: { y1: 380, y2: 520, size1: 96, size2: 120, dur: 3.6 } },
};
// text colors; styles may override (Overlay.theme = {...})
O.theme = { title: '#fff', key: O.C.yel, stroke: '#000', sub: '#fff', subKey: O.C.yel, subStroke: '#000',
  footer: O.C.gray, notice: O.C.dim, chapterBg: 'rgba(0,0,0,0.55)', chapterText: '#fff', chapterNum: O.C.yel };
O.setFormat = (fmt) => { O.format = LAYOUTS[fmt] ? fmt : 'shorts'; O.L = LAYOUTS[O.format]; O.W = O.L.W; O.H = O.L.H; return O.L; };
O.setFormat((window.EPISODE_DATA && window.EPISODE_DATA.format) || window.STUDIO_FORMAT || 'shorts');

function txt(ctx, s, x, y, { font = f(700, 40), color = '#fff', align = 'center', base = 'middle', ls = 0, alpha = 1,
  stroke = 0, strokeColor = '#000', shadow = 0 } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = base; ctx.letterSpacing = `${ls}px`;
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = shadow; ctx.shadowOffsetY = shadow / 3; }
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = stroke * 2; ctx.strokeStyle = strokeColor; ctx.strokeText(s, x, y); ctx.shadowColor = 'transparent'; }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
  ctx.restore();
}
function measure(ctx, s, font, ls = 0) {
  ctx.save(); ctx.font = font; ctx.letterSpacing = `${ls}px`; const w = ctx.measureText(s).width; ctx.restore(); return w;
}
// parts = [{s, c}], drawn as one line centered on cx (align 'left': starts at cx); auto-shrinks to maxw.
function richLine(ctx, parts, cx, cy, { size = 84, fam = O.BH, maxw = 1000, stroke = 9, shadow = 18, alphas, scales,
  strokeColor = O.theme.stroke, align = 'center' } = {}) {
  let sz = size, sp, ws, tot;
  for (;;) {
    const font = `400 ${sz}px ${fam}`;
    sp = measure(ctx, ' ', font); ws = parts.map((p) => measure(ctx, p.s, font));
    tot = ws.reduce((a, b) => a + b, 0) + sp * (parts.length - 1) + stroke * 2;
    if (tot <= maxw || sz <= 30) break; sz -= 4;
  }
  let x = (align === 'left' ? cx : cx - tot / 2) + stroke;
  parts.forEach((p, i) => {
    const a = alphas ? alphas[i] : 1, sc = scales ? scales[i] : 1;
    ctx.save(); ctx.translate(x + ws[i] / 2, cy); ctx.scale(sc, sc);
    txt(ctx, p.s, 0, 0, { font: `400 ${sz}px ${fam}`, color: p.c, alpha: a, stroke, shadow, strokeColor });
    ctx.restore();
    x += ws[i] + sp;
  });
  return sz;
}
// "<y>긴</y> <y>막대가</y> 있을까?" -> parts
function tagParts(line, col = O.theme.title, key = O.theme.key) {
  return line.split(' ').filter(Boolean).map((word) => ({ s: word.replace(/<\/?y>/g, ''), c: /<y>/.test(word) ? key : col }));
}
// Subtitle chunks from EPISODE_DATA (subtitles.json tokens map 1:1 onto words.json).
function buildSubs(D, total) {
  const words = D.words; const keys = D.keywords || [];
  const isKey = (w) => keys.some((k) => w.includes(k));
  let wi = 0;
  const subs = D.subtitles.map((s) => {
    const ws = s.text.split(/\s+/).filter(Boolean).map((tk) => {
      const w = words[wi]; if (!w || w.word !== tk) console.error('subtitle/word mismatch', tk, w && w.word); wi++;
      return { s: tk, t: w ? w.start : 0, key: isKey(tk) };
    });
    return { ws, s: ws[0].t - 0.05, e: s.end };
  });
  subs.forEach((s, k) => { const nx = k + 1 < subs.length ? subs[k + 1].s : total; s.e = nx - s.e < 0.6 ? Math.min(nx, s.e + 0.6) : s.e + 0.35; });
  return subs;
}
function drawSubs(ctx, t, subs, { y = O.L.sub, size = O.L.subSize, maxw = O.L.subMaxw, keyColor = O.theme.subKey,
  color = O.theme.sub, stroke = O.L.subStroke, strokeColor = O.theme.subStroke } = {}) {
  for (const s of subs) if (s.s <= t && t < s.e) {
    const al = s.ws.map((w) => Math.round((0.5 + 0.5 * clamp((t - w.t + 0.05) / 0.08)) * 10) / 10);
    const scs = s.ws.map((w) => (w.key ? 1 + 0.12 * Math.sin(Math.PI * prog(t, w.t, w.t + 0.3)) : 1));
    richLine(ctx, s.ws.map((w) => ({ s: w.s, c: w.key ? keyColor : color })), O.W / 2, y,
      { size, stroke, shadow: strokeColor === '#000' ? 18 : 0, maxw, alphas: al, scales: scs, strokeColor });
  }
}
function drawTitle(ctx, lines, { y1 = O.L.t1, y2 = O.L.t2, size1 = 100, size2 = 118 } = {}) {
  if (!lines || !lines.length) return;
  richLine(ctx, tagParts(lines[0]), O.W / 2, y1, { size: size1, stroke: 4, shadow: 0, maxw: 1020 });
  if (lines[1]) richLine(ctx, tagParts(lines[1]), O.W / 2, y2, { size: size2, stroke: 4, shadow: 0, maxw: 1020 });
}
function drawFooter(ctx, lines, { y = O.L.foot } = {}) {
  const FT = lines || [];
  if (FT[0]) txt(ctx, FT[0], O.W / 2, y[0], { font: f(600, 36), color: O.theme.footer });
  if (FT[1]) txt(ctx, FT[1], O.W / 2, y[1], { font: f(400, 27), color: O.theme.notice });
}
// ---- landscape pieces
// Chapter tag top-left: "02  제목" pill; slides in when the chapter changes. sub = optional scene label (2nd line).
function drawChapter(ctx, t, chapters, { sub = '', subStart = 0 } = {}) {
  if (!chapters || !chapters.length) return;
  let k = -1; for (let i = 0; i < chapters.length; i++) if (chapters[i].start <= t + 1e-9) k = i;
  if (k < 0) return;
  const c = chapters[k]; const p = E_out(prog(t, c.start, c.start + 0.45));
  const [x, y] = O.L.chapter; const num = String(k + 1).padStart(2, '0');
  const fn = f(800, 30), ft = f(700, 32);
  const wn = measure(ctx, num, fn), wt = measure(ctx, c.title, ft);
  const w = 28 + wn + 18 + wt + 28, h = 58;
  ctx.save(); ctx.globalAlpha *= p; ctx.translate((1 - p) * -40, 0);
  ctx.fillStyle = O.theme.chapterBg; ctx.beginPath(); ctx.roundRect(x, y - h / 2, w, h, 12); ctx.fill();
  txt(ctx, num, x + 28, y + 1, { font: fn, color: O.theme.chapterNum, align: 'left' });
  txt(ctx, c.title, x + 28 + wn + 18, y + 1, { font: ft, color: O.theme.chapterText, align: 'left' });
  ctx.restore();
  if (sub) {
    const q = E_out(prog(t, subStart, subStart + 0.3));
    txt(ctx, sub, x + 6, y + h / 2 + 30, { font: f(600, 28), color: O.theme.chapterText, align: 'left', alpha: 0.8 * q,
      stroke: 3, strokeColor: O.theme.stroke === '#000' ? 'rgba(0,0,0,.6)' : O.theme.stroke });
  }
}
function E_out(p) { return 1 - Math.pow(1 - p, 3); }
function drawBug(ctx, lines) {
  const FT = lines || [];
  if (FT[0]) txt(ctx, FT[0], O.L.bug[0], O.L.bug[1], { font: f(700, 28), color: O.theme.footer, align: 'right', alpha: 0.9,
    stroke: 3, strokeColor: O.theme.stroke === '#000' ? 'rgba(0,0,0,.55)' : O.theme.stroke });
  if (FT[1]) txt(ctx, FT[1], O.L.notice[0], O.L.notice[1], { font: f(500, 20), color: O.theme.notice, align: 'right', alpha: 0.9 });
}
// Title card over the hook: the 2 title lines, fading out after `dur` seconds.
function drawTitleCard(ctx, t, lines, { dur = O.L.card ? O.L.card.dur : 3.6, band = true } = {}) {
  if (!lines || !lines.length || !O.L.card || t > dur + 0.5) return;
  const a = prog(t, 0.15, 0.6) * (1 - prog(t, dur, dur + 0.5)); if (a <= 0) return;
  const C = O.L.card;
  ctx.save(); ctx.globalAlpha *= a;
  if (band) { const g = ctx.createLinearGradient(0, C.y1 - 160, 0, C.y2 + 140); g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.3, 'rgba(0,0,0,0.45)'); g.addColorStop(0.7, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, C.y1 - 160, O.W, C.y2 - C.y1 + 300); }
  const rise = (1 - E_out(prog(t, 0.15, 0.7))) * 30;
  richLine(ctx, tagParts(lines[0]), O.W / 2, C.y1 + rise, { size: C.size1, stroke: 5, shadow: 12, maxw: 1700 });
  if (lines[1]) richLine(ctx, tagParts(lines[1]), O.W / 2, C.y2 + rise, { size: C.size2, stroke: 6, shadow: 12, maxw: 1700 });
  ctx.restore();
}
// One call for the whole overlay in the current format. opts.label = scene label (shorts: under the stage at
// opts.labelY; landscape: 2nd line under the chapter tag), opts.labelStart = when it appeared.
function decorate(ctx, t, D, subs, { label = '', labelStart = 0, labelY = 0, titleCard = true } = {}) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (O.format === 'landscape') {
    if (titleCard && D.titleCard !== false) drawTitleCard(ctx, t, D.titleLines, { dur: D.titleCardDur || O.L.card.dur, band: O.theme.stroke === '#000' });
    drawChapter(ctx, t, D.chapters, { sub: label, subStart: labelStart });
    drawSubs(ctx, t, subs);
    drawBug(ctx, D.footer);
  } else {
    drawTitle(ctx, D.titleLines);
    if (label && labelY) { const lp = prog(t, labelStart, labelStart + 0.25);
      txt(ctx, label, O.W / 2, labelY + (1 - E_out(lp)) * 14, { font: f(600, 40), color: O.theme.label || '#e1e1e1', alpha: lp }); }
    drawSubs(ctx, t, subs);
    drawFooter(ctx, D.footer || []);
  }
  ctx.restore();
}
// Word lookup: start time of the nth word containing needle
function wordTime(D, needle, nth = 0) {
  const m = D.words.filter((w) => w.word.includes(needle)); return m.length ? m[Math.min(nth, m.length - 1)].start : NaN;
}
// Load fonts from <base>fonts/ (copied next to index.html by the build step). Optional families load if present:
// Pen (handwriting), Mono (typewriter), Serif (headings).
async function loadFonts(base = 'fonts/') {
  const fonts = [new FontFace('Pret', `url('${base}pretendard.woff2')`, { weight: '100 900' }),
    new FontFace('BH', `url('${base}BlackHanSans-Regular.ttf')`)];
  for (const ff of fonts) document.fonts.add(await ff.load());
  const opt = [['Pen', 'NanumPenScript.woff2'], ['Mono', 'NanumGothicCoding-Bold.woff2'], ['Serif', 'NanumMyeongjo-ExtraBold.woff2']];
  for (const [fam, file] of opt) {
    try { const ff = new FontFace(fam, `url('${base}${file}')`); document.fonts.add(await ff.load()); await document.fonts.load(`400 40px ${fam}`, '가A1'); }
    catch (e) { /* optional font missing: canvas falls back to Pretendard */ }
  }
  for (const w of [400, 600, 700, 800, 900]) { await document.fonts.load(`${w} 40px Pret`, '가A1'); await document.fonts.load(`${w} 40px 'Inter Display'`, 'A1'); }
  await document.fonts.load('400 40px BH', '가A1');
}
Object.assign(O, { txt, measure, richLine, tagParts, buildSubs, drawSubs, drawTitle, drawFooter, drawChapter, drawBug,
  drawTitleCard, decorate, wordTime, loadFonts });
})();
