# anime-seek — anime.js v4 seek adapter + CC0 asset Shorts (v2.9.0, generic)

Deterministic headless render of an **anime.js v4** timeline: paused master timeline, `seek(ms)` per frame, same recipe as fx-presets
(page → `frame(t)` → screenshot → ffmpeg). No channel look built in: palette/fonts are `CFG.theme`.

| file | role |
|---|---|
| `../vendor/animejs/anime.umd.min.js` + `LICENSE.md` | anime.js 4.5.0, MIT (c) Julian Garnier (verified against github.com/juliangarnier/anime LICENSE.md) |
| `anime-seek.js` | adapter: `AnimeSeek.create({duration})` → `add / set / call / seek / visible / stroke / draw` (main loop OFF) |
| `stage.html` + `render.cjs` | 1080×1920 page + headless renderer (stills, ranges, full video, `events.json` for SFX) |
| `test-seek.cjs` | determinism check: identical pixels for out-of-order seeks (`node test-seek.cjs [cfg.js]`) |
| `examples/whiteboard-agent.cfg.js` | whiteboard Short: Kitbitz CC0 illustrations, **stroke line-draw → colour-in** (`AS.draw`) |
| `examples/icon-cards-agent.cfg.js` | explainer Short: floating 3dicons CC0 cards (spring 3D flip, bob, contact shadow) |

## Use
```bash
python3 -m studio tts episodes/<slug>                      # Bin narration -> words.json (+ `studio music` for the bed)
node templates/anime-seek/render.cjs <cfg.js> --words episodes/<slug>/words.json --still 2,6,12 --out episodes/<slug>/stills   # QA stills
node templates/anime-seek/render.cjs <cfg.js> --words episodes/<slug>/words.json --out episodes/<slug>/out                      # video.mp4 + events.json (~30 s per 20 s Short)
python3 templates/fx-presets/onetake/sfx/sfx_mix.py --events .../out/events.json --narration .../narration.mp3 --music .../music.mp3 --video .../out/video.mp4 --out .../final.mp4
```
`CFG={duration,theme,assets:{name:relpath},build(ctx)}`; `ctx.at('단어',nth,dflt)` = start of a spoken word (seconds) so cues follow the narration;
`ctx.svg(name,css)` inlines an SVG asset, `ctx.el(html,css)` adds a div, `ctx.sfx(t,'whoosh|hit|tick',gain)` records a sound cue.

## Rules (learned the hard way, all enforced by `test-seek.cjs`)
1. **One tween per property per target.** A fade-in plus a later fade-out on the same `opacity` breaks after a rewind → use `AS.visible(el,a,b)` (keyframes).
2. **Dash tweens go through `AS.stroke()` / `AS.draw()`.** A bare `strokeDashoffset` tween writes `1px`, which `pathLength` does not scale; `vector-effect:non-scaling-stroke` also breaks `pathLength` dashes (stroke width is converted to user units instead).
3. Time-based tweens only (no `loop`, no wall-clock reads). Continuous motion (bob) = a pure function of `t` in `CFG.onFrame(t)`.
4. `stage.html` warms the timeline (`seek(end)` then `seek(0)`) so inline styles exist before frame 0.
5. Assets: `assets/vendor/SOURCES.md` lists file, URL, licence, date. Only CC0 files are vendored; 3dicons "premium/clay/gradient" renders are **not** (licence not stated per variant).
   3dicons previews are 400 px RGB on white (no alpha): put them on white tiles with `mix-blend-mode:multiply`.
   Kitbitz SVGs are flat vector with filters: `AS.draw` outlines every path/rect/circle, then fades the fill in.
