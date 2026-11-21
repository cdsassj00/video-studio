# Stick-scene films and widgets

Skill: `skills/stick-scene/SKILL.md`. Start at `skills/start-here/SKILL.md` if the video type is not chosen yet.

Two modes share the Kamran Ahmed stick-figure runtime (MIT, vendored; see the skill `LICENSE`):

- **Widget** — a `<stick-scene>` canvas for a landing page. Contact sheet (`scripts/frames.mjs`) and `scripts/motion.mjs` until motion is clean.
- **Film** — narrated 9:16 (1080×1920) or 16:9 (1920×1080) at 30 fps. Korean type is Pretendard (`runtime/stick-ko.js`). 90 px safe margin, stage scaled to fill the usable frame, in-frame labels ≥ 36 px, no empty half-screen beats, takeaway spoken and on screen. Pipeline: `skills/stick-scene/scripts/make.sh` (Bin TTS, ducked BGM, −14 LUFS, `_m720` preview). Details: `skills/stick-scene/references/video.md`.

Worked film (source only, known scale issues documented in its README): `skills/stick-scene/examples/agent-explainer`.
