# Motion Engineering with Opus 5.5: Build Launch Videos You Can Sell

- Source: X article by @beamnxw (https://x.com/beamnxw)  ·  Author: @beamnxw  ·  Published: 2026-10-11 (date recorded by the user)  ·  Ingested: 2026-10-11
- One-line takeaway: work from a measured reference and a written brief, check the longest copy before animating,
  review in stages (3 stills → first scenes → the rest), correct in four fields, and place sounds by their audible onset.

## Techniques (as numbers)
| # | Technique (claim with numbers) | Decision | Layer / file | Notes |
|---|---|---|---|---|
| a | Reference-video analysis: metadata, overview frames, timestamps, per-element movement, measured vs estimated | adopt | `core/reference.py`, `python -m studio reference`, `core/rules/reference-analysis.md` | motion curve + cuts + segment bboxes are measured; eased starts read 1–2 f late (documented) |
| b | Written brief before code: goal, delivery/assets, layout, scene table, staged review | adopt | `templates/brief/BRIEF.md`, `layout.json`, `python -m studio brief`, skills motion-piece / narrated-video / product-shorts, `core/rules/harness.md` #6 | stage approval = user's; demo self-approved (tool demo) |
| c | Each shot is an event (frame, what changes, what is carried) | adopt | BRIEF scene table, `core/rules/scene-boundaries.md`, product-shorts skill | |
| d | Check the longest copy in the real font before animating; hold counted from legibility | adopt | `core/web/copyfit.js/.mjs`, `python -m studio copyfit`, `core/rules/copy-fit.md`, `motion-numbers.md` | auto-runs in `preview` when `layout.json` exists |
| e | Three-still direction check, partial-range render around boundaries | adopt | `preview --range a-b` (episodes) / `piece preview --range` (pieces) | inclusive global frames, audio slice when mixed |
| f | Corrections as frame · observed · change · keep, info → timing → detail | adopt | `critique --correction`, `core/rules/critique-prompts.md` #8 | max 5 per round, top two fixed per pass |
| g | Sound at event frames; trim / align to the audible onset | adopt | `core/onset.py`, sample cues + `align` in `core/piece/sound.py` & `styles/motion/sound.py`, `python -m studio cues`, `core/rules/sfx-sync.md` | keeps our 1-frame-late rule; onset = -20 dB of the 1 ms envelope max, or peak |
| h | Scene boundaries: outgoing state = incoming state | adopt | `core/rules/scene-boundaries.md`, BRIEF columns | |
| h | Cursor press 1 → 0.92 → 1 | adopt | `Motion.pressScale`, `K.pressScale`, `pressCursor` opt on `formSubmit` / `questionButton` | default off (byte-identical) |
| h | Headline → label +0.1 s; push 1.00 → 1.03 over 3 s (absolute, not compounding); quiet support motion in holds; blur only on fast entrances | adopt (rows) | `core/rules/motion-numbers.md` | used in the demo (label +3 f, push f84–174, blur f60–67 only) |
| i | $150 launch clip package (pricing, selling) | reject | — | business content, not a studio technique |
| i | Install Remotion | reject | — | our renderer (`core/web/render.mjs`, `piece.mjs`) already covers frame-exact rendering; Remotion is free for individuals and companies of up to 3 people, larger companies need a paid company licence — check before any use |

## What changed
- New: `core/reference.py`, `core/onset.py`, `core/cues.py`, `core/web/copyfit.js`, `core/web/copyfit.mjs`,
  `templates/brief/{BRIEF.md,layout.json}`, rules `reference-analysis.md`, `copy-fit.md`, `scene-boundaries.md`,
  example `examples/pieces/export-demo` (BRIEF, layout, REFERENCE, LOG, critique, sfx).
- `studio.py`: `reference`, `brief`, `copyfit`, `cues`, `preview --range`, `critique --correction`; preview/build on a
  piece folder points to `piece`.
- `core/critique.py`: four-field corrections, ordering, cap 5. `core/web/render.mjs`: `--range`, single-frame sheet fix.
  `core/web/piece.mjs` / `core/piece/cli.py`: `--range`, `--list` sheet of exactly those frames, copyfit on preview.
- `core/piece/sound.py`, `styles/motion/sound.py`: sample cues, `align`, onset report, `build/cues.json`.
- `core/piece/motion.js` (`pressScale`, legibility note; examples re-synced), `styles/motion/engine/kit.js`.
- Rules: critique-prompts #8, sfx-sync (cue list, onset), motion-numbers rows, harness #6; skills; README; recipes.

## Before / after
- Input: `examples/pieces/export-demo` (1080x1080, 30 fps, 360 f), built through brief → copyfit → stills → stage 1 →
  rest → corrections → render → probe → sound → QA → cues.
- Direction stills: `2026-10-11-beamnxw/direction.jpg` (f30 / f230 / f320); stage 1: `stage1.jpg` (f0, 18, 42, 60, 119).
- Copy fit: `copyfit_fail.jpg` (longest headline 4 lines, max 2 → FAIL) → `copyfit_pass.jpg` (9/9).
- Critique: `critique_pass1.jpg` 7/10 (f210 overlap, f230 cursor) → `critique_pass2.jpg` 8/10 ACCEPT.
- Cursor press: `press_compare.jpg` (default vs `pressCursor`).
- Clips: `export-demo_540.mp4` (final, downscaled), `range_195-225.mp4` (press → reveal boundary).
- Reference on the demo: `reference_overview.jpg`, `reference_around_7s.jpg`, filled
  `examples/pieces/export-demo/REFERENCE.md` (6 segments, 0 cuts; reveal measured f210 exact, eased starts 1–2 f late).
- Sound (independent check, `onset_check.txt`): with onset/peak alignment click lands +0.996 f, reveal +1.000 f after
  the event; with plain start placement the same samples land +1.750 f and +5.500 f (QA offsets [1.0, 1.113] → fail).
- QA: -14.0 LUFS, TP -1.4 dBTP, hits [1.0, 1.0] f, seam ratio 0.0, audit 8/8 → pass.
- Verdict: the click and the swell now hit on the press / reveal instead of 1–5 frames late, and text never overflows.

## Rejected / not yet
- $150 launch clip package / selling: business advice, out of scope for the repo.
- Remotion: not installed; our renderer does the same job; licence note above.
- Automatic per-element tracking in `reference` (only whole-frame motion + bboxes); scale/opacity stay visual estimates.
