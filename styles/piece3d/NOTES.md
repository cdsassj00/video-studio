# piece3d — 3D / shader look for motion pieces

Not a narrated-episode style: it is a look for `python -m studio piece` (layer 2 option of the piece job).
Pages follow `core/rules/render-contract.md`; libraries come from pinned jsdelivr URLs served offline from
`core/web/vendor/` (three@0.160.0: three.module.js, RoomEnvironment, RoundedBoxGeometry, TextGeometry, FontLoader,
helvetiker_bold; Inter 500/700/800).

| Technique | Example | Cost on this box (SwiftShader, no GPU) |
|---|---|---|
| three.js mesh scene: rounded boxes, PBR (roughness/F0), key/fill/rim, PCFSoft shadows 2048, Catmull-Rom camera | `examples/pieces/keyboard` | ~2-2.5 s per 1080 frame at blur 4 |
| Full-screen raymarched SDF: smooth-min blobs, glyph SDF baked from canvas text (exact EDT), chrome with a coral rim strip | `examples/pieces/liquid-chrome` | ~1-2.5 s per 1080 subframe; finals ~1 h per format at blur 4; preview at --scale 0.25 |
| 2D canvas character animation (squash/stretch, arcs, overlap) | `examples/pieces/hop-principles` (piece2d look) | ~0.01 s per frame |

Rules that matter most here: `preserveDrawingBuffer: true`, `setPixelRatio(1)`, explicit output colour space,
bounded raymarch (box + capped steps), motion blur from the renderer (`--blur`), never from the page. Glints on flat
faces need a swept strip wide enough to light each face for 6+ frames (core/rules/fixes.md).

Typical brand palette used so far (Work by AX): ink #0D0C0B, paper #EFEDE8, coral #FF4D2E, gold #D4AF69.

## Narrated mode
piece3d can carry a narrated Short: see `skills/narrated-video/SKILL.md` (Narrated 3D Short) and `examples/narrated-3d`.
