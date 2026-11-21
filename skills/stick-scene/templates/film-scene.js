// Starting point for a narrated stick-scene film (9:16). Copy into the episode as scene.js.
// Hard rules: K fills the usable band (try 5.0–5.5), 90 px safe margin, in-frame labels >= 36 px,
// no empty half-screen beats, both takeaway lines on screen at the end. See references/video.md.
(function () {
  const R = window.RIG;
  const { C, E, P, fig, text, ln, rr, inkFill, seg, clamp } = R;
  const cv = document.getElementById('c'), g = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const WIDE = W > H;
  const SAFE = 90;
  // World ground sits just above the brand band. Scale so a ~270-unit-tall stage fills the middle.
  const K = WIDE ? 4.2 : 5.2;
  const GX = W / 2;
  const BRAND_Y = H - SAFE - 30;
  const HEAD_TOP = SAFE + 24;
  const GPX = BRAND_Y - 90;
  const BG = '#f8f6f1', INK = C.ink, MUTED = '#6b6b6b';
  const TL = window.TL || { dur: 8, lines: [] };
  const L = (i) => (TL.lines[i] ? TL.lines[i].start : 0);
  const Le = (i) => (TL.lines[i] ? TL.lines[i].end : 0);

  const REST = P({ hF: [12, -60], hB: [-4, -52] });

  function background() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = BG; g.fillRect(0, 0, W, H);
  }
  function headline(t) {
    const line = TL.lines.find((ln) => t >= ln.start && t < ln.end + 0.35) || TL.lines[TL.lines.length - 1];
    if (!line) return;
    const s = line.cap || line.text;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.font = `800 ${WIDE ? 44 : 50}px Pretendard`;
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillText(s, W / 2, HEAD_TOP, W - SAFE * 2);
  }
  function brand() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.font = '600 28px Pretendard';
    g.fillStyle = MUTED; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText('Work by AX · cdsa.kr', W / 2, BRAND_Y);
  }
  function stage(fn, alpha, t) {
    if (alpha <= 0) return;
    g.save();
    g.setTransform(K, 0, 0, K, GX, GPX);
    g.globalAlpha = alpha;
    g.lineCap = 'round'; g.lineJoin = 'round';
    fn(g, t);
    g.restore();
  }
  // Demo beat: a figure stands at a desk. Replace with your metaphors, timed to L(i) / Le(i).
  function scene0(g, t) {
    ln(g, -80, 0, 80, 0, 2.2);
    rr(g, -70, -66, 140, 7, 2.5); inkFill(g, C.wood, 1.6);
    fig(g, 0, 0, REST, { t });
    // 10 world * K ≈ 52 px on 9:16 at K=5.2 — above the 36 px floor
    text(g, 'you', 0, 18, 10, MUTED);
  }

  window.renderAt = window.setT = function (t) {
    background();
    stage(scene0, 1, t);
    headline(t);
    brand();
  };

  const cues = [];
  window.META = { fps: 30, duration: TL.dur || 8, cues };
  const ready = () => { window.__ready = window.ready = true; renderAt(0); };
  Promise.all([
    document.fonts.load('800 40px Pretendard'),
    document.fonts.load('700 40px Pretendard'),
    document.fonts.ready
  ]).then(ready).catch(ready);
})();
