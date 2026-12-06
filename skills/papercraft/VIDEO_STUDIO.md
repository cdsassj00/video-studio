# Papercraft inside video-studio (Work by AX)

Read this whenever the job is a Korean narrated Short, Reels, or YouTube video in the
papercraft look. The original skill (`SKILL.md` and `references/`) still owns the paper
craft. This file only hooks that craft into the shared studio engine.

## Defaults

- Format: 9:16 (1080×1920) under 60 s, unless the user asked for 16:9 (1920×1080, 3–10 min).
  Upstream `formats.md` / `capture.py --size reel` already know this frame. Keep a 90 px
  safe margin on every edge (platform captions).
- If the user has not chosen a video type yet, run `skills/start-here/SKILL.md` first
  (skip questions the request already answers), then come back.
- Work in an episode folder (`episodes/<name>/`), never inside this skill folder.
  Runtime downloads and render outputs go to a temp or episode `out/` folder, not the skill.
- Narration: one take through the shared engine / channel voice (Jason, eleven_v4, Korean).
  Do not invent a voice. Do not introduce 성진님 in the third person. Ending is a takeaway
  line, never a viewer question or a comment request.
- Music: real BGM with a fade-out, ducked under the voice, master −14 LUFS. **No SFX**
  unless the user explicitly asks. That includes upstream paper flaps, footsteps, and the
  felt-piano kit in `lib/paper-sound.js` / `lib/paper-music.js` — leave them off for
  Work by AX Shorts (`capture.py` without `--audio`, or strip paper audio in the mix).
- Image generation is optional and only when the user asks (`references/image-gen.md`).
  If a call fails, stay procedural. Do not paste third-party photos or logos onto cards.
- Uploads stay private until the user says otherwise. Every public post still includes
  `https://cdsa.kr`.
- Never Higgsfield or paid AI video generators.

## Build path

1. Write the paper spec in `SKILL.md` section 3, authored for the chosen frame
   (9:16 lens on the short side — `formats.md`).
2. Start from `assets/templates/popup-3d/` (harness as is, your own `scene.js`).
   Prove one test card under the final light and lens before building the world.
3. Show 3 direction stills (`scripts/capture.py <project> shot:time=… --size reel`)
   and get the look approved (or, in an unattended routine, check them yourself
   against the gallery quality bar — craft only, never copy its content).
4. Render the clip with upstream `scripts/capture.py` (`clip:timeline=… --size reel --verify-frames 4`).
   Do not pass `--audio` for AX Shorts unless the user asked for paper sound.
5. Mix studio narration + real BGM (fade-out, ducking, −14 LUFS) with the usual
   studio / vector-motion / illustration-3d-motion scripts, then QA and a `_m720` preview.
6. Prefer a local vendored three.js if the repo has r187. Studio currently vendors
   0.160 / 0.169 under `core/web/vendor/…/three_at_*`, which is older than this skill's
   r187. Do not silently downgrade the kit. If r187 is not vendored, the templates load
   `three@0.187.0` from jsDelivr (the only expected network call besides optional
   image generation). `capture.py` itself only serves `http://127.0.0.1`.
7. Do not auto-run `pip install` / `playwright install` / `npx`. If a dependency is
   missing, stop and say what is needed.

## Checks

- Phone-legible type (in-frame labels ≥ 36 px on the 1080-wide canvas).
- First frame is a hook, not a blank fold. Last ~2 s have a closing event or takeaway.
- Measure (`scripts/measure.py`) and one honest critic pass (`process.md`) before showing
  the user. Report what was verified from the rendered video itself.
