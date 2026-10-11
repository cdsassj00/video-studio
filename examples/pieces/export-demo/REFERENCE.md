# REFERENCE — export-demo_sq.mp4 (filled example)

Labels: **measured** = read by a tool from the file · **visual estimate** = judged from frames (name the frames) · **creative proposal** = ours, not in the reference. Frame numbers are 0-based source frames at **30 fps (source)**; seconds = frame / 30.

## Measured (python -m studio reference)
- File: `examples/pieces/export-demo/out/export-demo_sq.mp4` (run on our own render to show the output; command: `python -m studio reference examples/pieces/export-demo/out/export-demo_sq.mp4 --out /tmp/ed_ref --around 2,6.5,7`)
- Size 1080x1080, 30 fps (30/1), duration 12.0 s, 360 frames, video h264, audio aac 48000 Hz 2 ch
- Overview: 2 fps at width 960 → `overview/` (24 frames), sheet `overview_sheet.jpg`
- Motion: mean abs difference of consecutive frames (160 px gray), median 0.016; per-frame values in `motion.json`
- Hard cuts (difference spike): none

| # | first changed (entrance cand.) | last changed (landing cand.) | duration | peak motion | bbox start step [x0,y0,x1,y1] | bbox start→landing | bbox last step |
|---|---|---|---|---|---|---|---|
| 1 | f8 (0.27 s) | f17 (0.57 s) | 10 f / 0.333 s | f10 | [101, 135, 783, 222] | [94, 108, 789, 249] | [101, 108, 783, 189] |
| 2 | f61 (2.03 s) | f70 (2.33 s) | 10 f / 0.333 s | f63 | [688, 776, 803, 810] | [202, 472, 877, 796] | [229, 479, 641, 654] |
| 3 | f156 (5.20 s) | f161 (5.37 s) | 6 f / 0.2 s | f156 | [344, 472, 1080, 1080] | [222, 472, 1080, 1080] | [222, 479, 985, 978] |
| 4 | f210 (7.00 s) | f216 (7.20 s) | 7 f / 0.233 s | f211 | [641, 479, 897, 796] | [189, 465, 911, 823] | [195, 472, 904, 816] |
| 5 | f272 (9.07 s) | f291 (9.70 s) | 20 f / 0.667 s | f277 | [101, 108, 911, 668] | [94, 108, 978, 823] | [101, 438, 972, 519] |
| 6 | f352 (11.73 s) | f358 (11.93 s) | 7 f / 0.233 s | f357 | [101, 438, 972, 519] | [101, 438, 978, 519] | [101, 425, 978, 506] |

Holds = gaps between segments (no change); support motion (slow push, shimmer) can sit under the threshold — check the frames.

Consecutive frames:
- around 2 s: f54-f66 → `around_2s_sheet.jpg`
- around 6.5 s: f189-f201 → `around_6.5s_sheet.jpg`
- around 7 s: f204-f216 → `around_7s_sheet.jpg`

## Shots
Ground truth (the piece source, META) is in brackets so you can see how far the tool and the eye are off.
| Event | Frame (30 fps) | Time | Label | Frames checked |
|---|---|---|---|---|
| headline entrance starts | f8 [true f6] | 0.27 s | measured (spring start under threshold for 2 f) | overview, motion.json |
| card entrance starts | f61 [true f60] | 2.03 s | measured | around_2s f54-f66 |
| card landing (settled) | f66 – f70 | 2.2 – 2.33 s | visual estimate f66 (bbox stops), measured last change f70 (blur/shadow tail) [true f66] | around_2s |
| cursor press | f195 | 6.5 s | visual estimate (button darkens, cursor shrinks); under the motion threshold | around_6.5s f189-f201 |
| result reveal | f210 | 7.0 s | measured [true f210] | around_7s f204-f216 |
| readable hold (result) | f216 – f269 | 7.2 – 8.97 s | visual estimate (row at full opacity f216) | around_7s, overview |
| exit | f272 [true f270] | 9.07 s | measured | overview |
| closing out | f352 [true f350] | 11.73 s | measured | overview |

## Movement (per element)
| Element | Start bbox → landing bbox | Direction | Duration | Scale / opacity change | Overshoot | Label |
|---|---|---|---|---|---|---|
| headline | [101,135,783,222] → [94,108,789,249] | up ~27 px | 10 f | opacity 0 → 1 | none visible | measured bbox, visual estimate rest |
| card | first step [688,776,803,810] (shadow edge) → [202,472,877,796] | up, slight grow | 10 f measured / 6 f to settle | scale ~0.96 → 1, blur on entrance only | none visible | measured + visual estimate f60-f66 |
| badge + result row | [641,479,897,796] → [189,465,911,823] | in place (pop) | 7 f | scale 0.6 → 1 | slight (snappy spring) | visual estimate f210-f214 |
| card + headline exit | → [101,438,972,519] (closing copy) | up, fade | 8 f exit + 18 f closing | opacity 1 → 0 | none | measured (segment 5 merges exit + closing) |

## Appearance order, readable hold, carried state
- Order: headline f6 → label f9 (+3 f) → card f60 → cursor f150 → press f195 → result f210 → exit f270 → closing f280.
- Readable hold: result row legible from f216, held to f269 = 54 f (1.8 s); headline legible from f17.
- Carried state: headline stays at its final position through S2 – S4; card stays at push scale 1.03 into S4.

## Uncertain values — frames to check
- slow push 1.00 → 1.03 (f84 – f174) and shimmer f222 – f262: below the motion threshold → compare f84 vs f174 crops.
- press scale 0.92: 2 + 4 frames only → step f193 – f201 (around_6.5s).
- eased entrances read 1 – 2 frames late by the threshold → trust the frame sheet, not the table, for the first frame.

## Original shot plan (creative proposal — before any implementation)
- Keep the rhythm (copy at 0.2 s, product at 2 s, action at 5 – 6.5 s, result at 7 s held 1.8 s, closing at 9.3 s),
  new content: e.g. a "schedule post" card with a calendar press. Approval first.
