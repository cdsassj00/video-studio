---
name: start-here
description: >-
  START HERE for ANY video request, always first — video, Shorts, Reels, TikTok, YouTube, motion graphics, animation,
  explainer, promo / launch / ad video, logo sting, 3D product loop, clip from a hearing, speech or archive footage,
  news Short, subtitles + narration, "make a video from these slides / this PDF / this doc / this link"; 영상, 동영상,
  비디오, 쇼츠, 숏츠, 숏폼, 릴스, 틱톡, 유튜브, 모션그래픽, 애니메이션, 설명 영상, 홍보 영상, 광고 영상, 3D, 로고,
  클립, 잘라서, 자막, 나레이션, 뉴스 쇼츠, 상품 소개, "영상 만들어줘", "이 슬라이드/PDF/자료로 영상 만들어줘". Asks at
  most 3 plain questions, then picks the video-studio skill + style and hands over. Slides and documents are content
  sources only: never animate the slides themselves.
---
# Start here (video-studio router)

Repo root = two folders up from this file (agent box: `/workspace/video-studio`; installed as a Claude Code plugin: `${CLAUDE_PLUGIN_ROOT}`, which holds `templates/`, `core/`, `styles/`; if copied by hand, keep the whole repo next to the skills, never copy `skills/*` alone); every command is
`python -m studio ...` run there. Works in any agent: plain shell + file reads are enough. Tool names like Cursor's
`Shell` / `Read` / `CopyToBox` are optional conveniences, never required.

## 0. Ask the user (plain menu, at most 3 questions)
Skip any question the request already answers (e.g. "매일 AI 뉴스" answers all three). Never show internal names
(skill/style/example folders) to the user. Ask in the user's language; Korean text below.

**질문 1. 어떤 영상을 만들까요?**
1. 주제 설명 쇼츠 — 나레이션으로 한 가지 주제를 쉽게 설명해요. (예: "AI 에이전트가 뭔지 40초로")
2. 매일 AI 뉴스 쇼츠 — 오늘 가장 놀라운 AI 소식 하나를 정리해요. (예: "오늘 AI 뉴스로 하나")
3. 상품 소개 쇼츠 — 상품 링크로 짧은 소개·추천 영상을 만들어요. (예: 쿠팡 상품 링크)
4. 실제 영상 해설 쇼츠 — 연설·청문회·옛 기록영상을 잘라 자막과 해설을 붙여요. (예: "옛날 AI 로봇 시험 영상")
5. 3D 모션 루프 — 로고·제품이 멋지게 움직이는 짧은 반복 영상, 나레이션 없음. (예: "우리 로고 3D 인트로")
6. 자료로 설명 영상 — PDF·슬라이드·문서 내용을 애니메이션으로 다시 풀어요. (예: "이 PDF로 영상")

**질문 2. 어떤 모양으로 만들까요?**
1. 세로 쇼츠 (휴대폰 화면, 1분 이내)
2. 가로 영상 (유튜브 일반 영상, 3~10분)

**질문 3. 어떤 느낌이 좋을까요?** (1·2·3·6번을 고른 경우)
1. 깔끔한 그래픽 애니메이션 — 아이콘·숫자·카드가 움직이며 설명
2. 트윗·기사 화면 캡처 — 실제 출처 화면에 형광펜·확대
3. 손그림 화이트보드 — 손으로 그려지듯 설명
4. 고급 3D 제품 영상 느낌 — 입체 물체가 회전·조립되는 영화 같은 화면
5. 그래프·순위 변화 — 숫자가 시간에 따라 바뀌는 차트
6. 그림책·스토리 — AI가 그린 그림으로 이야기처럼
7. 실사 영상 — 실제 촬영 영상 위에 자막+나레이션
8. 손그림 졸라맨 — 막대 인간이 기계를 만지며 개념을 설명
9. 일러스트+3D 아트 모션 — AI가 그린 수묵·수채 그림 위로 3D 빛·입자·카메라가 한 번에 흐르는 작품 같은 영상
10. 팝업 종이 디오라마 — 카드지가 힌지로 접혀 올라오는 페이퍼크래프트, 틸트시프트 미니어처 느낌
11. 끊김 없는 전환 모션그래픽 (가로 16:9 전용) — 컷 없이 카메라가 화면·창문 속으로 계속 파고들며 장면이 이어지는 HTML 코드 영상, 나레이션 없음(원하면 나중에 추가)

4번(실제 영상 해설)을 고른 경우 질문 3 대신:
1. 자막만 붙이기 — 원본 장면에 한국어 자막
2. 자막 + 마지막 시사점 카드 — 끝에 "이게 왜 중요한지" 한 마디
3. 화면 꽉 채우고 나레이션·음악으로 해설 — 원본은 배경, 내 목소리로 설명

