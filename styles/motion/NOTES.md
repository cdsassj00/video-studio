# Motion style notes (code-drawn motion graphics)

Detailed guide for `--style motion`. Common steps (topic, facts, script, narration, QA, upload) are in the root
SKILL.md. Same narration and layout as the story style; the middle 16:9 stage (1080x608 at y=560) is a canvas
animation. Good for mechanisms, before/after, cause → effect, numbers that need weight, and stories you should
not show literally (people become dots).

Files: `engine/motion.js` (scene engine + helpers; title/subtitles/footer come from the shared
`core/web/overlay.js`), `sound.py` (synth sound design), `CATALOG.md` (52 browser motion techniques and which
work for frame rendering). Worked example: `examples/motion-panicbar/`.

How a build works: `python -m studio build episodes/<slug>` stages `build/web/` (index.html + overlay.js +
motion.js + your scenes.js + episode.data.js from words/subtitles/metadata + fonts) → writes timeline.json →
24-frame contact sheet (`out/frames/sheet.png`) → sound.py (parallel) + frame render in headless Chromium
(`core/web/render.mjs`, `--workers 2`) → frame-count check → two-pass loudnorm mux → thumbnail
(`metadata.thumbnail_time`, default 1.0 s) → QA.

`episode.json`: `{"style": "motion", "keywords": ["subtitle words shown yellow"], "footer": ["optional", "override"]}`
(keywords fall back to `metadata.subtitle_keywords`). Title lines come from `metadata.video_title_lines`.

## Storyboard → `episodes/<slug>/scenes.js`
One scene per spoken beat (12-18 scenes, cut on sentence/phrase boundaries; start times from word timings —
`MS.w('단어', nth)` returns a word's start). For each scene decide: the ONE idea it shows, the motion technique
(see CATALOG.md), the label under the stage, the transition, and the impact moment (a hit).
```js
MS.episode({
  tail: 0.6,                                   // seconds after the last word (fade out)
  flashes: (M) => [M.w('…')],                  // white flash on the stage
  shakes:  (M) => [[M.w('…'), 0.45, 9]],       // [time, dur, px] stage shake
  hits:    (M) => [M.w('…')],                  // impact times (reported for sound design)
  scenes(M) {                                   // return [{id, start, label, tr, draw}]
    return [{ id: 1, start: 0, label: '…', tr: 'fade' /* cut|fade|iris|wipe|push */,
      draw(g, lt, S) { /* g: stage ctx 1080x608; lt: secs since scene start; S.t global time */ } }];
  },
  prepare() {},                                 // optional async precompute (e.g. MS.sim crowds)
});
```
Rules for draw(): pure function of time. Never Math.random/Date.now; use `MS.rnd(i, salt)`. Precompute physics
with `MS.sim({...})` (fixed dt) and read `sim.at(lt)`. Keep the scene's key content above stage y≈440 — the
subtitle covers stage y≈480-570. Helpers: `E.*` easings, `prog`, `lerp`, `drawPoly(pts, p)` (pen line-draw),
`rect`, `arcPts`, `roughen`, `arrow(…, p)`, `ping`, `stamp` (freeze-frame stamp), `typewriter`, `scramble`,
`counter`, `kinetic` (split + stagger), `sweepBar`, `particleText` (dots form a word/number), `txt`, `f(weight,size,family)`.
Colors `MS.C` (navy blueprint palette: line, dim, yel, green, red). A reusable pattern: share one diagram
function across consecutive scenes (`tr: 'cut'`) and drive its state from global time `S.t` so it reads as one shot.

Design guidance: one idea per scene; draw lines in rather than popping them; numbers count/rewind/assemble;
yellow = key, red = danger, green = the fix; never depict injury — abstract people as dots and use a quiet
"memorial" beat (dim stage, dots forming the number). Reuse one plan/diagram for before vs after so the change is visible.
Preview live: open `episodes/<slug>/build/web/index.html?play` in a browser (after one `preview`/`build`).

## Landscape (16:9) and themes
- Same scenes.js works in both formats: the stage stays 1080x608 units. Shorts puts it in the middle with the
  title above; landscape scales it by 1920/1080 to fill the whole 1920x1080 frame, adds a bottom shade for the
  subtitles, the chapter tag top-left (from chapters.json), the channel bug top-right and the AI notice bottom-right.
  Safe area in landscape: stage y 80..440 and x 60..1020 (the chapter tag covers roughly x 30..400, y 15..60).
- `MS.format` ('shorts'|'landscape'), `MS.FW/FH` (frame size), `MS.ch(i)` (start of chapter i, seconds) help
  when a landscape video needs a chapter title card or a different composition per chapter.
- Shape library `MS.shapes` / `MS.shape(name, cx, cy, size, rot)` → point lists for: circle box bar person door
  house building bulb gear clock doc key chip chat star arrowR (used by whiteboard and scrapbook too).
- Theme hooks (`MS.theme = {...}` in a file loaded after motion.js): `frameBg(ctx,t,W,H,L)`, `stageBg(g,t,sw,sh)`,
  `feather`, `vignette`, `shade`, `grain`, `grainComp`, `overlay` (title/sub/key colors), `prepare()`, `after(ctx,t)`.
  This is how whiteboard/scrapbook restyle the engine; a new style can do the same (see SKILL.md "Extending").

## Components and presets
- `engine/kit.js` adds `MS.K` (15 parameterized components: formSubmit, cityPin, nightClock, envelopeIn, quoteBubble,
  senderReveal, browserGrid, recordFlash, versus, folderDrop/spamDrop, dateCounter, policeStamp, cableSnap,
  questionButton, commentPoll), time specs `MS.at('e3')`, and the PLAN builder `MS.planScenes(PLAN)`. Table: CATALOG.md
  "Components". The old API (hand-written `draw` scenes, `MS.w`, `MS.wi`) is unchanged; mix both freely.
- Presets: `python -m studio new episodes/<slug> --style motion --preset ainews` copies
  `templates/motion/presets/ainews/` (scenes.js with TEXT + PLAN, sound.json with `k:` cues, news facts/metadata/script
  templates) and writes the preset footer into episode.json. `--preset list` lists presets. A preset = a folder with
  `preset.json` (`episode` keys merged into episode.json, `next` hint) + files that override the style template.
- Adapting the ainews preset: after tts, edit TEXT (on-screen strings, ≤ 14 chars per line) and PLAN (`start` as a
  sentence spec, impact times as word/sentence specs). Worked example frame-identical to the published short:
  `examples/motion-ainews`.

## Check stills BEFORE the full render
`python -m studio preview episodes/<slug> --at 24` (24 evenly spaced frames) or `--at 16.0,16.3,16.6` (exact times).
Look for: text overlap with the subtitle or label, clipping at the stage edges, empty stage moments, wrong timing
vs the spoken word, dots leaking through walls in sims. Check transitions densely (0.3 s steps).
Live preview with sound: open `episodes/<slug>/build/web/index.html?play` in a browser.

## Sound → `episodes/<slug>/sound.json`
Cue list, all synthesized (no sample files). Times also accept `"k:12"` = scene 12's `key` (impact) time. `beds` (hum, birds, hooves, murmur, footsteps, rumble, drone, pad,
ostinato, warm, heartbeat, plucks, musicbox, tick, typing (`cps`), marker; `from`/`to`) and `hits` (clank, knock, boom, riser — ends at `at`,
bell, bells, whoosh, pop, sparkle, creak, scribble (`dur`), type, ding, paper, thunk, tape; `keep` = seconds not ducked). Times: seconds, `"w:43+0.2"` (word index),
`"s:10"`/`"e:10"` (scene start/end), `"end"`. `silence` dips beds just before a big impact. Put a hit on every
visual impact (bar lights, bolt drops, door slams, number lands) and a riser + short silence into the biggest one.
`build` writes `build/web/timeline.json` (scene times, hits) and runs `styles/motion/sound.py` in parallel with the render.
**BGM** (shorts default, `core/music.py`): a real instrumental from ElevenLabs (`music.mp3`, mood from episode.json
`music_mood`) is mixed in at mux time with sidechain ducking under the narration. While it is on, sound.py skips the
musical beds (pad, ostinato, drone, warm, plucks, musicbox — add `"with_music": true` to keep one) so they don't
clash in key/tempo; foley beds (tick, typing, heartbeat, hum, ...) and all hits stay. Design SFX for the BGM case.

