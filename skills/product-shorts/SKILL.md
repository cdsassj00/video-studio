---
name: product-shorts
description: >-
  Use when turning a product or affiliate link (Coupang Partners, YouTube Shopping item) into a hook-driven 9:16
  Short/Reels with per-platform captions and the required disclosure. Builds on the video-studio core (narration,
  subtitles, mix, QA, upload) with a footage, story or motion look.
---
# Product / affiliate Shorts

> **처음이면 먼저 / New here?** If you came here directly and the user hasn't chosen a video type yet, run the
> 3 questions in `skills/start-here/SKILL.md` first (skip any the request already answers), then come back.
> 사용자가 영상 종류를 아직 고르지 않았다면 start-here의 질문부터 하세요.

Repo root = two folders up (agent box: `/workspace/video-studio`). Core recipe: `docs/recipes/narrated.md`.

1. **Identify the product**: resolve the link (`curl -sIL`, read redirect `location` headers); use only facts
   visible on the product page/title/image. Never invent price, specs or reviews. Save facts + link in `facts.md`.
2. **Format** shorts (15-25 s). **Style**: footage (real usage scenes) or story (generated lifestyle stills; say they
   are generated) or motion (how it works). `python -m studio new episodes/<slug> --style <s>`.
3. **Script**: problem hook in 2.5 s (3 alternative hooks) → reveal → 3-4 benefit beats (one per shot, cut every
   0.6-1.6 s) → CTA ("링크는 설명란 · 프로필에!") → disclosure on the last 3-4 s.
4. `tts` → style steps → `preview` → `build` (QA as usual). Launch / product-UI shots: model each as an event
   (start → cursor to the action → press → result → readable hold; `core/rules/scene-boundaries.md`), check the
   longest product name / price line with `copyfit`, and use a reference video only through `python -m studio reference`. The real product image appears briefly + on the end card.
5. **Copy per platform**: YouTube title < 70 chars + #shorts, description with link + disclosure; Reels "link in
   profile"; Threads short hook + link + disclosure. Coupang disclosure: "이 포스팅은 쿠팡 파트너스 활동의 일환으로,
   이에 따른 일정액의 수수료를 제공받습니다."
6. Show video + copy; publish only after the user approves. YouTube Shopping tagging is done by the user in Studio.
