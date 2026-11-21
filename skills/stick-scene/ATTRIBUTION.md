# Attribution

## stick-scene runtime (MIT)

The files under `runtime/stick.js`, `templates/scene.js`, `templates/preview.html`,
`scripts/frames.mjs`, `scripts/motion.mjs`, `references/craft.md`, and the
`examples/diffity-*.js` scenes are vendored from
[nilbuild/stick-scene](https://github.com/nilbuild/stick-scene)
(MIT License, Copyright (c) 2026 Kamran Ahmed). The full license text is in
`LICENSE`. The upstream site, showcase pages, and `.github` preview GIFs are
not vendored.

`runtime/stick-ko.js` is the same runtime with one change: the canvas `FONT`
uses Pretendard (weight 700) so Hangul labels draw. Balsamiq Sans, the
upstream default, is Latin-only.

## Pretendard (SIL Open Font License 1.1)

Korean video pages load Pretendard from this repo's
`core/web/fonts/pretendard.woff2` (see `core/web/fonts/FONTS.md`). Do not
bundle a second copy inside this skill.

## video-studio extensions

Headless 9:16 / 16:9 film rendering, Bin narration, BGM ducking, −14 LUFS
mastering, the 90 px safe-margin / stage-scale rules, and the
`examples/agent-explainer` piece are Work by AX additions. They are not part
of the upstream skill.
