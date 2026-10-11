# Motion numbers (one table for every style)

| Thing | Number | Where |
|---|---|---|
| Enter ease | cubic-bezier(0.16, 1, 0.3, 1) — arrive fast, settle long | `Motion.EASE.enter` (pieces); episodes use `MS.E.outCubic`-family helpers — same intent, not yet the same curve |
| Move ease (on-screen travel) | cubic-bezier(0.76, 0, 0.24, 1) | `EASE.move` |
| Exit ease | cubic-bezier(0.7, 0, 0.84, 0); exit duration = 0.55 x enter (40-50% shorter) | `EASE.exit`, `Motion.exitDur` |
| Pop (small UI only) | cubic-bezier(0.34, 1.56, 0.64, 1) | `EASE.pop` |
| Springs | damping ratio + frequency: zeta 0.7-0.85 UI settle, 0.3-0.5 rubber; f 2-3 Hz | `Motion.spring(t, zeta, f)` |
| Stagger | letters 1 frame (60 fps), words 60-120 ms | `Motion.staggerLetter/Word` |
| Text hold | 0.3 s per word + 0.5 s, and text never moves while being read | `Motion.holdFor(words)` |
| Secondary move | 50-70% of the hero's travel, starts 100-200 ms after it | `Motion.secondary` |
| Beat grid | beat n at n x 60 / BPM, computed per beat, never accumulated | `Motion.beatTime/beatFrame` |
| Camera | never parks: min speed >= 15% of median on the speed graph | `piece lab speed` |
| Loop | whole cycles per loop; events across the seam use mod(t - t_event, D) | `Motion.loopPhase/loopNoise` |
| Frame rate | narrated episodes 30 fps, pieces 60 fps | core/formats.py, META.fps |
| Hit offset | +1 frame after the visual event (33 ms at 30 fps, 17 ms at 60 fps) | `sfx-sync.md` |
