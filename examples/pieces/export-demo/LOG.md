# LOG — export-demo

2026-10-11 (KST) — video-studio 2.2.0 worked example for the "Motion Engineering with Opus 5.5" ingest.

- Copy fit r1: headline variant "Export every launch cut, caption and thumbnail in one single click" = 4 lines (max 2)
  → FAIL → planned longest copy shortened to "Export every cut and caption in one click" (2 lines, 777/888 px). PASS 9/9.
- Direction stills f30 / f230 / f320: palette and layout kept; noted the cursor resting on the result at f230.
- Stage 1 stills 0, 18, 42, 60, 119 + range 0-149: approved (by the agent, tool demo).
- Critique pass 1 7/10 (FIX): [info] f210 button over result row → button out in 2 f, row from f211;
  [detail] f230 cursor on result → fade f214-222. Pass 2 8/10 ACCEPT. Full log: critique/LOG.md.
- Audit 8/8: press f195 (scale min 0.92), badge first drawn f210, card settled f66 (≤ f84), headline / result /
  closing legible holds ≥ holdFor(4 words) from the first legible frame, exits 8 f vs 18 f entrances, frame 0 and
  359 empty.
- QA (decoded MP4): 1080x1080 H.264 High yuv420p 30 fps, 360 frames, 12.0 s, -14.0 LUFS, TP -1.4 dBTP, hits 1.00
  frames after their visual frames (3 transients), video seam ratio 0.0, audio seam OK → pass.
- Onset compensation (independent check against the generator's true timings): compensated click +0.996 f, reveal
  peak +1.000 f after the event; the same cues with align "start" land +1.750 f and +5.500 f.
- Weak spots: the opening holds still for 1.4 s with an empty lower frame; the badge is at 0.6 scale on f210.
