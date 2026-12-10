// 참고용 원본: /workspace/butter-motion/main.js (종이비행기 36초, 1920x1080, 30fps). 그림 8장(layers/)이 있어야 실행돼요 — 코드 읽기용.
// 전환 위치: 화면 속 파고들기 drawDesk/deskCam, 틸트·구름 drawOutdoor, 패널 drawHull, 창문 drawCabin, 거품 drawFoam, 흰원→전구 drawWhiteIris, 루프 renderAt.
// 종이비행기 — one continuous take. Every frame is a pure function of t (renderAt).
'use strict';
const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1920), H = +(Q.get('h') || 1080), K = W / 1920;
const D = 36, FPS = 30;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
cv.style.width = Q.has('t') ? W + 'px' : '100vw'; cv.style.height = Q.has('t') ? H + 'px' : 'calc(100vw*9/16)';
const ctx = cv.getContext('2d');
window.META = { fps: FPS, duration: D, loop: true };

// ---------- math ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, x) => a + (b - a) * x;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const sm = (x) => x * x * (3 - 2 * x);
const smr = (x) => x * x * x * (x * (x * 6 - 15) + 10);
const eio = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerpLog = (a, b, x) => Math.exp(lerp(Math.log(a), Math.log(b), x));
function rng(seed) { let s = seed >>> 0; return () => { s += 0x6D2B79F5; let r = Math.imul(s ^ (s >>> 15), 1 | s); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const mixC = (a, b, x) => a.map((v, i) => Math.round(lerp(v, b[i], x)));
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
// piecewise keyframes, smooth (Catmull-Rom on values, smootherstep timing)
function track(keys) {
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
      if (t <= t1) {
        const x = (t - t0) / (t1 - t0);
        const p0 = (keys[i - 1] || keys[i])[1], p3 = (keys[i + 2] || keys[i + 1])[1];
        return v0.map((_, j) => { // Catmull-Rom
          const a = p0[j], b = v0[j], c = v1[j], d = p3[j];
          return 0.5 * (2 * b + (-a + c) * x + (2 * a - 5 * b + 4 * c - d) * x * x + (-a + 3 * b - 3 * c + d) * x * x * x);
        });
      }
    }
    return keys[keys.length - 1][1];
  };
}

// ---------- assets ----------
const IMG = {};
const names = { desk: 'png', cabin: 'png', clouds: 'png', station: 'png', wave: 'png', city: 'jpg', space: 'jpg', ocean: 'jpg' };
const loadImg = (n) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(IMG[n] = i); i.onerror = rej; i.src = `layers/${n}.${names[n]}`; });

