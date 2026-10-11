// Panic-bar motion short: every scene is a motion-graphics animation on the 1080x608 stage.
// draw(g, lt, S): g = stage context (0..1080 x 0..608), lt = seconds since scene start, S.t = global time.
// Keep key content above stage y≈440 (subtitles sit below that). Times come from narration words: MS.w('word').
MS.episode({
  tail: 0.6,
  glow: 'rgba(60,110,190,0.22)',
  flashes: (M) => [M.w('백팔십삼') - 0.3, M.w('열리는') + 0.47],
  shakes: (M) => [[M.w('꽉'), 0.45, 9], [M.w('빗장이'), 0.25, 4]],
  hits: (M) => [M.w('막대가'), M.w('빗장이'), M.w('꽉'), M.w('열리는') + 0.47],
  scenes(M) {
    const { C, E, prog, lerp, clamp, txt, f, drawPoly, rect, arcPts, arrow, ping, stamp, rnd, NUM } = M;
    const w = M.w;
    const cam = (g, z, cx, cy) => { g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy); };
    const dot = (g, x, y, r, col, a = 1) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };

    // ---------- door, front elevation ----------
    const DX = 430, DY = 100, DW = 220, DH = 335;           // door leaf
    const BARY = DY + 185;
    function doorFront(g, t0, lt, { barGlow = 0, barPush = 0, rods = 1, sign = true, drawP = 1 } = {}) {
      const p = (a, b) => prog(lt, t0 + a, t0 + b);
      drawPoly(g, rect(DX - 22, DY - 22, DW + 44, DH + 22), drawP >= 1 ? 1 : p(0, 0.7), { width: 5, color: C.dim });  // frame
      drawPoly(g, [[60, DY + DH], [1020, DY + DH]], drawP >= 1 ? 1 : p(0, 0.6), { width: 3, color: C.dim });          // floor
      drawPoly(g, rect(DX, DY, DW, DH), drawP >= 1 ? 1 : p(0.3, 1.0), { width: 5 });                                   // leaf
      drawPoly(g, rect(DX + 60, DY + 40, 100, 90), drawP >= 1 ? 1 : p(0.7, 1.2), { width: 3, color: C.dim });           // window
      // vertical latch rods (top/bottom), retract upward/downward when pushed
      const rr = 1 - barPush * 0.0; const ext = 16 * (1 - (rods < 1 ? 1 - rods : 0));
      g.globalAlpha = clamp(drawP >= 1 ? 1 : p(1.0, 1.3));
      g.strokeStyle = C.dim; g.lineWidth = 4;
      g.beginPath(); g.moveTo(DX + DW - 34, BARY - 14); g.lineTo(DX + DW - 34, DY - ext * rods); g.moveTo(DX + DW - 34, BARY + 14); g.lineTo(DX + DW - 34, DY + DH + ext * rods - 16); g.stroke();
      g.globalAlpha = 1;
      // the push bar
      const bp = drawP >= 1 ? 1 : p(1.0, 1.5);
      const by = BARY + barPush * 6;
      g.save();
      if (barGlow > 0) { g.shadowColor = C.yel; g.shadowBlur = 30 * barGlow; }
      g.fillStyle = barGlow > 0 ? `rgba(255,214,40,${0.25 + 0.75 * barGlow})` : 'rgba(233,238,245,0.18)';
      g.strokeStyle = barGlow > 0 ? C.yel : C.line; g.lineWidth = 4;
      g.beginPath(); g.roundRect(DX + 18, by - 13, (DW - 36) * E.outCubic(bp), 26, 13); g.fill(); g.stroke();
      g.restore();
      if (sign) {
        const sp = drawP >= 1 ? 1 : E.outBack(p(1.2, 1.6));
        g.save(); g.translate(540, 45); g.scale(sp, sp);
        g.fillStyle = C.green; g.shadowColor = C.green; g.shadowBlur = 18; g.beginPath(); g.roundRect(-85, -24, 170, 48, 8); g.fill();
        g.shadowBlur = 0; txt(g, '비상구  ➜', 0, 2, { font: f(800, 28), color: '#062b14' }); g.restore();
      }
    }

    // ---------- theater cross-section ----------
    const GY = 420, GAL = 220;
    const theaterLines = [
      [[60, 60], [1040, 60]], [[60, 60], [60, GY]], [[60, GY], [1040, GY]],      // ceiling, back wall, floor
      [[250, GAL], [640, GAL], [640, GAL - 30]],                                   // gallery floor + rail
      [[250, GAL], [250, GAL + 12]],
      [[780, 330], [1040, 330]], [[780, 330], [780, GY]],                          // stage platform
      [[780, 330], [780, 90], [1040, 90]],                                         // proscenium
    ];
    const stairs = (() => { const o = [[250, GAL]]; let x = 250, y = GAL; while (y < GY - 1) { y = Math.min(GY, y + 20); o.push([x, y]); x -= 14; o.push([x, y]); } o.push([60, GY]); return o; })();
    const seatsGround = [], seatsGal = [];
    for (let r = 0; r < 2; r++) for (let x = 320; x <= 740; x += 24) seatsGround.push([x + (r ? 12 : 0), GY - 14 - r * 20]);
    for (let r = 0; r < 2; r++) for (let x = 290; x <= 620; x += 22) seatsGal.push([x + (r ? 11 : 0), GAL - 13 - r * 19]);
    function theater(g, t, lineP = 1) {
      theaterLines.forEach((pl, i) => drawPoly(g, pl, clamp(lineP * 1.6 - i * 0.08), { width: 4 }));
      drawPoly(g, stairs, clamp(lineP * 1.3 - 0.3), { width: 3, color: C.line });
      // stairwell door at the foot of the stairs (bottom-left)
      drawPoly(g, [[60, GY - 95], [60, GY]], clamp(lineP * 1.3 - 0.3), { width: 8, color: C.yel });
      // curtains
      for (const side of [0, 1]) { const x0 = side ? 1040 : 780, dir = side ? -1 : 1;
        const pts = []; for (let y = 90; y <= 330; y += 8) pts.push([x0 + dir * (34 + 8 * Math.sin(y / 18 + t * 1.5)), y]);
        drawPoly(g, pts, clamp(lineP * 1.4 - 0.4), { width: 4, color: '#c2475b' }); }
      txt(g, '2층', 445, GAL + 28, { font: f(600, 26), color: C.dim, alpha: clamp(lineP * 2 - 1) });
      txt(g, '무대', 910, 380, { font: f(600, 26), color: C.dim, alpha: clamp(lineP * 2 - 1) });
      txt(g, '문', 92, GY - 110, { font: f(700, 26), color: C.yel, alpha: clamp(lineP * 2 - 1) });
    }
    const DOT = '#cfe0ff';

    // ---------- door, plan (top-down) view ----------
    const HX = 620, HY = 170, LEAF = 160, JY = 330;            // hinge, leaf length, jamb
    const leafEnd = (a) => [HX + LEAF * Math.cos(a), HY + LEAF * Math.sin(a)];
    const D2R = Math.PI / 180;
    function plan(g, lt, a, { wallP = 1, sideP = 1, arc = null, arcCol = C.dim, doorCol = C.line } = {}) {
      drawPoly(g, [[HX, 0], [HX, HY]], wallP, { width: 12, color: '#7b889c', cap: 'butt' });
      drawPoly(g, [[HX, JY], [HX, 460]], wallP, { width: 12, color: '#7b889c', cap: 'butt' });
      txt(g, '계단 쪽 (안)', 300, 36, { font: f(700, 30), color: C.dim, alpha: sideP });
      txt(g, '바깥', 860, 36, { font: f(700, 30), color: C.dim, alpha: sideP });
      if (arc) drawPoly(g, arcPts(HX, HY, LEAF, arc[0], arc[1]), arc[2] ?? 1, { width: 3, color: arcCol, dash: [10, 10] });
      const [ex, ey] = leafEnd(a);
      g.save(); g.shadowColor = doorCol; g.shadowBlur = 12; drawPoly(g, [[HX, HY], [ex, ey]], wallP, { width: 10, color: doorCol }); g.restore();
      dot(g, HX, HY, 9, C.line);
    }

    // ---------- precomputed crowd sims (deterministic) ----------
    const T9 = 22.05, T10 = 25.22, T17 = 39.11;
    const ang9 = (t) => (90 + 18 * (1 - E.inCubic(prog(t, T9 + 0.5, w('꽉'))))) * D2R;   // bolted gap -> slammed shut
    let simPush, simOut;
    const prepare = () => {
      simPush = M.sim({ n: 120, dur: 3.4, seed: 9, speed: 240,
        init: (i) => ({ x: -200 + rnd(i, 1) * 560, y: 40 + rnd(i, 2) * 400, r: 10 }),
        goal: () => [700, 250, 1],
        walls: (lt) => { const [ex, ey] = leafEnd(ang9(T9 + lt)); return [[HX, -50, HX, 600], [HX, HY, ex, ey], [ex, ey, HX, JY]]; },   // bolted: nobody gets through
        bounds: [-400, 12, 1200, 460] });
      simOut = M.sim({ n: 120, dur: 3.2, seed: 17, speed: 190,
        init: (i) => { const q = simPush.frames[simPush.frames.length - 1][i]; return { x: q[0], y: q[1], r: 10 }; },
        goal: (i, t, q) => (q.x < HX + 12 ? [HX + 40, 250, 1] : [1400, 80 + (i % 12) * 30, 1]),
        walls: () => [[HX, -50, HX, HY], [HX, JY, HX, 600]],
        bounds: [-400, 12, 1500, 460] });
    };

    const S = [];
    // 1. today's exit door, bar lights up on "막대가"
    S.push({ id: 1, start: 0, label: '지금, 비상문의 그 막대', draw(g, lt) {
      cam(g, lerp(1, 1.08, E.inOutSine(prog(lt, 0, 3.2))), 540, BARY);
      const gl = prog(lt, w('막대가') - 0.05, w('막대가') + 0.25);
      doorFront(g, 0, lt, { barGlow: gl, drawP: 0 });
      ping(g, 540, BARY, lt - w('막대가'), { r1: 160, dur: 0.9 });
    } });
    // 2. 2026 -> 1883 rewind
    S.push({ id: 2, start: 3.2, tr: 'iris', label: '1883년 · 영국의 한 공연장', draw(g, lt) {
      const p = E.inOutCubic(prog(lt, 0.0, 1.1)); const yr = M.counter(2026, 1883, p);
      const bump = 1 + 0.08 * Math.sin(Math.PI * prog(lt, 1.05, 1.4));
      // rewinding timeline ticks
      g.strokeStyle = 'rgba(233,238,245,0.35)'; g.lineWidth = 3; const off = (p * 1430) % 60;
      for (let x = -60 + off; x < 1140; x += 60) { g.beginPath(); g.moveTo(x, 300); g.lineTo(x, x % 120 < 60 ? 284 : 292); g.stroke(); }
      drawPoly(g, [[0, 300], [1080, 300]], 1, { width: 3, color: 'rgba(233,238,245,0.35)' });
      g.save(); g.translate(540, 175); g.scale(bump, bump);
      txt(g, String(yr), 0, 0, { font: f(900, 190, NUM), color: p >= 1 ? C.yel : C.line, ls: -4 }); g.restore();
      txt(g, M.typewriter('영국 선덜랜드 · 빅토리아 홀', prog(lt, 1.4, 2.6), lt), 540, 372, { font: f(700, 44), color: C.line });
    } });
    // 3. ~2,000 children as a dot field
    S.push({ id: 3, start: 6.42, tr: 'fade', label: '아이 약 2천 명', draw(g, lt) {
      const cols = 80, rows = 25, sp = 11.2, x0 = 540 - (cols - 1) * sp / 2, y0 = 60;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c; const d = Math.hypot(c - cols / 2, (r - rows / 2) * 2) / 45;
        const a = E.outBack(prog(lt, d * 0.9 + rnd(i, 5) * 0.15, d * 0.9 + 0.35 + rnd(i, 5) * 0.15));
        if (a > 0) dot(g, x0 + c * sp, y0 + r * sp, 3.6 * a, DOT, 0.85);
      }
      const n = M.counter(0, 2000, E.outCubic(prog(lt, 0.1, 1.2)));
      txt(g, '약 ' + M.comma(n) + '명', 540, 390, { font: f(900, 64), color: C.yel, stroke: 6, strokeColor: C.panel });
    } });
    // 4. the hall: cross-section draws itself, audience appears, magic sparkles on stage
    function audience(g, t, lt, { galMove = null, jiggle = 0, galCol = DOT } = {}) {
      seatsGround.forEach(([x, y], i) => dot(g, x, y - Math.abs(Math.sin(t * 6 + i)) * jiggle * 0.3, 8, DOT, clamp(lt * 3 - i * 0.03)));
      seatsGal.forEach((s, i) => { const [x, y] = galMove ? galMove(i, s) : s; dot(g, x, y - (galMove ? 0 : Math.abs(Math.sin(t * 7 + i * 1.7)) * jiggle), 8, galCol, clamp(lt * 3 - i * 0.03)); });
    }
    function sparkles(g, t, cx, cy, n = 14, a = 1) {
      for (let i = 0; i < n; i++) { const ph = (t * 0.9 + rnd(i, 3)) % 1; const x = cx + (rnd(i, 4) - .5) * 220, y = cy - ph * 160 + (rnd(i, 6) - .5) * 40;
        const s = 10 * Math.sin(Math.PI * ph) * a; g.save(); g.translate(x, y); g.rotate(t * 2 + i); g.fillStyle = C.yel; g.globalAlpha = Math.sin(Math.PI * ph) * a;
        g.beginPath(); for (let k = 0; k < 8; k++) { const rr = k % 2 ? s * 0.35 : s; g.lineTo(rr * Math.cos(k * Math.PI / 4), rr * Math.sin(k * Math.PI / 4)); } g.closePath(); g.fill(); g.restore(); }
    }
    S.push({ id: 4, start: 8.12, tr: 'fade', label: '마술 공연', draw(g, lt, s) {
      theater(g, s.t, prog(lt, 0, 1.0)); audience(g, s.t, lt - 0.5);
      sparkles(g, s.t, 910, 300, 14, prog(lt, w('마술') - 8.12, w('마술') - 8.12 + 0.4));
    } });
    // 5. "gifts!" — gift box pops on stage, gallery kids bounce
    S.push({ id: 5, start: 10.48, tr: 'cut', label: '선물을 나눠준다는 말', draw(g, lt, s) {
      theater(g, s.t, 1); audience(g, s.t, 1, { jiggle: 7 * prog(lt, 0.6, 1.0), galCol: lt > 0.7 ? '#ffe68a' : DOT });
      sparkles(g, s.t, 910, 300, 10, 0.6);
      const gp = E.outBack(prog(lt, w('선물을') - 10.48 - 0.1, w('선물을') - 10.48 + 0.35));
      g.save(); g.translate(910, 290); g.scale(gp, gp); g.rotate(Math.sin(s.t * 5) * 0.05);
      g.fillStyle = C.red; g.fillRect(-36, -30, 72, 60); g.fillStyle = '#e04439'; g.fillRect(-42, -44, 84, 18);
      g.fillStyle = C.yel; g.fillRect(-7, -44, 14, 74); g.beginPath(); g.ellipse(-14, -52, 14, 9, -0.5, 0, 7); g.ellipse(14, -52, 14, 9, 0.5, 0, 7); g.fill(); g.restore();
      ping(g, 910, 290, lt - (w('선물을') - 10.48), { r1: 140, dur: 0.8 });
    } });
    // 6. the gallery empties down the stairs and jams at the door
    const route = (s) => [s, [s[0], GAL - 13], [255, GAL - 13], [250, GAL - 6], ...stairs.filter((_, k) => k % 2 === 1).map(([x, y]) => [x + 4, y - 10]), [82, GY - 10]];
    const rank = seatsGal.map((s, i) => i).sort((a, b) => seatsGal[a][0] - seatsGal[b][0]);
    const rankOf = []; rank.forEach((i, r) => (rankOf[i] = r));
    function along(pts, d) { for (let k = 1; k < pts.length; k++) { const L = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); if (d <= L) return [lerp(pts[k - 1][0], pts[k][0], d / L), lerp(pts[k - 1][1], pts[k][1], d / L)]; d -= L; } return pts[pts.length - 1]; }
    S.push({ id: 6, start: 12.64, tr: 'cut', label: '2층 아이들이 계단으로', draw(g, lt, s) {
      const z = lerp(1, 1.45, E.inOutCubic(prog(lt, 0.3, 2.6)));
      cam(g, z, 170, 330);
      theater(g, s.t, 1);
      const T0 = w('계단으로') - 12.64 - 0.6;
      audience(g, s.t, 1, { galCol: '#ffe68a', galMove: (i, seat) => {
        const pts = route(seat); const L = M.polyLen(pts); const r = rankOf[i];
        const d = Math.max(0, (lt - T0 - r * 0.035)) * (lt > w('쏟아져') - 12.64 ? 340 : 220);
        const cap = L - r * 13;                                   // queue: stop behind the one in front
        return along(pts, Math.min(d, Math.max(0, cap)));
      } });
      ping(g, 60, GY - 50, lt - 2.4, { color: C.yel, r1: 120, dur: 0.9 });
    } });
    // 7. plan view: the door opens INWARD (toward the stairs)
    S.push({ id: 7, start: 15.81, tr: 'iris', irisX: 120, irisY: 380, label: '계단 끝 문 · 안쪽으로 열린다', draw(g, lt, s) {
      const wp = prog(lt, 0, 0.6); const op = E.inOutCubic(prog(lt, w('안쪽으로') - 15.81 - 0.2, w('안쪽으로') - 15.81 + 0.9));
      const a = (90 + 75 * op) * D2R;
      plan(g, lt, a, { wallP: wp, sideP: prog(lt, 0.3, 0.8), arc: [90 * D2R, 165 * D2R, op] });
      // curved arrow showing swing direction
      if (op > 0.05) { const pts = arcPts(HX, HY, LEAF + 50, 100 * D2R, (100 + 60 * op) * D2R, 30); drawPoly(g, pts, 1, { width: 7, color: C.yel });
        const [x1, y1] = pts[pts.length - 2], [x2, y2] = pts[pts.length - 1]; arrow(g, x1, y1, x2 + (x2 - x1) * 3, y2 + (y2 - y1) * 3, 1, { width: 7, head: 26 }); }
      txt(g, '안쪽으로 열림', 330, 400, { font: f(800, 46), color: C.yel, alpha: op });
    } });
    // 8. bolted with a gap for one
    const a8 = (lt) => (165 - 57 * E.inOutCubic(prog(lt, 0, 0.6))) * D2R;    // 165° -> 108°
    S.push({ id: 8, start: 18.78, tr: 'cut', label: '한 명만 지나갈 틈 · 빗장', draw(g, lt) {
      const a = a8(lt); plan(g, lt, a, { arc: [90 * D2R, 165 * D2R, 1] });
      const [ex, ey] = leafEnd(a);
      // gap bracket "한 명" (between the leaf tip and the jamb)
      const gp = prog(lt, w('한', 1) - 18.78, w('한', 1) - 18.78 + 0.4);
      if (gp > 0) { drawPoly(g, [[ex, JY + 16], [ex, JY + 30], [HX, JY + 30], [HX, JY + 16]], gp, { width: 4, color: C.yel });
        txt(g, '한 명', (ex + HX) / 2, JY + 70, { font: f(800, 38), color: C.yel, alpha: gp }); }
      // one dot slips through the gap, around the leaf tip
      const sp = prog(lt, 0.7, 2.0); if (sp > 0 && sp < 1) { const [x, y] = along([[430, 380], [560, 352], [598, 330], [612, 300], [700, 280], [820, 270]], E.inOutSine(sp) * 440);
        dot(g, x, y, 10, DOT, Math.sin(Math.PI * sp)); }
      // bolt drops in on "빗장이"
      const bt = lt - (w('빗장이') - 18.78); const bp = E.outBack(prog(bt, -0.25, 0.05));
      if (bt > -0.25) { g.save(); g.fillStyle = C.yel; g.shadowColor = C.yel; g.shadowBlur = 16; g.fillRect(ex - 12, ey - 12 - (1 - bp) * 70, 24, 24); g.restore();
        txt(g, '빗장', ex - 70, ey - 6, { font: f(800, 34), color: C.yel, alpha: prog(bt, 0, 0.3) }); ping(g, ex, ey, bt, { r1: 80 }); }
    } });
    // 9. the crowd pushes from behind: the door only shuts tighter
    S.push({ id: 9, start: T9, tr: 'cut', label: '밀수록 더 꽉 닫힌다', draw(g, lt, s) {
      const press = prog(s.t, T9 + 0.4, w('꽉'));
      const wash = g.createLinearGradient(0, 0, HX, 0); wash.addColorStop(0, 'rgba(255,90,78,0)'); wash.addColorStop(1, `rgba(255,90,78,${0.28 * press})`);
      g.fillStyle = wash; g.fillRect(0, 0, HX, 460);
      const a = ang9(s.t); const [ex, ey] = leafEnd(a);
      plan(g, lt, a, { arc: null, doorCol: press > 0.95 ? C.red : C.line });
      g.save(); g.fillStyle = C.yel; g.fillRect(ex - 12, ey - 12, 24, 24); g.restore();
      const P = simPush.at(lt);
      P.forEach(([x, y], i) => dot(g, x, y, 9, `rgb(${lerp(207, 255, press) | 0},${lerp(224, 140, press) | 0},${lerp(255, 120, press) | 0})`, 0.95));
      for (let k = 0; k < 3; k++) { const y = 150 + k * 90; const ap = prog(lt, 0.2 + k * 0.15, 1.2 + k * 0.15); const pulse = 0.85 + 0.15 * Math.sin(s.t * 9 + k);
        arrow(g, 120, y, lerp(120, 470, ap), y, 1, { width: 12 * pulse, head: 34, color: C.yel, alpha: 0.9 }); }
      if (press >= 1) txt(g, '꽉', 760, 250, { font: f(900, 120), color: C.red, alpha: prog(s.t, w('꽉'), w('꽉') + 0.15), stroke: 6, strokeColor: C.panel });
    } });
    // 10. 183 — quiet memorial: dots gather into the number, no imagery of harm
    S.push({ id: 10, start: T10, tr: 'fade', trd: 0.6, label: '183명', draw(g, lt) {
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, 1080, 608);
      const p = prog(lt, 0.3, 1.9);
      M.particleText(g, '183', f(900, 300, NUM), 470, 215, p, { step: 9, r: 3.2, color: '#f3e7c9', spread: 900 });
      txt(g, '명', 750, 280, { font: f(800, 80), color: '#f3e7c9', alpha: prog(lt, 1.6, 2.2) });
    } });
    // 11. law changes: a page draws itself, stamped
    S.push({ id: 11, start: 28.43, tr: 'fade', label: '그 뒤 영국은', draw(g, lt) {
      const px = 380, py = 50, pw = 320, ph = 380;
      drawPoly(g, rect(px, py, pw, ph), prog(lt, 0, 0.5), { width: 5 });
      for (let k = 0; k < 8; k++) drawPoly(g, [[px + 40, py + 60 + k * 36], [px + pw - 40 - (k % 3) * 40, py + 60 + k * 36]], prog(lt, 0.3 + k * 0.06, 0.6 + k * 0.06), { width: 4, color: C.dim });
      stamp(g, '공연장 문 규정 변경', 540, 250, lt - (w('영국은') - 28.43), { color: C.green, size: 50 });
    } });
    // 12. the door swing flips to OUTWARD
    S.push({ id: 12, start: 30.62, tr: 'iris', label: '문은 바깥으로 열리게', draw(g, lt) {
      const op = E.inOutCubic(prog(lt, w('바깥으로') - 30.62 - 0.1, w('바깥으로') - 30.62 + 1.0));
      const a = lerp(165, 15, op) * D2R;
      plan(g, lt, a, { arc: op > 0.5 ? [15 * D2R, 90 * D2R, 1] : [90 * D2R, 165 * D2R, 1], arcCol: op > 0.5 ? C.green : C.dim, doorCol: op > 0.5 ? C.green : C.line });
      if (op > 0.6) { const pts = arcPts(HX, HY, LEAF + 50, 80 * D2R, lerp(80, 25, prog(op, 0.6, 1)) * D2R, 30); drawPoly(g, pts, 1, { width: 7, color: C.green });
        const [x1, y1] = pts[pts.length - 2], [x2, y2] = pts[pts.length - 1]; arrow(g, x1, y1, x2 + (x2 - x1) * 3, y2 + (y2 - y1) * 3, 1, { width: 7, head: 26, color: C.green }); }
      txt(g, '바깥으로 열림', 860, 400, { font: f(800, 46), color: C.green, alpha: prog(op, 0.6, 1) });
      if (op > 0 && op < 0.6) txt(g, '✕', 440, 250, { font: f(900, 90), color: C.red, alpha: Math.sin(Math.PI * op / 0.6) });
    } });
    // 13-14. push bar mechanism: press -> rods retract -> door swings open to light
    const T13 = 32.61, REV = w('열리는') + 0.47;
    function mech(g, t) {
      const push = E.outCubic(prog(t, w('밀기만'), w('밀기만') + 0.35)) * (1 - 0.0);
      const rods = 1 - E.inOutCubic(prog(t, w('밀기만') + 0.25, w('열리는') + 0.3));
      const open = E.inOutCubic(prog(t, REV - 0.05, REV + 0.9));
      cam(g, lerp(1.25, 1.05, E.inOutSine(prog(t, T13, REV + 0.9))), 540, BARY);
      // daylight behind the frame
      const L = g.createLinearGradient(DX, DY, DX + DW, DY + DH); L.addColorStop(0, '#fff7d6'); L.addColorStop(1, '#ffd98a');
      g.globalAlpha = open; g.fillStyle = L; g.fillRect(DX, DY, DW, DH); g.globalAlpha = 1;
      if (open > 0) { g.save(); g.globalAlpha = 0.35 * open; g.fillStyle = '#fff3c4'; g.beginPath(); g.moveTo(DX, DY + DH); g.lineTo(DX + DW, DY + DH); g.lineTo(DX + DW + 260, 608); g.lineTo(DX - 260, 608); g.fill(); g.restore(); }
      if (open < 0.02) doorFront(g, 0, 99, { barGlow: Math.max(push, 0.25), barPush: push, rods, sign: true });
      else {
        drawPoly(g, rect(DX - 22, DY - 22, DW + 44, DH + 22), 1, { width: 5, color: C.dim });
        drawPoly(g, [[60, DY + DH], [1020, DY + DH]], 1, { width: 3, color: C.dim });
        const th = open * 72 * D2R; const ex = DX + DW * Math.cos(th); const sh = 1 - 0.18 * Math.sin(th);
        g.fillStyle = C.panel; g.strokeStyle = C.line; g.lineWidth = 5;
        g.beginPath(); g.moveTo(DX, DY); g.lineTo(ex, DY + DH * (1 - sh) / 2); g.lineTo(ex, DY + DH * (1 + sh) / 2); g.lineTo(DX, DY + DH); g.closePath(); g.fill(); g.stroke();
        const by = BARY; g.strokeStyle = C.yel; g.lineWidth = 8; g.beginPath(); g.moveTo(lerp(DX, ex, 0.08), by); g.lineTo(lerp(DX, ex, 0.92), by); g.stroke();
        g.save(); g.translate(540, 45); g.fillStyle = C.green; g.beginPath(); g.roundRect(-85, -24, 170, 48, 8); g.fill(); txt(g, '비상구  ➜', 0, 2, { font: f(800, 28), color: '#062b14' }); g.restore();
      }
      // press arrows
      if (t < REV) { const ap = prog(t, w('밀기만') - 0.35, w('밀기만')); arrow(g, 540, BARY + 150, 540, BARY + 34, ap, { width: 10, head: 30, color: C.yel, alpha: 1 - prog(t, w('밀기만') + 0.4, w('밀기만') + 0.6) }); }
      ping(g, 540, BARY, t - w('밀기만'), { r1: 150 });
      // latch callouts
      const lp = prog(t, w('밀기만') + 0.3, w('밀기만') + 0.6) * (1 - prog(t, REV - 0.2, REV));
      if (lp > 0) { txt(g, '걸쇠가 풀림', DX + DW + 120, DY + 6, { font: f(700, 30), color: C.yel, alpha: lp }); arrow(g, DX + DW + 40, DY + 6, DX + DW - 26, DY - 4, lp, { width: 4, head: 16 }); }
    }
    S.push({ id: 13, start: T13, tr: 'fade', label: '밀기만 하면', draw(g, lt, s) { mech(g, s.t); } });
    S.push({ id: 14, start: 33.87, tr: 'cut', label: '열리는 막대', draw(g, lt, s) { mech(g, s.t); } });
    // 15-16. back to today: walk up to an exit door, focus on the bar
    S.push({ id: 15, start: 35.77, tr: 'fade', label: '다음에 비상문을 지나면', draw(g, lt) {
      cam(g, lerp(0.92, 1.12, E.inOutSine(prog(lt, 0, 2.05))), 540, 260 + 6 * Math.sin(lt * 7));   // gentle walking bob
      doorFront(g, 0, 99, { barGlow: 0.15 });
    } });
    S.push({ id: 16, start: 37.82, tr: 'cut', label: '그 막대를 보세요', draw(g, lt) {
      const z = lerp(1.12, 1.55, E.inOutCubic(prog(lt, 0, 0.7)));
      cam(g, z, 540, BARY);
      doorFront(g, 0, 99, { barGlow: 0.5 + 0.5 * Math.sin(lt * 6) * 0.5 + 0.25 });
      const bp = E.outBack(prog(lt, 0.15, 0.55)); const gx = (DW / 2 + 22) * (2 - bp), gy = 42 * (2 - bp);
      g.strokeStyle = C.yel; g.lineWidth = 5;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = 540 + sx * gx, y = BARY + sy * gy;
        g.beginPath(); g.moveTo(x - sx * 0, y - sy * -0); g.moveTo(x, y + -sy * 22); g.lineTo(x, y); g.lineTo(x + -sx * 22, y); g.stroke(); }
      ping(g, 540, BARY, lt - 0.2, { r1: 170, dur: 1.0 });
    } });
    // 17. ending: same plan, door now opens outward, the crowd flows out freely
    S.push({ id: 17, start: T17, tr: 'iris', label: '밀려도 열리게 만든 문', draw(g, lt) {
      const a = lerp(90, 8, E.outCubic(prog(lt, 0.0, 0.6))) * D2R;
      const gw = g.createLinearGradient(HX, 0, 1080, 0); gw.addColorStop(0, 'rgba(51,209,122,0.18)'); gw.addColorStop(1, 'rgba(51,209,122,0)');
      g.fillStyle = gw; g.fillRect(HX, 0, 460, 460);
      plan(g, lt, a, { arc: [8 * D2R, 90 * D2R, 1], arcCol: C.green, doorCol: C.green });
      const P = simOut.at(Math.max(0, lt - 0.25));
      P.forEach(([x, y]) => dot(g, x, y, 9, x > HX ? '#bff5d6' : DOT, 0.95));
      txt(g, '바깥으로 열림', 860, 420, { font: f(800, 40), color: C.green, alpha: prog(lt, 0.4, 0.8) });
    } });
    this.prepare = prepare;
    return S;
  },
  prepare() {},
});
