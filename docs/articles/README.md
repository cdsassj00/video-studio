# Article ingest — how a new article changes the studio

Each article the user sends becomes ONE commit: a note here (`<YYYY-MM-DD>-<slug>.md`, from `TEMPLATE.md`), the code /
rule changes, a before/after sample, and a CHANGELOG entry. Skill: `skills/ingest-article/SKILL.md`.

## Where does a technique go? (lowest layer that fits)
| The article teaches... | Goes to | Example |
|---|---|---|
| a general motion/sound/edit rule ("exits shorter", "hit 1 frame late", "never glow") | `core/rules/*.md` (+ the helper in `core/piece/motion.js` / `styles/motion/engine/motion.js`) | Florence: banned moves, motion numbers |
| a fix for a symptom | `core/rules/fixes.md` | "glint invisible on flat faces" |
| an engine capability (render, timing, audio, QA, format) | `core/` (one copy) | subframe motion blur, hit-offset QA |
| a new look | a style `styles/<name>/` (canvas looks reuse `Canvas(...)`) or piece look (`styles/piece3d`) | capture style |
| a variant of a look for one kind of content | a preset `templates/<style>/presets/<name>/` | `ainews` |
| a reusable scene pattern | `MS.K` component in `styles/motion/engine/kit.js` + `styles/motion/CATALOG.md` | `commentPoll` |
| a new step in how a job is done | that job's `skills/<job>/SKILL.md` (+ `docs/recipes/`) | critique rounds |
| a new deliverable / job | a new skill in `skills/` (rare) | — |

## Checks before the commit
- `python -m studio doctor` is READY; one example episode and one example piece still build and QA passes.
- Old examples render identically unless the note says why (compare `preview` sheets by md5).
- No secrets, no channel ids in tracked files; samples < 2 MB per article.

## Index
| Date | Article | Effect |
|---|---|---|
| 2026-10-11 | @beamnxw — "Motion Engineering with Opus 5.5: Build Launch Videos You Can Sell" | `reference`, staged BRIEF, copy fit, 4-field corrections, `--range` preview, cue table + onset compensation, scene boundaries, cursor press (`2026-10-11-beamnxw-motion-engineering.md`) |
| 2026-10-11 | Opus motion stack (X thread of animation repos) | springs, beat grid, design tokens, checkpoint critique, `K.morphCard`, harness rules (`2026-10-11-opus-motion-stack.md`) |
| 2026-10-11 | Florence — "Opus 5.5 Motion Lab: Make Claude Animate Like a Studio" | motion-piece job, numeric prompt, render contract, critique loop, 1-frame SFX sync, banned moves (`2026-10-11-florence-motion-lab.md`) |