function offscreen(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
let cloudsDark, grain;
function fadeEdges(img, l, r, tp, b) { // bake soft alpha edges (fractions of size)
  const c = offscreen(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'destination-in';
  const w = c.width, h = c.height;
  let gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(l, '#000'); gr.addColorStop(1 - r, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(tp, '#000'); gr.addColorStop(1 - b, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  return c;
}
function bake() {
  IMG.clouds = fadeEdges(IMG.clouds, .04, .04, .001, .38);
  IMG.wave = fadeEdges(IMG.wave, .001, .04, .001, .001);
  bakeWave();
  const c = IMG.clouds;
  cloudsDark = offscreen(c.width, c.height); const g = cloudsDark.getContext('2d');
  g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,36,60,.55)'; g.fillRect(0, 0, c.width, c.height);
  grain = offscreen(256, 256); const gg = grain.getContext('2d'); const id = gg.createImageData(256, 256); const r = rng(7);
  for (let i = 0; i < 256 * 256; i++) { const v = 128 + (r() - .5) * 120; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  gg.putImageData(id, 0, 0);
}

// ---------- camera helpers ----------
const SCREEN = { x: 0, y: 0, w: W, h: H };
// cam: x,y = image-normalised point at rect centre; z = zoom (1 = cover rect)
function camMap(img, cam, rect) {
  const s = cam.z * Math.max(rect.w / img.width, rect.h / img.height);
  const dx = rect.x + rect.w / 2 - cam.x * img.width * s, dy = rect.y + rect.h / 2 - cam.y * img.height * s;
  return { s, dx, dy, p: (u, v) => [dx + u * img.width * s, dy + v * img.height * s] };
}
function drawCam(img, cam, rect) {
  const m = camMap(img, cam, rect);
  blit(img, m.dx, m.dy, img.width * m.s, img.height * m.s);
  return m;
}
// draw only the visible part of a big image (faster + better sampling)
function blit(img, x, y, w, h) {
  const mg = W * .08; const x0 = Math.max(x, -mg), y0 = Math.max(y, -mg), x1 = Math.min(x + w, W + mg), y1 = Math.min(y + h, H + mg);
  if (x1 <= x0 || y1 <= y0) return;
  const sx = (x0 - x) / w * img.width, sy = (y0 - y) / h * img.height, sw = (x1 - x0) / w * img.width, sh = (y1 - y0) / h * img.height;
  ctx.drawImage(img, sx, sy, sw, sh, x0, y0, x1 - x0, y1 - y0);
}
function interRect(a, b) { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y); const x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h); return x2 > x && y2 > y ? { x, y, w: x2 - x, h: y2 - y } : null; }
function cover169(v) { let w = v.w, h = v.h; if (w / h > W / H) h = w * H / W; else w = h * W / H; return { x: v.x + v.w / 2 - w / 2, y: v.y + v.h / 2 - h / 2, w, h }; }
function holeRect(m, b) { const [x0, y0] = m.p(b[0], b[1]), [x1, y1] = m.p(b[2], b[3]); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
function glow(x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgb(col, a)); g.addColorStop(.35, rgb(col, a * .35)); g.addColorStop(1, rgb(col, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// ================= WORLD 1: DESK =================
const DESK_HOLE = [.3732, .4180, .6682, .7559], BULB = [.2657, .2401], BULB_R = .0287;
const deskCam = (t) => { // eslint-disable-line
  if (t < 15) {
    const a = smr(seg(t, 0, 2.6)), p = smr(seg(t, 2.6, 6.0));
    const c0 = { x: lerp(.5, .506, a), y: lerp(.5, .512, a), z: lerp(1, 1.045, a) };
    return { x: lerp(c0.x, .5207, p), y: lerp(c0.y, .5869, p), z: lerpLog(c0.z, 3.7, p) };
  }
  const p = seg(t, 30.0, 35.4), e = smr(p);
  return { x: lerp(BULB[0], .5, smr(seg(t, 30.4, 35.4))), y: lerp(BULB[1], .5, smr(seg(t, 30.4, 35.4))), z: lerpLog(3.2, 1, e) };
};
const dust = (() => { const r = rng(11); return Array.from({ length: 46 }, () => [r() * .32 + .12, r() * .5 + .25, r() * 6.28, r() * .6 + .4]); })();
const winStars = (() => { const r = rng(5); return Array.from({ length: 26 }, () => [.57 + r() * .3, .03 + r() * .45, r() * 6.28, r()]); })();
function drawDesk(t) {
  const cam = deskCam(t), img = IMG.desk;
  const m = camMap(img, cam, SCREEN);
  // laptop screen = window into the outdoor world
  const hr = holeRect(m, DESK_HOLE), v = interRect(hr, { x: -2, y: -2, w: W + 4, h: H + 4 });
  if (v) {
    ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip();
    drawOutdoor(t > 15 ? t - D : t, cover169(v));
    const push = t < 15 ? smr(seg(t, 2.6, 6.0)) : 1 - smr(seg(t, 30, 33));
    // screen glass: cool emission + diagonal glare, fades as we pass through
    ctx.globalAlpha = (1 - push) * .9;
    const g = ctx.createLinearGradient(hr.x, hr.y, hr.x + hr.w, hr.y + hr.h);
    g.addColorStop(0, 'rgba(160,210,255,.16)'); g.addColorStop(.42, 'rgba(160,210,255,.03)'); g.addColorStop(.45, 'rgba(255,255,255,.10)'); g.addColorStop(.5, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(hr.x, hr.y, hr.w, hr.h);
    ctx.restore();
  }
  blit(img, m.dx, m.dy, img.width * m.s, img.height * m.s);
  // window stars twinkle
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [u, vv, ph, b] of winStars) { const [x, y] = m.p(u, vv); const a = .25 + .5 * Math.max(0, Math.sin(t * (1.3 + b * 2) + ph)); ctx.fillStyle = `rgba(220,230,255,${a * .7})`; ctx.beginPath(); ctx.arc(x, y, (1 + b * 1.6) * K * Math.sqrt(cam.z), 0, 6.283); ctx.fill(); }
  // lamp glow + dust in the light
  const [bx, by] = m.p(BULB[0], BULB[1]); const br = BULB_R * img.width * m.s;
  glow(bx, by, br * 9, [255, 190, 110], .22 + .02 * Math.sin(t * 2.1));
  for (const [u, vv, ph, b] of dust) {
    const uu = u + .012 * Math.sin(t * .35 * b + ph), v2 = vv - ((t * .008 * b + ph) % .5);
    const [x, y] = m.p(uu, v2 < .25 ? v2 + .5 : v2); const a = .18 + .25 * Math.max(0, Math.sin(t * b + ph));
    ctx.fillStyle = `rgba(255,214,150,${a})`; ctx.beginPath(); ctx.arc(x, y, (1.2 + b * 1.8) * K * Math.sqrt(cam.z), 0, 6.283); ctx.fill();
  }
  ctx.restore();
  return m;
}

// ================= WORLD 2: OUTDOOR (city -> sky -> clouds -> space -> station) =================
const ascent = (t) => smr(seg(t, 9.2, 16.6));
const cityCam = (t) => ({ x: .5 + .05 * smr(seg(t, 3, 10.5)) + .002 * Math.min(t, 0), y: .62 - .08 * smr(seg(t, 3, 10.5)), z: 1.16 + .12 * smr(seg(t, 3, 10.5)) });
const cityLights = (() => { const r = rng(21); return Array.from({ length: 90 }, () => [r(), .2 + r() * .8, r() * 6.28, r()]); })();
const CLOUDS = [ // uc: ascent value when centred, p: parallax speed, sc: width in frames, dark, front, flip, dx
  { uc: .24, p: 1.0, sc: 1.5, dark: 1, flip: 0, dx: .05 },
  { uc: .30, p: 1.2, sc: 1.7, dark: 1, flip: 1, dx: -.08 },
  { uc: .40, p: 1.6, sc: 2.0, dark: 0, flip: 0, dx: .1 },
  { uc: .52, p: 2.3, sc: 2.6, dark: 0, flip: 1, dx: -.12, front: 1 },
  { uc: .60, p: 3.0, sc: 4.4, dark: 0, flip: 0, dx: 0, front: 1 },   // the cloud wipe
  { uc: .78, p: 1.5, sc: 2.2, dark: 1, flip: 1, dx: .1 },
  { uc: .88, p: 1.0, sc: 1.8, dark: 1, flip: 0, dx: -.05 },
];
const SKY = [[0, [9, 22, 44], [22, 44, 72]], [.35, [26, 52, 78], [92, 122, 146]], [.55, [70, 96, 120], [170, 182, 190]], [.75, [8, 14, 30], [30, 46, 70]], [1, [3, 5, 12], [9, 14, 28]]];
function skyAt(u) { for (let i = 0; i < SKY.length - 1; i++) if (u <= SKY[i + 1][0]) { const x = sm((u - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0])); return [mixC(SKY[i][1], SKY[i + 1][1], x), mixC(SKY[i][2], SKY[i + 1][2], x)]; } return [SKY[4][1], SKY[4][2]]; }
const stars = (() => { const r = rng(31); return Array.from({ length: 160 }, () => [r(), r(), r() * 6.28, r()]); })();
function station(t) { // station placement in rect-normalised coords
  const u = ascent(t), a = eio(seg(t, 15.2, 21.0));
  return { x: lerp(.56, .5, a), y: .44 + (1 - u) * 1.1, w: lerpLog(.5, 3.4, Math.pow(a, 1.6)), rot: lerp(-7, 6, a) * Math.PI / 180 };
}
function cloudLayer(L, u, t, rect) {
  const img = L.dark ? cloudsDark : IMG.clouds;
  const w = rect.w * L.sc, h = w * IMG.clouds.height / IMG.clouds.width;
  const cy = rect.y + rect.h * (.5 + (u - L.uc) * L.p * 4.2);
  if (cy - h / 2 > rect.y + rect.h || cy + h / 2 < rect.y) return;
  const cx = rect.x + rect.w * (.5 + L.dx + .02 * Math.sin(t * .2 + L.uc * 9)) + (t - 10) * rect.w * .006 * (L.p - 1);
  ctx.save(); ctx.translate(cx, cy); if (L.flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
}
function drawOutdoor(t, rect) {
  const u = ascent(t);
  const [top, bot] = skyAt(u);
  const g = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h); g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(bot));
  ctx.fillStyle = g; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  // space
  const sa = smr(seg(u, .55, .9));
  if (sa > 0) {
    ctx.globalAlpha = sa; drawCam(IMG.space, { x: .5, y: .5 - (1 - u) * .25 + .02 * seg(t, 16, 22), z: 1.12 }, rect); ctx.globalAlpha = 1;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [sx, sy, ph, b] of stars) { const a = sa * (.35 + .45 * Math.max(0, Math.sin(t * (.8 + b * 2.2) + ph))); ctx.fillStyle = `rgba(230,236,255,${a})`; ctx.beginPath(); ctx.arc(rect.x + sx * rect.w, rect.y + ((sy + (1 - u) * .4) % 1) * rect.h, (.8 + b * 1.6) * K * rect.w / W, 0, 6.283); ctx.fill(); }
    ctx.restore();
    // station
    const st = station(t), sw = st.w * rect.w, sh = sw * IMG.station.height / IMG.station.width;
    const sx = rect.x + st.x * rect.w, sy = rect.y + st.y * rect.h;
    if (sy - sh < rect.y + rect.h * 1.5) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(sx, sy, sw * .55, [90, 140, 200], .12 * sa); ctx.restore();
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(st.rot); ctx.drawImage(IMG.station, -sw / 2, -sh / 2, sw, sh);
      // blinking beacons on the ring
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283 + t * .25; const on = Math.sin(t * 3 + i * 1.7) > .55; if (!on) continue; glow(Math.cos(an) * sw * .29, Math.sin(an) * sh * .3 + sh * .02, sw * .012 + 4 * K, i % 2 ? [255, 120, 90] : [140, 220, 255], .9); }
      ctx.restore();
    }
  }
  // city (falls away as we tilt up / rise)
  const down = smr(seg(t, 9.2, 13.4));
  if (down < 1) {
    const cam = cityCam(t), img = IMG.city;
    const r2 = { x: rect.x, y: rect.y + down * rect.h * 1.45, w: rect.w, h: rect.h };
    const bank = (2.2 * Math.sin((t - 4) * .55) * smr(seg(t, 4, 6.5))) * Math.PI / 180;
    ctx.save(); ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2); ctx.rotate(bank); ctx.translate(-rect.x - rect.w / 2, -rect.y - rect.h / 2);
    const m = drawCam(img, { ...cam, z: cam.z * (1 - .12 * down) * (1 + Math.abs(bank) * 1.2) }, r2);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [cu, cvv, ph, b] of cityLights) { const [x, y] = m.p(cu, cvv); const a = .2 + .6 * Math.max(0, Math.sin(t * (1 + b * 3) + ph)); ctx.fillStyle = `rgba(255,${190 + b * 50 | 0},120,${a * (1 - down)})`; ctx.beginPath(); ctx.arc(x, y, (1.4 + b * 2.2) * K * rect.w / W, 0, 6.283); ctx.fill(); }
    ctx.restore(); ctx.restore();
    // haze over the top edge of the city so it melts into the sky
    const ty = m.dy, hg = ctx.createLinearGradient(0, ty - rect.h * .02, 0, ty + rect.h * .35);
    hg.addColorStop(0, rgb(top, 1)); hg.addColorStop(1, rgb(top, 0)); ctx.fillStyle = hg; ctx.fillRect(rect.x, Math.max(rect.y, ty - rect.h * .02), rect.w, rect.h * .4);
    if (ty > rect.y) { ctx.fillStyle = rgb(top); }
    // moonlit haze as we climb
    ctx.fillStyle = rgb(bot, down * .55); ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  }
  for (const L of CLOUDS) if (!L.front) cloudLayer(L, u, t, rect);
}
function drawOutdoorFront(t, rect) {
  const u = ascent(t); for (const L of CLOUDS) if (L.front) cloudLayer(L, u, t, rect);
  const fog = smr(seg(u, .535, .585)) * (1 - smr(seg(u, .615, .675))); // inside the cloud: the wipe
  if (fog > 0) { const g = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h); g.addColorStop(0, `rgba(236,226,206,${fog})`); g.addColorStop(1, `rgba(176,190,200,${fog})`); ctx.fillStyle = g; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); }
}