5번(3D 모션 루프)을 고른 경우 질문 3 대신: 1. 평면(2D) 그래픽  2. 입체(3D)

### Internal mapping (agent only — do not show)
| Answer | Skill | Style / preset | Open first |
|---|---|---|---|
| Q1-1 주제 설명 | `narrated-video` | by Q3 | `examples/motion-ainews` |
| Q1-2 AI 뉴스 | `daily-news-shorts` | motion `--preset ainews` (or capture) | `examples/motion-ainews`, `examples/capture-ainews` |
| Q1-3 상품 | `product-shorts` | Q3: 1→motion, 6→story, 7→footage | `examples/story-foilseal` |
| Q1-4 실제 영상 | `clip-shorts` (license gate first) | 4a 자막만 / 4b +시사점 카드 / 4c fill+narration+music | 4a `examples/clip-classic`, 4b `examples/clip-hearing`, 4c `examples/clip-ls3` |
| Q1-5 3D 루프 | `motion-piece` | 2D→piece2d, 3D→piece3d | `examples/pieces` |
| 프리미엄 3D 모션 쇼츠 (광고 훅, "어떻게 만들었지") | `narrated-video` + `templates/fx-presets` | melt / swarm / mito / cascade / scatter | `templates/fx-presets/stills/contact.png` |
| 끊김 없는 원테이크 3D 모션 쇼츠 (카메라 이동 + 모핑 + 나레이션 키워드 반응 + 효과음) | `narrated-video` + `templates/fx-presets/onetake` | one-take camera / reactions / finish pass / SFX | `templates/fx-presets/onetake/README.md` |
| 손그림 라인드로우 설명 쇼츠 (CC0 일러스트) / 떠다니는 3D 아이콘 카드 설명 쇼츠 | `narrated-video` + `templates/anime-seek` | anime.js seek adapter + `assets/vendor` | `templates/anime-seek/README.md` |
| 시네마틱 홍보영상 (브랜드·기관·교육 홍보 쇼츠, 트레일러풍 광고, 진지한 톤, 60-70 s) | `cinematic-promo` | CDSA v7: 5막 트레일러, ~1 s 컷, Pretendard 플랫 타이포, 오케스트라 스코어, 검색창 엔딩 | `skills/cinematic-promo/references/cdsa-v7/scenario.md` |
| 벡터 모션그래픽 쇼츠 (선·도면·아이소메트릭·키네틱 타이포, Motion Theory 느낌, 나레이션+엔딩) — 먼저 어떤 방식으로 만들지 질문 | `vector-motion` | blueprint / isoflow / kinetic / champion 3D orbit (+ new) | `skills/vector-motion/SKILL.md` |
| 일러스트+3D 아트 모션 ("Claude가 HTML로만 만들었다는 그 영상처럼", 수묵·수채·금박 그림 + 3D 빛·입자, 원테이크 카메라, 작품 같은 설명 쇼츠) | `illustration-3d-motion` | 2K AI illustration layers + Three.js + headless frame render | `skills/illustration-3d-motion/SKILL.md` |
| 끊김 없는 전환 모션그래픽 ("버터처럼 부드러운 화면 전환", 컷 없이 화면·창문 속으로 파고들기, 구름·거품으로 덮기, 처음으로 루프, "HTML 코드로 영상") | `seamless-transition-motion` | painted stills + one-take code camera, 16:9, no AI video, no narration by default | `skills/seamless-transition-motion/SKILL.md`, `templates/starter` |
| 팝업 종이 디오라마 / 페이퍼크래프트 (카드지가 힌지로 접혀 올라오는 팝업북, 틸트시프트 매크로) | `papercraft` | popup-3d harness + capture.py `--size reel` | `skills/papercraft/SKILL.md`, `skills/papercraft/VIDEO_STUDIO.md` |
| 손그림 졸라맨 설명 쇼츠/영상 (막대 인간이 기계를 조작하며 개념·제품 기능을 설명, 랜딩 위젯도) | `stick-scene` | widget (landing) / film (Bin 나레이션, Pretendard, 9:16 또는 16:9, 90 px 세이프, −14 LUFS) | `skills/stick-scene/SKILL.md`, `examples/agent-explainer` |
| Q1-6 자료 설명 | `narrated-video` (content only, no slideshow) | Q3 1/2/3 | `examples/motion-morph` |
| Q2-1 / Q2-2 | — | 9:16 <60 s / 16:9 3-10 min | — |
| Q3-1 그래픽 | — | motion (MS.K components) | `examples/motion-ainews`, `examples/motion-morph`, `examples/motion-panicbar` |
| Q3-2 캡처 | — | capture | `examples/capture-ainews` |
| Q3-3 화이트보드 | — | whiteboard | — |
| Q3-4 3D | — | piece3d (narrated) | `examples/narrated-3d` |
| Q3-5 차트 | — | chart | `examples/chart-speedrun` |
| Q3-6 스토리 | — | story | `examples/story-foilseal` |
| Q3-7 실사 | — | footage | — |
| Q3-8 졸라맨 | `stick-scene` | film (default) or widget | `skills/stick-scene/SKILL.md` |
| Q3-9 일러스트+3D 아트 모션 | `illustration-3d-motion` | painted AI layers (2K, rembg) + Three.js one-take camera, bloom, slow-mo shatter, SVG brush text; Bin-style one-take narration | `skills/illustration-3d-motion/SKILL.md`, `references/story-and-shots.md` |
| Q3-10 팝업 종이 디오라마 | `papercraft` | popup-3d + `capture.py --size reel`; real BGM, no paper SFX unless asked | `skills/papercraft/SKILL.md`, `skills/papercraft/VIDEO_STUDIO.md` |
| Q3-11 끊김 없는 전환 모션그래픽 | `seamless-transition-motion` | painted 2K stills + one code camera (Canvas 2D), transitions: push-in through screen/window · tilt-up · cloud cover · panel wipe + motion blur · foam/white cover · white circle → lamp · loop; Playwright frame render + ffmpeg, 16:9 | `skills/seamless-transition-motion/SKILL.md`, `references/transition-catalog.md`, `templates/starter` |
Defaults if the user says "알아서": Q2 세로 쇼츠, Q3 깔끔한 그래픽.

