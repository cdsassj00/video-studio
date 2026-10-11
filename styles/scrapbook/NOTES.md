# Scrapbook style notes (paper cutouts, engraving, typewriter)

`--style scrapbook`. Aged paper page; things appear as scissor-cut paper cutouts with engraving/woodcut hatching,
held by tape; text is typed by a typewriter; labels are torn paper strips; dates come as rubber stamps; photos are
polaroids with an engraved picture inside. Good for: history and "the story behind" topics, old inventions,
timelines, documentary tone, anything set in the past. Not good for: fast tech tutorials (use whiteboard/motion)
or precise data (use chart).

Built on the motion engine (same scene format, build, preview, sound, QA, both formats). Files: `scrapbook.js`
(theme + `SB` helpers), `build.py`. Template: `templates/scrapbook/`. Motion details (scene timing, transitions,
`M.w()`, sound.json syntax): `styles/motion/NOTES.md`.

## API (stage units 1080x608; p = 0..1 progress)
| helper | what |
|---|---|
| `SB.C` | palette: paper, page, kraft, ink, red, blue, green, cream, mustard, tape |
| `SB.MONO`, `SB.SERIF` | typewriter font (Nanum Gothic Coding), heading serif (Nanum Myeongjo ExtraBold) |
| `SB.cutout(g, shape, cx, cy, size, p, {rot, tint, hatch, gap, cross, border, seed, shadow, from})` | engraved paper cutout of any `MS.shapes` icon; drops in with a shadow (`from: 'drop'` or `'slide'`). Cached offscreen, so it is cheap |
| `SB.engrave(g, path2d, [x0,y0,x1,y1], {gap, angle, cross})` | woodcut hatching inside any path (light from top-left) |
| `SB.pathOf(polys)` | Path2D from point lists (for engrave) |
| `SB.typewriter(g, text, x, y, p, {size, maxw, lh, caret, t})` | typed text with jitter and caret (pass `t: S.t` for the caret blink) |
| `SB.typeDur(text, cps)` | seconds to type a text at cps chars/s (to size p windows) |
| `SB.label(g, text, x, y, p, {size, rot, q, t})` | torn paper strip; `q` = typing progress if separate from the drop-in |
| `SB.tape(g, x, y, w, rot, p)` | masking tape strip |
| `SB.stamp(g, text, x, y, lt, {size, rot, color})` | rubber stamp slam at lt=0 |
| `SB.headline(g, text, x, y, p, {size})` | large serif heading |
| `SB.photo(g, x, y, w, h, p, (h, w, hh) => {...}, {rot, caption, t})` | polaroid; draw the picture inside the callback |
| `SB.crowd(g, x, y, cols, rows, gapX, gapY, size, p)` | grid of person cutouts filling in (crowds, counts) |
| `SB.torn(g, x, y, w, h, {color, rot})` | torn paper rectangle |

## Sound
Beds `musicbox` (melody of [midi, beats]), `typing` (`cps`) under typewriter text, `footsteps`; hits `thunk`
(cutout lands), `tape`, `paper` (scene change), `ding` (typewriter bell / punchline), `pop`, `sparkle`.
Example: `templates/scrapbook/sound.json`.

## Pitfalls
- Deterministic only (`seed:` options, `M.rnd`); the cutout cache key includes shape, size and options.
- Typewriter text should match the typing bed: set the bed `from/to` to the same window as the p range.
- Keep content in stage y 80..440; in shorts the stage is a torn page in the middle, in landscape it fills the frame.
- Engraving looks best at size ≥ 60; small cutouts (< 30) should use `border: 3, gap: 4`.
- Shapes are icons, not illustrations: compose scenes from 2-4 cutouts + one text element.
