// 모션차트 공용 도구. 각 차트 HTML 은 defineChart({duration, draw}) 하나만 부르면 되고,
// render.mjs 가 window.seek(t) 로 프레임을 하나씩 찍는다 — 실시간 재생이 아니라
// "t 초의 화면"을 그리는 순수 함수라 몇 번을 다시 찍어도 같은 영상이 나온다.
// Canvas size follows the episode format: shorts 1080x1920 (default) or landscape 1920x1080. The build step sets
// window.STUDIO_FORMAT before this file loads; a chart HTML is designed for ONE of them (landscape designs: *_wide.html).
const STUDIO_FMT = (window.EPISODE_DATA && window.EPISODE_DATA.format) || window.STUDIO_FORMAT || 'shorts';
const W = STUDIO_FMT === 'landscape' ? 1920 : 1080, H = STUDIO_FMT === 'landscape' ? 1080 : 1920;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, p) => a + (b - a) * p;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  outCubic: (p) => 1 - Math.pow(1 - p, 3),
  inOutCubic: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  outQuint: (p) => 1 - Math.pow(1 - p, 5),
  outExpo: (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  inOutSine: (p) => -(Math.cos(Math.PI * p) - 1) / 2,
  outBack: (p, s = 1.70158) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2),
  outElastic: (p) => (p === 0 || p === 1 ? p : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
};
const KR = "'Pret', 'Inter', sans-serif";
const NUM = "'Inter Display', 'Inter', 'Pret', sans-serif";
const f = (w, s, fam = KR) => `${w} ${s}px ${fam}`;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function txt(ctx, s, x, y, { font, color = '#fff', align = 'left', base = 'alphabetic', ls = 0, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.letterSpacing = `${ls}px`;
  ctx.fillText(s, x, y);
  ctx.restore();
}
function measure(ctx, s, font, ls = 0) {
  ctx.save();
  ctx.font = font;
  ctx.letterSpacing = `${ls}px`;
  const w = ctx.measureText(s).width;
  ctx.restore();
  return w;
}
const comma = (n) => Math.round(n).toLocaleString('en-US');
const days = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

// 필름 그레인(결정적)
let _grain;
function grain(ctx, alpha = 0.06, comp = 'overlay') {
  if (!_grain) {
    _grain = document.createElement('canvas');
    _grain.width = 540; _grain.height = 960;
    const g = _grain.getContext('2d');
    const img = g.createImageData(540, 960);
    let s = 1234567;
    for (let i = 0; i < img.data.length; i += 4) {
      s = (Math.imul(s, 1103515245) + 12345) >>> 0;
      const v = (s >>> 24);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = comp;
  for (let x = 0; x < W; x += 1080) for (let y = 0; y < H; y += 1920) ctx.drawImage(_grain, x, y, 1080, 1920);   // same grain size in both formats
  ctx.restore();
}

// shorts-studio: when the build step injects window.EPISODE_DATA (chart style with narration: true), the chart
// gets the shared overlay (word-timed subtitles; optional fixed title/footer) and its length follows the narration.
//   D.total     video length (narration end + tail)          D.stretch  map chart time 0..duration onto 0..total
//   D.subY      subtitle center y (default 1480)             D.overlayTitle / D.footer  optional shared title/footer
// Charts can sync beats to the voice with NARR.w('단어') (start time of a word, in video time).
function defineChart({ duration, fps = 30, hits = [], draw, format }) {
  if (format && format !== STUDIO_FMT) console.error(`chart designed for ${format} but the episode format is ${STUDIO_FMT}`);
  const cv = document.getElementById('c');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const D = window.EPISODE_DATA;
  const O = window.Overlay;
  let total = duration, k = 1, subs = null;
  if (O) O.setFormat(STUDIO_FMT);
  if (D && O) {
    total = D.total || duration;
    if (D.stretch) k = duration / total;            // chart time = video time * k
    subs = O.buildSubs(D, total);
    window.NARR = { w: (needle, nth = 0) => O.wordTime(D, needle, nth), words: D.words };
  }
  window.CHART = { duration: total, fps, hits: hits.map((h) => Math.round((h / k) * 100) / 100), narrated: !!subs };
  window.seek = (t) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    draw(ctx, Math.min(t * k, duration));
    if (subs) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (D.overlayTitle) O.drawTitle(ctx, D.titleLines);
      const land = STUDIO_FMT === 'landscape';
      O.drawSubs(ctx, t, subs, { y: D.subY || (land ? 968 : 1480), size: D.subSize || (land ? 60 : 76), keyColor: D.keyColor || O.C.yel });
      if (land && D.chapters && D.chapters.length) O.drawChapter(ctx, t, D.chapters);
      if (D.footer) { if (land) O.drawBug(ctx, D.footer); else O.drawFooter(ctx, D.footer, { y: D.footerY || [1532, 1582] }); }
      const fo = total - t; if (fo < 0.5) { ctx.fillStyle = `rgba(0,0,0,${1 - Math.max(0, fo) / 0.5})`; ctx.fillRect(0, 0, W, H); }
    }
  };
  window.READY = (async () => {
    const base = window.STUDIO_FONTS || 'fonts/';
    if (O) await O.loadFonts(base);
    else {
      const pret = new FontFace('Pret', `url('${base}pretendard.woff2')`, { weight: '100 900' });
      document.fonts.add(await pret.load());
    }
    for (const w of [400, 600, 700, 800, 900]) {
      await document.fonts.load(`${w} 40px Pret`, '가A1');
      await document.fonts.load(`${w} 40px 'Inter Display'`, 'A1');
      await document.fonts.load(`${w} 40px Inter`, 'A1');
    }
    window.seek(0);
    return true;
  })();
  // 브라우저에서 열면 그냥 재생해 본다(?play)
  if (location.search.includes('play')) {
    window.READY.then(() => {
      if (subs) { const au = new Audio('narration.mp3'); au.play().catch(() => {}); }
      const t0 = performance.now();
      const loop = () => { window.seek(((performance.now() - t0) / 1000) % total); requestAnimationFrame(loop); };
      loop();
    });
  }
}
