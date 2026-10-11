/* motion.js — motion-lab tokens. Paste inline into every piece (tools/sync_motion.py does it).
   Every function here is pure: same input, same output. No Date.now, no timers, no Math.random. */
(function (G) {
  'use strict';
  // ---- easing tokens (cubic-bezier control points) ----
  const EASE_PTS = {
    enter: [0.16, 1, 0.3, 1],     // ease-out-expo-ish: arrive fast, settle long
    move: [0.76, 0, 0.24, 1],     // in-out for on-screen travel
    exit: [0.7, 0, 0.84, 0],      // ease-in: leave, accelerating. Exits run 40-50% shorter than enters
    pop: [0.34, 1.56, 0.64, 1],   // overshoot for small UI pops only
    linear: [0, 0, 1, 1],
  };
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t;
    const sy = (t) => ((ay * t + by) * t + cy) * t;
    const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-7) return sy(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; t = x;
      for (let i = 0; i < 30; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-7) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return sy(t);
    };
  }
  const EASE = {};
  for (const k in EASE_PTS) EASE[k] = cubicBezier(...EASE_PTS[k]);

  // ---- time helpers ----
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => clamp((t - a) / (b - a));            // local 0..1 progress inside [a,b]
  const tween = (t, a, b, from, to, ease = EASE.move) => lerp(from, to, ease(seg(t, a, b)));
  const F = (frames, fps = 60) => frames / fps;                 // frames -> seconds
  const frameOf = (t, fps = 60) => Math.round(t * fps);
  const exitDur = (enterDur) => enterDur * 0.55;                // exits 40-50% shorter (0.55 = 45% shorter)

  // Closed-form damped spring step response, 0 -> 1. zeta = damping ratio, f = natural frequency (Hz).
  // zeta 0.7-0.85 for UI settle, 0.3-0.5 for rubbery bounces. t in seconds since release (t<0 -> 0).
  function spring(t, zeta = 0.75, f = 2.5) {
    if (t <= 0) return 0;
    const w = 2 * Math.PI * f;
    if (zeta >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
    const wd = w * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t));
  }
  // Impulse-style wobble (starts at 0, rings, decays): good for jiggle after contact.
  function wobble(t, zeta = 0.25, f = 3) {
    if (t <= 0) return 0;
    const w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - Math.min(zeta * zeta, 0.999));
    return Math.exp(-zeta * w * t) * Math.sin(wd * t);
  }

  // ---- stagger / hold ----
  const STAGGER = { letterFrames: 1, wordMs: [60, 120] };
  const staggerLetter = (i, fps = 60) => i * STAGGER.letterFrames / fps;
  const staggerWord = (i, ms = 90) => i * ms / 1000;
  const holdFor = (words) => 0.3 * words + 0.5;                  // seconds a text state must stay still, counted from its first LEGIBLE frame
  // Secondary move: starts `delay` s after the hero and travels `travel` of its distance.
  const secondary = (t, heroStart, heroDur, { delay = 0.15, travel = 0.6, ease = EASE.enter } = {}) =>
    travel * ease(seg(t, heroStart + delay, heroStart + delay + heroDur));

  // ---- beat grid: computed per beat from time, never accumulated ----
  const beatTime = (n, bpm) => n * 60 / bpm;
  const beatFrame = (n, bpm, fps = 60) => Math.round(n * 60 / bpm * fps);
  const beatPhase = (t, bpm) => { const b = t * bpm / 60; return b - Math.floor(b); };

  // ---- loop-safe noise / random ----
  function mulberry32(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hash = (i, seed = 1) => mulberry32((i * 2654435761 + seed * 97) >>> 0)();
  // periodic 1D value noise: period P seconds, `k` knots per period -> exactly loops at P
  function loopNoise(t, P, k = 6, seed = 1) {
    const x = ((t / P) % 1 + 1) % 1 * k, i = Math.floor(x), fr = x - i;
    const a = hash(i % k, seed) * 2 - 1, b = hash((i + 1) % k, seed) * 2 - 1;
    const s = fr * fr * (3 - 2 * fr); return a + (b - a) * s;
  }
  // loop phase helper: whole cycles per loop so frame N-1 flows into frame 0
  const loopPhase = (t, D, cycles = 1) => 2 * Math.PI * cycles * t / D;

  // shared spring presets + beat snapping from core/web/timing.js (inline it above this file with `piece sync`)
  const TM = G.Timing || null;
  const SPRINGS = TM ? TM.SPRINGS : { snappy: { zeta: 0.78, f: 3.2 }, gentle: { zeta: 0.78, f: 1.6 }, bouncy: { zeta: 0.45, f: 2.4 } };
  const springAt = (t, t0, p = 'snappy') => { const s = typeof p === 'string' ? SPRINGS[p] : p; return spring(t - t0, s.zeta, s.f); };
  const springEase = TM ? TM.springEase : null;
  const snapBeat = TM ? TM.snapBeat : null;
  // cursor press: scale 1 -> 0.92 at tPress -> 1 (down 2 frames, up 4 frames at 30 fps; time-based)
  const pressScale = (t, tPress, depth = 0.92, down = 2 / 30, up = 4 / 30) => {
    const d = t - tPress; if (d < -down || d > up) return 1;
    return d <= 0 ? lerp(1, depth, (d + down) / down) : lerp(depth, 1, 1 - Math.pow(1 - d / up, 3));
  };
  G.Motion = { SPRINGS, springAt, pressScale, springEase, snapBeat, EASE, EASE_PTS, cubicBezier, clamp, lerp, seg, tween, F, frameOf, exitDur, spring, wobble,
    STAGGER, staggerLetter, staggerWord, holdFor, secondary, beatTime, beatFrame, beatPhase, mulberry32, hash, loopNoise, loopPhase };
})(typeof window !== 'undefined' ? window : globalThis);
