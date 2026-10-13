---
name: ingest-article
description: >-
  Use when the user sends a motion-graphics / video-making article, thread or video (URL, PDF, screenshot) to fold
  into the video studio. Extracts its techniques, decides which layer each belongs to (core rule, style/preset,
  component, or skill step), applies them, proves them with a before/after sample, and records everything as ONE
  commit with a docs/articles note and a CHANGELOG entry. New articles add styles and rules, not new skills.
---
# Ingest an article

> **처음이면 먼저 / New here?** If you came here directly and the user hasn't chosen a video type yet, run the
> 3 questions in `skills/start-here/SKILL.md` first (skip any the request already answers), then come back.
> 사용자가 영상 종류를 아직 고르지 않았다면 start-here의 질문부터 하세요.

Repo root = two folders up (agent box: `/workspace/video-studio`). Procedure + decision table: `docs/articles/README.md`.

1. **Read it fully** (any web fetch tool, e.g. WebFetch; fall back to a browser or curl; PDFs with poppler; videos with a watch tool). Keep
   the source URL, author, date.
2. **Copy** `docs/articles/TEMPLATE.md` → `docs/articles/<YYYY-MM-DD>-<slug>.md`. List every technique as a claim
   with numbers ("exits 45% shorter", not "snappier"). Mark each: adopt / already have / reject (why).
3. **Place each adopted technique** in the lowest layer that fits (docs/articles/README.md):
   general rule → `core/rules/*.md` (banned-moves, motion-numbers, fixes, ...); engine capability → `core/`;
   a look → `styles/<style>/` or a preset `templates/<style>/presets/<name>/`; a reusable scene → `MS.K` component
   (`styles/motion/engine/kit.js` + `CATALOG.md`); a workflow step → the relevant `skills/*/SKILL.md`.
   A new skill only if it is a new JOB (new deliverable), never for a new look.
4. **Prove it**: build a before/after on the same input (an `examples/` episode or piece, preview scale is fine);
   save the two contact sheets / stills under `docs/articles/<slug>/` (small PNG/JPG only, < 2 MB total) and put the
   numbers (QA, timings) in the note. Old episodes must still build identically unless the note says why not.
5. **Record**: CHANGELOG.md entry (version bump: new rule/style = minor, fix = patch); bump `.cursor-plugin/plugin.json`
   version; `git add -A && git commit -m "article: <title> — <one-line effect>"`. One article = one commit.
6. **Report to the user** in Korean: what was adopted where, what was rejected and why, the before/after image.
