---
name: motion-piece
description: >-
  Use for a short seamless code-rendered motion piece without narration — logo sting, 3D product loop, explainer
  loop, brand showreel beat — made the directed-prompt way: numeric prompt first, every frame a pure function of t,
  frame-numbered critique rounds, hits 1 frame after the visual event, QA'd MP4 (1:1, 9:16, 16:9) + GIF with a log.
---
# Motion piece

If unsure which skill, read skills/start-here first.

Repo root = two folders up (agent box: `/workspace/video-studio`). Full reference: `docs/recipes/piece.md`.
Rules: `core/rules/` (prompt-template, render-contract, critique-prompts, motion-numbers, sfx-sync, banned-moves,
beat-grid, design-tokens, harness, reference-analysis, copy-fit, scene-boundaries). Worked example:
`examples/pieces/export-demo` (BRIEF.md, layout.json, LOG.md).

0. Reference video given? `python -m studio reference ref.mp4 --around <entrance>,<landing>` → fill REFERENCE.md
   (measured / visual estimate / creative proposal) → propose ONE original shot plan, approved before building.
1. `python -m studio piece new pieces/<name>` + `python -m studio brief pieces/<name>`; fill EVERY number in
   prompt.md (look) and BRIEF.md (goal, delivery, layout px, scenes with global inclusive frames, technique + event
   per scene, cue list; no slideshow: core/rules/no-slideshow.md). Inspect
   the supplied assets first; ask for missing ones. Start LOG.md.
2. Copy fit: longest expected copy in layout.json → `python -m studio copyfit pieces/<name>`; a 3rd line = stop
   (shorten / widen / move); record the layout limits in BRIEF §3. Draw text with `CopyFit.draw` (same wrap).
3. **Staged review**: three direction stills (opening / result / closing, `piece preview --list a,b,c`) → build the
   FIRST stage only → named stills (`--list 0,18,42,60,119`) + moving preview (`--range 0-149`) → **wait for the
   user's approval** → later stages one at a time with their check frames; `--range` clips across every boundary.
   Audit (`piece probe`) asserts press / reveal frames, reading windows from legibility, loop seam.
4. Critique (corrections in four fields, max 5, fix order info → timing → detail; critique-prompts.md #8): quick checkpoint pass `python -m studio critique pieces/<name> --fmt sq --at <5 times>` (below 8 → fix the
   top two, max two passes); for finals ten notes with frame numbers, apply the top 5, 2-4 rounds, logged verbatim.
   Ease UI-like moves with `Motion.springAt(..., 'snappy')` (2% overshoot); beats from `META.bpm` (`core/rules/beat-grid.md`).
5. vt/ls recomposed, not cropped. Finals `piece render --fmt sq --blur 4` (heavy 3D: background + log; resumes).
6. `piece probe` → `piece sound` (sample cues are onset-aligned) → `piece qa --fmt sq` (and vt) →
   `python -m studio cues pieces/<name>` (event vs audible frame) → `piece gif` → `piece log "weak spots"`.
Honest limits: CPU raymarch ≈ 1 h per 1080 format at blur 4; no realistic faces/live action.
