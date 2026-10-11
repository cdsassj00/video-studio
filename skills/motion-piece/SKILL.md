---
name: motion-piece
description: >-
  Use for a short seamless code-rendered motion piece without narration — logo sting, 3D product loop, explainer
  loop, brand showreel beat — made the directed-prompt way: numeric prompt first, every frame a pure function of t,
  frame-numbered critique rounds, hits 1 frame after the visual event, QA'd MP4 (1:1, 9:16, 16:9) + GIF with a log.
---
# Motion piece

Repo root = two folders up (agent box: `/workspace/video-studio`). Full reference: `docs/recipes/piece.md`.
Rules: `core/rules/` (prompt-template, render-contract, critique-prompts, motion-numbers, sfx-sync, banned-moves,
beat-grid, design-tokens, harness).

1. `python -m studio piece new pieces/<name>`; fill EVERY number in prompt.md (look: piece2d starter, or piece3d —
   `styles/piece3d/NOTES.md`). Start LOG.md.
2. Build index.html to the render contract; `python -m studio piece probe pieces/<name>` until the audit passes.
3. `python -m studio piece preview pieces/<name> --fmt sq --scale 0.5 --tag r1` (raymarch: --scale 0.25).
4. Critique: quick checkpoint pass `python -m studio critique pieces/<name> --fmt sq --at <5 times>` (below 8 → fix the
   top two, max two passes); for finals ten notes with frame numbers, apply the top 5, 2-4 rounds, logged verbatim.
   Ease UI-like moves with `Motion.springAt(..., 'snappy')` (2% overshoot); beats from `META.bpm` (`core/rules/beat-grid.md`).
5. vt/ls recomposed, not cropped. Finals `piece render --fmt sq --blur 4` (heavy 3D: background + log; resumes).
6. `piece probe` → `piece sound` → `piece qa --fmt sq` (and vt) → `piece gif` → `piece log "weak spots"`.
Honest limits: CPU raymarch ≈ 1 h per 1080 format at blur 4; no realistic faces/live action.