// hull panel whip-wipe (station -> cabin)
const hullX = (t) => lerp(1.55, -1.55, eio(seg(t, 19.9, 21.4)));
function drawHull(t) {
  const p = seg(t, 19.9, 21.4); if (p <= 0 || p >= 1) return;
  const cx = hullX(t) * W + W / 2, pw = W * 1.9, ph = H * 1.7;
  const vel = Math.abs(hullX(t + 1 / 60) - hullX(t - 1 / 60)) * W * 30;
  ctx.save(); ctx.translate(cx, H / 2); ctx.rotate(-.06);
  for (let k = 0; k >= 0; k--) { // (motion blur comes from sub-frames)
    ctx.globalAlpha = k ? .25 : 1; const off = k * vel * .006;
    const g = ctx.createLinearGradient(-pw / 2, 0, pw / 2, 0);
    g.addColorStop(0, '#8e8a83'); g.addColorStop(.06, '#e9e2d4'); g.addColorStop(.5, '#f3eee4'); g.addColorStop(.94, '#d8d0c2'); g.addColorStop(1, '#7d7a75');
    ctx.fillStyle = g; ctx.fillRect(-pw / 2 + off, -ph / 2, pw, ph);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(90,96,108,.18)'; ctx.lineWidth = 3 * K;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(-pw / 2, i * ph / 7); ctx.lineTo(pw / 2, i * ph / 7); ctx.stroke(); }
  for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * pw / 9, -ph / 2); ctx.lineTo(i * pw / 9, ph / 2); ctx.stroke(); }
  for (let i = -2; i <= 2; i++) { // windows with warm light
    const wx = i * pw / 4.6, wy = -ph * .02, ww = pw * .09, wh = ph * .2;
    ctx.fillStyle = '#16243a'; roundRect(wx - ww / 2, wy - wh / 2, ww, wh, ww * .3); ctx.fill();
    const wg = ctx.createLinearGradient(wx, wy - wh / 2, wx, wy + wh / 2); wg.addColorStop(0, 'rgba(255,196,120,.85)'); wg.addColorStop(1, 'rgba(255,150,80,.25)');
    ctx.fillStyle = wg; roundRect(wx - ww * .4, wy - wh * .42, ww * .8, wh * .84, ww * .25); ctx.fill();
    ctx.strokeStyle = 'rgba(60,66,80,.6)'; ctx.lineWidth = 6 * K; roundRect(wx - ww / 2, wy - wh / 2, ww, wh, ww * .3); ctx.stroke();
  }
  ctx.restore();
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

