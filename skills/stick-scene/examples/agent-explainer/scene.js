(function () {
const R = window.RIG;
const { C, E, P, mix, legs, walkSeg, fig, frontArm, inkFill, rr, ln, text, seg, breathe, pulse, lp, sparks, tickBadge, bubble, words, pill, arrow, arcArrow, circle, wline, tw, floatText, win, lerp, clamp } = R;
const cv = document.getElementById('c'), g = cv.getContext('2d');
const W = 1080, H = 1920, K = 2.6, GX = 540, GPX = 1300, D = 0.5;
const TOTAL = 49.6;
const BG = '#f8f6f1', INK = C.ink, BUT = C.butterHi, BUTS = C.butter, MUTED = '#6b6b6b';
const WD = window.WORDS; // [word,start,end]
const ws = (i) => WD[i][1];
const sm = (a, b, N) => E.soft(seg(N, a, b));
const bump = (N, a, b, c, d) => E.soft(seg(N, a, b)) * (1 - E.soft(seg(N, c, d)));

// ---------- poses
const REST = P({ hF: [12, -60], hB: [-4, -52] });
const THINK = P({ hF: [10, -96], head: [7, -116], hB: [-4, -54] });
const CHEER = P({ hF: [14, -132], hB: [-10, -130], head: [3, -118] });
const CHEST = P({ hF: [9, -80], hB: [-4, -54], head: [5, -117], ef: 1 });
const POINT = P({ hF: [40, -100], hB: [-4, -54], head: [10, -116] });
const reachP = (wx, wy, x, sx) => P({ hF: lp([wx, wy], x, 0, sx), hB: [-4, -54], head: [9, -114], chest: [3, -90] });
const typeP = (kx, ky, x, sx, t) => { const b = Math.sin(t * 22) * 2.2; return P({ hF: lp([kx + 5, ky + b], x, 0, sx), hB: lp([kx - 7, ky - b], x, 0, sx), head: [9, -114], chest: [4, -89], hang: 0 }); };
function track(T, segs, x0) {
  let x = x0, gt = { ph: 0, amp: 0, stride: 1 };
  for (const s of segs) {
    if (T < s[0]) break;
    const w = walkSeg(T, s[0], s[1], s[2], s[3]);
    x = w.x;
    if (T <= s[1]) gt = w;
  }
  return { x, gt };
}

// ---------- props
function desk(g, x0, x1) {
  ln(g, x0 + 18, -60, x0 + 14, 0, 2.2); ln(g, x1 - 8, -60, x1 - 4, 0, 2.2);
  rr(g, x0, -66, x1 - x0, 7, 2.5); inkFill(g, C.wood, 1.6);
}
function monitor(g, M, title) {
  const cx = M.x + M.w / 2;
  ln(g, cx, M.y + M.h, cx, -66, 3);
  rr(g, cx - 16, -70, 32, 5, 2); inkFill(g, C.steel, 1.4);
  rr(g, M.x, M.y, M.w, M.h, 5); inkFill(g, C.paper, 1.8);
  ln(g, M.x, M.y + 13, M.x + M.w, M.y + 13, 1.2);
  for (let i = 0; i < 3; i++) { circle(g, M.x + 7 + i * 6, M.y + 6.5, 1.8); inkFill(g, i === 0 ? BUTS : C.paper, 0.9); }
  if (title) text(g, title, M.x + M.w / 2 + 6, M.y + 10.5, 9, MUTED);
}
function keyboard(g, x0, x1) { rr(g, x0, -71, x1 - x0, 5, 2); inkFill(g, C.chip, 1.3); }
function card(g, cx, cy, w, h, fill) { rr(g, cx - w / 2, cy - h / 2, w, h, 3.5); g.save(); g.translate(1.4, 1.6); g.fillStyle = 'rgba(20,20,20,0.10)'; g.fill(); g.restore(); rr(g, cx - w / 2, cy - h / 2, w, h, 3.5); inkFill(g, fill || C.paper, 1.4); }
function codeCard(g, cx, cy, s) {
  g.save(); g.translate(cx, cy); g.scale(s || 1, s || 1);
  card(g, 0, 0, 26, 17, BUT); text(g, '</>', 0, 4, 9, INK);
  g.restore();
}
function blob(g, circles, fill, lw) {
  for (const c of circles) { circle(g, c[0], c[1], c[2]); g.lineWidth = (lw || 1.6) * 2; g.strokeStyle = INK; g.stroke(); }
  for (const c of circles) { circle(g, c[0], c[1], c[2]); g.fillStyle = fill; g.fill(); }
}
function brain(g, cx, cy, s, k) {
  if (k <= 0) return;
  g.save(); g.globalAlpha *= k; g.translate(cx, cy); g.scale(s, s);
  blob(g, [[-12, -4, 11], [0, -9, 12], [12, -4, 11], [-8, 7, 9], [8, 7, 9], [0, 4, 10]], C.butterSoft, 1.5);
  wline(g, [[-14, -2], [-6, -8], [-2, 0], [4, -9], [10, -1], [14, 4]], 1.3, INK, 0.6, 3);
  wline(g, [[-10, 8], [-3, 3], [3, 9], [9, 5]], 1.2, INK, 0.5, 9);
  ln(g, 0, -20, 0, 12, 1.1, '#b9a46a');
  g.restore();
}
function cloudShape(g, cx, cy, w, h) {
  const r = h * 0.42;
  blob(g, [[cx - w * 0.3, cy + h * 0.08, r * 0.9], [cx - w * 0.08, cy - h * 0.12, r * 1.15], [cx + w * 0.18, cy - h * 0.02, r], [cx + w * 0.34, cy + h * 0.14, r * 0.75], [cx, cy + h * 0.16, r * 0.9]], C.paper, 1.6);
}
function harness(g, J, k) {
  if (k <= 0) return;
  const sh = J.w.sh, hip = J.w.hip, ch = J.w.chest;
  g.save(); g.globalAlpha *= k;
  const a = [sh[0] - 5, sh[1] + 1], b = [hip[0] + 5, hip[1] - 2], c2 = [sh[0] + 5, sh[1] + 1], d = [hip[0] - 5, hip[1] - 2];
  for (const [p, q] of [[a, b], [c2, d]]) { ln(g, p[0], p[1], q[0], q[1], 5.2, INK); ln(g, p[0], p[1], q[0], q[1], 3, BUT); }
  const m = [lerp(sh[0], hip[0], 0.5), lerp(sh[1], hip[1], 0.5)];
  rr(g, m[0] - 4, m[1] - 4, 8, 8, 2); inkFill(g, C.steel, 1.3);
  g.restore();
}
function sweat(g, x, y, k, t) {
  if (k <= 0) return;
  for (let i = 0; i < 2; i++) {
    const ph = ((t * 1.4 + i * 0.5) % 1);
    g.save(); g.globalAlpha *= k * (1 - ph);
    const px = x + i * 6, py = y + ph * 10;
    g.beginPath(); g.moveTo(px, py - 4); g.quadraticCurveTo(px + 3, py, px, py + 2); g.quadraticCurveTo(px - 3, py, px, py - 4);
    inkFill(g, '#dff0ff', 1, INK); g.restore();
  }
}
function bez(a, n) { const pts = []; for (let i = 0; i <= (n || 28); i++) { const u = i / (n || 28), m = 1 - u; pts.push([m*m*m*a[0][0] + 3*m*m*u*a[1][0] + 3*m*u*u*a[2][0] + u*u*u*a[3][0], m*m*m*a[0][1] + 3*m*m*u*a[1][1] + 3*m*u*u*a[2][1] + u*u*u*a[3][1]]); } return pts; }
function pop(g, k, fn, x, y) { if (k <= 0) return; const z = E.back(clamp(k, 0, 1)); g.save(); g.globalAlpha *= clamp(k * 3, 0, 1); g.translate(x, y); g.scale(z, z); fn(); g.restore(); }
function bigPill(g, cx, cy, s, fill, size, ink) { pill(g, cx, cy, s, fill, ink || INK, size); }
function robot(g, pose, x, o) {
  return fig(g, pose, x, 0, Object.assign({ ink: INK, far: '#8f8f8f', bot: { col: BUT, dark: INK, glow: o.glow || 0, blink: o.blink, happy: o.happy } }, o.f || {}));
}
const human = (g, pose, x, o) => fig(g, pose, x, 0, o || {});

// ================= SCENE A: me as the harness (N 0 - 15.4)
const CH = { x: -172, y: -240, w: 110, h: 130 };
const MON_A = { x: 58, y: -172, w: 104, h: 76 };
const LEFT = -46, RIGHT = 46, CYC0 = 0.1, CYC = 3.0;
function sceneA(g, N, t) {
  // chat window on a stand
  ln(g, CH.x + 22, CH.y + CH.h, CH.x + 14, 0, 2.2); ln(g, CH.x + CH.w - 22, CH.y + CH.h, CH.x + CH.w - 14, 0, 2.2);
  win(g, CH.x, CH.y, CH.w, CH.h, null, C.paper);
  text(g, 'AI 채팅', CH.x + CH.w / 2 + 8, CH.y + 10.5, 8, MUTED);
  const brainK = sm(8.1, 8.7, N);
  g.save(); g.globalAlpha *= 1 - brainK;
  pill(g, CH.x + CH.w - 34, CH.y + 30, '분석해 줘', BUTS, INK, 9.5);
  words(g, CH.x + 10, CH.y + 52, 62, 3, '#cfcfcf', 2.4);
  words(g, CH.x + 10, CH.y + 62, 80, 7, '#cfcfcf', 2.4);
  rr(g, CH.x + 10, CH.y + 74, CH.w - 20, 42, 3); inkFill(g, '#262626', 1.3);
  text(g, '</>  코드', CH.x + 36, CH.y + 90, 9, BUT);
  words(g, CH.x + 18, CH.y + 104, 70, 11, '#6b6b6b', 2);
  g.restore();
  brain(g, CH.x + CH.w / 2, CH.y + 58, 1.25, brainK);
  if (brainK > 0) {
    g.save(); g.globalAlpha *= brainK;
    text(g, 'LLM', CH.x + CH.w / 2, CH.y + 104, 15, INK);
    text(g, '생성형 AI', CH.x + CH.w / 2, CH.y + 121, 8.5, MUTED);
    g.restore();
  }
  // chips: read / write / translate
  const chips = [['읽기', 8.84], ['쓰기', 9.34], ['번역', 9.75]];
  chips.forEach(([s, at], i) => {
    const k = seg(N, at + D * 0, at + 0.25) * (1 - seg(N, 14.9, 15.2));
    pop(g, k, () => pill(g, 0, 0, s, C.paper, INK, 11), -32 + i * 44, -222);
  });
  // PC
  desk(g, 44, 166); monitor(g, MON_A, '내 컴퓨터'); keyboard(g, 60, 94);
  // pasted blocks on screen
  let pasted = 0;
  for (let c = 0; c < 2; c++) pasted += seg(N, CYC0 + c * CYC + 1.75, CYC0 + c * CYC + 1.95);
  pasted += seg(N, 13.0, 13.2);
  for (let i = 0; i < 3; i++) {
    const k = clamp(pasted - i, 0, 1);
    if (k > 0) { g.save(); g.globalAlpha *= k; words(g, MON_A.x + 10, MON_A.y + 24 + i * 9, 50 + i * 12, 20 + i, '#9a9a9a', 2.4); g.restore(); }
  }
  // chart that grows when I run the code by hand
  const run = seg(N, 13.3, 14.7);
  if (run > 0) {
    const bx = MON_A.x + 70, by = MON_A.y + 68;
    [0.5, 0.8, 0.65, 1].forEach((h, i) => {
      const hh = 34 * h * E.out3(clamp(run * 1.6 - i * 0.18, 0, 1));
      if (hh > 0.5) { rr(g, bx + i * 8, by - hh, 6, hh, 1.2); inkFill(g, BUT, 1.1); }
    });
  }
  const pcK = sm(12.4, 12.8, N) * (1 - seg(N, 14.9, 15.2));
  pop(g, pcK, () => pill(g, 0, 0, '실행은 내 손으로', BUTS, INK, 10), 106, -30);

  // ---- the figure
  let pose = breathe(REST, t), sx = -1, x = LEFT, gt = { ph: 0, amp: 0, stride: 1 };
  let holdCard = 0, holdNote = 0;
  if (N < CYC0 + 2 * CYC) {
    const c = Math.max(0, Math.floor((N - CYC0) / CYC)), u = N - CYC0 - c * CYC;
    const tr = track(u, [[0.8, 1.45, LEFT, RIGHT], [2.15, 2.85, RIGHT, LEFT]], LEFT);
    x = tr.x; gt = tr.gt;
    sx = u < 0.75 ? -1 : u < 2.05 ? 1 : -1;
    pose = mix(pose, reachP(-70, -116, x, sx), bump(u, 0.05, 0.35, 0.45, 0.7));
    pose = mix(pose, reachP(72, -108, x, sx), bump(u, 1.45, 1.65, 1.85, 2.05));
    holdCard = u > 0.35 && u < 1.78 ? 1 : 0;
  } else if (N < 12.3) {
    const tr = track(N, [[6.2, 7.0, LEFT, 0]], LEFT);
    x = tr.x; gt = tr.gt;
    sx = N < 8.3 ? 1 : -1;
    pose = mix(pose, CHEST, bump(N, 7.0, 7.3, 7.9, 8.2));
    pose = mix(pose, THINK, bump(N, 8.4, 8.7, 10.1, 10.4));
    pose = mix(pose, reachP(-28, -98, x, sx), bump(N, 10.3, 10.7, 11.6, 11.9));
    holdNote = N > 10.95 ? 1 : 0;
  } else {
    const tr = track(N, [[12.45, 13.05, 0, RIGHT]], 0);
    x = tr.x; gt = tr.gt; sx = 1;
    holdNote = N < 13.05 ? 1 : 0;
    pose = mix(pose, typeP(78, -70, x, sx, t), sm(13.0, 13.3, N));
  }
  pose = legs(pose, gt.ph, gt.amp, { arms: false, stride: gt.stride });
  const J = human(g, pose, x, { sx });
  harness(g, J, sm(6.6, 6.9, N) * (1 - sm(8.0, 8.4, N)));
  if (holdCard) { codeCard(g, J.w.handF[0], J.w.handF[1] - 4, 1); frontArm(g, J); }
  if (holdNote) { card(g, J.w.handF[0], J.w.handF[1] - 6, 30, 20, C.paper); words(g, J.w.handF[0] - 10, J.w.handF[1] - 9, 20, 4, '#9a9a9a', 1.8); words(g, J.w.handF[0] - 10, J.w.handF[1] - 3, 16, 9, '#9a9a9a', 1.8); frontArm(g, J); }
  text(g, '나', x, 20, 12, MUTED);
  sweat(g, x + 10 * sx, -118, sm(13.4, 13.7, N) * (1 - seg(N, 14.9, 15.1)), t);

  // flying card into the monitor
  for (let c = 0; c < 2; c++) {
    const k = seg(N, CYC0 + c * CYC + 1.78, CYC0 + c * CYC + 2.0);
    if (k > 0 && k < 1) codeCard(g, lerp(80, 110, k), lerp(-110, -140, k), 1 - k * 0.8);
    floatText(g, 'Ctrl+C', -86, -250 + 128, seg(N, CYC0 + c * CYC + 0.3, CYC0 + c * CYC + 1.2), INK, 11);
    floatText(g, 'Ctrl+V', 118, -186, seg(N, CYC0 + c * CYC + 1.7, CYC0 + c * CYC + 2.6), INK, 11);
  }
  // the note "method + code" flying from the chat to me
  const nk = seg(N, 10.4, 10.95);
  if (nk > 0 && nk < 1) {
    const p = R.arcPt([-80, -150], [-26, -104], 30, E.soft(nk));
    card(g, p[0], p[1], 30, 20, C.paper); words(g, p[0] - 10, p[1] - 3, 20, 4, '#9a9a9a', 1.8);
  }
  pop(g, seg(N, 10.45, 10.7) * (1 - seg(N, 12.2, 12.5)), () => bubble(g, 0, 0, '방법 · 코드만', 1, { size: 11, tail: -30 }), -14, -178);
  // harness callout + arrows: chat -> me -> PC
  const hk = sm(6.75, 7.1, N) * (1 - sm(8.0, 8.4, N));
  if (hk > 0) {
    g.save(); g.globalAlpha *= hk;
    arrow(g, [[-58, -170], [-34, -166], [-16, -132]], { k: hk, lw: 1.8 });
    arrow(g, [[16, -132], [36, -166], [60, -164]], { k: hk, lw: 1.8 });
    g.restore();
    pop(g, hk, () => pill(g, 0, 0, '하네스 = 나', BUT, INK, 13), 0, -192);
  }
}

// ================= SCENE B: the agent (N 15.3 - 34.7)
const MON = { x: 54, y: -186, w: 108, h: 90 };
const ROBX = 40;
const TILES = [['엑셀', 23.21], ['파워포인트', 23.79], ['파이썬', 24.66], ['파일', 25.22]];
const SERVICES = [['노션', 30.61], ['캔바', 31.22], ['구글드라이브', 31.76], ['검색', 32.25], ['회사 DB', 32.62]];
const HUB = [-56, -196];
function sceneB(g, N, t, final) {
  // skill cabinet
  const skK = final ? 0 : sm(26.9, 27.4, N);
  if (skK > 0) {
    g.save(); g.globalAlpha *= skK;
    for (let i = 0; i < 3; i++) { card(g, -148 + i * 9, -98 - i * 3, 34, 22, C.paper); text(g, 'md', -148 + i * 9, -94 - i * 3, 7, MUTED); }
    rr(g, -172, -92, 64, 92, 4); inkFill(g, C.wood, 1.6);
    ln(g, -172, -46, -108, -46, 1.4);
    rr(g, -146, -72, 12, 4, 2); inkFill(g, C.steel, 1); rr(g, -146, -26, 12, 4, 2); inkFill(g, C.steel, 1);
    text(g, '스킬', -140, -54, 12, INK);
    g.restore();
  }
  // desk + monitor
  desk(g, 46, 166); monitor(g, MON, '내 컴퓨터'); keyboard(g, 56, 90);
  // screen content: code/result loop, then app tiles
  const loopK = final ? 0 : sm(19.3, 19.6, N) * (1 - sm(22.8, 23.1, N));
  if (loopK > 0) {
    g.save(); g.globalAlpha *= loopK;
    for (let i = 0; i < 5; i++) words(g, MON.x + 10, MON.y + 25 + i * 10, 60 + (i % 3) * 14, 30 + i, '#a3a3a3', 2.4);
    const bad = seg(N, 21.0, 21.2) * (1 - seg(N, 21.8, 21.95));
    if (bad > 0) pop(g, bad, () => { circle(g, 0, 0, 8); inkFill(g, C.paper, 1.3); ln(g, -3.5, -3.5, 3.5, 3.5, 1.8); ln(g, 3.5, -3.5, -3.5, 3.5, 1.8); }, MON.x + MON.w - 16, MON.y + 30);
    tickBadge(g, MON.x + MON.w - 16, MON.y + 30, seg(N, 21.9, 22.3), 8, BUT, INK);
    g.restore();
  }
  const tilesK = final ? 1 : sm(22.9, 23.2, N);
  if (tilesK > 0) {
    g.save(); g.globalAlpha *= tilesK;
    TILES.forEach(([s, at], i) => {
      const tx = MON.x + 5 + (i % 2) * 49.5, ty = MON.y + 19 + Math.floor(i / 2) * 34;
      const on = final ? 1 : seg(N, at, at + 0.2);
      const z = 1 + 0.12 * Math.sin(Math.PI * on);
      g.save(); g.translate(tx + 23.5, ty + 15); g.scale(z, z);
      rr(g, -23.5, -15, 47, 30, 4); inkFill(g, on > 0.5 ? BUT : C.chip, 1.3);
      text(g, s, 0, 4, s.length > 3 ? 9 : 10.5, INK);
      g.restore();
    });
    g.restore();
    if (!final) tickBadge(g, MON.x + MON.w - 2, MON.y - 2, seg(N, 26.0, 26.4), 9, BUT, INK);
  }
  // plan card (thinking)
  const planK = final ? 0 : sm(17.4, 17.8, N) * (1 - sm(19.1, 19.4, N));
  if (planK > 0) {
    g.save(); g.globalAlpha *= planK;
    card(g, -102, -184, 120, 92, C.paper);
    text(g, '계획 · 사고', -102, -219, 12, INK);
    ln(g, -150, -210, -54, -210, 1.1, '#d4d4d4');
    ['① 데이터 열기', '② 분석하기', '③ 보고서 쓰기'].forEach((s, i) => {
      const k = seg(N, 17.8 + i * 0.35, 18.0 + i * 0.35);
      g.save(); g.globalAlpha *= k; text(g, s, -150, -190 + i * 18, 10.5, INK, 'left'); g.restore();
    });
    g.restore();
    // dotted thought line from head to card
    g.save(); g.globalAlpha *= planK; g.setLineDash([2, 4]); ln(g, -40, -170, ROBX - 2, -126, 1.3, MUTED); g.setLineDash([]); g.restore();
  }
  // harness loop ring
  if (loopK > 0) {
    const cx = -98, cy = -172, r = 50;
    g.save(); g.globalAlpha *= loopK;
    const nodes = [['도구 사용', -Math.PI / 2, 19.91], ['결과 확인', Math.PI / 6, 21.02], ['다시 고침', Math.PI * 5 / 6, 21.84]];
    for (let i = 0; i < 3; i++) {
      const a0 = nodes[i][1] + 0.55, a1 = nodes[(i + 1) % 3][1] + (i === 2 ? Math.PI * 2 : 0) - 0.55;
      arcArrow(g, cx, cy, r, a0, a1, { lw: 1.7 });
    }
    const spin = N > 22.2 ? Math.floor((N - 22.2) / 0.25) % 3 : -1;
    nodes.forEach(([s, a, at], i) => {
      const on = (spin < 0 ? (N >= at && (i === 2 || N < nodes[i + 1][2])) : spin === i) ? 1 : 0;
      const k = seg(N, 19.4 + i * 0.15, 19.7 + i * 0.15);
      pop(g, k, () => pill(g, 0, 0, s, on ? BUT : C.paper, INK, 11.5), cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    });
    text(g, '하네스', cx, cy + 5, 13, INK);
    g.restore();
  }
  // skill card flying to a pin spot near the agent
  const fly = final ? 1 : seg(N, 27.5, 28.2);
  if (!final && fly > 0) {
    const p = R.arcPt([-131, -104], [-104, -160], 34, E.soft(fly));
    const s = lerp(0.55, 1, E.soft(fly));
    g.save(); g.translate(p[0], p[1]); g.scale(s, s);
    card(g, 0, 0, 72, 44, C.butterSoft);
    text(g, 'SKILL.md', 0, -9, 10, INK);
    text(g, '이럴 땐 → 이렇게', 0, 9, 8.5, MUTED);
    g.restore();
    if (fly >= 1) { g.save(); g.globalAlpha *= sm(28.2, 28.5, N) * (1 - sm(29.0, 29.3, N)); g.setLineDash([2, 4]); ln(g, -66, -156, ROBX - 4, -120, 1.3, MUTED); g.setLineDash([]); g.restore(); }
  }
  // MCP hub + services
  const mcpK = final ? 1 : sm(29.15, 29.5, N);
  if (mcpK > 0) {
    // cable agent -> hub
    const ck = final ? 1 : seg(N, 29.25, 29.9);
    const pts = bez([[ROBX - 4, -82], [ROBX - 44, -92], [HUB[0] + 14, -140], [HUB[0], HUB[1] + 10]]);
    R.strokePath(g, R.partial(pts, ck), 2.4, INK);
    SERVICES.forEach(([s, at], i) => {
      const bx = -132 + i * 66, by = -238;
      const lk = final ? 1 : seg(N, at - 0.35, at);
      const p0 = [HUB[0] + (i - 2) * 9, HUB[1] - 10], p1 = [bx, by + 12];
      const q = bez([p0, [p0[0], p0[1] - 12], [p1[0], p1[1] + 14], p1]);
      if (lk > 0) R.strokePath(g, R.partial(q, lk), 1.8, INK);
      const on = final ? 1 : seg(N, at, at + 0.15);
      g.save(); g.globalAlpha *= mcpK;
      const z = 1 + 0.12 * Math.sin(Math.PI * on);
      g.save(); g.translate(bx, by); g.scale(z, z);
      rr(g, -30, -12, 60, 24, 4); inkFill(g, on > 0.5 ? BUT : C.paper, 1.4);
      text(g, s, 0, 4, s.length > 4 ? 9 : 11, INK);
      g.restore(); g.restore();
      if (!final) sparks(g, bx, by - 14, seg(N, at, at + 0.45), 12, 5, INK);
    });
    pop(g, mcpK, () => { pill(g, 0, 0, 'MCP 커넥터', C.paper, INK, 12); }, HUB[0], HUB[1]);
  }
  pop(g, final ? 0 : sm(17.45, 17.75, N) * (1 - sm(22.7, 23.0, N)), () => pill(g, 0, 0, 'LLM = 두뇌', BUTS, INK, 10), ROBX + 4, -150);

  // the agent
  let pose = breathe(REST, t + 1), gt = { ph: 0, amp: 0, stride: 1 };
  const tr = final ? { x: ROBX, gt } : track(N, [[15.55, 16.55, -110, ROBX]], -110);
  const x = tr.x; gt = tr.gt;
  let happy = false, glow = 0;
  if (final) { pose = mix(pose, typeP(72, -70, x, 1, t), 1); glow = 0.6 + 0.4 * Math.sin(t * 6); }
  else {
    pose = mix(pose, THINK, bump(N, 17.3, 17.6, 19.0, 19.3));
    const typing = sm(19.3, 19.6, N) * (1 - sm(33.65, 33.9, N));
    pose = mix(pose, typeP(72, -70, x, 1, t), typing);
    pose = mix(pose, P({ hF: [12, -60], hB: [-4, -54], head: [9, -119] }), bump(N, 27.4, 27.6, 28.3, 28.5) * 0.6);
    pose = mix(pose, CHEER, bump(N, 33.7, 34.0, 34.35, 34.6));
    happy = (N > 28.2 && N < 28.9) || (N > 33.7);
    glow = N > 17.3 ? 0.55 + 0.45 * Math.sin(t * 6) : 0;
  }
  pose = legs(pose, gt.ph, gt.amp, { arms: false, stride: gt.stride });
  robot(g, pose, x, { glow, happy, blink: pulse(t, 3.7, 1.0, 0.15) > 0.5 });
  text(g, 'AI 에이전트', x, 20, 12, INK);
  if (!final) sparks(g, ROBX + 4, -136, seg(N, 33.7, 34.3), 18, 7, INK);
}

// ================= SCENE C: products (N 34.6 - 40.5)
const LOCAL = [['Cursor', 36.69, 1], ['Claude Code', 37.32, 1], ['Codex', 38.07, 1], ['Antigravity', 38.5, 0], ['Windsurf', 38.65, 0], ['Cline', 38.8, 0], ['OpenCode', 38.95, 0], ['Kilo', 39.1, 0], ['Trae', 39.25, 0], ['Goose', 39.4, 0], ['JetBrains', 39.55, 0], ['Grok Bot', 39.7, 0]];
function sceneC(g, N, t) {
  // headers
  text(g, '클라우드형', -112, -236, 12, MUTED);
  text(g, '내 PC에서 도는 하네스', 62, -236, 12, MUTED);
  ln(g, -50, -248, -50, -120, 1.2, '#d4d4d4');
  const ck = seg(N, 35.0, 35.35);
  pop(g, ck, () => { cloudShape(g, 0, 0, 112, 56); text(g, 'julius.ai', 0, 8, 13, INK); }, -112, -190);
  // flow-layout the local harness names
  const size = 11.5, gap = 6, maxW = 214, x0 = -44;
  let rows = [[]], rw = 0;
  g.font = R.FONT(size);
  for (const it of LOCAL) { const w = tw(g, it[0], size) + 12; if (rw + w > maxW && rows[rows.length - 1].length) { rows.push([]); rw = 0; } rows[rows.length - 1].push([it, w]); rw += w + gap; }
  rows.forEach((row, ri) => {
    const tot = row.reduce((a, b) => a + b[1], 0) + gap * (row.length - 1);
    let cx = x0 + (maxW - tot) / 2;
    row.forEach(([it, w]) => {
      const k = seg(N, it[1], it[1] + 0.25);
      pop(g, k, () => pill(g, 0, 0, it[0], it[2] ? BUT : C.paper, INK, size), cx + w / 2, -206 + ri * 28);
      cx += w + gap;
    });
  });
  // robot points at the list
  let pose = breathe(REST, t + 2);
  pose = mix(pose, POINT, sm(36.4, 36.8, N));
  robot(g, pose, -112, { glow: 0.5 + 0.5 * Math.sin(t * 6), happy: N > 39.6, blink: pulse(t, 3.7, 1.0, 0.15) > 0.5 });
  text(g, 'AI 에이전트', -112, 20, 12, INK);
}

// ================= SCENE D: takeaway (N 40.4 -)
function sceneD(g, N, t) {
  sceneB(g, N, t, true);
  // me, relaxed with a mug
  let pose = breathe(P({ hF: [14, -84], hB: [-4, -52], head: [4, -117], ef: 1 }), t);
  pose = mix(pose, P({ hF: [10, -98], hB: [-4, -52], head: [2, -118], ef: 1 }), pulse(t, 4.2, 1.2, 1.4));
  const x = -110;
  const J = human(g, pose, x, {});
  const hx = J.w.handF[0] + 2, hy = J.w.handF[1] - 4;
  rr(g, hx - 6, hy - 8, 12, 13, 2.5); inkFill(g, C.paper, 1.4);
  g.beginPath(); g.arc(hx + 7, hy - 2, 3.5, -Math.PI / 2, Math.PI / 2); g.lineWidth = 1.4; g.strokeStyle = INK; g.stroke();
  for (let i = 0; i < 2; i++) { const ph = (t * 0.8 + i * 0.5) % 1; g.save(); g.globalAlpha *= 0.6 * Math.sin(Math.PI * ph); wline(g, [[hx - 2 + i * 4, hy - 11 - ph * 10], [hx - 1 + i * 4, hy - 17 - ph * 10]], 1.2, MUTED, 0.6, i); g.restore(); }
  frontArm(g, J);
  text(g, '나', x, 20, 12, MUTED);
  pop(g, seg(N, 44.0, 44.3), () => bubble(g, 0, 0, '복붙 끝!', 1, { size: 11, tail: -18 }), x + 20, -136);
}

// ================= overlays (pixel space)
const HEAD = [
  [-1, 3.6, ['챗GPT 코드,', '〈복붙〉하고 계시죠?']],
  [3.6, 8.05, ['그 손이 바로', 'AI의 〈하네스〉']],
  [8.05, 12.35, ['LLM = 〈두뇌〉', '읽고·쓰고·번역 → 방법만']],
  [12.35, 15.35, ['실행은 결국', '〈내 손〉으로']],
  [15.35, 17.35, ['〈AI 에이전트〉는', '다르다']],
  [17.35, 19.25, ['LLM 두뇌 +', '〈계획·사고〉']],
  [19.25, 23.0, ['〈하네스〉', '쓰고 → 보고 → 고친다']],
  [23.0, 27.3, ['컴퓨터를', '〈직접 조작〉']],
  [27.3, 29.1, ['〈스킬〉', '일하는 법 지침서']],
  [29.1, 34.6, ['〈MCP〉 커넥터로', '서비스·데이터 연결']],
  [34.6, 40.45, ['이 구조를', '〈제품〉으로 만든 것들']],
  [40.45, 43.0, ['LLM은 〈두뇌〉,', '하네스는 〈손발〉']],
  [43.0, 99, ['에이전트는', '〈복붙하던 나〉를 대신합니다']],
];
const SUBS = [[0, 2, '챗GPT한테 코드 받아서,'], [3, 5, '복사해서 붙여넣고 계시죠?'], [6, 8, '그 복붙하는 손,'], [9, 12, '사실 당신이 AI의 하네스였습니다.'],
  [13, 17, 'LLM은 글을 읽고 쓰는 두뇌라서,'], [18, 20, '방법과 코드만 알려줍니다.'], [21, 24, '실행은 결국 내 손으로,'], [25, 27, '내 컴퓨터에서 하죠.'],
  [28, 30, 'AI 에이전트는 다릅니다.'], [31, 34, '두뇌에 계획과 사고를 더하고,'], [35, 38, '하네스가 도구를 직접 쓰고,'], [39, 42, '결과를 보고, 다시 고칩니다.'],
  [43, 46, '엑셀, 파워포인트, 파이썬, 파일까지'], [47, 49, '컴퓨터를 직접 조작하고,'], [50, 54, '스킬 파일로 일하는 방법을 배우고,'],
  [55, 56, 'MCP 커넥터로'], [57, 60, '노션, 캔바, 구글 드라이브,'], [61, 63, '회사 데이터베이스까지 연결하죠.'],
  [64, 65, '클라우드에선 Julius,'], [66, 70, '내 컴퓨터에선 Cursor, Claude Code,'], [71, 75, 'Codex 같은 도구가 이렇게 일합니다.']];
function headline(N) {
  const FS = 76, LH = 100, CY = 370;
  let cur = null, nxt = null;
  for (const h of HEAD) if (N >= h[0] && N < h[1]) cur = h;
  if (!cur) return;
  const kin = E.out3(seg(N, cur[0], cur[0] + 0.35));
  const kout = cur[1] < 90 ? seg(N, cur[1] - 0.18, cur[1]) : 0;
  const lines = cur[2];
  g.save();
  g.globalAlpha = kin * (1 - kout);
  g.textBaseline = 'alphabetic';
  lines.forEach((ln0, li) => {
    const big = li === 0 || !(cur[0] === 8.05);
    const fs = big ? FS : 48;
    g.font = `800 ${fs}px Pretendard`;
    const parts = []; let rest = ln0;
    while (rest.length) { const a = rest.indexOf('〈'); if (a < 0) { parts.push([rest, 0]); break; } if (a > 0) parts.push([rest.slice(0, a), 0]); const b = rest.indexOf('〉'); parts.push([rest.slice(a + 1, b), 1]); rest = rest.slice(b + 1); }
    let total = parts.reduce((s, p) => s + g.measureText(p[0]).width, 0);
    let scale = Math.min(1, 880 / total);
    const y = CY - (lines.length - 1) * LH / 2 + li * LH + 26 + (1 - kin) * 24 + (big ? 0 : -8);
    g.save(); g.translate(540, y); g.scale(scale, scale);
    let x = -total / 2;
    for (const [s, hi] of parts) {
      const w = g.measureText(s).width;
      if (hi) {
        const hk = E.soft(seg(N, cur[0] + 0.25 + li * 0.12, cur[0] + 0.6 + li * 0.12));
        g.fillStyle = BUT; g.beginPath();
        g.moveTo(x - 8, -fs * 0.42); g.lineTo(x - 8 + (w + 16) * hk, -fs * 0.46); g.lineTo(x - 8 + (w + 16) * hk, fs * 0.12); g.lineTo(x - 6, fs * 0.14); g.closePath(); g.fill();
      }
      g.fillStyle = big ? INK : MUTED; g.textAlign = 'left'; g.fillText(s, x, 0); x += w;
    }
    g.restore();
  });
  g.restore();
}
function subtitle(N) {
  if (N > 40.4) return;
  let cur = null, ci = -1;
  SUBS.forEach((s, i) => { const a = ws(s[0]) - 0.05, b = i + 1 < SUBS.length ? ws(SUBS[i + 1][0]) - 0.05 : WD[s[1]][2] + 0.4; if (N >= a && N < Math.min(b, WD[s[1]][2] + 0.6)) { cur = s; ci = i; } });
  if (!cur) return;
  const a = ws(cur[0]) - 0.05;
  const k = seg(N, a, a + 0.1);
  g.save(); g.globalAlpha = k;
  g.font = '700 50px Pretendard'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(900, g.measureText(cur[2]).width);
  g.fillStyle = 'rgba(255,255,255,0.92)'; rr(g, 540 - w / 2 - 28, 1490 - 42, w + 56, 84, 42); g.fill();
  g.lineWidth = 2; g.strokeStyle = '#e4e0d6'; g.stroke();
  g.fillStyle = INK; g.fillText(cur[2], 540, 1492, 900);
  g.restore();
}
function background() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  g.fillStyle = '#e6e2d8';
  for (let y = 20; y < H; y += 40) for (let x = 20; x < W; x += 40) { g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#f1eee6'; g.fillRect(90, GPX, 900, 70);
  g.strokeStyle = INK; g.lineWidth = 2.2 * K * 0.8; g.lineCap = 'round'; g.beginPath();
  for (let x = 96; x <= 984; x += 12) { const yy = GPX + R.wob(x / 14) * 2; if (x === 96) g.moveTo(x, yy); else g.lineTo(x, yy); }
  g.stroke();
  g.font = '600 30px Pretendard'; g.fillStyle = '#9a9a9a'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText('Work by AX · cdsa.kr', 540, 1800);
}
function stage(fn, alpha, N, t) {
  if (alpha <= 0) return;
  g.save(); g.setTransform(K, 0, 0, K, GX, GPX); g.globalAlpha = alpha; g.lineCap = 'round'; g.lineJoin = 'round';
  fn(g, N, t); g.restore();
}
window.renderAt = function (tv) {
  const N = tv - D, t = tv;
  background();
  const aA = 1 - seg(N, 15.05, 15.35);
  const aB = seg(N, 15.2, 15.5) * (1 - seg(N, 34.45, 34.75));
  const aC = seg(N, 34.6, 34.9) * (1 - seg(N, 40.25, 40.5));
  const aD = seg(N, 40.35, 40.65);
  stage(sceneA, aA, N, t); stage(sceneB, aB, N, t); stage(sceneC, aC, N, t); stage(sceneD, aD, N, t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  headline(N); subtitle(N);
  // fade from/to paper at the very start/end is not needed; keep a clean last frame
};
// SFX cues (video time)
const cues = [];
for (let c = 0; c < 2; c++) { cues.push([D + CYC0 + c * CYC + 0.35, 'click'], [D + CYC0 + c * CYC + 1.8, 'pop']); }
cues.push([D + 6.75, 'hit'], [D + 8.8, 'pop'], [D + 9.3, 'pop'], [D + 9.75, 'pop'], [D + 10.4, 'whoosh'], [D + 13.3, 'typing'], [D + 15.5, 'whoosh'], [D + 17.8, 'pop'], [D + 19.9, 'click'], [D + 21.0, 'undo'], [D + 21.9, 'chime']);
TILES.forEach(([s, a]) => cues.push([D + a, 'pop'])); cues.push([D + 26.0, 'chime'], [D + 27.5, 'whoosh'], [D + 29.25, 'click']);
SERVICES.forEach(([s, a]) => cues.push([D + a, 'key'])); cues.push([D + 33.7, 'chime'], [D + 34.6, 'whoosh'], [D + 35.0, 'pop']);
LOCAL.forEach(([s, a, hi]) => cues.push([D + a, hi ? 'pop' : 'key'])); cues.push([D + 40.4, 'whoosh'], [D + 43.0, 'hit'], [D + 44.0, 'pop']);
window.META = { fps: 30, duration: TOTAL, cues };
document.fonts.load('800 40px Pretendard').then(() => document.fonts.load('700 40px Pretendard')).then(() => document.fonts.ready).then(() => { window.__ready = true; renderAt(0); });
})();
