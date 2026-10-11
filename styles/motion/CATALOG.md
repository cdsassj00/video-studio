# Motion technique catalog (source: "브라우저의 재발견 2 · 모션·영상 능력 사전", 52 entries MV-001..052)

Column "frame render": ✅ = works as a pure draw(t) function in our canvas engine (deterministic, frame-captured);
◐ = usable with a workaround; ✕ = real-time/interactive only or not needed here. "engine" = helper in engine/motion.js.

| ID | Technique | One line | frame render | engine |
|---|---|---|---|---|
| MV-001 | render(t) | Draw the screen from "seconds" only; same t → same frame | ✅ core | `MS.episode`, `window.seek` |
| MV-002 | CSS @keyframes | Declarative tweening | ◐ (negative animation-delay + paused) | use canvas instead |
| MV-003 | Element.animate() / WAAPI | JS animations seekable via currentTime | ◐ (set currentTime per frame) | — |
| MV-004 | cubic-bezier easing | Motion personality: slam, glide, bounce | ✅ | `MS.E.*` |
| MV-005 | requestAnimationFrame | Real-time loop | ✕ for capture (only `?play` preview) | preview |
| MV-006 | View Transitions | Morph A→B instead of a cut | ◐ (emulated) | scene `tr: fade/iris/wipe/push` |
| MV-007 | scroll-driven animation-timeline | Scroll = time | ✕ | — |
| MV-008 | BPM grid | Cut on the beat | ✅ | timing rule; hits[] |
| MV-009 | variable fonts | Weight/width breathing | ✅ (canvas font weight) | `MS.f(weight,...)` |
| MV-010 | background-clip:text | Footage inside letters, zoom-through | ✅ (canvas clip/composite) | — |
| MV-011 | scramble decode | Random glyphs lock into the word | ✅ | `MS.scramble` |
| MV-012 | typewriter cursor | Text types itself | ✅ | `MS.typewriter` |
| MV-013 | Intl.Segmenter | Korean word segmentation for karaoke | ✅ (we use ElevenLabs word timings) | subtitles |
| MV-014 | split + stagger kinetic type | Words pop in one by one + highlight sweep | ✅ | `MS.kinetic`, `MS.sweepBar`, subtitle key-word pop |
| MV-015 | SVG textPath | Text flowing on a curve | ◐ (canvas per-glyph along path) | — |
| MV-016 | stroke-dashoffset line draw | Diagrams drawn as if by pen | ✅ | `MS.drawPoly(pts, p)` |
| MV-017 | Rough.js | Hand-drawn look | ✅ (deterministic jitter) | `MS.roughen` |
| MV-018 | Mermaid | Text → flowchart | ◐ (render SVG once, then animate) | — |
| MV-019 | Canvas 2D | Thousands of shapes fast | ✅ core | everything |
| MV-020 | clip-path | Iris / wipe transitions | ✅ | `tr: 'iris'|'wipe'` |
| MV-021 | feTurbulence texture | Film grain / paper | ✅ (precomputed noise tile) | `MS.grain` |
| MV-022 | D3 transitions | Data charts / bar races | ✅ (see chartshorts kit) | chartshorts |
| MV-023 | mix-blend-mode | Duotone, inverted text | ✅ (globalCompositeOperation) | — |
| MV-024 | getImageData particles | Text forms from thousands of dots | ✅ | `MS.particleText`, `MS.textPoints` |
| MV-025 | Matter.js physics | Things fall, pile, collapse | ✅ if precomputed at fixed dt | `MS.sim` (crowd/disc sim) |
| MV-026 | CSS 3D transforms | Cards/cubes in perspective | ◐ (fake perspective quads in canvas) | door swing in demo |
| MV-027 | three.js | Lit 3D scenes, fly-through camera | ✅ (render(t) with WebGL; needs GPU/SwiftShader, slower) | — |
| MV-028 | InstancedMesh | Thousands of 3D instances | ✅ (with three.js) | — |
| MV-029 | UnrealBloomPass | Glow/bloom | ◐ (canvas shadowBlur glow) | `glow` options |
| MV-030 | WebGPU | Massive particles/compute | ◐ (headless support varies) | — |
| MV-031 | <video> background | Clip under titles | ◐ (seek video per frame, slow) | — |
| MV-032 | drawImage(video) filters | Duotone/mosaic on video | ◐ | — |
| MV-033 | requestVideoFrameCallback | Frame-accurate sync to video | ✕ (we seek instead) | — |
| MV-034 | ImageSegmenter | Cut out people/objects | ◐ (offline preprocessing) | — |
| MV-035 | depth estimation 2.5D | Parallax from one photo | ◐ (offline preprocessing) | — |
| MV-036 | Pexels API | Free stock B-roll | ◐ (download first) | — |
| MV-037 | freeze + stamp | Freeze frame, red stamp slams on | ✅ | `MS.stamp` |
| MV-038 | OscillatorNode BGM | Code-synth music | ✅ (we synth offline in Python) | scripts/sound.py beds |
| MV-039 | AudioBuffer SFX | Stamp, crash, ding, whoosh from noise | ✅ (offline) | scripts/sound.py hits |
| MV-040 | AnalyserNode | Audiogram bars/waveform | ✅ (precompute envelope) | — |
| MV-041 | speechSynthesis | Device voice narration | ✕ (we use ElevenLabs) | — |
| MV-042 | kokoro-js / edge-tts | Free quality TTS | ✕ (ElevenLabs) | — |
| MV-043 | WebVTT <track> | Subtitle files | ✅ (.srt from subtitles.json) | — |
| MV-044 | sentence-length timing | Estimate scene/subtitle timing from text | ✅ (we have real word timings) | — |
| MV-045 | onboundary | Follow the spoken word | ✅ (word timestamps) | subtitle word reveal |
| MV-046 | reading-time check | 0.35s + chars/10 per caption | ✅ rule | SKILL checklist |
| MV-047 | captureStream + MediaRecorder | Real-time canvas recording | ✕ (drops frames) | — |
| MV-048 | WebCodecs VideoEncoder | Frame-exact in-browser encode | ◐ (alternative to our ffmpeg pipe) | — |
| MV-049 | FFmpeg.wasm | In-browser editing | ✕ (native ffmpeg) | — |
| MV-050 | Playwright frame capture | Screenshot each 1/30s, ffmpeg concat | ✅ core | scripts/render.mjs |
| MV-051 | getDisplayMedia | Screen recording | ✕ | — |
| MV-052 | Remotion | React-based video | ◐ alternative stack | — |