## Springs, beat grid, design tokens (2.1.0, all opt-in — old episodes render byte-identical)
- Springs: `core/web/timing.js` (closed form, pure in t, also inlined into pieces). Easings `MS.E.spring` (= snappy),
  `springSnappy` / `springGentle` / `springBouncy` for PLAN `ease`; `MS.springAt(lt, t0, 'snappy')` for your own draws.
  Presets: snappy zeta 0.78 / 3.2 Hz (2% overshoot, settled 0.47 s), gentle 0.78 / 1.6 Hz (2%, 0.94 s), bouncy 0.45 /
  2.4 Hz (21%, 1.04 s — playful only). Use snappy for UI, gentle for scene transitions; never bouncy on text.
- Beat grid: `episode.json` `"beat": {"bpm": 120, "offset": 0}` → `MS.beat(n)`, spec `'b12'`, PLAN `snap: true`,
  sound.json `"b:12-0.1"`. Rules: `core/rules/beat-grid.md`.
- Tokens: `python -m studio tokens ref.png -o episodes/<slug>/design-tokens.json`, then `episode.json` `"tokens": "design-tokens.json"`
  → `MS.T` (roles, radius, padding, ...). Rules: `core/rules/design-tokens.md`.
- New hit `click` (60 ms, 1800 Hz, `freq` to change) for UI taps. Example: `examples/motion-morph`.

## Pitfalls
- Transferring frames as a JS array is ~40x slower than a base64 data URL — core/web/render.mjs uses `toDataURL`.
- Film grain makes PNG frames ~3 MB; it's fine, but on a busy machine expect ~3-5 fps total with 2-3 workers.
- A moving-average with `np.convolve` and a 7k-tap kernel takes minutes on 2M samples; sound.py uses cumsum.
- Sims: add invisible walls to stop particles leaking through gaps that are supposed to be blocked.
- Fonts load from `build/web/fonts` (copied from `core/web/fonts`) via FontFace — no system Korean font required.
