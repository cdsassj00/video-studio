---
name: daily-news-shorts
description: >-
  Use for the daily AI-news Short (매일 AI 뉴스 쇼츠): pick the most surprising genuinely new AI story of the last
  24-48 h, verify it against two or more independent sources, and build a 9:16 Short in a look rotated by the mandatory 스타일 선택 step (never the same style twice running).
  Format is fixed by the routine; no questions.
---
# Daily news Shorts

> **처음이면 먼저 / New here?** If you came here directly and the user hasn't chosen a video type yet, run the
> 3 questions in `skills/start-here/SKILL.md` first (skip any the request already answers), then come back.
> 사용자가 영상 종류를 아직 고르지 않았다면 start-here의 질문부터 하세요.

Repo root = two folders up (agent box: `/workspace/video-studio`; the live routine still runs the same commands in
`/workspace/shorts-studio` until the switch-over). Full steps: `docs/recipes/narrated.md` → "AI-news Shorts".

### 스타일 선택 (MANDATORY — before `new`/building; replaces any fixed style)
Never default to `motion --preset ainews` or `capture`; they are two options among many.
1. **History**: read `/workspace/video-studio/episodes/ai_news_style_log.txt` (lines `date|style|topic`; "(추정)" = guessed).
   Create it if missing. Never reuse **either of the last 2 styles**; among the rest prefer the **least-used of the last 5**.
2. **Candidates**: video-studio styles `motion` (incl. `--preset ainews`), `capture`, `whiteboard`, `scrapbook`, `story`,
   `chart`, `footage`, `piece3d`; and `templates/fx-presets` (`melt`, `swarm-text`, `mito` cell-division, `cascade` card wall,
   `scatter` spreadsheet-shatter, `chrome`). Motion blur / DOF can be added to any. Log names: `motion:ainews`, `fx:melt`, …
3. **Topic → style**: numbers/benchmarks → `chart`, `fx:scatter` · concepts/explainers → `whiteboard`, `story` ·
   product/model launches → `piece3d`, `fx:melt`, `fx:chrome` · two sides/comparison → `fx:mito` · lists/many items → `fx:cascade` ·
   research/papers → `capture`, `fx:swarm-text` · otherwise `scrapbook`, `footage`, `motion`. Pick the best-fitting candidate
   that passes rule 1; if none passes, take the next-best topic match.
4. **Vary** palette, composition and opening motion vs yesterday's episode (look at yesterday's STYLE.txt).
5. Write `episodes/<slug>/STYLE.txt` (style, reason, palette, composition, opening motion) and append `date|style|topic` to the log.
6. **First use of an fx-preset** (not yet in the log): render stills first (`node templates/fx-presets/render.cjs <cfg>.js --still 1,6.5` after copying an example into the episode, see
   `templates/fx-presets/README.md`) and check text cropping and that the first scene is not empty, fix, then full render.
   fx-presets need `--list` thumbnails for `cascade`; `swarm`/`mito`/`melt` use the config `build(S)` + subtitles.json from `tts`.
   In `/workspace/shorts-studio`, `templates/fx-presets` is a symlink to `/workspace/video-studio/templates/fx-presets`.
7. Keep standing defaults whatever the style: Bin voice, real music, takeaway (시사점) line narrated + on screen, viewer question
   + "댓글로 알려주세요.", QA, sources, **public** upload for this routine. Final report adds: **"오늘 스타일: X (이유)"**.

**Order: Pick → Verify → Script → Metadata → 스타일 선택 → Build (step 5).**

1. **Pick**: newest surprising AI story (web search + X news); don't repeat the channel's recent topic or structure.
2. **Verify**: every fact/number/date against ≥2 independent reputable sources (primary first); include the other
   side's explanation; `facts.md` source-1 / source-2.
3. **Script** 230-300 chars: dramatic but true hook in 2 s → what happened → twist → why → result + one number →
   viewer question + "댓글로 알려주세요."
4. **Metadata**: curiosity title with #Shorts, no answer; description starts with sources (name, link, date).
5. **Build** with the style chosen above: `python -m studio new episodes/<slug> --style <style> [--preset ainews]` (`motion` + `ainews` and `capture` are just two options; capture = verbatim source sentences, X posts only via the x tools; fx-presets: copy an example config from `templates/fx-presets/examples` and render with `render.cjs`) → `tts` → `music` → edit TEXT/PLAN in scenes.js → `preview --at 24` → `critique --at <5 checkpoints>` (score, fix top two if below 8, max two passes) → `build` → QA → `upload` with the privacy the routine/user specified (this routine: public). Report title, summary, sources, link, and **오늘 스타일: X (이유)**.
