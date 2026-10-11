# Changelog

One entry per change set; one article = one commit (see docs/articles/README.md). Versions: new rule/style/job =
minor, fix = patch, layout change = major.

## 2.2.0 — 2026-10-11 — article: @beamnxw motion engineering
- `python -m studio reference <video>`: metadata, 2 fps overview sheet, motion curve / cuts / segments (`motion.json`),
  consecutive frames `--around`, REFERENCE.md skeleton (measured / visual estimate / creative proposal).
- `templates/brief/BRIEF.md` + `layout.json` (`python -m studio brief`): staged review (3 direction stills → stage 1 →
  rest) wired into motion-piece, narrated-video and product-shorts skills; harness rule #6.
- Copy fit: `python -m studio copyfit` wraps current + longest copy in the page's real fonts (`core/web/copyfit.js`);
  runs in `preview` when layout.json exists; text hold counts from the first legible frame.
- Corrections: `critique --correction "[info|timing|detail] <f212|f210-215|s3+f12> | observed | change | keep"`,
  ordered info → timing → detail, max 5; partial clips `preview --range a-b` / `piece preview --range a-b`.
- Sound: sample cues with `align` onset / peak / start (`core/onset.py`) for pieces and narrated hits; cue table
  `python -m studio cues`; narrated builds write `build/cues.json`.
- Scene-boundary rule (`core/rules/scene-boundaries.md`); cursor press `Motion.pressScale` / `K.pressScale`,
  `pressCursor` option on `formSubmit` / `questionButton`; motion-numbers rows (label +0.1 s, push 1.00 → 1.03, blur).
- Fix: single-frame preview sheet (`preview --at 1`); `piece preview --list` sheet shows exactly the listed frames.
- Example `examples/pieces/export-demo`. All opt-in: existing episodes and pieces render byte-identical.

## 2.1.0 — 2026-10-11 — article: Opus motion stack
- Closed-form springs (`core/web/timing.js`): presets snappy / gentle / bouncy for narrated canvas styles (`MS.E.spring*`,
  `MS.springAt`, PLAN `ease`) and pieces (`Motion.springAt`, `Motion.springEase`).
- Optional beat grid: episode.json `"beat"`, `'b12'` time specs, PLAN `snap`, sound.json `"b:12"`; pieces `Motion.snapBeat`.
- Design tokens: `python -m studio tokens <screenshot>` → design-tokens.json (named so the `token*.json` secret ignore rule never hides it) → episode.json `"tokens"` (`MS.T`).
- Checkpoint critique: `python -m studio critique <episode|piece>` — score 1-10, fix top two below 8, max two passes, logged.
- `K.morphCard` (motion component 16): one card morphs chip → search → modal → chart → button; new `click` hit.
- Rules: harness.md (storyboard gate, circuit breaker, fencing, acceptance), beat-grid.md, design-tokens.md, critique #7.
- `piece.mjs --list`, example `examples/motion-morph`. All opt-in: existing episodes and pieces render byte-identical.

## 2.0.0 — 2026-10-11 — video-studio: one layered repo
- Merged `shorts-studio` 1.2.0 (narrated videos) and `motion-lab` (motion pieces) into one repo with three layers:
  core (`core/`, `core/rules/`), styles (`styles/`, `templates/`), skills (`skills/`).
- `common/` → `core/`. One renderer entry `core/web/render.mjs` (episode contract) + `core/web/piece.mjs` (piece
  contract) sharing `core/web/browser.mjs` (Chromium profiles, offline CDN cache `core/web/vendor/`).
- motion-lab tools → `core/piece/` behind `python -m studio piece new|sync|probe|preview|render|lab|sound|qa|gif|log`.
  Piece formats sq|vt|ls (aliases square|shorts|landscape) in `core/formats.py`.
- Shared rules promoted from motion-lab: numeric prompt, motion numbers, critique loop (+ episode variant), 1-frame
  SFX sync, banned moves, render contract, fixes.
- Narrated canvas episodes: `sound.json` `"hitOffsetFrames"` (new templates 1; old episodes default 0 = unchanged);
  `episode.json` `"mix": [...]` loads other canvas styles' component libraries into one video.
- Skills by job: narrated-video, daily-news-shorts, product-shorts, motion-piece, ingest-article.
- Article ingest workflow: docs/articles (README, TEMPLATE, first record: Florence motion lab).
- Same `python -m studio ...` commands as shorts-studio; old example episodes render byte-identical stills.

## 1.2.0 — shorts-studio (before the merge)
- Seven narrated styles (story, motion, whiteboard, scrapbook, chart, footage, capture), formats shorts/landscape,
  ainews preset, ElevenLabs narration with pause trimming, ElevenLabs BGM with ducking, QA, private upload, crosspost hook.