## Components (MS.K, `engine/kit.js`) — reusable scene pieces

Loaded after motion.js for every canvas style. Each is a pure `K.name(g, lt, opts)`; every `t*` option is seconds
from the scene start (with `MS.planScenes` you write time specs instead, see below). All keep key content above
stage y≈440. First used in the AI-news preset (`templates/motion/presets/ainews`, `examples/motion-ainews`).

| Component | Shows | Main options (defaults in kit.js) | Impact time |
|---|---|---|---|
| `formSubmit` | browser form, AI chip moves a cursor to the submit button, click → ping + stamp | title, url, text (typed), button, stampText, stampColor, chip, chipLabel, pressCursor (2.2.0, cursor 1 → 0.92 → 1 at the click) | `tClick` |
| `cityPin` | line skyline, typed city name, red pin drop, optional site chip | city, site, xs (building x list), seed, pinColor | `tSite` |
| `nightClock` | time string scrambles into place under a moon + stars | time, x, y, lock (s), moon, stars | — |
| `envelopeIn` | envelope flies in from the right, badge pill + ping | x, y, s, badge, badgeColor | `tArrive` |
| `quoteBubble` | speech bubble, two typed lines (2nd yellow), dashed "who?" person | lines [l1, l2], who, size | — |
| `senderReveal` | "heading" card: A scrambles in, then B pops with a ping (A → B reveal) | heading, a, b, color | `tA`, `tB` |
| `browserGrid` | grid of mini browser windows, cursor hops to a random one every `hop` s, optional stamp | cols, rows, hop, seed, stampText, stampColor | `tStamp` |
| `recordFlash` | record page with key/value rows; one row blinks red, empty value + stamp | url, rows [[k, v]], flashRow, empty, stampText, color | `tFlash`, `tStamp` |
| `versus` | card A, red X over it, highlighted card B (A vs B / myth vs fact) | heading, a [l1, l2], b [l1, l2], bColor | `tA`, `tX`, `tB` |
| `folderDrop` (`spamDrop`) | envelope sways down into a named folder, glow + ping + typed note | folder, note, color | `tLand` |
| `dateCounter` | date A → date B bar fills while a big number counts up ("72일") | from, to, value, unit, start | `tLand` |
| `policeStamp` | flashing red/blue light bar, a line, big stamp | line, stampText, color | `tStamp` |
| `cableSnap` | node A box — data dots — globe B; the cable snaps, stamp | a, b, stampText, color | `tCut` |
| `questionButton` | AI chip, cursor glides to a big button that pulses; question on top | question, button, chipLabel, pressCursor (2.2.0) | `tPress` |
| `commentPoll` | glowing comment bubble with kinetic "A vs B" options | options [a, 'vs', b], colors, delay, size | — |
| `morphCard` | ONE card morphs between UI states (chip → search bar → answer modal → chart → button); geometry on a closed-form spring, contents crossfade (out 0.15 s, in 0.08-0.30 s), colours from design tokens `MS.T` | states ['search','modal','chart','button','chip' or {kind, w, h, r, cx, cy}], spring ('snappy' \| 'gentle' \| 'bouncy' \| {zeta, f} \| 'cubic' = old easing), query, title, lines, chartTitle, bars, label, cx, cy | `tS1`, `tS2`, `tS3` |

