---
name: start-here
description: >-
  START HERE for ANY video request — video, Shorts, Reels, TikTok, YouTube, motion graphics, animation, explainer,
  promo / launch video, logo sting, clip from a hearing or speech, news Short, "make a video from these slides / this
  PDF / this doc"; 영상, 동영상, 쇼츠, 숏폼, 릴스, 유튜브, 모션그래픽, 애니메이션, 설명 영상, 홍보 영상, 클립, 뉴스 쇼츠,
  "이 슬라이드/PDF/자료로 영상 만들어줘". Picks the right video-studio skill + style, then hands over. Slides and
  documents are content sources only: never animate the slides themselves.
---
# Start here (video-studio router)

Repo root = two folders up from this file (agent box: `/workspace/video-studio`); every command is
`python -m studio ...` run there. Works in any agent: plain shell + file reads are enough. Tool names like Cursor's
`Shell` / `Read` / `CopyToBox` are optional conveniences, never required.

## 1. Route (input × goal → skill + style)
| Input / material | Goal | Skill | Style (+preset) |
|---|---|---|---|
| a topic, news link, article, facts | narrated Short (9:16, < 60 s) | `narrated-video` | motion (`--preset ainews` for AI news) or capture (quotes from sources) |
| daily AI news (routine) | daily Short | `daily-news-shorts` | motion `--preset ainews` |
| **slides / PDF / doc / notes / a deck** | explainer video or Short | `narrated-video` | motion (MS.K components) · whiteboard (draw-on) · capture (quote highlights) — **never the slides as pages** |
| how-it-works / history / principle | explainer (Short or 16:9 3-10 min) | `narrated-video` | whiteboard · motion · scrapbook · story (generated images) |
| numbers over time, ranking | chart video | `narrated-video` | chart |
| product / affiliate link | product Short | `product-shorts` | footage · story · motion |
| topic / trend explained with premium 3D (three.js product-film look, narration) | narrated 3D Short (9:16, < 60 s) | `narrated-video` | piece3d (narrated) — open `examples/narrated-3d` first |
| logo, brand loop, UI launch shot, no narration | motion piece (1:1 / 9:16 / 16:9 loop) | `motion-piece` | piece2d / piece3d |
| a real recording someone else filmed (hearing, speech, NASA, archive) | clip Short with Korean subtitles | `clip-shorts` | — (license gate first) |
| an article about motion / video technique | improve the studio | `ingest-article` | — |
Unsure between two rows: ask ONE question (format shorts|landscape, then style) and go.

## 2. Slides, PDFs and docs are CONTENT, not footage
Read them for facts, numbers, order and quotes. Then rebuild each point as a motion scene: `formSubmit` (an action
someone takes), `browserGrid` (many sites / tools), `morphCard` (one UI that changes state), `dateCounter` (a span or
a number), `quoteBubble` (a quote), `versus` (A vs B, myth vs fact), `recordFlash`, `folderDrop`, `cableSnap`,
`questionButton`, `commentPoll`; or whiteboard draw-on (`WB.seq`) / capture highlights. Never screenshot a slide into
a scene, never make page → fade → page. Rule + automatic check: `core/rules/no-slideshow.md`
(`python -m studio scenecheck <episode> --strict`).

## 3. Quality bar: look before you build
Open two reference examples first and match their density (about one scene per spoken beat, 12-16 scenes per
45 s Short, every scene = one technique + one on-screen event):
- `examples/motion-ainews/scenes.js` (14 MS.K component scenes) and `examples/motion-morph/scenes.js` (one card
  morphing through UI states); for news also `examples/capture-ainews/scenes.js` (source highlights).
- Component list: `styles/motion/CATALOG.md` ("Components"); techniques MV-001..052 in the same file.

## 4. Brief first, then three stills, then the build
1. `python -m studio brief <episode|piece>` → fill `BRIEF.md`: goal, delivery, layout, and the scene table with
   global frame ranges, technique, event and exact numbers for every scene.
2. Show 3 direction stills before the full build: `python -m studio preview <ep> --at <t1>,<t2>,<t3>` (pieces:
   `piece preview --list a,b,c`). Get the look approved (or, in an unattended routine, check them yourself against
   the reference examples).
3. Then the chosen skill's steps; `preview` and `qa` run the anti-slideshow scan (use `--strict` to make it a gate).
Show the user the result before anything is uploaded or posted (upload is private and needs their OK).
