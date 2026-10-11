# Shared rules (layer 1)

Rules every style and every skill follows. They came from articles (see `docs/articles/`); each line exists because
a render looked worse without it. When a new article teaches something general, it lands HERE (not in a new skill).

| File | Rule | Narrated episodes (canvas styles) | Motion pieces |
|---|---|---|---|
| `numeric-prompt.md` | Briefs are numbers, not adjectives | scene brief per scene in `scenes.js` header | `prompt.md` from `prompt-template.md` |
| `motion-numbers.md` | One table of easing / duration / stagger / hold / spring numbers | `MS` helpers, `E.*` easings | `core/piece/motion.js` tokens |
| `critique-prompts.md` | Draft render -> ten frame-numbered notes -> apply top 5 -> re-render, 2-4 rounds, logged | `preview --at 24` sheet, notes by second / frame (t x 30) | `piece preview` sheets, onion, speed graph |
| `sfx-sync.md` | A hit lands exactly 1 frame after its visual event | `sound.json` `"hitOffsetFrames": 1` (new templates) | built in (`piece sound`), measured by `piece qa` |
| `banned-moves.md` | Things we never do unless the brief explicitly overrides | all styles | all pieces |
| `render-contract.md` | Every frame is a pure function of t; ready flag; pinned libraries | `window.seek(t)` contract (core/web/render.mjs) | `window.renderAt(t)` contract (core/web/piece.mjs) |
| `fixes.md` | Symptom -> fix table | both | both |
| `prompt-template.md` | The numeric brief template for pieces | — | `piece new` copies it |

Measured, not intended: QA always measures the delivered (decoded) MP4 — loudness -14 LUFS, true peak, frame count,
hit offsets, loop seams.
