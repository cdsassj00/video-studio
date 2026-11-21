# Stick-scene films (video-studio extensions)

Use this when the deliverable is a narrated MP4, not a landing-page widget.
The upstream craft in `craft.md` still applies to how figures, props and
timing are drawn. The rules below are what the 2026-11-21 agent-explainer
sample taught us.

## Format and pipeline

- Default 9:16 at 1080×1920, 30 fps. Pass `--wide` (or `WIDE=1`) for 16:9 at 1920×1080.
- Narration first, voice **Bin** `jB1Cifc2UQbq1gR3wnb0`. Never `ssjvoice` or a cloned owner voice.
- Cuts sit on `tl.json` line/word times (`L(i)`, `Wd(i,k)`), not hard-coded seconds, except a short lead-in.
- Headless Chromium captures `renderAt(t)` / `setT(t)` frames (`scripts/render.mjs`).
- Music is ducked under speech; voice stays well above the bed; master to **−14 LUFS**.
- Deliver `out.mp4` plus a phone preview `<out>_m720.mp4`. Show the preview before any upload. Uploads stay private until the user says otherwise.

Commands (from an episode folder, after `lines.json` and the page exist):

```sh
# repo root = video-studio/
S=skills/stick-scene/scripts
bash "$S/make.sh" episodes/<name> index.html episodes/<name>/out.mp4
# 16:9: WIDE=1 bash "$S/make.sh" ...
```

`make.sh` reuses `skills/vector-motion/scripts/{tts_lines,audio,mix,encode}.py`
for TTS, a synthesised music+SFX bed, ducking, LUFS, and the `_m720` encode.
Keep the whole repo next to this skill so those scripts resolve.

## Korean type

- Load Pretendard via `/fonts/pretendard.woff2` (the render server maps `/fonts/` to `core/web/fonts`).
- Use `runtime/stick-ko.js`, not `runtime/stick.js`. Balsamiq will render Hangul as tofu or blank.
- Wait for `document.fonts.ready` (and a weighted Pretendard load) before the first frame.

## Stage scale, safe margin, readable labels

The canvas is the phone screen. The stick world is tiny (native widget height is 230 world units). You must scale it.

- Keep a **90 px safe margin** on every edge. No figure, prop, label, or caption may enter it. The brand line (`Work by AX · cdsa.kr`) sits above the bottom margin.
- Choose scale `K` so the stage fills the usable band between the headline and the brand, not a skinny strip in the middle third.
  - Usable height on 9:16 is about 1920 − 90 (top) − 200 (headline) − 80 (brand) − 90 (bottom) ≈ 1460 px.
  - If the world spans roughly 270 units (props at y ≈ −250 to the ground at 0), start around `K = 5.0–5.5`, then nudge.
  - The 2026-11-21 sample used `K = 2.6` with the ground at screen y=1300: the stage sat in the middle third and in-box labels were ~23 px on a 1080-wide frame — too small on a phone. Do not copy that scale.
- **Minimum label size on the 1080-wide frame: 36 px** (48 px is safer for boxes and nameplates). World font size × `K` must meet that. Upstream widget sizes (8.5–11 px) are for a 230 px tall embed, not a film.
- Headlines and the closing takeaway are drawn in screen space (not world space), large, and inside the safe area.

## Beats and closing lines

- Every narration beat needs a full stage: a figure, a prop, and the result of that line. Do not leave half the frame empty while a small cluster plays on the other half (the sample's "직접 조작" beat did this).
- The last takeaway is **spoken and on screen**. Put both closing lines up, not just the last one. No viewer question, no "댓글로 알려주세요".
- One idea per beat. Hold the result for a moment before the next cut.

## Checks before you call it done

1. Direction stills at three times (hook, mid, close), then named stills on every beat.
2. Upstream contact sheet, if you also kept a `<stick-scene>` widget version: `scripts/frames.mjs`.
3. `scripts/motion.mjs --scene <id> --src path/to/scene.js` until it prints `motion is clean`. (Film pages that call `RIG` directly may not be a registered `SCENES` widget; still run it on any widget you ship, and visually inspect film stills for the same glitches: arm through face, head covered, start/end pop, cropped props.)
4. Check the 90 px margin and label sizes on a 720-wide still (what the phone preview looks like).
5. Listen to the mix: voice clearly above the bed, no clipped ending.
