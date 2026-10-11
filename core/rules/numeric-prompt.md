# Numeric prompt (all styles)

Write the brief before any code, in numbers. Adjectives are not allowed where a number fits:
"fast" -> "8 frames", "soft" -> "zeta 0.8", "big" -> "R 120 design px", "on the beat" -> "beat n = n*60/BPM".

## Motion pieces
Copy `prompt-template.md` to `pieces/<name>/prompt.md` (`python -m studio piece new` does it) and fill EVERY field:
GOAL / OUTPUT / TIME / LOOK / MODEL / LIGHT / CAMERA / MOTION / SHOTS / SOUND / BANNED / QA. It is receipt #1 in LOG.md.

## Narrated episodes (motion, whiteboard, scrapbook, capture, chart)
Put a scene brief comment at the top of each scene in `scenes.js` (one line each):
```
// S5  w:43..w:51 (2.1 s)  IDEA: one sentence   HERO: what moves, from -> to, 12 f enter (E.out), exit 7 f
//     SECONDARY: label at 60% travel, +150 ms   HOLD: text 0.3 s/word + 0.5 s   HIT: boom on k:5 (+1 f)
```
- Start/impact times come from word timings (`w:`/`s:`/`k:`), never typed seconds.
- One hero move per scene; secondary moves at 50-70% of its travel, 100-200 ms later.
- Durations in frames at 30 fps (narrated) or 60 fps (pieces).

## Story / footage (generated or stock images)
The shot list (`shots.json`) gets the same treatment: lens (mm), camera move (start -> end framing, seconds),
light direction, palette hexes. "Cinematic" alone is not a brief.
