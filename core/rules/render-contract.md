# Render contract

Every piece obeys this. Every line exists because a render broke without it. Add a line whenever a fix holds.

1. One self-contained `index.html`. Libraries only from pinned CDN URLs in an importmap
   (`https://cdn.jsdelivr.net/npm/three@0.160.0/...`). The renderer serves them from `core/web/vendor/` (cached on first use).
   `core/piece/motion.js` is pasted inline between `/*<motion.js>*/ ... /*</motion.js>*/` (`python -m studio piece sync`).
2. `window.renderAt(t)` draws the frame for time t (seconds) synchronously. Same t -> same pixels. Every value is a
   pure function of t: no `Date.now`, `performance.now`, timers, CSS transitions, `Math.random` (use `Motion.hash` /
   `Motion.mulberry32` with a fixed seed), no state carried from the previous frame, no physics integration.
3. `?t=<sec>` freezes the page on that time and must never start `requestAnimationFrame`. Without `?t` the page may
   preview itself with rAF.
4. `window.__ready = true` only after fonts (`FontFace.load()` + `document.fonts.ready`), SDF/texture bakes and
   shadow maps exist. The renderer waits for it (180 s timeout).
5. `window.META = { fps, duration, loop, bpm, stills:{name:frame}, cues:[{f, kind, pitch?, len?, gain?}], sound:{...} }`.
   Cue frames are the VISUAL event frames; the sound tool shifts them by +1 frame.
6. `?fmt=sq|vt&w=&h=`: design in 1080-wide units and scale; vt is recomposed, never cropped.
7. Loops: render frames 0..N-1 with t = i/fps; frame N-1 must flow into frame 0. All periodic motion uses whole cycles
   per loop (`Motion.loopPhase`, `Motion.loopNoise`); event responses that cross the seam are evaluated with
   `mod(t - t_event, D)`, never integrated.
8. Beat grid: beat n at `n * 60 / BPM` seconds (`Motion.beatFrame`), computed per beat. Never add rounded frame counts.
9. `window.probe(t)` returns numbers for the speed graph (`hero: [x, y]` plus anything useful);
   `window.audit()` returns `[{name, planned, actual, tol}]` computed by scanning the same functions that draw.
10. WebGL: `preserveDrawingBuffer: true`, `setPixelRatio(1)`, output colour space set explicitly. Raymarchers bound
    the march with a box and cap steps; CPU (SwiftShader) is the baseline renderer.
11. Motion blur is the renderer's job (`--blur S --shutter 0.5`): S subframes centred on the frame, averaged in linear
    light. A page may pick per-subframe AA jitter from `frac(t*60)`.
12. Encode: H.264 High, yuv420p, BT.709 matrix + tags, CRF 18, `+faststart`. Audio: AAC 256 kb/s 48 kHz.