## 1. Route (input × goal → skill + style)
| Input / material | Goal | Skill | Style (+preset) |
|---|---|---|---|
| a topic, news link, article, facts | narrated Short (9:16, < 60 s) | `narrated-video` | motion (`--preset ainews` for AI news) or capture (quotes from sources) |
| daily AI news (routine) | daily Short | `daily-news-shorts` | motion `--preset ainews` |
| **slides / PDF / doc / notes / a deck** | explainer video or Short | `narrated-video` | motion (MS.K components) · whiteboard (draw-on) · capture (quote highlights) — **never the slides as pages** |
| how-it-works / history / principle | explainer (Short or 16:9 3-10 min) | `narrated-video` | whiteboard · motion · scrapbook · story (generated images) |
| numbers over time, ranking | chart video | `narrated-video` | chart |
| product / affiliate link | product Short | `product-shorts` | footage · story · motion |
| brand / institution / course to promote, serious trailer tone | cinematic promo Short (9:16, 60-70 s) | `cinematic-promo` | CDSA v7 trailer recipe |
| topic / trend explained with premium 3D (three.js product-film look, narration) | narrated 3D Short (9:16, < 60 s) | `narrated-video` | piece3d (narrated) — open `examples/narrated-3d` first |
| logo, brand loop, UI launch shot, no narration | motion piece (1:1 / 9:16 / 16:9 loop) | `motion-piece` | piece2d / piece3d |
| a concept to show as a moving painting (AI illustration layers + 3D light, particles, one-take camera, hero shatter) | art-piece narrated Short or 16:9 film | `illustration-3d-motion` | starter `skills/illustration-3d-motion/templates/starter` |
| a seamless one-take motion graphic where each scene flows into the next (push through a screen/window, cloud or foam cover, loop back; "HTML로 만든 끊김 없는 전환") | silent 16:9 motion graphic, 30-40 s (add narration later if asked) | `seamless-transition-motion` | starter `skills/seamless-transition-motion/templates/starter` |
| a place or idea that should look like a handmade pop-up book / paper diorama (팝업, 페이퍼크래프트, 종이 디오라마) | narrated papercraft Short or 16:9 film | `papercraft` | `skills/papercraft/VIDEO_STUDIO.md` |
| a concept or product feature to show as a hand-drawn stick figure (졸라맨, 막대 인간) | narrated stick-scene Short or 16:9 film, or a landing-page widget | `stick-scene` | film (Bin, Pretendard) / widget |
| a real recording someone else filmed (hearing, speech, NASA, archive) | clip Short with Korean subtitles | `clip-shorts` | — (license gate first) |
| an article about motion / video technique | improve the studio | `ingest-article` | — |
Unsure between two rows: use the plain menu in section 0 (never more than 3 questions) and go.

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
