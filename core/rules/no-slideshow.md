# No slideshow (every style, every agent)

The failure this rule exists for: given slides / a PDF / a doc, an agent animated the PAGES — page 1, fade, page 2,
push, page 3. That is a slideshow with transitions, not a motion video. Input material is CONTENT SOURCE only.

## Rules
1. **Never animate the input pages themselves.** Read the slides / PDF / doc / notes for facts and structure, then
   rebuild each point as a motion scene: a MS.K component (`formSubmit`, `browserGrid`, `morphCard`, `dateCounter`,
   `quoteBubble`, `versus`, `recordFlash`, `folderDrop`, `cableSnap`, `questionButton`, ...), a whiteboard drawing
   (`WB.seq` draw-on), a capture highlight (re-typeset source text + marker), or a hand-written draw with a CATALOG
   technique. Screenshots of the slides never appear as scenes.
2. **Every scene = one named technique + one on-screen event.** Technique = a CATALOG entry or component
   (`styles/motion/CATALOG.md`). Event = something that happens INSIDE the scene: an entrance that lands, a cursor
   action / press, a counter, a morph, a draw-on, a highlight sweep, a stamp. Write both in the brief (BRIEF.md
   scene table: technique + event + frames + numbers).
3. **A transition is not motion.** A full-frame fade / push / wipe / iris between static pages is banned as a scene's
   only motion. Transitions join scenes that already move.
4. **Text-only scenes: max 1 in a row.** A text-only scene (kinetic type, a big number, a stamp) must be followed by
   a scene with a picture / component / diagram. A number gets an event (bar fills, counter + date bar,
   `dateCounter`), not just digits.
5. **Density bar.** Match the reference examples: `examples/motion-ainews` (14 component scenes in 45 s, one idea
   per spoken beat), `examples/motion-morph` (one card morphing through UI states), `examples/capture-ainews` for
   news (14 source highlights). A new episode with fewer than ~1 scene per 3-4 s of narration is too sparse.

## Automatic check
`python -m studio scenecheck <episode|scenes.js> [--strict] [-v]` (also runs in `preview` and `qa` for motion /
whiteboard / scrapbook / capture). A cheap static scan of `scenes.js` (`core/scenecheck.py`), per scene:
- technique: `kind: '<component>'` (PLAN), a `tech: '...'` tag, a technique helper in `draw()` (drawPoly, kinetic,
  typewriter, scramble, counter, stamp, ping, arrow, particleText, sweepBar, roughen, sim, `K.*`, `WB.*`, `SB.*`),
  a local helper called with the scene time, or capture `marks` / `fan`;
- event: `draw()` reads `lt` / `S.t` / `S.p` (time-driven), a component, or a capture mark `at`;
- text-only: `draw()` writes only text (txt / kinetic / typewriter / scramble / counter / stamp).
Flags: no technique · no event (static page) · 2+ text-only in a row. Warn by default; `--strict` fails (preview
stops before rendering). It is a heuristic: when it cannot see what a hand-written scene does, add
`tech: 'MV-016 draw-on: plan of the hall'` to the scene object (the engine ignores the key; output unchanged).
Known-bad fixture: `tests/slideshow_scenes.js` (5/5 scenes flagged).
