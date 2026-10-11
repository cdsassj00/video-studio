# Opus motion stack (X thread: "the repos that make Claude animate")

- Source: promotional X thread sent by the user in chat (URL/author not recorded here; star counts and money claims
  in it ignored)  ·  Ingested: 2026-10-11  ·  video-studio 2.1.0
- One-line takeaway: keep our own engine; take the ideas, not the repos — spring physics, one beat clock for picture
  and sound, values copied from one reference screenshot, a scored critique loop with a stop rule, and harness rules.

## Techniques (as numbers)
| # | Technique (claim with numbers) | Decision | Layer / file | Notes |
|---|---|---|---|---|
| 1 | Spring easing instead of fixed curves (damping ratio + frequency; small overshoot reads as "physical") | adopt | core/web/timing.js; styles/motion/engine/motion.js (`MS.E.spring*`, `MS.springAt`); core/piece/motion.js (`Motion.springAt/springEase`) | closed form, pure in t (no state, no stepping). Presets snappy zeta 0.78 / 3.2 Hz (1.99% overshoot, settled ±0.5% at 0.47 s), gentle 0.78 / 1.6 Hz (1.99%, 0.94 s), bouncy 0.45 / 2.4 Hz (20.5%, 1.04 s) |
| 2 | Cut and animate on the music's beat grid; SFX on the same clock | adopt (opt-in) | core/web/timing.js; episode.json `"beat"`; `'b12'` specs; PLAN `snap`; sound.json `"b:12"` | 120 BPM = 30 frames/beat at 60 fps; beat n computed, never accumulated. Words still win for impact events |
| 3 | Design tokens from a reference screenshot instead of adjectives ("brief contagion") | adopt | core/tokens.py (`python -m studio tokens`), core/rules/design-tokens.md; `MS.T` | palette + roles guessed; radius / padding / type scale measured by hand (a palette tool can't measure them honestly) |
| 4 | Self-critique on rendered checkpoints with a score; fix and re-render | adopt | core/critique.py (`python -m studio critique`), core/rules/critique-prompts.md #7 | 1-10, ACCEPT at 8+, below 8 fix the top two defects, max two passes, repeated defect = STOP; LOG.md + state.json |
| 5 | UI that morphs (one container changes shape) instead of page cuts | adopt | styles/motion/engine/kit.js `K.morphCard` (component 16), CATALOG.md | chip / search / modal / chart / button; geometry on the spring, contents crossfade 0.15 s out / 0.08-0.30 s in, never squished |
| 6 | Agent harness: plan approval, stop after repeated failure, keep drafts away from published, explicit "done" checks | adopt | core/rules/harness.md; skills narrated-video / motion-piece / daily-news-shorts | storyboard gate, circuit breaker, sources → drafts → published fencing, structured state, acceptance list |
| 7 | Every frame a pure function of t (seek / renderAt) | have | core/rules/render-contract.md | since 2.0.0 |
| 8 | Synthesized SFX timed in code | have | styles/motion/sound.py, core/piece/sound.py | new `click` hit for UI taps |
| 9 | Hit 1 frame after the visual event | have | core/rules/sfx-sync.md | `hitOffsetFrames: 1` |
| 10 | Word-level timing for captions | have | ElevenLabs alignment (core/tts) | why whisperX is not needed |

## What changed
- core/web/timing.js (new): `Timing.spring / springAt / springEase / SPRINGS / overshoot / settle / beatTime / beatFrame / beatOf / snapBeat`.
- styles/motion/engine/motion.js: spring easings in `MS.E`, `MS.spring*`, `MS.BEAT`, `MS.beat(n)`, `MS.snapStart`, `MS.T` (tokens);
  transition easing per scene (`ease`, default unchanged inOutCubic).
- styles/motion/engine/kit.js: `'b12'` time specs, PLAN `ease` / `trd` / `snap`, `K.morphCard` + `K.MORPH_GEO` / `K.MORPH_DRAW`.
- styles/motion/build.py, core/web.py: stage timing.js; pass `beat` and `tokens` to the page only when set.
- styles/motion/sound.py: `"b:12±x"` times, `click` hit.
- core/piece: motion.js springs/beat helpers; cli.py `sync` fills `/*<timing.js>*/` markers too; template uses `springAt`.
  core/web/piece.mjs `--list f1,f2` (checkpoint frames).
- core/tokens.py, core/critique.py, studio.py (`tokens`, `critique` commands).
- core/rules: design-tokens.md, beat-grid.md, harness.md (new); critique-prompts.md #7, motion-numbers.md, README.md.
- Docs: styles/motion/CATALOG.md, NOTES.md, docs/recipes/narrated.md, piece.md; skills narrated-video, motion-piece, daily-news-shorts.
- examples/motion-morph: the 14 s demo episode (morphCard + spring transition + beat snap + click SFX);
  `design-tokens.wikipedia.json` = tokens extracted from a wikipedia.org screenshot (add `"tokens": "design-tokens.wikipedia.json"` to try).

## Before / after
- Input: examples/motion-morph (shorts, 14.24 s, ElevenLabs narration). Before = same episode with `SPRING = false`
  (v2.0.0 easing: inOutCubic 0.45 s morphs, outCubic pop-in, cubic scene transition, no beat snap).
- `2026-10-11-opus-motion-stack/transition_before_after.jpg` — frames 4.62-5.25 s (search → modal) and 10.02-10.30 s (scene push).
  Spring snappy reaches 50% at 0.075 s and 90% at 0.145 s, peaks 1.0199 at 0.25 s; the old cubic reaches 50% at
  0.225 s, 90% at 0.319 s, 100% at 0.45 s. At 4.74 s the spring card is already modal-sized; the cubic one is still a bar.
- `2026-10-11-opus-motion-stack/sheet_before_after.jpg` — 24-frame contact sheets of both.
- `2026-10-11-opus-motion-stack/morph_after_540.mp4` — the after clip at 540x960 (full 1080x1920 build QA: -14.0 LUFS,
  true peak -1.5 dBFS, H.264 Main yuv420p 30 fps, 427 frames, faststart — all OK).
- `2026-10-11-opus-motion-stack/tokens_wikipedia_applied.jpg` — same episode with the wikipedia tokens (surface #e3ecd5,
  text #333342, accent #3866b5, radius 8 set by hand).
- `2026-10-11-opus-motion-stack/critique_pass1.jpg` — critique checkpoints of the after cut: 8/10 → ACCEPT (log in the episode's critique/LOG.md).
- Backward compatibility: examples/motion-ainews preview (3, 12.5, 30 s) md5 b440f296127b003b374573a044b52864 and
  examples/capture-ainews (3, 20, 38 s) 321bf9f5dfff7b29a779e17ca2af2ce7 — identical to 2.0.0. Example pieces
  (hop-principles, keyboard, liquid-chrome) re-synced with the new motion.js: 31 stills byte-identical to 2.0.0.
- Verdict: UI moves land in about a third of the time with a barely visible settle; the scene cut sits on beat 20 (10.0 s) and its whoosh follows it automatically.

## Rejected / not yet
- Remotion: React video framework; our seek(t) canvas engine + ffmpeg already renders deterministically, and Remotion
  needs a company licence for teams. Would mean rewriting every style.
- whisperX: word timestamps from audio; ElevenLabs returns character/word alignment with the narration already.
- pixi.js: GPU 2D renderer; our scenes are light enough for Canvas2D at 1080x1920 (~15 fps per worker headless).
- manim: math-animation engine (Python, LaTeX); a different pipeline for a niche we don't make. Revisit for a math series.
- anime.js / GSAP / theatre.js: timeline/tween libraries built around real-time playback; our frames are pure functions
  of t, and springs + PLAN times now cover what we'd use them for. theatre.js's keyframe editor is the only real gap.
- lottie-web: plays After Effects exports; we have no AE pipeline, and pieces must stay code-only.
- videodb: hosted video database / search / editing API; not needed for rendering, sends media to a third party.
- Route C (future style idea): AI-generated video background (story/footage style clips) with a code-drawn UI overlay
  (morphCard, captions) on top — needs per-clip timing from the generator and a mask-safe zone; not built.
- Route B (Remotion-style React compositions) not taken for the reasons above.
- Spring easing for the remaining 15 components' internal moves: they keep their tuned curves; switch per component
  only with a before/after.
