// round-2 motion kit: strong easing, springs, motion blur, shake, kinetic type
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const expoOut = u => (u = clamp(u)) >= 1 ? 1 : 1 - Math.pow(2, -10 * u);
export const expoIn = u => (u = clamp(u)) <= 0 ? 0 : Math.pow(2, 10 * u - 10);
export const expoIO = u => { u = clamp(u); return u === 0 ? 0 : u === 1 ? 1 : u < .5 ? Math.pow(2, 20 * u - 10) / 2 : (2 - Math.pow(2, -20 * u + 10)) / 2; };
export const backOut = (u, s = 1.9) => { u = clamp(u) - 1; return 1 + u * u * ((s + 1) * u + s); };
export const spring = (t, z = .45, f = 2.6) => { if (t <= 0) return 0; const w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); };
export const snappy = t => spring(t, .78, 3.2);
export const lerp = (a, b, u) => a + (b - a) * u;
export const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
export const noise1 = v => { const i = Math.floor(v), f = v - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u); };
// camera shake decaying from t0
export const shake = (t, t0, amp = 30, dur = .35) => { const u = (t - t0) / dur; if (u < 0 || u > 1) return [0, 0]; const k = amp * (1 - u) * (1 - u); return [(noise1(t * 22) - .5) * 2 * k, (noise1(t * 22 + 9) - .5) * 2 * k]; };
// motion-blurred frame: draws scene(t') several times into offscreen, averages. velocity(t) -> boolean enables blur
export function mbHarness(canvas, scene, { samples = 5, shutter = 1 / 60, need = () => true } = {}) {
  const W = canvas.width, H = canvas.height, out = canvas.getContext('2d');
  const off = document.createElement('canvas'); off.width = W; off.height = H; const ox = off.getContext('2d');
  return t => {
    if (!need(t)) { scene(out, t); return; }
    out.clearRect(0, 0, W, H);
    for (let i = 0; i < samples; i++) { const ts = t - shutter * (i / (samples - 1) - .5); ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalAlpha = 1; ox.globalCompositeOperation = 'source-over'; scene(ox, ts);
      out.globalAlpha = 1 / (i + 1); out.drawImage(off, 0, 0); }
    out.globalAlpha = 1;
  };
}
// kinetic line: letters rise with stagger, expo; returns width
export function kline(x, s, X, Y, size, t, t0, { font = 'Noto Sans CJK KR', wt = 900, color = '#111', stagger = .03, rise = 1.0, out = 1e9, align = 'left', track = -0.03, clip = true } = {}) {
  x.save(); x.font = `${wt} ${size}px "${font}"`; x.letterSpacing = `${size * track}px`; const total = x.measureText(s).width;
  let cx = align === 'center' ? X - total / 2 : align === 'right' ? X - total : X;
  if (clip) { x.beginPath(); x.rect(cx - size * .2, Y - size * 1.05, total + size * .4, size * 1.4); x.clip(); }
  x.fillStyle = color; x.textBaseline = 'alphabetic'; let i = 0;
  for (const ch of s) { const w = x.measureText(ch).width + size * track; const u = expoOut(seg(t, t0 + i * stagger, t0 + i * stagger + .45)); const v = expoIn(seg(t, out + i * stagger * .5, out + i * stagger * .5 + .25));
    x.fillText(ch, cx, Y + (1 - u) * size * 1.2 * rise - v * size * 1.3); cx += w; i++; }
  x.restore(); return total;
}
export const texts = []; export const tx = (id, text, a, b, c, d) => texts.push({ id, text, x0: a, y0: b, x1: c, y1: d });