**Name the technique** (core/rules/no-slideshow.md): a PLAN scene names it through `kind`; a hand-written scene may add
`tech: 'MV-016 draw-on'` (ignored by the engine) so `python -m studio scenecheck` can see it. Every scene needs one
technique + one on-screen event; a transition (`tr`) alone is not motion.

Extend morphCard with your own states: `K.MORPH_GEO.<kind> = {w, h, r}` and `K.MORPH_DRAW.<kind> = (g, box, alpha, lt, opts, palette) => {...}`.

Primitives: `K.panel`, `K.browser(g, x, y, w, h, url, p, a)`, `K.chip`, `K.cursor`, `K.button`, `K.envelope`, `K.moon`, `K.pill`.

**Time specs** (`MS.at(spec)`): number = seconds · `'w44'` word #44 · `'s3'` start of sentence 3 (0-based) · `'e3'` its
last word · `'m3'` its middle word · `'스팸함'` first word containing it (`'살인#1'` = 2nd) · plus offsets `'e0-0.1'`.
`'b12'` beat 12 of the episode's beat grid (episode.json `"beat"`, core/rules/beat-grid.md).
`MS.sentences()` lists sentences with their words; `MS.sent(i)` = start of sentence i.

**PLAN builder**: `scenes: (M) => M.planScenes(PLAN)` with entries
`{ id, kind: 'versus' | ['nightClock', 'envelopeIn'] | (g, lt, o, S) => {...}, start: spec, key: spec, label, tr, opts, flash, shake: [dur, px], hit, ease, trd, snap }`.
`ease` = transition easing name from `MS.E` (e.g. `'spring'`, `'springGentle'`; default inOutCubic), `trd` = transition
length in s, `snap: true` = snap the start to the beat grid.
Every opts field named `t` + Capital is a time spec converted to scene-relative seconds. `key` (default = first such
field) is the scene's impact moment: `M.planFlashes/planShakes/planHits(PLAN)` use it, it is written to
timeline.json, and sound.json can cue `"k:<scene id>"`. Components can be mixed with hand-written `draw` scenes.
