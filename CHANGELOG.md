# Changelog

One entry per change set; one article = one commit (see docs/articles/README.md). Versions: new rule/style/job =
minor, fix = patch, layout change = major.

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
