# Example: AI agent = LLM + harness (narrated 9:16 film)

A ~50 s Korean explainer built on 2026-11-21 from 신성진's whiteboard
diagram. Source only: `index.html`, `scene.js`, `words.js`, `words.json`,
`lines.json`, `SCRIPT.md`. Renders and audio stay out of git.

This is a **working sample with known layout flaws**. Use it to learn the
pipeline, not as a scale or composition template.

## Known issues (fix these in the next take)

- Stage scale `K = 2.6` is too small. The drawing sits in the middle third of
  a 1080×1920 frame; box and nameplate text lands around 23 px — hard to read
  on a phone. Next take: `K` around 5.0–5.5, in-frame labels ≥ 36 px, 90 px
  safe margin (see `references/video.md`).
- The "직접 조작" beat leaves the left half of the screen empty. Fill every
  beat.
- Keep both closing lines on screen: "LLM은 두뇌, 하네스는 손발" and
  "에이전트는 복붙하던 나를 대신합니다."

## How to render (does not upload)

From the video-studio repo root, copy this folder to an episode (so TTS
caches and frames stay out of the skill tree), then:

```sh
cp -a skills/stick-scene/examples/agent-explainer episodes/agent-explainer
# optional: python3 skills/vector-motion/scripts/tts_lines.py episodes/agent-explainer
# (words.js already holds the recorded timings from the first take)
node skills/stick-scene/scripts/render.mjs episodes/agent-explainer index.html 30 4
# then audio / mix / encode via skills/stick-scene/scripts/make.sh if you also want a new voice take
```

`index.html` loads `/stick/stick-ko.js` and `/fonts/pretendard.woff2`, which
`render.mjs` serves from this skill and from `core/web/fonts`.
