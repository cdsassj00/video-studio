# Scenes as events, boundaries as carried state

**A shot is an event, not a picture:** start state → the cursor (or hero) moves to the action → press / trigger →
result → readable hold. Worked timeline at 30 fps (examples/pieces/export-demo, global inclusive frames):
`0-59` headline in (f6, label +3 f) · `60-149` card enters (lands f66) + slow push · `150-186` cursor travels ·
`195` press (scale 1 → 0.92 → 1, click) · `210` result reveal (strongest hit) · `211-269` readable hold ·
`270-278` exit (8 f, entrances 18-24 f) · `280-349` closing copy · `350-358` out → `359` = frame 0 (loop).

Boundaries:
- Write each scene's **incoming** and **outgoing** state (positions, sizes, opacity, what is on screen) in BRIEF §4.
  The next scene starts from the EXACT end state of the previous one (same numbers, not "about there").
- Shared settings (fonts, palette, spacing, radius) live in one place (design-tokens.json / the page's `C`, `BOX`
  constants) and every scene reads them; no per-scene restyling.
- An accepted component (card, cursor, badge) is saved and reused as-is (`K.*` in styles/motion/engine/kit.js, or a
  function in the piece) — re-drawing it per scene drifts.
- Review boundaries with a partial clip: `python -m studio preview <ep> --range 285-315` (canvas styles) or
  `python -m studio piece preview <piece> --range 180-249` — global frames, inclusive, with the audio slice when a
  build exists.

Direction before detail: render three stills first — opening, product result, closing — and fix look, palette and
layout there, before any motion detail (`piece preview --list 30,230,320` / `preview --at 1,7.6,10.6`).

Motion details (numbers):
| Detail | Number |
|---|---|
| Headline → label | label starts 0.1 s after the headline (3 f at 30 fps, 6 f at 60 fps) |
| Subtle push during a hold | scale 1.00 → 1.03 over 3 s, LINEAR and additive (`1 + 0.03·k`), applied once to the group — never multiply per-frame (compounding %) |
| Cursor press | scale 1 → 0.92 on the press frame (down 2 f) → 1 (up 4 f, outCubic) at 30 fps; `K.pressScale(lt, tPress)` / `Motion.pressScale(t, tPress)`; narrated components `formSubmit` / `questionButton` take `pressCursor: true` |
| Support motion in holds | quiet: ≤ 3% scale, a single shimmer, slow push; nothing that competes with the text being read |
| Motion blur | only on a fast entrance (≤ 8 frames, then 0); never on a hold or on text being read |
