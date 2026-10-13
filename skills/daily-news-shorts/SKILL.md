---
name: daily-news-shorts
description: >-
  Use for the daily AI-news Short (매일 AI 뉴스 쇼츠): pick the most surprising genuinely new AI story of the last
  24-48 h, verify it against two or more independent sources, and build a 9:16 Short with the motion `ainews` preset
  or the source-capture style. Format and style are fixed by the routine; no questions.
---
# Daily news Shorts

> **처음이면 먼저 / New here?** If you came here directly and the user hasn't chosen a video type yet, run the
> 3 questions in `skills/start-here/SKILL.md` first (skip any the request already answers), then come back.
> 사용자가 영상 종류를 아직 고르지 않았다면 start-here의 질문부터 하세요.

Repo root = two folders up (agent box: `/workspace/video-studio`; the live routine still runs the same commands in
`/workspace/shorts-studio` until the switch-over). Full steps: `docs/recipes/narrated.md` → "AI-news Shorts".

1. **Pick**: newest surprising AI story (web search + X news); don't repeat the channel's recent topic or structure.
2. **Verify**: every fact/number/date against ≥2 independent reputable sources (primary first); include the other
   side's explanation; `facts.md` source-1 / source-2.
3. **Script** 230-300 chars: dramatic but true hook in 2 s → what happened → twist → why → result + one number →
   viewer question + "댓글로 알려주세요."
4. **Metadata**: curiosity title with #Shorts, no answer; description starts with sources (name, link, date).
5. `python -m studio new episodes/<slug> --style motion --preset ainews` (or `--style capture`; verbatim source
   sentences, X posts only via the x tools) → `tts` → `music` → edit TEXT/PLAN in scenes.js → `preview --at 24`
   → `critique --at <5 checkpoints>` (score, fix top two if below 8, max two passes) → `build` → QA → `upload` with the privacy the routine/user specified. Report title, summary, sources, link.
