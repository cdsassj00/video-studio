---
name: cinematic-promo
description: >-
  Serious cinematic brand promo Short (9:16, 60-70 s) in the CDSA v7 style: 5-act trailer arc, ~1 s cuts locked to
  narration word timestamps, flat Pretendard Korean type on black with amber/red, orchestral trailer score, silent
  name roll, search-bar ending, one-image storyboard. Use for 시네마틱 홍보영상, 브랜드 홍보 쇼츠, 트레일러풍 광고,
  기관/교육 홍보영상, 진지한 홍보영상, CDSA 홍보영상, cinematic brand promo, trailer-style ad, serious promo shorts.
  Includes a reusable story prompt template and scripts (TTS+timestamps, timeline, cut plan, search ending, mix, STT check, storyboard).
---

> **처음이면 먼저 / New here?** If the user hasn't chosen a video type yet, run the 3 questions in `skills/start-here/SKILL.md` first, then come back.
> video-studio note: run core commands from the repo root as `python3 studio.py ...` (tts, music, qa, upload). The Lemo-Opuscar toolkit is vendored at `templates/vendor/lemo-opuscar` (MIT).
> Scripts live in `skills/cinematic-promo/scripts/` and write only to `CP_WORK` (default `<tmp>/cinematic-promo`). Never write into the plugin folder.

## 0. Brief
Fill `references/story_prompt_template.md` with the user. Only verified facts and numbers; the name roll uses names the user confirmed, in their order.
Read `references/cdsa-v7/scenario.md` (full CDSA example: script, 5 acts, 40-cut table + 5 ending shots, ending) before writing a new one.

## 1. Story arc (5 acts + ending, ~68 s)
| act | time | feeling | content |
|---|---|---|---|
| 1 hook | 0-2 s | cynical | one line twisting the industry ("AI 강사, 참 많습니다.") |
| 2 chaos | 2-15 s | pressure | buzzwords at <1 s per cut, previous word struck through, nailed with one word |
| 3 loss | 15-19 s | quiet | music drops to piano; empathy for giving up |
| 4 turn | 19-43 s | release | solution name huge amber slam; "A가 아닌 B"; 4-hit list; vision lines |
| 5 proof/promise | 43-64 s | trust | silent name roll -> counter + narration -> philosophy -> logo + tagline |
| ending | 3-5 s | action | search-bar shot |

## 2. Tone and look (hard rules)
- Serious, challenging trailer tone. No cute characters, mascots, cartoon style, or avatar of the user.
- Korean text: flat 2D Pretendard Black(900) drawn on top. No 3D-extruded Hangul, no glow, blur, bloom or gradient on text.
- Near-black frames; accents only amber `#F5B942` and red `#E63946`. Backgrounds graded to 50-60% so text always wins.
- Sizes: mid subtitle < big white slam < huge amber slam; shrink if wider than 88% of the frame.
- Emphasis: slam (scale-in 0.14 s + shake + white flash), strike-through, red box, count-up. No CTA except the search ending.

## 3. Narration first, then cuts
1. `lines.json` = one sentence per entry (see `references/cdsa-v7/lines.json`).
2. `python3 scripts/tts_align.py lines.json` -> per-line audio + character timestamps (ElevenLabs `/with-timestamps`, voice Bin `jB1Cifc2UQbq1gR3wnb0` by default; never a cloned owner voice unless asked).
3. `python3 scripts/timeline.py --tempo 1.1 --gaps g1,g2,...` -> `voice.wav` + `tl.json` (word start/end in film time). Put a long gap (CDSA: 2.75 s) before the line that follows the silent roll.
4. Write `cuts.json` (`[line, [word idx], style, src, offset]`), ~1 s per cut, longer only on slam words, then `python3 scripts/plan_cuts.py cuts.json --names "A,B,..."`.
   Every cut starts 0.04 s before its first word. The roll fills the gap: starts 0.3 s after the previous line, ends 0.05 s before the next first word, ~0.30-0.35 s per name, with tick+snare per name and braam on first/last.
5. Render the film page: reference renderer `references/cdsa-v7/film.js` + `index.html` (Lemo-Opuscar canvas film; copy `templates/vendor/lemo-opuscar` to a temp project, `npm install` there, and put the film folder under its `films/`, it imports `/films/_r2/kit.js`). Backgrounds: Blender or AI footage (story / footage looks) when available; otherwise dark motion backgrounds from the motion style.

## 4. Audio
- Score: D minor 100 BPM orchestral trailer (cello ostinato, trombone/timpani braam, tremolo riser, piano, trumpet). Example score with hits placed on cut times: `references/cdsa-v7/music_score.py` (uses `scripts/prod.py` + Lemo sampler; fetch instruments with `vendor/lemo-opuscar/tools/fetch.sh instruments <lib>`).
- `python3 scripts/mix_voice.py --music music.wav` -> narration +16 dB over music while speaking (14 dB sidechain duck, 40 ms look-ahead), loudnorm -14 LUFS; exits 2 if under target.
- Bug lesson: an ffmpeg `afade` with `d=0` (or a fade that starts before the line ends) silently mutes or cuts the end of a line. Never emit zero-length fades; `timeline.py` applies none and warns when audio is shorter than the aligned speech.
- Verify: `python3 scripts/stt_verify.py final.wav lines.json --model small` (faster-whisper); every line >= 0.9 similarity. Re-listen to any BAD line before shipping (base model mishears some words; use small or larger).

## 5. Search-bar ending
`python3 scripts/end_search.py --keyword CDSA --url cdsa.kr --voice end.wav` (voice says "검색창에, CDSA."). Two generic bars (Naver-style green border + green magnifier button; Google-style white pill + blue magnifier inside + 4-colour bar), names as plain text, no official logos, magnifier in both; cursor types the keyword letter by letter with key clicks and clicks each; then "검색창에" + amber keyword slam + red underline + URL, fade out.

## 6. QA and deliverables
- One still per cut at its mid time -> `python3 scripts/storyboard.py stills/` -> single `storyboard.png` (cut no., time range, words). Check overlap, clipping, brightness, and that screen words = heard words.
- Deliver: 9:16 master, 720p mobile copy, `storyboard.png`, scenario doc (script + cut table + filled prompt). Upload private first and send the link.
