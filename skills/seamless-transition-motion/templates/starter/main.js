// 끊김 없는 한 컷 모션 그래픽 스타터 (16:9, Canvas 2D). 모든 프레임은 시간 t의 순수 함수 renderAt(t).
// 그림이 없어도 돌아가게 장면 그림을 코드로 임시 생성해요(placeholder). 진짜 그림은 layers/<이름>.png|jpg 로 넣으면 자동 대체.
// 전환이 순서대로 나와요 (번호는 references/transition-catalog.md 와 같아요):
//   ① 화면 속으로 파고들기 → ② 틸트업 → ③ 구름 덮기 → ④ 패널 와이프(모션블러) → ① 창문 속으로 파고들기
//   → ⑤ 거품 덮기 → ⑥ 흰 원이 전구로(모양 이어붙이기) → ⑦ 처음으로 되돌아가는 루프
'use strict';
const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1920), H = +(Q.get('h') || 1080), K = W / 1920;
const D = 22, FPS = 30;                       // 길이(초), fps. index.html 의 슬라이더 max 도 같이 고치세요.
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
cv.style.width = Q.has('t') ? W + 'px' : '100vw'; cv.style.height = Q.has('t') ? H + 'px' : 'calc(100vw*9/16)';
const ctx = cv.getContext('2d');
window.META = { fps: FPS, duration: D, loop: true };