// ================= WORLD 3: CABIN =================
const HEX = [.3459, .2461, .6537, .7448];
const cabinCam = (t) => {
  const a = smr(seg(t, 20.3, 22.0)), p = smr(seg(t, 21.9, 25.0));
  const c0 = { x: lerp(.56, .5, a), y: lerp(.52, .4955, a), z: lerp(1.32, 1.02, a) };
  return { x: lerp(c0.x, .5, p), y: lerp(c0.y, .4955, p), z: lerpLog(c0.z, 4.7, p) };
};
function drawCabin(t) {
  const m = camMap(IMG.cabin, cabinCam(t), SCREEN);
  const hr = holeRect(m, HEX), v = interRect(hr, { x: -2, y: -2, w: W + 4, h: H + 4 });
  if (v) {
    ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip();
    drawOcean(t, cover169(v));
    const p = smr(seg(t, 21.9, 24.6));
    const g = ctx.createLinearGradient(hr.x, hr.y, hr.x + hr.w, hr.y + hr.h);
    g.addColorStop(0, 'rgba(200,235,255,.14)'); g.addColorStop(.3, 'rgba(200,235,255,0)'); g.addColorStop(.62, 'rgba(255,255,255,0)'); g.addColorStop(.66, 'rgba(255,255,255,.12)'); g.addColorStop(.72, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 1 - p; ctx.fillStyle = g; ctx.fillRect(hr.x, hr.y, hr.w, hr.h);
    ctx.restore();
  }
  blit(IMG.cabin, m.dx, m.dy, IMG.cabin.width * m.s, IMG.cabin.height * m.s);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) { const [x, y] = m.p(.30 + i * .065, .86 + .01 * (i % 2)); if (Math.sin(t * 2.4 + i * 2.1) > .2) glow(x, y, 14 * K * Math.sqrt(m.s / .7), [255, 176, 80], .7); }
  ctx.restore();
}

