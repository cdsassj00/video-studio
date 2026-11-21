---
name: stick-scene
description: >-
  Hand-drawn stick-figure scenes: a landing-page <stick-scene> canvas widget, or a narrated
  9:16 / 16:9 explainer film. Korean labels use Pretendard (Balsamiq is Latin-only). Use for
  졸라맨, 막대 인간, stick figure, doodle explainer, worker/crew scene, or a product feature shown
  as a little animated machine. Widget: idles, then one 5–8 s action on click or view. Film:
  Bin narration, 30 fps headless Chromium, 90 px safe margin, ducked BGM, −14 LUFS.
---
# Stick scene

> **처음이면 먼저 / New here?** If the user hasn't chosen a video type yet, run the
> 3 questions in `skills/start-here/SKILL.md` first (skip any the request already answers), then come back.

A stick figure in Kamran Ahmed's ink-and-butter style does one job that shows what a product
or idea does. Two deliverables share the same rig:

| Mode | Output | When |
|---|---|---|
| Widget (upstream) | a dependency-free `<stick-scene>` canvas for a landing page | "페이지에 졸라맨 위젯", a feature doodle, hover/click/scroll play |
| Film (video-studio) | narrated 9:16 (1080×1920) or 16:9 (1920×1080) MP4 + `_m720` preview | "졸라맨으로 설명하는 쇼츠/영상" |

Upstream (~90 scenes on kamranahmed.info/story) is the drawing style. Do not invent a new one.
Runtime, craft, contact-sheet and motion checks are vendored from
[nilbuild/stick-scene](https://github.com/nilbuild/stick-scene) (MIT, Copyright (c) 2026 Kamran Ahmed).
See `LICENSE` and `ATTRIBUTION.md`. Site/showcase GIFs are not vendored.

Repo root = two folders up (agent box: `/workspace/video-studio`). Work in an episode folder
(`episodes/<name>/`), never inside this skill. Film rules: `references/video.md`. Widget craft:
`references/craft.md` — read it before writing a scene.

## Files

- `runtime/stick.js`: upstream runtime. Copy unchanged into a site's static folder for widgets.
- `runtime/stick-ko.js`: same runtime, `FONT` is Pretendard 700. **Use this for any Korean film or widget.**
- `templates/scene.js` + `templates/preview.html`: starting point and contact-sheet page for widgets.
- `templates/video.html` + `templates/film-scene.js`: starting point for a narrated film.
- `scripts/frames.mjs`: freeze a widget at chosen moments into one contact sheet and report errors.
- `scripts/motion.mjs`: step a widget at 60 fps and report hidden glitches (joint snaps, arm through
  face, head covered, bent-back elbow, squash, start/end pop).
- `scripts/render.mjs` + `scripts/make.sh`: 30 fps headless Chromium capture, then Bin TTS, ducked
  BGM, −14 LUFS, `_m720` (TTS/mix/encode are `skills/vector-motion/scripts/`).
- `examples/diffity-review.js` (cleanest full widget), `diffity-agents.js`, `diffity-loop.js`.
- `examples/agent-explainer/`: first Korean film (source only). Read its README before copying scale.

## 0. Pick the mode and pitch

1. One line each: what the user does, what they get. Read the landing page, README, or brief.
2. Pitch 2–3 physical metaphors (lever, stamp, conveyor, pinboard, crate) and wait unless told to just go.
3. If the user asked for a **video**, also confirm 9:16 vs 16:9 and the one-sentence takeaway. Ending is
   a takeaway line (spoken + on screen), never a viewer question or "댓글로 알려주세요".

Then follow Widget or Film below.

## 1. Widget (landing page)

Follow the upstream workflow in `references/craft.md`. Short version:

1. Write the scene from `templates/scene.js`. Fixed world coordinates first, then idle, then a `T`
   second action. Give `label` a plain sentence for screen readers. Korean labels: load Pretendard
   and use `stick-ko.js`.
2. Contact sheet, then motion check:

```sh
# playwright: video-studio already has it at repo-root node_modules
node skills/stick-scene/scripts/frames.mjs \
  --scene <id> --src path/to/scene.js \
  --frames "idle:0,idle:2.5,s:0.8,s:1.6,s:2.4,s:3.2,s:4.0,s:5.0" --fw 400 --out /tmp/<id>.png
node skills/stick-scene/scripts/motion.mjs --scene <id> --src path/to/scene.js
```

Fix until the sheet is uncropped and readable, and motion.mjs prints `motion is clean`. A short
`skate` at the very start or end of a walk is fine.
3. Embed: copy `runtime/stick.js` (or `stick-ko.js`) and the scene file; put `stick.js` before every
   scene script. `play="view"` is the usual default. Frame several scenes on a page the same way
   (rounded card, 1 px border, faint dot grid, floor band on).

## 2. Film (narrated Short or 16:9)

Read `references/video.md` first. Hard rules from the first sample, which you must not repeat:

- **Scale the stage to fill the usable frame.** Do not leave a tiny drawing in the middle third.
  Start around `K = 5.0–5.5` on 9:16. Keep a **90 px safe margin** on every edge.
- **In-frame labels ≥ 36 px** on the 1080-wide canvas (world size × `K`). 8–11 px widget sizes are
  not film sizes.
- **No empty half-screen beats.** Every spoken line has a full stage.
- **Both takeaway lines stay on screen** at the end (the sample's close is in `SCRIPT.md`).

Steps:

1. `lines.json` in the episode (one spoken sentence per entry). Institution names go in `cap`, never
   in `text`. Copy `templates/video.html` + `templates/film-scene.js` and edit.
2. Show 3 direction stills (`render.mjs … --frames 0,300,900` or times you pick) and wait for a look
   OK unless this is an unattended routine.
3. Build beats on `tl.json` timings. Run:

```sh
bash skills/stick-scene/scripts/make.sh episodes/<name> index.html episodes/<name>/out.mp4
# 16:9: WIDE=1 bash … 
```

4. Run `motion.mjs` on any registered widget in the piece. For a film that calls `RIG` directly,
   inspect stills for the same glitches. Check the 90 px margin and label size on a 720-wide still.
5. Show `out_m720.mp4` (and contact stills) to the user. Do not upload unless they say so; if they
   do, upload **private**.

Voice is Bin. Master is −14 LUFS. Never `/workspace/m2.wav`. Never Higgsfield or paid AI video.

## The element (widget)

- `scene`: the id registered as `SCENES['<id>']`.
- `play`: `view` (plays once when half visible, then on click; best default), `click`, `hover`, `loop`, `idle`.
- `no-floor` / `no-ground`, `zoom`, `label` / `aria-label`, `no-font` (widgets that must not load Google Fonts).
- Size with CSS. Native height is 230 px. Reduced motion shows one still and never plays.
- `STICK.theme({ butter, greenInk })` swaps palette colours. An AI agent is a robot:
  `fig(..., { ink: '#d97757', far: '#e8b7a3', bot: { col: '#d97757', dark: '#a8553a', glow, blink, happy } })`.
  A second agent goes teal. Hold a beat after a request lands before the work starts.
- Don't use other companies' logos. Product names as plain text on a prop are fine.

## Style rules (both modes)

- Ink `#141414`, white paper fills, one butter or accent highlight, lots of empty space.
- The figure is the hero: never hide its head or the active hand behind a prop. Draw props first,
  then figures, then things held or flying.
- One idea per scene or beat. If you need a caption to explain the metaphor, the metaphor is wrong.
- Show the result, not the work: end on a changed state and hold it.