// ---------- 수학 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, x) => a + (b - a) * x;
const seg = (t, a, b) => clamp((t - a) / (b - a));                 // t 가 a→b 일 때 0→1
const sm = (x) => x * x * (3 - 2 * x);
const smr = (x) => x * x * x * (x * (x * 6 - 15) + 10);            // smootherstep: 카메라 기본 이징
const eio = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerpLog = (a, b, x) => Math.exp(lerp(Math.log(a), Math.log(b), x));   // 줌은 로그 보간(속도감이 일정)
function rng(seed) { let s = seed >>> 0; return () => { s += 0x6D2B79F5; let r = Math.imul(s ^ (s >>> 15), 1 | s); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const mixC = (a, b, x) => a.map((v, i) => Math.round(lerp(v, b[i], x)));
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const offscreen = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- 그림(레이어) ----------
// 실제 작업에서는 2752x1536 이상(16:9 2K)으로 만든 정지 그림을 쓰세요. 업스케일 금지.
const AW = 2752, AH = 1536;
const HOLE = [.37, .30, .67, .72];            // room 의 모니터 구멍(그림 크기 대비 0~1) — 투명하게 뚫려 있어요
const HEX = [.35, .25, .65, .75];             // cabin 의 창문 구멍
const BULB = [.22, .25], BULB_R = .03;        // room 의 전구 위치·반지름(그림 폭 대비)
const IMG = {};
const FILES = { room: 'png', city: 'jpg', clouds: 'png', cabin: 'png', sea: 'jpg' };
const loadImg = (n) => new Promise((res) => { const i = new Image(); i.onload = () => res(IMG[n] = i); i.onerror = () => res(IMG[n] = paint(n)); i.src = `layers/${n}.${FILES[n]}`; });
function paint(n) { // 임시 그림 (파일이 없을 때만 쓰임)
  const c = offscreen(AW, AH), g = c.getContext('2d'), r = rng(n.length * 17 + 3);
  const lin = (y0, y1, a, b) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
  if (n === 'room') {
    g.fillStyle = lin(0, AH, '#3a2c28', '#1c1512'); g.fillRect(0, 0, AW, AH);
    g.fillStyle = '#2a1d17'; g.fillRect(0, AH * .78, AW, AH * .22);
    g.fillStyle = '#10151d'; g.beginPath(); g.roundRect(AW * .35, AH * .27, AW * .34, AH * .48, 30); g.fill();
    g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(AW * BULB[0], AH * BULB[1], AW * BULB_R, 0, 6.283); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillRect(AW * HOLE[0], AH * HOLE[1], AW * (HOLE[2] - HOLE[0]), AH * (HOLE[3] - HOLE[1]));
  } else if (n === 'city') {
    g.fillStyle = lin(0, AH, '#0d1a30', '#2a3b5c'); g.fillRect(0, 0, AW, AH);
    for (let i = 0; i < 46; i++) { const w = 60 + r() * 120, h = AH * (.25 + r() * .5), x = r() * AW; g.fillStyle = `rgb(${12 + r() * 14},${18 + r() * 14},${34 + r() * 20})`; g.fillRect(x, AH - h, w, h);
      for (let k = 0; k < 14; k++) { g.fillStyle = r() > .5 ? '#ffcf86' : '#26344f'; g.fillRect(x + 8 + r() * (w - 20), AH - h + 10 + r() * (h - 20), 7, 10); } }
  } else if (n === 'clouds') {
    for (let i = 0; i < 40; i++) { const x = r() * AW, y = AH * (.2 + r() * .6), R = 120 + r() * 220;
      for (let k = 0; k < 7; k++) { const px = x + (r() - .5) * R * 1.6, py = y + (r() - .5) * R * .5, pr = R * (.35 + r() * .4); const gr = g.createRadialGradient(px, py, 0, px, py, pr); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(px - pr, py - pr, 2 * pr, 2 * pr); } }
  } else if (n === 'cabin') {
    g.fillStyle = lin(0, AH, '#8c8a85', '#5d5b57'); g.fillRect(0, 0, AW, AH);
    g.strokeStyle = 'rgba(40,44,52,.35)'; g.lineWidth = 4; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(i * AW / 12, 0); g.lineTo(i * AW / 12, AH); g.stroke(); }
    const cx = AW * (HEX[0] + HEX[2]) / 2, cy = AH * (HEX[1] + HEX[3]) / 2, rx = AW * (HEX[2] - HEX[0]) / 2, ry = AH * (HEX[3] - HEX[1]) / 2;
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); } g.closePath(); g.fill();
  } else if (n === 'sea') {
    g.fillStyle = lin(0, AH * .56, '#f4b98a', '#fbe3c2'); g.fillRect(0, 0, AW, AH * .56);
    g.fillStyle = lin(AH * .56, AH, '#5b8aa8', '#16344f'); g.fillRect(0, AH * .56, AW, AH * .44);
    for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,245,230,${.1 + r() * .25})`; const y = AH * (.58 + r() * r() * .4); g.fillRect(r() * AW, y, 40 + r() * 200, 2 + (y / AH) * 3); }
  }
  return c;
}
let cloudsDark, grain;
function bake() { // 구름 어두운 버전(아래층), 필름 그레인
  const c = IMG.clouds; cloudsDark = offscreen(c.width, c.height); const g = cloudsDark.getContext('2d');
  g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,36,60,.55)'; g.fillRect(0, 0, c.width, c.height);
  grain = offscreen(256, 256); const gg = grain.getContext('2d'), id = gg.createImageData(256, 256), r = rng(7);
  for (let i = 0; i < 65536; i++) { const v = 128 + (r() - .5) * 120; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  gg.putImageData(id, 0, 0);
}

// ---------- 카메라 도우미 ----------
// cam: x,y = 화면 중앙에 오는 그림 위의 점(0~1), z = 줌(1 = 화면을 꽉 채움)
const SCREEN = { x: 0, y: 0, w: W, h: H };
function camMap(img, cam, rect) {
  const s = cam.z * Math.max(rect.w / img.width, rect.h / img.height);
  const dx = rect.x + rect.w / 2 - cam.x * img.width * s, dy = rect.y + rect.h / 2 - cam.y * img.height * s;
  return { s, dx, dy, p: (u, v) => [dx + u * img.width * s, dy + v * img.height * s] };   // p: 그림 좌표(0~1) → 화면 픽셀
}
function blit(img, x, y, w, h) { // 보이는 부분만 그려서 빠르고 샘플링이 좋아요
  const mg = W * .08, x0 = Math.max(x, -mg), y0 = Math.max(y, -mg), x1 = Math.min(x + w, W + mg), y1 = Math.min(y + h, H + mg);
  if (x1 <= x0 || y1 <= y0) return;
  ctx.drawImage(img, (x0 - x) / w * img.width, (y0 - y) / h * img.height, (x1 - x0) / w * img.width, (y1 - y0) / h * img.height, x0, y0, x1 - x0, y1 - y0);
}
function drawCam(img, cam, rect) { const m = camMap(img, cam, rect); blit(img, m.dx, m.dy, img.width * m.s, img.height * m.s); return m; }
const holeRect = (m, b) => { const [x0, y0] = m.p(b[0], b[1]), [x1, y1] = m.p(b[2], b[3]); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };
function interRect(a, b) { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h); return x2 > x && y2 > y ? { x, y, w: x2 - x, h: y2 - y } : null; }
function cover169(v) { let w = v.w, h = v.h; if (w / h > W / H) h = w * H / W; else w = h * W / H; return { x: v.x + v.w / 2 - w / 2, y: v.y + v.h / 2 - h / 2, w, h }; } // 구멍 안의 세계를 16:9 로 꽉 채움
const holeCoversScreen = (hr) => hr.x <= 0 && hr.y <= 0 && hr.x + hr.w >= W && hr.y + hr.h >= H;   // 이때부터 안쪽 세계만 그려도 같은 그림
function glow(x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgb(col, a)); g.addColorStop(.35, rgb(col, a * .35)); g.addColorStop(1, rgb(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }

// ---------- 타임라인(초) — 숫자는 여기서만 고쳐요 ----------
const T = {
  roomPush: [1.2, 5.0],     // ① room 카메라가 모니터 구멍으로 파고듦
  tilt: [5.4, 7.8],         // ② 도시가 아래로 빠지며 위로 틸트
  ascent: [5.6, 9.4],       // 고도 u 0→1 (구름·하늘색의 기준값). 앞구름 덮개는 u≈.6 → 약 7.4초
  hull: [9.9, 11.4],        // ④ 패널 와이프. 가운데 지날 때(hullX<0) 장면을 갈아끼움
  cabinPush: [11.5, 14.9],  // ① cabin 카메라가 창문 구멍으로 파고듦
  foam: [15.9, 17.3],       // ⑤ 거품이 화면을 덮음 (끝나는 순간 100% 흰색)
  iris: [17.5, 18.8],       // ⑥ 흰 원이 전구 크기로 줄어듦
  settle: [17.7, 21.6],     //    room 카메라가 전구에서 처음 구도로 돌아옴 → ⑦ t=22 와 t=0 이 같은 그림
};
const LOOP_AT = T.foam[1];  // 이 시각 이후의 room 은 '돌아온 room'(루프 꼬리)

// ---------- 세계 1: ROOM (모니터 = 하늘 세계로 가는 창) ----------
const roomCam = (t) => {
  if (t < LOOP_AT) { const p = smr(seg(t, ...T.roomPush)); return { x: lerp(.5, (HOLE[0] + HOLE[2]) / 2, p), y: lerp(.5, (HOLE[1] + HOLE[3]) / 2, p), z: lerpLog(1, 3.8, p) }; }
  const p = smr(seg(t, ...T.settle)); return { x: lerp(BULB[0], .5, p), y: lerp(BULB[1], .5, p), z: lerpLog(3.2, 1, p) };
};
function drawRoom(t) {
  const cam = roomCam(t), img = IMG.room, m = camMap(img, cam, SCREEN);
  const hr = holeRect(m, HOLE), v = interRect(hr, { x: -2, y: -2, w: W + 4, h: H + 4 });
  if (v) { // 구멍 안에 '바깥 세계'를 그림 → 카메라가 다가가면 자연스럽게 화면이 바뀌어요
    ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip();
    drawSky(t > LOOP_AT ? t - D : t, cover169(v));             // 루프: 끝부분의 모니터는 '처음 시각'의 하늘을 보여줘요
    const push = t < LOOP_AT ? smr(seg(t, ...T.roomPush)) : 1 - smr(seg(t, ...T.settle));
    const g = ctx.createLinearGradient(hr.x, hr.y, hr.x + hr.w, hr.y + hr.h);   // 유리 반사: 파고들수록 사라짐
    g.addColorStop(0, 'rgba(160,210,255,.16)'); g.addColorStop(.45, 'rgba(255,255,255,.10)'); g.addColorStop(.5, 'rgba(255,255,255,0)');
    ctx.globalAlpha = (1 - push) * .9; ctx.fillStyle = g; ctx.fillRect(hr.x, hr.y, hr.w, hr.h); ctx.restore();
  }
  blit(img, m.dx, m.dy, img.width * m.s, img.height * m.s);
  const [bx, by] = m.p(BULB[0], BULB[1]); glow(bx, by, BULB_R * img.width * m.s * 9, [255, 190, 110], .22 + .02 * Math.sin(t * 2.1));
  return { m, hr };
}

// ---------- 세계 2: SKY (도시 → 구름 → 별) ----------
const ascent = (t) => smr(seg(t, ...T.ascent));
const CLOUDS = [ // uc: 화면 중앙에 오는 고도값, p: 시차 속도(클수록 빠름), sc: 화면 폭 대비 크기, dark: 아래층, front: 비행체 앞, flip, dx
  { uc: .30, p: 1.0, sc: 1.5, dark: 1, flip: 0, dx: .05 }, { uc: .38, p: 1.2, sc: 1.7, dark: 1, flip: 1, dx: -.08 },
  { uc: .46, p: 1.6, sc: 2.0, dark: 0, flip: 0, dx: .10 }, { uc: .54, p: 2.3, sc: 2.6, dark: 0, flip: 1, dx: -.12, front: 1 },
  { uc: .60, p: 3.0, sc: 4.4, dark: 0, flip: 0, dx: 0, front: 1 },          // 화면을 덮는 큰 구름
];
const SKY = [[0, [9, 22, 44], [22, 44, 72]], [.35, [26, 52, 78], [92, 122, 146]], [.55, [70, 96, 120], [170, 182, 190]], [.75, [8, 14, 30], [30, 46, 70]], [1, [3, 5, 12], [9, 14, 28]]];
function skyAt(u) { for (let i = 0; i < SKY.length - 1; i++) if (u <= SKY[i + 1][0]) { const x = sm((u - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0])); return [mixC(SKY[i][1], SKY[i + 1][1], x), mixC(SKY[i][2], SKY[i + 1][2], x)]; } return [SKY[4][1], SKY[4][2]]; }
const stars = (() => { const r = rng(31); return Array.from({ length: 160 }, () => [r(), r(), r() * 6.28, r()]); })();
function cloudLayer(L, u, t, rect) {
  const img = L.dark ? cloudsDark : IMG.clouds, w = rect.w * L.sc, h = w * img.height / img.width;
  const cy = rect.y + rect.h * (.5 + (u - L.uc) * L.p * 4.2);                   // 고도가 오르면 아래→위로 지나가요(층마다 속도 달라 시차)
  if (cy - h / 2 > rect.y + rect.h || cy + h / 2 < rect.y) return;                // 화면 밖이면 그리지 않음 → 구름이 너무 일찍 보이지 않아요
  const cx = rect.x + rect.w * (.5 + L.dx + .02 * Math.sin(t * .2 + L.uc * 9)) + (t - 10) * rect.w * .006 * (L.p - 1);
  ctx.save(); ctx.translate(cx, cy); if (L.flip) ctx.scale(-1, 1); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
}
function drawSky(t, rect) {
  const u = ascent(t), [top, bot] = skyAt(u);
  const g = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h); g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(bot)); ctx.fillStyle = g; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  const sa = smr(seg(u, .55, .9)); // 별: 구름 덮개 아래에서 서서히 나타남
  if (sa > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [sx, sy, ph, b] of stars) { ctx.fillStyle = `rgba(230,236,255,${sa * (.35 + .45 * Math.max(0, Math.sin(t * (.8 + b * 2.2) + ph)))})`; ctx.beginPath(); ctx.arc(rect.x + sx * rect.w, rect.y + sy * rect.h, (1.4 + b * 2.4) * K * rect.w / W, 0, 6.283); ctx.fill(); } ctx.restore(); }
  const down = smr(seg(t, ...T.tilt)); // ② 틸트업: 도시 그림을 아래로 밀어냄(= 카메라가 위를 봄)
  if (down < 1) {
    const r2 = { x: rect.x, y: rect.y + down * rect.h * 1.45, w: rect.w, h: rect.h };
    const m = drawCam(IMG.city, { x: .5, y: .62 - .08 * seg(t, 3, 10), z: 1.16 * (1 - .12 * down) }, r2);
    const hg = ctx.createLinearGradient(0, m.dy - rect.h * .02, 0, m.dy + rect.h * .35); hg.addColorStop(0, rgb(top, 1)); hg.addColorStop(1, rgb(top, 0)); // 도시 윗단을 하늘색으로 녹임
    ctx.fillStyle = hg; ctx.fillRect(rect.x, Math.max(rect.y, m.dy - rect.h * .02), rect.w, rect.h * .4);
  }
  for (const L of CLOUDS) if (!L.front) cloudLayer(L, u, t, rect);
}
function drawSkyFront(t, rect) { // ③ 앞구름 + 안개(완전히 가려지는 순간이 장면 교체 타이밍)
  const u = ascent(t); for (const L of CLOUDS) if (L.front) cloudLayer(L, u, t, rect);
  const fog = smr(seg(u, .535, .585)) * (1 - smr(seg(u, .615, .675)));
  if (fog > 0) { const g = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h); g.addColorStop(0, `rgba(236,226,206,${fog})`); g.addColorStop(1, `rgba(176,190,200,${fog})`); ctx.fillStyle = g; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); }
}

// ---------- ④ 패널 와이프 (옆으로 휙 지나가는 큰 판, 모션블러는 renderBlur 서브프레임이 만들어요) ----------
const hullX = (t) => lerp(1.55, -1.55, eio(seg(t, ...T.hull)));      // 패널 중심(화면 폭 단위). 0 이면 화면 정중앙
function drawHull(t) {
  const p = seg(t, ...T.hull); if (p <= 0 || p >= 1) return;
  const cx = hullX(t) * W + W / 2, pw = W * 1.9, ph = H * 1.7;       // 폭 1.9W·높이 1.7H·살짝 기울임 → 가운데에서 화면을 확실히 다 덮음
  ctx.save(); ctx.translate(cx, H / 2); ctx.rotate(-.06);
  const g = ctx.createLinearGradient(-pw / 2, 0, pw / 2, 0); g.addColorStop(0, '#8e8a83'); g.addColorStop(.06, '#e9e2d4'); g.addColorStop(.5, '#f3eee4'); g.addColorStop(.94, '#d8d0c2'); g.addColorStop(1, '#7d7a75');
  ctx.fillStyle = g; ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
  ctx.strokeStyle = 'rgba(90,96,108,.18)'; ctx.lineWidth = 3 * K; for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * pw / 9, -ph / 2); ctx.lineTo(i * pw / 9, ph / 2); ctx.stroke(); }
  ctx.restore();
}

// ---------- 세계 3: CABIN (창문 구멍 → SEA) ----------
const cabinCam = (t) => { const p = smr(seg(t, ...T.cabinPush)); return { x: lerp(.5, (HEX[0] + HEX[2]) / 2, p), y: lerp(.5, (HEX[1] + HEX[3]) / 2, p), z: lerpLog(1.1, 4.6, p) }; };
const seaCam = (t) => ({ x: lerp(.45, .55, seg(t, 11.5, 17.5)), y: .52, z: lerp(1.14, 1.04, seg(t, 11.5, 17.5)) });
function drawCabin(t) {
  const m = camMap(IMG.cabin, cabinCam(t), SCREEN), hr = holeRect(m, HEX), v = interRect(hr, { x: -2, y: -2, w: W + 4, h: H + 4 });
  if (v) { ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip(); drawSea(t, cover169(v)); ctx.restore(); }
  blit(IMG.cabin, m.dx, m.dy, IMG.cabin.width * m.s, IMG.cabin.height * m.s);
  return hr;
}
function drawSea(t, rect) { drawCam(IMG.sea, seaCam(t), rect); }

// ---------- ⑤ 거품 덮기 ----------
const FOAM = (() => { const r = rng(91); return Array.from({ length: 46 }, (_, i) => { const n = 5 + (r() * 4 | 0); return { x: r() * 1.3 - .15, y: -.25 + r() * .7, t0: T.foam[0] + (i / 46) * .7 + r() * .1, R: .10 + r() * .16, dx: (r() - .5) * .3, dy: .25 + r() * .45, puffs: Array.from({ length: n }, () => [(r() - .5) * 1.6, (r() - .5) * .9, .45 + r() * .55]) }; }); })();
function drawFoam(t) {
  if (t < T.foam[0] - .2 || t > T.foam[1] + .3) return;
  const back = seg(t, T.foam[0] + .8, T.foam[1] - .3); if (back > 0) { ctx.fillStyle = `rgba(232,236,234,${smr(back)})`; ctx.fillRect(0, 0, W, H); }   // 거품 사이 빈틈을 흰 바탕이 먼저 메움
  for (const f of FOAM) {
    const p = seg(t, f.t0, f.t0 + .8); if (p <= 0) continue; const e = 1 - Math.pow(1 - p, 3);                  // easeOutCubic: 터지듯 커짐
    const x = (f.x + f.dx * e) * W, y = (f.y + f.dy * e) * H, R = f.R * W * (.15 + 1.6 * e);
    for (const [col, oy, k] of [['#9fb4c2', R * .10, 1.0], ['#e9e6dc', 0, .96], ['#fbf8f0', -R * .12, .7]]) { // 3겹: 그림자색·본색·하이라이트
      ctx.fillStyle = col; ctx.beginPath(); for (const [px, py, pr] of f.puffs) { ctx.moveTo(x + px * R + pr * R * k, y + py * R + oy); ctx.arc(x + px * R, y + py * R + oy, pr * R * k, 0, 6.283); } ctx.fill(); }
  }
  const full = seg(t, T.foam[1] - .5, T.foam[1]); if (full > 0) { ctx.fillStyle = `rgba(246,242,232,${smr(full)})`; ctx.fillRect(0, 0, W, H); }   // 100% 덮은 뒤에만 장면 교체
}
// ---------- ⑥ 흰 원 → 전구 (모양 이어붙이기) ----------
function drawWhiteIris(t, m) {
  if (t < T.foam[1] || t > T.iris[1] + 1.2) return;
  const [bx, by] = m.p(BULB[0], BULB[1]), br = BULB_R * IMG.room.width * m.s * 1.15;
  const p = smr(seg(t, ...T.iris)), R = lerpLog(Math.hypot(W, H) * 1.3, br, p);          // 처음 반지름은 화면 대각선보다 크게(완전 덮음)
  const a = 1 - smr(seg(t, T.iris[1] - .1, T.iris[1] + 1.0));
  const g = ctx.createRadialGradient(bx, by, R * .82, bx, by, R); g.addColorStop(0, `rgba(250,240,220,${a})`); g.addColorStop(1, 'rgba(250,240,220,0)');
  ctx.fillStyle = `rgba(250,240,220,${a})`; ctx.beginPath(); ctx.arc(bx, by, R * .82, 0, 6.283); ctx.fill(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, R, 0, 6.283); ctx.fill();
}

// ---------- 프레임 ----------
function renderAt(tt) {
  const t = ((tt % D) + D) % D;                                                    // ⑦ 루프: 어떤 t 든 0~D 로 접어요
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  let roomMap = null;
  // 어느 세계를 그릴지는 '완전히 가려졌을 때(또는 구멍이 화면을 덮었을 때)'만 바꿔요 → 교체 순간에 눈에 안 띔
  const camR = roomCam(t), mR = camMap(IMG.room, camR, SCREEN), hrR = holeRect(mR, HOLE);
  const inRoom = t < T.roomPush[0] || (t < LOOP_AT && !holeCoversScreen(hrR)) || t >= LOOP_AT;
  if (inRoom) roomMap = drawRoom(t);
  else if (t < T.hull[1] && !(t > T.hull[0] && hullX(t) < 0)) { drawSky(t, SCREEN); drawSkyFront(t, SCREEN); }
  else if (t < T.cabinPush[1] && !holeCoversScreen(holeRect(camMap(IMG.cabin, cabinCam(t), SCREEN), HEX))) drawCabin(t);
  else drawSea(t, SCREEN);
  drawHull(t); drawFoam(t);
  if (roomMap) drawWhiteIris(t, roomMap.m);
  // 마무리: 비네트 + 필름 그레인(프레임 번호로 고정된 난수 → 재현 가능)
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.38)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const r = rng(Math.round(t * FPS) * 977 + 3); ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .10; ctx.translate(-r() * 256, -r() * 256); ctx.fillStyle = ctx.createPattern(grain, 'repeat'); ctx.fillRect(0, 0, W + 256, H + 256); ctx.restore();
}
window.renderAt = renderAt;
let acc = null; // 모션블러: 반 프레임(셔터 180°) 구간의 서브프레임 n 장을 평균
window.renderBlur = (t, n = 3) => {
  if (n <= 1) return renderAt(t);
  acc = acc || offscreen(W, H); const a = acc.getContext('2d');
  for (let k = 0; k < n; k++) { renderAt(t + (k / (n - 1) - .5) * .5 / FPS); a.globalAlpha = 1 / (k + 1); a.drawImage(cv, 0, 0); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'copy'; ctx.drawImage(acc, 0, 0); ctx.globalCompositeOperation = 'source-over';
};

// ---------- 시작 ----------
(async () => {
  await Promise.all(Object.keys(FILES).map(loadImg)); bake();
  if (Q.has('t')) { renderAt(+Q.get('t')); window.__ready = true; return; }              // 렌더러 모드: UI 없음
  const ui = document.getElementById('ui'); ui.hidden = false;                            // 미리보기 모드: 재생바 표시
  const sc = document.getElementById('sc'), tt = document.getElementById('tt'), pp = document.getElementById('pp');
  let playing = true, t0 = performance.now(), cur = 0;
  pp.onclick = () => { playing = !playing; pp.textContent = playing ? '⏸' : '▶'; t0 = performance.now() - cur * 1000; };
  sc.oninput = () => { cur = +sc.value; t0 = performance.now() - cur * 1000; if (!playing) { renderAt(cur); tt.textContent = cur.toFixed(2) + 's'; } };
  addEventListener('keydown', (e) => { if (e.code === 'Space') pp.onclick(); });
  (function loop() { if (playing) { cur = ((performance.now() - t0) / 1000) % D; sc.value = cur; renderAt(cur); tt.textContent = cur.toFixed(2) + 's'; } requestAnimationFrame(loop); })();
  window.__ready = true;
})();