// ================= WORLD 4: OCEAN =================
const HORIZON = .561;
const oceanCam = (t) => ({ x: lerp(.45, .55, smr(seg(t, 21.9, 29.6))), y: .52, z: lerp(1.14, 1.04, smr(seg(t, 21.9, 29.6))) });
const waveP = (t) => seg(t, 25.0, 29.4);
function drawOcean(t, rect) {
  const m = drawCam(IMG.ocean, oceanCam(t), rect);
  const hy = m.p(0, HORIZON)[1];
  // shimmer lines on the mirror water
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = rng(77);
  for (let i = 0; i < 70; i++) { const yy = r(), xx = r(), ln = r(); const y = hy + Math.pow(yy, 1.8) * (rect.y + rect.h - hy); const a = .1 + .25 * Math.max(0, Math.sin(t * (1 + ln * 2) + i)); const x = rect.x + ((xx + t * .004 * (1 + yy * 3)) % 1) * rect.w; const L = (20 + ln * 120) * (.3 + yy) * rect.w / W; ctx.fillStyle = `rgba(255,250,240,${a})`; ctx.fillRect(x - L / 2, y, L, Math.max(1, 2 * yy * rect.w / W)); }
  ctx.restore();
  // the wave: rises at the horizon and comes at us
  const w = waveP(t);
  if (w > 0) {
    const e = Math.pow(w, 1.7);
    const ww = rect.w * lerpLog(.62, 4.2, e), wh = ww * IMG.wave.height / IMG.wave.width;
    const base = lerp(hy + 4, rect.y + rect.h * 1.35, Math.pow(w, 2.2));
    const cx = rect.x + rect.w * lerp(.62, .36, e);
    const rise = smr(seg(w, 0, .35));
    const vis = wh * lerp(.15, 1, rise); // wave grows up out of the horizon
    ctx.save();
    ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, base - rect.y); ctx.clip();
    ctx.globalAlpha = lerp(.45, 1, smr(seg(w, 0, .4))); waveDraw(cx, base - vis, ww, wh);
    ctx.restore();
    // reflection
    ctx.save(); ctx.globalAlpha = .28 * (1 - e); ctx.beginPath(); ctx.rect(rect.x, base, rect.w, rect.y + rect.h - base); ctx.clip();
    ctx.translate(0, base * 2); ctx.scale(1, -1); waveDraw(cx, base - vis, ww, wh); ctx.restore();
    // haze while it is far
    
  }
}
// the wave tapers into a low shoulder on the left (soft painted mask), so it never shows a hard image edge
function bakeWave() {
  const im = IMG.wave, w = im.width, h = im.height;
  const m = offscreen(w, h), g = m.getContext('2d');
  g.filter = `blur(${Math.round(w * .05)}px)`; g.fillStyle = '#000';
  g.beginPath(); g.moveTo(w * .05, h * 1.1); g.bezierCurveTo(w * .2, h * .8, w * .26, h * .3, w * .46, h * .02); g.lineTo(w + 50, -50); g.lineTo(w + 50, h + 50); g.lineTo(-50, h + 50); g.closePath(); g.fill();
  const c = offscreen(w, h), cg = c.getContext('2d'); cg.drawImage(im, 0, 0); cg.globalCompositeOperation = 'destination-in'; cg.drawImage(m, 0, 0);
  IMG.wave = c;
}
function waveDraw(cx, y, ww, wh) { ctx.drawImage(IMG.wave, cx - ww / 2, y, ww, wh); }
// foam wipe: puffy painted foam clumps burst from the crest and fill the frame
const FOAM = (() => { const r = rng(91); return Array.from({ length: 46 }, (_, i) => { const n = 5 + (r() * 4 | 0); return { x: r() * 1.3 - .15, y: -.25 + r() * .7, t0: 28.15 + (i / 46) * .95 + r() * .15, R: .10 + r() * .16, dx: (r() - .5) * .3, dy: .25 + r() * .45, puffs: Array.from({ length: n }, () => [(r() - .5) * 1.6, (r() - .5) * .9, .45 + r() * .55]) }; }); })();
function drawFoam(t) {
  if (t < 28.0 || t > 30.4) return;
  const back = seg(t, 28.9, 29.5); if (back > 0) { ctx.fillStyle = `rgba(232,236,234,${smr(back)})`; ctx.fillRect(0, 0, W, H); }
  for (const f of FOAM) {
    const p = seg(t, f.t0, f.t0 + .8); if (p <= 0) continue; const e = 1 - Math.pow(1 - p, 3);
    const x = (f.x + f.dx * e) * W, y = (f.y + f.dy * e) * H, R = f.R * W * (.15 + 1.6 * e);
    const layers = [['#9fb4c2', R * .10, 1.0], ['#e9e6dc', 0, .96], ['#fbf8f0', -R * .12, .7]];
    for (const [col, oy, k] of layers) { ctx.fillStyle = col; ctx.beginPath(); for (const [px, py, pr] of f.puffs) { ctx.moveTo(x + px * R + pr * R * k, y + py * R + oy); ctx.arc(x + px * R, y + py * R + oy, pr * R * k, 0, 6.283); } ctx.fill(); }
  }
  // spray
  const r = rng(404);
  for (let i = 0; i < 180; i++) { const t0 = 27.7 + r() * 1.5, p = seg(t, t0, t0 + .9); const x0 = r(), vy = r(), s = r(); if (p <= 0 || p >= 1) continue; const x = (x0 + (x0 - .5) * p * .6) * W, y = (.45 - vy * .45 * p + p * p * .7) * H; ctx.fillStyle = `rgba(250,248,240,${.9 * (1 - p)})`; ctx.beginPath(); ctx.arc(x, y, (3 + s * 12) * K * (1 + p * 2.5), 0, 6.283); ctx.fill(); }
  const full = seg(t, 29.3, 29.7); if (full > 0) { ctx.fillStyle = `rgba(246,242,232,${smr(full)})`; ctx.fillRect(0, 0, W, H); }
}
// white -> lamp bulb (shape match)
function drawWhiteIris(t, m) {
  if (t < 29.6 || t > 32.4) return;
  const [bx, by] = m.p(BULB[0], BULB[1]); const br = BULB_R * IMG.desk.width * m.s * 1.15;
  const p = smr(seg(t, 30.15, 31.4)), R = lerpLog(Math.hypot(W, H) * 1.3, br, p);
  const a = 1 - smr(seg(t, 31.3, 32.3));
  const g = ctx.createRadialGradient(bx, by, R * .82, bx, by, R);
  g.addColorStop(0, `rgba(250,240,220,${a})`); g.addColorStop(1, 'rgba(250,240,220,0)');
  ctx.fillStyle = `rgba(250,240,220,${a})`; ctx.beginPath(); ctx.arc(bx, by, R * .82, 0, 6.283); ctx.fill();
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, R, 0, 6.283); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(bx, by, br * 5, [255, 200, 130], .5 * a); ctx.restore();
}

