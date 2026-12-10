# Changelog

One entry per change set; one article = one commit (see docs/articles/README.md). Versions: new rule/style/job =
minor, fix = patch, layout change = major.



## 2.16.0 — 2026-12-10 — seamless-transition-motion skill (끊김 없는 전환 모션그래픽)
- New `skills/seamless-transition-motion/`: one continuous code camera over painted 2K stills (Canvas 2D, no AI video). Transition catalog (push-in through screen/window, tilt-up, cloud parallax cover, panel wipe + motion-blur sub-frames, foam/white cover, white circle → lamp shape match, loop), QA lessons (clouds too early, square cut-out backgrounds, cover not fully covering, hard wave edges, play bar captured, upscaled blur), a runnable 16:9 starter (procedural placeholder art, 22 s loop) and scripts (`prep_layers.py`, `contact_sheet.py`, `seam_scan.py`). Worked example: butter-motion paper-plane (36 s) main.js kept under `references/`.
- start-here: Q3 option 11 "끊김 없는 전환 모션그래픽" + routing rows. README skill list (13 skills). Manifests bumped to 2.16.0.
- Sister skill: `illustration-3d-motion` (same "pictures + code camera" idea, 3D light/particles + narration).

## 2.15.0 — 2026-12-07 — papercraft skill (팝업 페이퍼크래프트)
- New `skills/papercraft/`: vendored from [xikhar/papercraft](https://github.com/xikhar/papercraft) 0.7.0 (`30e9aaff`, MIT, Copyright (c) 2026 Shikhar). Pop-up cardstock worlds in three.js / Canvas, tilt-shift macro lens, measure/capture scripts, look references. Upstream `LICENSE` kept; see `ATTRIBUTION.md`.
- Work by AX hook in `VIDEO_STUDIO.md` + a short gate on `SKILL.md`: Korean narrated 9:16 Shorts through the shared engine, real BGM with a fade-out, no paper SFX unless asked, episode-folder outputs, no auto-install of pip/Playwright, image generation only when asked.
- start-here: Q3 option 10 "팝업 종이 디오라마" + routing rows. README skill list (12 skills). Manifests bumped to 2.15.0.

## 2.14.0 — 2026-11-28 — illustration-3d-motion skill (일러스트+3D 아트 모션)
- New `skills/illustration-3d-motion/`: painted AI illustration layers + HTML/SVG + Three.js in one continuous camera take, every frame a pure function of t, rendered frame by frame in headless Chromium, then ffmpeg. Method from the 2026-11-27 transformer explainer Short (48.5 s, 9:16), written generic (brand colours, fonts, voice and end card live in `channel.json`).
- `templates/starter/`: a 16 s working piece stripped from that Short: paper + ink drop + brush title, ink-mask reveal into a painted Three.js background (UV parallax), point cloud, orbs with halos, attention-style tube beams, labels drawn after bloom, slow-motion shatter via an integrated speed ramp, SVG stroke calligraphy, subtitles from word timings, `META.cues`. Runs with procedural placeholders when no art exists yet.
- `scripts/`: `gen_image.py` (OpenRouter 2K native, refuses < 1080 px), `prep_assets.py` (rembg / white→alpha cut-outs, no upscaling, font subsets, everything inlined as data URIs), `tts.py` (one-take ElevenLabs with timestamps, `--cut` dead pauses), `music_gen.py`, `sfx_gen.py`, `render.mjs` (motion-lab renderer), `check.mjs` (seconds-fast error check), `mix.py` (ducked BGM, 3 s fade-out, SFX 1 frame after the visual, -14 LUFS / -2 dBTP, H.264 Main + `_m720`), `qa_check.py`, `frame_check.py --white` (burst frames < 15 % near-white), `sheet.sh`, `make.sh`.
- `references/pitfalls.md`: 15 rules from that render (glow must not cover labels, the burst's first frames must not be mostly white, upscaled art looks soft, faded labels must not drift, edge-on groups, portrait framing, NaN bloom blocks, dotted beams, ...). `references/story-and-shots.md`: shot-list template + the worked example.
- start-here: Q3 option 9 "일러스트+3D 아트 모션" + routing rows. README skill list (11 skills), `docs/recipes/illustration-3d-motion.md`. Manifests bumped to 2.14.0.

## 2.13.1 — 2026-11-21 — Claude description: no XML tags
- `skills/stick-scene/SKILL.md` frontmatter description no longer contains `<stick-scene>` (Claude plugin validation: "description cannot contain XML tags"). Other skill descriptions were checked; only comparison operators (`>=`, `->`) remain, which are not tags.
- Manifests bumped to 2.13.1.

## 2.13.0 — 2026-11-21 — stick-scene skill
- New `skills/stick-scene/`: Kamran Ahmed's MIT stick-figure runtime vendored from nilbuild/stick-scene (`runtime/stick.js`, widget templates, `scripts/frames.mjs` + `motion.mjs`, `references/craft.md`, three diffity examples, LICENSE kept). Site/showcase GIFs not vendored.
- Video-studio extensions: `runtime/stick-ko.js` (Pretendard 700 — Balsamiq is Latin-only), 9:16 1080×1920 / 16:9 1920×1080 headless Chromium capture at 30 fps (`scripts/render.mjs`, `scripts/make.sh`), 90 px safe margin, Bin narration, BGM ducking, −14 LUFS, `_m720` preview (TTS/mix/encode reused from `skills/vector-motion/scripts`).
- Lessons from the 2026-11-21 agent-explainer sample, checked in as `examples/agent-explainer` (source only): scale the stage to fill the frame (that take's K=2.6 sat in the middle third; in-box type ~23 px on a phone — too small), minimum in-frame label 36 px, no empty half-screen beats, keep both closing takeaway lines on screen. Details in `references/video.md` and `docs/recipes/stick-scene.md`.
- start-here routing + README skill list. Manifests bumped to 2.13.0 (plugin.json, .claude-plugin, .cursor-plugin, .codex-plugin, .claude-plugin/marketplace.json).

## 2.12.0 — 2026-10-30 — vector-motion: champion techniques
- New `skills/vector-motion/web/fx.js` helper library extracted from champion-message v3 / champion-message-wide v2: flip cuts + emphasis bounce, 3D perspective camera (`pj, line3, box3` opaque boxes, `bill, floor3, orbitRing3, net3`, `camAt` orbit/push-in/pull-back keys, `FX.whip`, `FX.push`), screen-fixed `capFixed`, curl-noise point-cloud morphs (`sampleText, sampleStrokes, silhouettePts, cloud, burst`), `glyphDrop`, `strike`, `moireClock`, `inkBranches`, `flowerOfLife`, narration-loudness `wave` + `scripts/envelope.py` (env.js), clean modern `silhouette()` (never stick figures / Da Vinci).
- New `templates/champion.html` (wide by default; previews on a 3 s grid without tl.json). SKILL.md: style option 4 (챔피언), aspect question, technique catalog, 3D-orbit-serves-the-story rule, voice >= +16 dB.
- `vm.js` canvas size via `data-w/data-h`; `render.mjs --wide` (1920x1080) and a fix for missing optional files (404 instead of crash); `encode.py --mobile` writes `<out>_m720.mp4` (720p, crf 28, yuv420p, faststart); `make.sh` runs envelope + mobile export, `WIDE=1` for wide.
## 2.11.0 — 2026-10-30 — vector-motion skill
- New `skills/vector-motion/`: narrated vertical vector motion Shorts as a style library (blueprint / line-art assembly, isometric flow, kinetic type + morph) on one primitive lib `web/vm.js` (grid, dimension lines, callouts, bubbles, counters, packets on paths, morphs, iso boxes, overshoot easing, captions, Work by AX end card with one CTA).
- Brief-first: the skill always asks which style/approach before building. Narration first (ElevenLabs Bin, ssjvoice refused) -> `tl.json`, cuts on line/word timings, music ducked (voice >= +14 dB), faster-whisper STT sync check, full-res line-sharpness QA (`scripts/make.sh`).
- Blueprint template v2 fixes the core-callout/connector overlap. Same skill as video-marketplace `vector-motion` 1.0.0.
- start-here: new routing row.
## 2.10.1 — 2026-10-29 — Claude upload clean-up
- Vendored CDN paths no longer contain '@' (Claude upload rule): `core/web/vendor/cdn.jsdelivr.net/npm/three@x` -> `three_at_x`, `@fontsource/inter@x` -> `_at_fontsource/inter_at_x`. `core/web/browser.mjs` maps CDN URLs to the local path with '@' -> '_at_'; HTML/import URLs are unchanged.
- `episodes/ai_news_style_log.txt` untracked (file kept locally); .gitignore also covers `__pycache__/`, `node_modules/`, `out/`.
## 2.10.0 — 2026-10-29 — cinematic-promo skill
- New `skills/cinematic-promo/` (CDSA v7 trailer recipe: 5-act arc, ~1 s cuts on narration word timestamps, flat Pretendard type, orchestral score, silent name roll, search-bar ending; story prompt template, scripts for TTS+timestamps, timeline, cut plan, search ending, mix, STT check, storyboard). Same skill as video-marketplace `promo-ads` 1.2.0.
- Vendored Lemo-Opuscar toolkit (MIT) at `templates/vendor/lemo-opuscar` for the film renderer.
- start-here: new routing rows for cinematic promos.
- Rule: every new video source/style goes into BOTH this repo and video-marketplace.
## 2.9.0 — 2026-10-18 — anime-seek (anime.js v4 seek adapter) + CC0 assets (Kitbitz, 3dicons)
- New `templates/anime-seek/` (generic, no channel look): anime.js 4.5.0 vendored (`templates/vendor/animejs`, MIT notice kept), `anime-seek.js` adapter
  (paused master timeline, `seek(ms)` per frame; `visible/stroke/draw` helpers), `stage.html` + `render.cjs` (stills / full video / `events.json`), `test-seek.cjs` (out-of-order seek = identical pixels).
- New `assets/vendor/`: 70 Kitbitz SVGs + 58 3dicons V1 renders, all CC0, licence pages captured (txt + png), `SOURCES.md` (file, URL, licence, date). Premium/clay variants skipped.
- Samples (private, not uploaded): `episodes/anime-wb` (whiteboard line-draw, Kitbitz) and `episodes/anime-cards` (floating 3dicons cards) — "AI 에이전트가 뭔가요", Bin voice, ElevenLabs music, SFX mix, -14 LUFS.
- Docs: motion-piece SKILL, start-here rows, README. Versions bumped to 2.9.0.

## 2.8.1 — 2026-10-17 — Claude Code plugin
- Added `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (marketplace `work-by-ax`, plugin source `./`).
  Install: `/plugin marketplace add cdsassj00/video-studio` then `/plugin install video-studio@work-by-ax`.
- README: Claude Code install + manual copy (`~/.claude/skills`, Codex `%USERPROFILE%\.agents\skills`); start-here notes `${CLAUDE_PLUGIN_ROOT}`.
- All manifests (plugin.json, .codex-plugin, .cursor-plugin) bumped to 2.8.1.

## 2.8.0 — 2026-10-16 — onetake: one-take camera, narration-synced reactions, finish pass, SFX
- New `templates/fx-presets/onetake/` (generic; palette/font/logo in `CFG.theme`, no channel look): subject generators (`car, arch, rocket, ring, text, grid, sphere, cloud`),
  shard-morph scene graph + Catmull-Rom camera path, word-timestamp reactions (pulse/split/roll/count/highlight) with word-level subtitles,
  finish pass (grain, bloom, reflections, contact shadow, vignette, motion blur; default on), `events.json` + `sfx/sfx_mix.py` (whoosh/hit/tick, ducking, -14 LUFS).
- Sample: `episodes/onetake-roadster` (new Tesla Roadster reveal; sources in facts.md). Docs: motion-piece SKILL, fx-presets README, start-here row.
- Versions bumped to 2.8.0 (includes 2.7.2 manifests).

## 2.7.2 — 2026-10-16 — Codex / ChatGPT plugin manifests
- Added root `plugin.json` (portable Agent Plugins manifest), `.codex-plugin/plugin.json` (skills path + interface) and
  `.agents/plugins/marketplace.json`. v2.7.1 only had `.cursor-plugin`, so Codex/ChatGPT install showed a plugin error.
- Install: `codex plugin marketplace add cdsassj00/video-studio` (from GitHub). Do not copy the whole local folder:
  episodes/clips/pieces are gitignored and ~12GB.
- `.cursor-plugin/plugin.json` version bumped to 2.7.2.

## 2.7.1 — 2026-10-16 — daily news Shorts rotate styles
- daily-news-shorts: mandatory "스타일 선택" step (history log, never reuse last 2 styles, least-used of last 5, topic -> style map,
  vary palette/composition/opening, STYLE.txt, fx-preset still check); step 5 no longer hard-codes `ainews`/`capture`; report adds
  "오늘 스타일: X (이유)".
- New `episodes/ai_news_style_log.txt` (date|style|topic) with 10-10..10-16 backfilled as "(추정)".

## 2.7.0 — 2026-10-15 — premium 9:16 fx presets
- New `templates/fx-presets/`: generic three.js/GLSL engine + `render.cjs` (stills / range / full 30 fps, silent `beats`
  preview or subtitles.json) + `presets.js` helpers (kf, takeaway, question, cta, endcard, prompt card).
- Presets: SDF chrome melt → core, glass shard swarm text → vortex → text, glass cell division (refraction + RGB
  fringe), thumbnail card cascade → wall, spreadsheet cells → scatter + regression; motion blur + DOF post.
- Examples + reference stills/contact sheet; motion-piece SKILL section, start-here row, README line.

## 2.6.0 — 2026-10-13 — newcomer auto-routing + plain-language start-here
- start-here: plain numbered 3-question menu (what / vertical-landscape / look; clip and loop sub-options) with no
  internal names, plus an agent-only answer -> skill/style/example mapping table; broader KO+EN trigger words.
- Every other skill opens with a gate: came here directly without a chosen type -> run start-here questions first.
- plugin.json description + README top: any video request starts at start-here. New AGENTS.md / CLAUDE.md for non-Cursor agents.

## 2.5.1 — 2026-10-13 — clip renderer: 9:16 fill, narration, ducked music
- core/clip/render.py: optional full 9:16 fill (`layout.stage_y: 0`), voice-over `narration[]`, `audio.src_db`,
  BGM `music` with sidechain ducking; clips without these keys render as before.
- clip-shorts SKILL: documents the options + upload note (OAuth client secret; box fallback
  /workspace/shorts/tools/upload_private.py).
- New `examples/clip-ls3` (DVIDS LS3 robot mule, public domain; B-roll + narration; known flaw: robot edge cropped in last shot).

## 2.5.0 — 2026-10-13 — narrated 3D Short route
- start-here row: topic/trend with premium 3D + narration -> `narrated-video` + piece3d (narrated).
- narrated-video SKILL: Narrated 3D Short recipe (one three.js scene, renderAt(t), cue-timed scenes, in-frame subtitles, -14 LUFS mix, takeaway card, scenecheck/qa); piece3d NOTES link.
- New `examples/narrated-3d` (AI builds AI episode; known flaw: '2월' label partly hidden by gold tag).

## 2.4.0 — 2026-10-12 — start-here router + no-slideshow rule
- Why: in another agent the plugin did not know which skill to pick, and slide material became slide-to-slide
  transitions.
- New entry skill `skills/start-here` (Korean + English trigger words for any video / Shorts / motion / clip
  request): input × goal → skill + style (+preset) table; slides / PDFs / docs are content only, rebuilt as MS.K
  component scenes, whiteboard or capture; open `examples/motion-ainews` + `examples/motion-morph` (news:
  `capture-ainews`) first and match their density; brief first + 3 direction stills before the full build.
  Agent-agnostic (shell + files; Cursor tool names optional). Every other skill and the README point to it.
- Rule `core/rules/no-slideshow.md` (+ banned-moves line): one named technique + one on-screen event per scene; a
  full-frame fade / push / wipe between static pages is never a scene's only motion; max 1 text-only scene in a row.
- Check `python -m studio scenecheck <ep|scenes.js> [--strict] [-v]` (`core/scenecheck.py`, static scan of
  scenes.js); runs in `preview` / `qa` for motion, whiteboard, scrapbook and capture (warn; `--strict` fails, preview
  stops before rendering). Optional `tech: '...'` tag for hand-written scenes. Fixture `tests/slideshow_scenes.js`.
- BRIEF.md scene table gains a Technique column; narrated-video / motion-piece require the brief + 3 stills; the
  motion template's last scenes get an event each (number bar, ping) so it passes the check.
- Old examples pass unchanged (no tags needed); preview sheets byte-identical.

## 2.3.0 — 2026-10-12 — job skill: clip-shorts
- New skill `skills/clip-shorts` (licensed real footage → Korean 9:16 Short) from the 2026-10-11 clip tests
  (Reagan 1988, Ken Clark at the Senate HELP AI hearing; both uploaded private).
- `python -m studio clip new|license|isvp|transcribe|find|cut|voice|build|qa|meta|upload` (`core/clip/`), driven by
  one `clip.json` (source, segments + 4:5 crops, subtitles in source seconds, title, context, attribution, reactions,
  closing, metadata); template `templates/clip/clip.json`.
- License gate (`license.json` + auto `licenses.md`; build refuses unless ALLOWED): US government feeds (Senate ISVP,
  house.gov, presidential libraries, NASA, NARA), Commons PD / CC0 / CC BY, YouTube CC BY only from the owner channel
  (Data API); C-SPAN, re-uploads, CC tag alone, unverified pool footage refused. Senate ISVP stream resolver/downloader.
- Local transcription (faster-whisper small.en scan / medium.en window, large-v3-turbo banned with word timestamps,
  one job at a time, Scribe fallback); transcript search; quote check of every English line.
- Lint: hook window 25–45 s, first line ≤ 2 s, each cut ≥ 5 % tighter crop + reason, closing required, description
  needs source, license, cut note, interpretation label and "…? 댓글로 알려주세요".
- Render (one ffmpeg graph, the proven v2 layout): stage 1080x1350 at y 330, lanczos + CAS 0.45, push 1.00 → 1.03,
  closing freeze + dim card + Bin voice, comp/limit + two-pass -14 LUFS, TP ≤ -1.5; QA via core/qa + metadata (private).
- Examples `examples/clip-hearing`, `examples/clip-classic` (config only) rebuild the uploaded files byte-identical.
- Docs: `docs/recipes/clip.md` (numbers, transcription notes, Senate HELP / HSGAC / Commerce hearing sources),
  `docs/notes/tts-fallback.md` (Supertonic-3 optional fallback). doctor reports faster-whisper (optional).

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
