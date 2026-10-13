---
name: narrated-video
description: >-
  Use when making a narrated Korean video: a vertical Short/Reels (9:16, under 60 s) or a landscape YouTube video
  (16:9, 3-10 min with chapters), in any look — story (generated images/clips), motion graphics, whiteboard,
  scrapbook, chart, stock footage or source capture (트윗·기사 캡처형), or a mix. Asks format, then style, unless a
  routine already fixed them. Runs on the video-studio core.
---
# Narrated video

> **처음이면 먼저 / New here?** If you came here directly and the user hasn't chosen a video type yet, run the
> 3 questions in `skills/start-here/SKILL.md` first (skip any the request already answers), then come back.
> 사용자가 영상 종류를 아직 고르지 않았다면 start-here의 질문부터 하세요.

Repo root = two folders up from this file (on the agent box: `/workspace/video-studio`). Run every command there:
`python -m studio <command>`. Full reference: `docs/recipes/narrated.md`. Shared rules: `core/rules/README.md`.

1. **Ask format, then style** (skip only if a routine or the request names them):
   `python -m studio formats` → shorts | landscape. `python -m studio styles --format <f>` → story | motion |
   whiteboard | scrapbook | capture | chart | footage. Canvas styles can be mixed: `episode.json` `"mix": [...]`.
2. `python -m studio new episodes/<slug> --format <f> --style <s> [--preset <p>]`.
3. **Storyboard gate** (`core/rules/harness.md`): beats with times / idea / hero move / cue, approved before scene code.
   Optional: one reference screenshot → `python -m studio tokens ref.png -o episodes/<slug>/design-tokens.json` (`core/rules/design-tokens.md`);
   music-led edits: `"beat"` grid in episode.json (`core/rules/beat-grid.md`). A reference video: `python -m studio
   reference ref.mp4` first (`core/rules/reference-analysis.md`). **Brief first (required for canvas styles)**:
   `python -m studio brief episodes/<slug>` → BRIEF.md scene table with frame ranges, technique (CATALOG / MS.K
   component), event and numbers per scene; `layout.json` for the longest-copy check (`core/rules/copy-fit.md`).
   **Three direction stills** (`preview --at t1,t2,t3`) before the full build → first scenes only → approval → the rest.
   Slides / PDFs / docs are content only: rebuild each point as a motion scene, never page → transition → page
   (`core/rules/no-slideshow.md`). Match the density of `examples/motion-ainews` / `examples/motion-morph`.
4. Topic (3-6 candidates) → `facts.md` with source URLs → script (shorts 230-280 chars; landscape `# chapter` lines)
   → `metadata.json`.
5. `python -m studio tts episodes/<slug>` (ElevenLabs, one take, pause trim for shorts); landscape: `chapters`.
6. Style branch (details: `styles/<style>/NOTES.md`). Write each scene's numeric brief first
   (`core/rules/numeric-prompt.md`), cue times from word timings, hits `"hitOffsetFrames": 1`.
7. `python -m studio preview episodes/<slug> --at 24` (runs the anti-slideshow scan; `python -m studio scenecheck
   episodes/<slug> --strict -v` must pass: one technique + one on-screen event per scene, max 1 text-only in a row) → `python -m studio critique episodes/<slug> --at <5-6 checkpoints>`:
   score 1-10, below 8 fix the top two defects and re-run, max two passes (`core/rules/critique-prompts.md` #6-#7).
   Springs for UI motion (`MS.E.spring`, `K.morphCard`), never bouncy on text. Corrections in four fields
   (`--correction "[info] f212 | observed | one change | what stays"`, max 5, info → timing → detail); check scene
   boundaries with `preview --range a-b` (global frames); cursor presses `pressCursor: true` (scale 1 → 0.92 → 1).
8. `python -m studio build episodes/<slug>` → fix every `[!!]` from QA (-14 LUFS, TP, frames, duration, faststart);
   `python -m studio cues episodes/<slug>` (each hit's audible frame vs its event; samples onset-aligned).
9. Show the MP4 only when the acceptance list in `core/rules/harness.md` holds. Upload only with the user's OK: `python -m studio upload` (private, channel-checked). Cross-posting
   is public: confirm accounts and caption first.

Never: unverified numbers, screenshots/logos in capture, keys in files (env vars only; channel ids only in config.json).

## Narrated 3D Short (piece3d, narrated)
Use when a topic / trend should look like a premium three.js product film, with narration. Reference: `examples/narrated-3d` (AI builds AI, 36 s).
1. Script + facts as usual -> Bin TTS (ElevenLabs) -> word timing (`words.json`) -> cue table (`scenes.js`: scene start = narration cue, with onset compensation).
2. ONE three.js HTML scene (`index.html`) with `window.renderAt(t)`: every value a pure function of t, no rAF when `?t=` is set, `window.__ready` after fonts. Scenes switch inside that one scene graph (camera move / morph / build), never page fades.
3. Subtitles are drawn in the frames by the page (from `subtitles.json`), inside the 9:16 safe area; check labels are not covered by other objects.
4. Mix narration + music + sfx (beat/cue-aligned) to -14 LUFS.
5. End on the takeaway (시사점) card, narrated and on screen.
6. Brief + 3 direction stills first; then `python -m studio scenecheck --strict` and `qa`; upload private.
