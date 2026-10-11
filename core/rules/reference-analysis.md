# Reference-video analysis (before copying any motion)

A reference video teaches rhythm and mechanics, not content. Measure it before describing it, and keep three
labels apart: **measured** (a tool read it from the file), **visual estimate** (you judged it from named frames),
**creative proposal** (ours). Never present an estimate as a measurement.

1. `python -m studio reference ref.mp4 [--around t1,t2] [--span 8]` — measured: size, fps, duration, frame count;
   2 fps overview at width 960 + labelled sheet; per-frame motion (mean abs difference, 160 px) → motion segments
   (first / last changed frame = entrance / landing candidates), hard cuts, changed-pixel bounding boxes (start step,
   start → landing, last step); `--around` = every source frame t ± span at width 960 for exact entrance / landing.
   Eased starts read 1-2 frames late on the difference curve (the first frames change too little): confirm on the
   `--around` sheet and write the frame you SEE as a visual estimate next to the measured one.
2. Fill `REFERENCE.md` (the tool writes the skeleton). Timestamps AND frame numbers, labelled with the source fps:
   - entrance, landing, readable hold, cut / exit per shot;
   - bounding box at start and at landing; direction; duration; scale / opacity change; overshoot (yes / how much,
     with the frames that show it);
   - appearance order; how long each text stays readable (from the first legible frame); what state is carried
     into the next shot;
   - uncertain values → the frames to check (`--around`, or step through).
3. Propose ONE original shot plan (creative proposal) that keeps the measured rhythm but not the content, copy,
   logo or exact look; get it approved before implementation (harness.md #1).

Prompt (for the analysis pass):
```
Analyse <ref.mp4>. Report size, fps, duration, frame count (measured). Look at overview_sheet.jpg, then the --around
sheets. For each shot give: entrance / landing / hold / cut as time + source frame; start and landing bounding boxes;
direction; duration; scale and opacity change; overshoot. Then appearance order, readable hold (from legibility) and
carried state. Label every value measured / visual estimate / creative proposal. For each uncertain value list the
frames to check. End with one original shot plan; do not implement it yet.
```
