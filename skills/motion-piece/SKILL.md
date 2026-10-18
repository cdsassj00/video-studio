---
name: motion-piece
description: >-
  Use for a short seamless code-rendered motion piece without narration — logo sting, 3D product loop, explainer
  loop, brand showreel beat — made the directed-prompt way: numeric prompt first, every frame a pure function of t,
  frame-numbered critique rounds, hits 1 frame after the visual event, QA'd MP4 (1:1, 9:16, 16:9) + GIF with a log.
---
# Motion piece

> **처음이면 먼저 / New here?** If you came here directly and the user hasn't chosen a video type yet, run the
> 3 questions in `skills/start-here/SKILL.md` first (skip any the request already answers), then come back.
> 사용자가 영상 종류를 아직 고르지 않았다면 start-here의 질문부터 하세요.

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

## Premium 9:16 fx presets (narrated Shorts, ad hooks)
For "이거 어떻게 만들었지" motion behind narration use `templates/fx-presets/` (README + `stills/contact.png`):
`melt` SDF chrome slabs → glowing core · `swarm` glass shards text → vortex → new text · `mito` refracting glass
cell division with chromatic fringe + labels · `cascade` thumbnail cards tunnel → wall (`--list` image URLs/paths) ·
`swarm line:true` spreadsheet cells shatter → scatter + regression. Built-in motion blur + DOF + cut flash/shake.
Copy the folder into the episode, write a `cfg.js` (scenes from subtitle starts), `node render.cjs cfg.js --subs …`.
Stills first (`--still`), user OK, then full render.

### anime.js + CC0 assets (v2.9.0, generic — `templates/anime-seek/README.md`)
Hand-drawn line-draw (Kitbitz SVG, `AS.draw`) and floating 3D icon cards (3dicons) on a seekable anime.js timeline: `render.cjs <cfg.js> --words words.json`. Assets and licences: `assets/vendor/SOURCES.md` (CC0 only; re-verify before adding). Obey the 4 rules in the README (one tween per property, `AS.stroke` for dashes, pure-of-t motion, run `test-seek.cjs`).

### One-take upgrades (v2.8.0, generic — `templates/fx-presets/onetake/README.md`)
1. **One-take camera**: `subjects` morph into each other under one smooth camera path (`camera` keyframes, no cuts).
2. **Narration-synced reactions**: `reactions` match words in `words.json` → pulse / split / roll / count-up / highlight on the spoken keyword.
3. **Finish pass** (default on): grain, bloom, glass+floor reflections, contact shadow, vignette, motion blur — `finish:{…}` switches.
4. **Sound design**: render emits `events.json`; `sfx/sfx_mix.py` adds whoosh/hit/tick, ducks music, −14 LUFS.
Theme (palette/font/logo) is `CFG.theme` — never hard-code a channel look into the shared skill. Sample: `episodes/onetake-roadster`.
