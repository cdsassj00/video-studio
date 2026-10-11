/* timing.js — video-studio shared timing (one source for narrated canvas styles AND motion pieces).
   Closed-form damped spring + presets, spring easings, BPM beat grid. Every function is pure in its inputs:
   no Date.now, no timers, no integration, so window.seek(t) / window.renderAt(t) stay exact.
   Episodes: staged before motion.js (MS.spring, MS.SPRINGS, E.spring*, MS.beat, 'b12' time specs).
   Pieces:   inlined by `python -m studio piece sync` between the <timing.js> markers (Motion.* keeps its own aliases).
   Rule: core/rules/motion-numbers.md, core/rules/beat-grid.md. */
(function (G) {
  'use strict';
  // x(t) = 1 - e^{-ζωt} (cos ωd t + (ζω/ωd) sin ωd t),  ω = 2πf, ωd = ω√(1-ζ²)   (step response, 0 -> 1)
  function spring(t, zeta = 0.78, f = 2.5) {
    if (t <= 0) return 0;
    const w = 2 * Math.PI * f;
    if (zeta >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
    const wd = w * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t));
  }
  // peak overshoot of an underdamped spring: e^{-πζ/√(1-ζ²)}   (ζ 0.78 -> 2.0%)
  const overshoot = (zeta) => (zeta >= 1 ? 0 : Math.exp(-Math.PI * zeta / Math.sqrt(1 - zeta * zeta)));
  // time until the envelope stays within `tol` of 1 (default 0.1%)
  const settle = (zeta, f, tol = 0.001) => (zeta >= 1 ? 9.2 / (2 * Math.PI * f) : Math.log(1 / (tol * Math.sqrt(1 - zeta * zeta))) / (zeta * 2 * Math.PI * f));
  // Presets: UI moves overshoot ~2% (ζ 0.78); bouncy is for playful pops only (~20%).
  const SPRINGS = {
    snappy: { zeta: 0.78, f: 3.2 },   // ~2% overshoot, settles to 0.1% in ~0.47 s — buttons, cards, chips
    gentle: { zeta: 0.78, f: 1.6 },   // ~2% overshoot, settles in ~0.94 s — panels, camera moves, big layout changes
    bouncy: { zeta: 0.45, f: 2.4 },   // ~20% overshoot — mascots, stickers; never on text that must be read
  };
  const preset = (p) => (typeof p === 'string' ? SPRINGS[p] || SPRINGS.snappy : p || SPRINGS.snappy);
  // Spring as an easing over p in [0,1]: the preset's settle time is stretched to the given duration.
  // Ends exactly at 1 for p >= 1 (the envelope is already < 0.1% there, so no visible jump).
  function springEase(p = 'snappy') {
    const s = preset(p), T = settle(s.zeta, s.f);
    return (x) => (x <= 0 ? 0 : x >= 1 ? 1 : spring(x * T, s.zeta, s.f));
  }
  // Spring in seconds since `t0` with a preset: value 0 -> 1 (overshoots per preset).
  const springAt = (t, t0, p = 'snappy') => { const s = preset(p); return spring(t - t0, s.zeta, s.f); };

  // ---- beat grid: beat n at offset + n * 60 / BPM, computed per beat, never accumulated ----
  const beatTime = (n, bpm, offset = 0) => offset + n * 60 / bpm;
  const beatFrame = (n, bpm, fps = 60, offset = 0) => Math.round((offset + n * 60 / bpm) * fps);
  const beatOf = (t, bpm, offset = 0) => (t - offset) * bpm / 60;
  // nearest beat (div 2 = half beats, 4 = sixteenths) at or after `t` when mode 'ceil', nearest when 'round'
  const snapBeat = (t, bpm, offset = 0, div = 1, mode = 'round') => {
    const b = beatOf(t, bpm, offset) * div; const n = mode === 'ceil' ? Math.ceil(b - 1e-9) : mode === 'floor' ? Math.floor(b + 1e-9) : Math.round(b);
    return offset + n * 60 / bpm / div;
  };
  G.Timing = { spring, overshoot, settle, SPRINGS, preset, springEase, springAt, beatTime, beatFrame, beatOf, snapBeat };
})(typeof window !== 'undefined' ? window : globalThis);
