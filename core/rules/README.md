# Shared rules (layer 1)

Rules every style and every skill follows. They came from articles (see `docs/articles/`); each line exists because
a render looked worse without it. When a new article teaches something general, it lands HERE (not in a new skill).

| File | Rule | Narrated episodes (canvas styles) | Motion pieces |
|---|---|---|---|
| `numeric-prompt.md` | Briefs are numbers, not adjectives | scene brief per scene in `scenes.js` header | `prompt.md` from `prompt-template.md` |
| `motion-numbers.md` | One table of easing / duration / stagger / hold / spring numbers | `MS` helpers, `E.*` easings | `core/piece/motion.js` tokens |
| `critique-prompts.md` | Draft render -> ten frame-numbered notes -> apply top 5 -> re-render, 2-4 rounds, logged; #7 automated checkpoint score (<8 → fix top 2, max 2 passes); #8 four-field corrections, max 5, fix order info → timing → detail | `preview --at 24` sheet, notes by second / frame (t x 30) | `piece preview` sheets, onion, speed graph |
| `sfx-sync.md` | A hit lands exactly 1 frame after its visual event; cue table; sample onset compensation | `sound.json` `"hitOffsetFrames": 1` (new templates) | built in (`piece sound`), measured by `piece qa` |
| `no-slideshow.md` | Input slides/docs are content only; every scene = one named technique + one on-screen event; transitions are not motion; max 1 text-only scene in a row | `python -m studio scenecheck` (also in `preview` / `qa`, `--strict` fails) | BRIEF.md scene table (technique + event) |
| `banned-moves.md` | Things we never do unless the brief explicitly overrides | all styles | all pieces |
| `render-contract.md` | Every frame is a pure function of t; ready flag; pinned libraries | `window.seek(t)` contract (core/web/render.mjs) | `window.renderAt(t)` contract (core/web/piece.mjs) |
| `beat-grid.md` | Picture and sound read one beat clock | `episode.json` `"beat"`, `'b12'`, sound `"b:12"` | `META.bpm`, `Motion.beatFrame` |
| `design-tokens.md` | Copy measured values from one reference screenshot | `python -m studio tokens`, `episode.json` `"tokens"` → `MS.T` | prompt.md LOOK |
| `harness.md` | Storyboard gate, circuit breaker, fencing, structured state, acceptance, staged review | all jobs | all jobs |
| `reference-analysis.md` | Measure a reference video before describing it; measured / estimate / proposal labels | `python -m studio reference` | same |
| `copy-fit.md` | Test every text box with its longest copy; reading window counted from legibility | `layout.json` + `python -m studio copyfit` (also in `preview`) | same, `CopyFit` in the page |
| `scene-boundaries.md` | Shots are events; carry exact end state; shared settings; push / press / blur numbers | `K.pressScale`, `preview --range` | `Motion.pressScale`, `piece preview --range` |
| `fixes.md` | Symptom -> fix table | both | both |
| `prompt-template.md` | The numeric brief template for pieces | — | `piece new` copies it |

Measured, not intended: QA always measures the delivered (decoded) MP4 — loudness -14 LUFS, true peak, frame count,
hit offsets, loop seams.
