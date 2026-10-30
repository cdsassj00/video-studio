---
name: vector-motion
description: >-
  Narrated vertical Shorts (1080x1920) in crisp vector motion graphics: hairline strokes, dimension lines, callouts,
  grids, counters, packets on paths, shape morphs, overshoot easing, match-cuts, Work by AX end card. A style library,
  not one template: blueprint / line-art assembly, isometric flow (bottleneck -> fix), kinetic typography + geometric
  morph, and room for new looks. Use for 벡터 모션그래픽, 선 모션, 설계도 애니메이션, 도면 스타일, 아이소메트릭,
  키네틱 타이포, 기하학 모핑, "Motion Theory 같은 느낌", vector motion graphics Shorts with narration.
  Brief-first: ALWAYS ask the user which style/approach before building. Narration first (ElevenLabs Bin), cuts on
  line timings, STT sync check and full-resolution line-sharpness QA after render.
---
# vector-motion — narrated vector motion Shorts

> **처음이면 먼저 / New here?** If the user hasn't chosen a video type yet, run `skills/start-here/SKILL.md` first.
> Paths below are relative to this skill folder. Pages are plain canvas 2D (no build step); `web/vm.js` is the primitive
> library; `scripts/` holds the pipeline. Work in an episode folder (e.g. `episodes/<name>/`), never inside the skill.

## 0. Ask first (always, before any build)
The owner's standing rule: **every Short starts by asking how to make it.** Ask in Korean, plain words, one message:

**질문 1. 어떤 방식의 모션으로 갈까요?** (show 1-line descriptions, never internal names)
1. 설계도 조립 — 도면 위에서 부품이 선으로 그려지고 치수선·부품번호가 붙으며 완성 (구조·구성요소 설명)
2. 아이소메트릭 흐름 — 작업 조각이 길을 따라 흐르다 막히고, 해결 블록이 들어가며 풀림 (문제→해결, 프로세스)
3. 키네틱 타이포 + 도형 변신 — 원→점 격자→연결망→한 줄로 모양이 바뀌며 문구가 맞물림 (개념·메시지)
4. 섞기 / 새 방식 — 위 장치를 섞거나 새 룩 (예: 회로도, 지도 경로, 기계식 카운터)
**질문 2.** 주제와 꼭 들어갈 한 문장(결론)은? 사실·숫자 출처가 있나요? (없으면 숫자는 "예시"로 표시)
**질문 3.** 길이(기본 30-45초)와 마지막 CTA(댓글 질문 1개 / 없음)?
Do not start rendering until the style is chosen. If the user says "알아서", propose one style + a 3-line beat plan and wait for OK.

## 1. Beat plan (hook -> build -> turn -> payoff -> end card)
| beat | share | rule |
|---|---|---|
| hook | first line, 0-3 s | a question or a tension device on screen in frame 1 (counter running down, part missing, queue piling up) |
| build | 50-60 % | one new visual event per narration line (a part draws on, a packet moves, a shape morphs) |
| turn | 1 line | the thing that changes everything (core starts running, fix block drops in, shapes collapse to one line) |
| payoff | 1 line | the one-sentence conclusion, big type, replaces the hook in the same spot (match-cut) |
| end card | last 2.5-3.5 s | `endCard()`: Work by AX wordmark in a ruled frame + tag line + **at most ONE CTA** (comment question) |
Vary devices between Shorts; do not reuse the same template twice in a row without changing at least the style or the hook device.

## 2. Narration first (hard rules)
1. Write `<ep>/lines.json`: one spoken sentence per entry `{"text", "cap"?, "gap"?, "nocap"?}`. `cap` = on-screen caption if different.
   - **Institution / company names: on screen only** (`cap`, CFG labels), never in `text`.
   - Only verified facts; any illustrative number on screen gets the label "예시" / "개념도 · 실제 사양 아님".
2. `python3 scripts/tts_lines.py <ep>` -> `voice.wav` + `tl.json` (line start/end + word times). Voice **Bin `jB1Cifc2UQbq1gR3wnb0`** (default).
   **Never ssjvoice** (the script refuses it) or another cloned owner voice.
3. Cuts are placed on those timings: in the page use `L(i)` (line start), `Le(i)` (line end), `Wd(i,k)` (word k start). No hard-coded seconds except the first 1.5 s intro and fades.

## 3. Build the page
Copy a template into the episode as `page.html` and edit its `CFG` block + `lines.json` together:
| style | template | narrated | notes |
|---|---|---|---|
| blueprint / line-art assembly | `templates/blueprint.html` | yes (tl.json) | lines: 0 hook, 1 core, 2-5 modules, 6 run, 7 payoff, 8 CTA |
| isometric flow | `templates/isoflow.html` | reference timing (sample 2) | port to tl.json: replace fixed times with `L(i)`, load vm.js with `data-tl` |
| kinetic type + morph | `templates/kinetic.html` | reference timing (sample 3) | same port as above |
Details, palettes and per-style devices: `references/styles.md`. Primitives (`web/vm.js`): `grid, dim, callout, bubble, corners,
counter, packets, poly(draw-on), arc, morph, circlePts, iso/isoBox, ktext(per-char overshoot), fit, caption, endCard, cue`.
New style = new `templates/<style>.html` + a row here and in `references/styles.md`.
Layout rules: keep a clear text lane — leader lines and labels never cross connectors or other text (check with 1:1 crops);
captions sit in a free band; body text >= 26 px, mono labels >= 12 px; odd-width lines on +.5 px.

## 4. Render, sound, QA (one command)
`bash scripts/make.sh <ep> page.html <out.mp4>` runs:
1. `tts_lines.py` (cached per line)  2. `render.mjs` (Playwright, 1080x1920, DPR 1; also writes `cues.json` from `cue()` calls)
3. `audio.py` (synth music bed + SFX on cues)  4. `mix.py` (music ducked, **voice >= +14 dB over music**, -14 LUFS; exits 2 if not)
5. `encode.py` (H.264 crf 14, tune animation)  6. `stt_check.py` (faster-whisper: every line heard, start within ±0.45 s of tl.json after whisper bias)
7. `sharp_qa.py` (all frames 1080x1920; mp4 vs PNG edge energy >= 0.80; writes 1:1 crops to `<ep>/qa/`).
Then **look at the 1:1 crops yourself** (never judge sharpness from a scaled preview) and a contact sheet for overlaps. Fix and re-run before showing.

## 5. Deliver
Show the file to the owner first. Uploads are private, only after he approves; publish only with his OK. One comment CTA max.
Worked example: `examples/agent-blueprint/` (lines.json, page.html, tl.json; render with make.sh into any episode folder). Demo output on the agent box: `episodes/vector-samples/out/sample1_narrated.mp4`.