// ================= HERO: paper airplane (code-drawn 3D, flat shaded) =================
// keys: t, [x, y, size(frac of W), yaw, pitch, roll, elev, alpha, altitude(for reflection)]
const PLANE = track([
  [0, [.745, .83, .10, 150, 0, 0, 26, 1, 0]],
  [1.1, [.745, .83, .10, 150, 0, 0, 26, 1, 0]],
  [2.0, [.70, .60, .085, 160, 18, -18, 16, 1, 0]],
  [2.9, [.58, .52, .05, 125, 8, -10, 12, 1, 0]],
  [3.7, [.52, .55, .016, 100, 0, 0, 10, 1, 0]],
  [4.1, [.50, .53, .004, 95, 0, 0, 10, 0, 0]],
  [4.8, [.50, .55, .012, 92, -4, 6, 34, 0, 0]],
  [6.0, [.50, .56, .06, 92, -6, 10, 34, 1, 0]],
  [7.8, [.57, .50, .072, 62, -4, 24, 30, 1, 0]],
  [9.3, [.50, .56, .075, 85, 4, -10, 22, 1, 0]],
  [10.8, [.46, .60, .078, 82, 34, 0, 8, 1, 0]],
  [12.8, [.53, .52, .072, 88, 28, 14, 6, 1, 0]],
  [14.6, [.49, .50, .066, 84, 18, -6, 6, 1, 0]],
  [16.2, [.46, .56, .056, 72, 8, 4, 4, 1, 0]],
  [18.2, [.55, .46, .014, 82, 0, 0, 4, 1, 0]],
  [18.9, [.56, .45, .003, 85, 0, 0, 4, 0, 0]],
  [24.6, [.18, .12, .03, 20, -20, 10, 8, 0, .3]],
  [25.2, [.26, .26, .05, 20, -18, 10, 8, 1, .26]],
  [26.6, [.44, .60, .07, 8, -3, 0, 6, 1, .07]],
  [27.9, [.55, .66, .078, 0, 0, -4, 6, 1, .045]],
  [29.0, [.63, .64, .085, -4, 2, -6, 6, 1, .05]],
  [29.6, [.66, .63, .086, -4, 2, -6, 6, 0, .05]],
  [31.3, [-.12, .18, .09, -25, -8, 18, 18, 0, 0]],
  [31.5, [-.08, .2, .09, -25, -8, 18, 18, 1, 0]],
  [33.0, [.40, .40, .10, -12, -10, 16, 20, 1, 0]],
  [34.4, [.69, .73, .10, 60, -5, 0, 25, 1, 0]],
  [35.3, [.745, .83, .10, 150, 0, 0, 26, 1, 0]],
  [36, [.745, .83, .10, 150, 0, 0, 26, 1, 0]],
]);
const PM = { N: [.55, 0, 0], T: [-.45, .02, 0], L: [-.45, .07, .42], R: [-.45, .07, -.42], K: [-.38, -.15, 0] };
const FACES = [['N', 'T', 'L', 1], ['N', 'T', 'R', .93], ['N', 'T', 'K', .8]];
function rot(p, yaw, pitch, roll, elev) {
  let [x, y, z] = p, c, s, t;
  c = Math.cos(roll); s = Math.sin(roll); t = y * c - z * s; z = y * s + z * c; y = t;   // about x
  c = Math.cos(pitch); s = Math.sin(pitch); t = x * c - y * s; y = x * s + y * c; x = t; // about z
  c = Math.cos(yaw); s = Math.sin(yaw); t = x * c - z * s; z = x * s + z * c; x = t;     // about y
  c = Math.cos(elev); s = Math.sin(elev); t = y * c - z * s; z = y * s + z * c; y = t;   // view elevation
  return [x, y, z];
}
function drawPlane(t, mirror) {
  const [x, y, s, yaw, pitch, roll, elev, a, alt] = PLANE(t);
  if (a <= .01 || s < .002) return;
  const d = Math.PI / 180, px = x * W, py = mirror ? (y + 2 * alt) * H : y * H, S = s * W;
  const P = {}; for (const k in PM) P[k] = rot(PM[k], yaw * d, pitch * d, roll * d, elev * d);
  const L = [-.35, .8, .5], ln = Math.hypot(...L);
  const faces = FACES.map(([a1, b1, c1, tone]) => {
    const A = P[a1], B = P[b1], C = P[c1];
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const nl = Math.hypot(...n) || 1;
    const lam = Math.abs((n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / nl / ln);
    return { pts: [A, B, C], z: (A[2] + B[2] + C[2]) / 3, b: (.5 + .5 * lam) * tone };
  }).sort((f, g) => f.z - g.z);
  ctx.save(); ctx.globalAlpha = a * (mirror ? .3 : 1); ctx.translate(px, py); if (mirror) ctx.scale(1, -1);
  if (!mirror) { // soft shadow (on desk) / glow
    const onDesk = (t < 1.6 || t > 34.6) ? 1 - Math.max(seg(t, 1.1, 1.6), 1 - seg(t, 34.6, 35.3)) : 0;
    if (onDesk > 0) { ctx.fillStyle = `rgba(20,14,10,${.35 * onDesk})`; ctx.beginPath(); ctx.ellipse(S * .05, S * .12, S * .5, S * .08, 0, 0, 6.283); ctx.fill(); }
  }
  for (const f of faces) {
    const c = mixC([120, 136, 160], [250, 244, 232], f.b);
    ctx.fillStyle = rgb(c); ctx.strokeStyle = 'rgba(40,50,70,.45)'; ctx.lineWidth = Math.max(1, S * .012); ctx.lineJoin = 'round';
    ctx.beginPath(); f.pts.forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, p[0] * S, -p[1] * S)); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// ================= TEXT =================
function title(t, str, t0, t1, y, size, font = 'PB', col = [250, 243, 230]) {
  if (t < t0 - .1 || t > t1 + .1) return;
  ctx.save(); ctx.font = `${size * K}px ${font}`; ctx.textBaseline = 'middle';
  const chars = [...str], ws = chars.map((c) => ctx.measureText(c).width), sp = size * K * .02;
  let x = W / 2 - (ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1)) / 2;
  const out = 1 - smr(seg(t, t1 - .5, t1));
  chars.forEach((c, i) => {
    const p = smr(seg(t, t0 + i * .045, t0 + i * .045 + .55)), a = p * out;
    if (a > .01) { ctx.fillStyle = rgb(col, a); ctx.shadowColor = `rgba(0,0,0,${.45 * a})`; ctx.shadowBlur = 18 * K; ctx.fillText(c, x, y * H + (1 - p) * 18 * K - (1 - out) * 10 * K); }
    x += ws[i] + sp;
  });
  ctx.restore();
}

