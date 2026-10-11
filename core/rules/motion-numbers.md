# Motion numbers (one table for every style)

| Thing | Number | Where |
|---|---|---|
| Enter ease | cubic-bezier(0.16, 1, 0.3, 1) — arrive fast, settle long | `Motion.EASE.enter` (pieces); episodes use `MS.E.outCubic`-family helpers — same intent, not yet the same curve |
| Move ease (on-screen travel) | cubic-bezier(0.76, 0, 0.24, 1) | `EASE.move` |
| Exit ease | cubic-bezier(0.7, 0, 0.84, 0); exit duration = 0.55 x enter (40-50% shorter) | `EASE.exit`, `Motion.exitDur` |
| Pop (small UI only) | cubic-bezier(0.34, 1.56, 0.64, 1) | `EASE.pop` |
| Springs (closed form) | x(t) = 1 - e^(-ζωt)(cos ωd·t + (ζω/ωd) sin ωd·t); presets in core/web/timing.js: **snappy** ζ 0.78 f 3.2 Hz (2.0% overshoot, settles 0.47 s), **gentle** ζ 0.78 f 1.6 Hz (2.0%, 0.94 s), **bouncy** ζ 0.45 f 2.4 Hz (20%, playful only, never on text being read) | pieces `Motion.springAt(t, t0, 'snappy')`; episodes `MS.springAt`, easings `E.spring` / `E.springGentle` / `E.springBouncy`, PLAN `ease: 'spring'` for transitions |
| Stagger | letters 1 frame (60 fps), words 60-120 ms | `Motion.staggerLetter/Word` |
| Text hold | 0.3 s per word + 0.5 s, counted from the first LEGIBLE frame (opacity ≥ 0.9, settled ≤ 2 px), and text never moves while being read | `Motion.holdFor(words)`, copy-fit.md |
| Headline → label | +0.1 s | scene-boundaries.md |
| Slow push in a hold | 1.00 → 1.03 over 3 s, linear additive (no compounding) | scene-boundaries.md |
| Cursor press | 1 → 0.92 on the press frame (2 f down) → 1 (4 f up) at 30 fps | `K.pressScale`, `Motion.pressScale` |
| Motion blur | fast entrances only (≤ 8 f), never in holds | scene-boundaries.md |
| Secondary move | 50-70% of the hero's travel, starts 100-200 ms after it | `Motion.secondary` |
| Beat grid | beat n at n x 60 / BPM, computed per beat, never accumulated; 120 BPM = 30 frames/beat at 60 fps | `Motion.beatFrame`, episodes `MS.beat`, `'b12'`, sound `"b:12"` (beat-grid.md) |
| Camera | never parks: min speed >= 15% of median on the speed graph | `piece lab speed` |
| Loop | whole cycles per loop; events across the seam use mod(t - t_event, D) | `Motion.loopPhase/loopNoise` |
| Frame rate | narrated episodes 30 fps, pieces 60 fps | core/formats.py, META.fps |
| Hit offset | +1 frame after the visual event (33 ms at 30 fps, 17 ms at 60 fps) | `sfx-sync.md` |
