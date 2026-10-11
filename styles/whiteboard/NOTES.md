# Whiteboard style notes (hand-drawn explainer)

`--style whiteboard`. White paper with a light texture; drawings appear stroke by stroke as if drawn with a marker,
handwriting reveals left to right, and an optional hand holding a marker follows the pen tip. Good for: how
something works, step-by-step tutorials, cause → effect, comparisons, "explain it like a teacher" topics, and
landscape explainers about tools or AI workflows. Not good for: dramatic true stories that need real-looking
scenes (use story) or data series (use chart).

Built on the motion engine: same build/preview/sound/QA pipeline, same `MS.episode({...})` scene format, same
1080x608 stage units in both formats (shorts: stage in the middle with the title above; landscape: the stage is
scaled to fill 1920x1080). Files: `whiteboard.js` (theme + `WB` helpers), `build.py` (loads whiteboard.js after
motion.js). Template: `templates/whiteboard/` (scenes.js + sound.json). Common steps are in the root SKILL.md;
motion details (scene timing, transitions, `M.w()`, sound.json syntax) are in `styles/motion/NOTES.md`.

## Workflow
1. `python -m studio new episodes/<slug> --style whiteboard [--format landscape]`
2. script → `tts` → `words` (as for every narrated style)
3. storyboard `scenes.js`: one scene per beat; inside a scene, build the drawing up with `WB.seq` timed to words
4. `preview --at ...` → look at `out/frames/sheet.png` → fix → `build`

## API (all coordinates in stage units; every helper returns the pen tip `[x, y]` or null)
| helper | what |
|---|---|
| `WB.C` | palette: ink, blue, red, green, orange, purple, yel, gray, paper |
| `WB.stroke(g, pts, p, {color, width, jitter, seed})` | one hand-drawn polyline revealed to progress p |
| `WB.draw(g, strokes, p, opts)` | several strokes drawn one after another (`strokes`: arrays of points or `{pts, color, width}`) |
| `WB.shape(g, name, cx, cy, size, p)` | any `MS.shapes` icon drawn as strokes: circle box bar person door house building bulb gear clock doc key chip chat star arrowR |
| `WB.write(g, text, x, y, p, {size, color, align})` | handwriting (Nanum Pen Script), revealed left to right |
| `WB.writeLines(g, lines, x, y, p, {size, lh})` | several lines in order |
| `WB.underline / circleAround / box / check / cross` | marker emphasis marks |
| `WB.arrow(g, x1, y1, x2, y2, p, {curve, head})` | arrow, optional curve |
| `WB.highlight(g, x, y, w, h, p)` | yellow highlighter sweep (draw it BEFORE the text it highlights) |
| `WB.fill(g, poly, p, {color, gap, angle})` | hatched fill |
| `WB.note(g, x, y, w, h, text, p)` | sticky note with handwritten text (`\n` for lines) |
| `WB.seq(g, lt, [[start, dur, (p) => WB.x(g, ..., p)], ...], {hold})` | sequence; returns the active tip |
| `WB.hand(g, tip)` | hand + marker at the tip (nothing when tip is null) |
| `WB.penScale` | handwriting size factor (1.3; the pen font runs small) |

Pattern: start each scene's items at word times, e.g. `[M.w('자석이') - S.sc.start, 0.9, (p) => ...]`
(scene-local seconds). Items that should already be on the board from the previous scene: draw them with p=1
before the seq (cumulative board) — cuts between scenes use `tr: 'wipe'` (eraser-like) or `'fade'`.

## Sound
`sound.json` beds/hits that fit: bed `pad` or `musicbox` (quiet), bed `marker` (continuous squeak while drawing),
hit `scribble` with `dur` (one per drawn item, aligned to the seq start), `pop` / `paper` / `sparkle` / `bells`
for reveals. Example: `templates/whiteboard/sound.json`.

## Pitfalls
- Everything must be a pure function of time: no Math.random/Date.now (use `M.rnd`, `seed:` options).
- Handwriting needs space: at size 72 a Korean syllable is ~70 px wide; keep lines ≤ 12 syllables.
- Keep key drawings in stage y 80..440 (subtitles below; in landscape the chapter tag sits at the top-left).
- Too many simultaneous items make the hand jump; give each item ≥ 0.4 s and stagger them.
- The hand covers ~150 px above-right of the tip; don't put text being read under it at the same time.