// ================= FRAME =================
function renderAt(tt) {
  const t = ((tt % D) + D) % D;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  // crash shake (deterministic)
  const sh = Math.sin(Math.PI * seg(t, 27.6, 29.7)) * 9 * K;
  ctx.save(); ctx.translate(Math.sin(t * 37) * sh, Math.cos(t * 29) * sh * .7);
  ctx.translate(W / 2, H / 2); ctx.scale(1 + sh / W * 3, 1 + sh / W * 3); ctx.translate(-W / 2, -H / 2);
  let deskMap = null;
  const hullCovered = hullX(t) < 0;
  if (t < 6.4 || t > 29.95) deskMap = drawDesk(t);
  else if (t < 20.6 && !(t > 19.9 && hullCovered)) drawOutdoor(t, SCREEN);
  else if (t < 25.0) drawCabin(t);
  else drawOcean(t, SCREEN);
  // hero
  if (t > 25 && t < 29.7) drawPlane(t, true);
  drawPlane(t, false);
  if (t > 6 && t < 20.6) drawOutdoorFront(t, SCREEN);
  drawHull(t);
  drawFoam(t);
  ctx.restore();
  if (deskMap && t > 29.5) drawWhiteIris(t, deskMap);
  if (t >= 29.7 && t < 30.2) { ctx.fillStyle = 'rgb(246,242,232)'; ctx.fillRect(0, 0, W, H); }
  // titles
  title(t, '질문 하나를 접어 날렸다', .25, 3.0, .15, 64);
  title(t, '먼 길을 돌아, 답이 되어 돌아왔다', 32.0, 35.2, .15, 60);
  title(t, 'Work by AX', 33.0, 35.2, .225, 26, 'PL', [235, 222, 200]);
  // grade: vignette + grain
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * 1.05);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.38)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const f = Math.round(t * FPS), r = rng(f * 977 + 3);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .10;
  ctx.translate(-r() * 256, -r() * 256); ctx.fillStyle = ctx.createPattern(grain, 'repeat'); ctx.fillRect(0, 0, W + 256, H + 256); ctx.restore();
}
window.renderAt = renderAt;
// motion blur: average n sub-frames across half a frame (shutter 180°)
let acc = null;
window.renderBlur = (t, n = 3) => {
  if (n <= 1) return renderAt(t);
  acc = acc || offscreen(W, H); const a = acc.getContext('2d');
  for (let k = 0; k < n; k++) { renderAt(t + (k / (n - 1) - .5) * .5 / FPS); a.globalAlpha = 1 / (k + 1); a.drawImage(cv, 0, 0); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'copy'; ctx.drawImage(acc, 0, 0); ctx.globalCompositeOperation = 'source-over';
};

// ---------- boot ----------
(async () => {
  await Promise.all(Object.keys(names).map(loadImg));
  await Promise.all([document.fonts.load(`64px PB`, '질문'), document.fonts.load(`26px PL`, 'Work')]);
  bake();
  if (Q.has('t')) { renderAt(+Q.get('t')); window.__ready = true; return; }
  // browser preview: play / scrub
  const ui = document.getElementById('ui'); ui.hidden = false;
  const sc = document.getElementById('sc'), tt = document.getElementById('tt'), pp = document.getElementById('pp');
  let playing = true, t0 = performance.now(), cur = 0;
  pp.onclick = () => { playing = !playing; pp.textContent = playing ? '⏸' : '▶'; t0 = performance.now() - cur * 1000; };
  sc.oninput = () => { cur = +sc.value; t0 = performance.now() - cur * 1000; if (!playing) { renderAt(cur); tt.textContent = cur.toFixed(2) + 's'; } };
  addEventListener('keydown', (e) => { if (e.code === 'Space') pp.onclick(); });
  (function loop() { if (playing) { cur = ((performance.now() - t0) / 1000) % D; sc.value = cur; renderAt(cur); tt.textContent = cur.toFixed(2) + 's'; } requestAnimationFrame(loop); })();
  window.__ready = true;
})();
