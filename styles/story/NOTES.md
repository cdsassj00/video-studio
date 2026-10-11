# Story style notes (AI images + image-to-video)

Detailed guide for `--style story`. The common steps (topic, facts, script, narration, QA, upload) are in the
root SKILL.md; this file keeps the story-specific details.

Files: `styles/story/*.py` (renderer, sound, shots, thumbnail), `styles/story/prompts/03_shots.md`, `styles/story/SCHEMA.md`.
Run from the shorts-studio folder: `python -m studio <command> episodes/<slug>`.

## 0. Success formula (measured: only this format got 1,000+ views in the first hour)
1. Title + on-screen top title = an everyday object everyone sees + "왜 ~일까?". No event names, no proper nouns, no years, never the answer.
   Good: "비행기 창문은 왜 둥글까?", "금연인데, 비행기 화장실엔 왜 재떨이가 있을까?". Bad: "타이타닉을 구할 수도 있었던 열쇠".
2. The story is the ANSWER, not the hook: one tense true incident that created that design.
3. Reveal = one tiny detail caused it → that is why the object looks like this today.
4. Last action line lands on the viewer: "다음에 ○○하면, ○○를 보세요."
5. Optional short stake in brackets after the title: "(56명의 목숨)".
6. First shot (0-3s) = extreme close-up of that object, present day.

## 1. Topic
Use `core/prompts/01_topic.md`. Offer 3-6 candidates (title, hook, story, reveal, action line, sources), let the user pick.
Reject anything whose answer is common knowledge. Avoid back-to-back topics from the same family.

## 2. Fact check
Research with web sources, write `facts.md` (claim → URL → wording caveat). Disputed cause → hedged wording
("~가 의심됐습니다", "~로 알려져 있습니다"). Never state a contested cause as fact.

## 3. Script (42-48 s at speed 1.2)
`python -m studio new episodes/<slug> --style story` creates the folder. Write `script.txt` with `core/prompts/02_script.md`:
object opening → cold open (time, place) → escalation with human detail and numbers → one-line question →
reveal (plain) → "so today it looks like this" → (aftermath) → action line → quiet closing echo.
Short spoken sentences, numbers written as spoken ("열두 살"), ~230-280 Korean characters.

## 4. Narration — one take
`python -m studio tts <ep>` (env `ELEVENLABS_API_KEY`). Whole script in ONE `/with-timestamps` call, never
stitched. Model `eleven_multilingual_v2`; voice from config (`voice_id`); speed **1.2**
(1.15 felt slow). Writes narration.mp3, alignment.json, words.json, subtitles.json/.srt and prints
sentence timings. Target 42-48 s; if over 50 s, cut sentences or remove pauses (commas create pauses) and rerun.
`--speed 1.25` / `--voice <id>` override. No ElevenLabs? Any TTS that gives word timings works: write
alignment.json in ElevenLabs format, then `tts --words-only`.

## 5. Shot list
`shots --init` makes a skeleton (one shot per sentence). Fill it with `styles/story/prompts/03_shots.md` (schema:
`styles/story/SCHEMA.md`): 12-16 shots of 2-5 s; each `line` = exact consecutive script words; shot 1 type `video`
= object close-up; 4-5 `video` shots at key moments; `overlay` caption (place/year/number); English `prompt`
with era, no text/logos/real faces/gore; `motion_prompt` for video shots; `reveal: true` on the reveal shot,
`flash` on 1-2 impact cuts; optional `sound` events. Then `shots <ep>` times every cut to the pause midpoints
and writes `gen/PROMPTS.md`.

## 6. Visuals (any provider)
- Stills: any image model at **16:9** (Grok Imagine, Midjourney, GPT-image, Gemini/Imagen, Flux, SDXL...).
  Save as `gen/01.jpg`, `gen/02.jpg` ... (png/webp ok). Append the `style_suffix` to every prompt.
- Video shots (optional, looks much better): image-to-video from that still, ~5 s, with `motion_prompt`
  (Grok Imagine, Kling, Runway, Luma, Veo, Pika...). Save as `gen/NN.mp4`. Missing clip → eased push-in.
- Look at every image: regenerate text artifacts, wrong era, logos, gore, real faces.
- Preview without all images: `preview <ep> --at 1,10,20` (gray placeholders) → out/preview/.

## 7. Build
`python -m studio build <ep>` = audio (synth SFX/music bed, ducked under voice, reveal hit kept loud) →
render (fixed 2-line question title with `<y>` yellow key words, 16:9 band over blurred fill, Ken Burns or clip,
word-highlighted subtitles with `subtitle_keywords` in yellow, overlay caption, footer + AI notice, fade out) →
mux (two-pass loudnorm -14 LUFS / TP -1.5, AAC 192k, H.264 Main yuv420p 30fps, +faststart) → thumbnail
(`metadata.thumbnail`) → QA. Individual steps: `step <ep> audio|render|thumb|mux|qa`.

## 8. QA checklist (qa prints it; open out/frames/contact.png)
- 1080x1920, H.264 Main, yuv420p, 30 fps, AAC, faststart, < 60 s (target 42-48 s)
- -14 ±1 LUFS, true peak ≤ -1 dBFS; voice always clear over music; reveal hit audible
- Title not cut off; subtitles readable, not overlapping the overlay; no image text artifacts
- First frame shows the object; last line is the action line; ends ~1 s after the voice with a fade

## 9. Review → upload (private)
Show the mp4 to the user first. After approval: `python -m studio upload <ep>` uploads **private** with
metadata.json + thumbnail, after checking the logged-in channel equals `youtube.channel_id` (config.json or env
`SHORTS_CHANNEL_ID`). First run opens a browser for Google login (`login` does only that). OAuth client: Google
Cloud → enable YouTube Data API v3 → OAuth client "Desktop app" → JSON → path in `youtube.client_secret`.
Set the consent screen to **Production** or the token expires every 7 days. Thumbnail set needs a phone-verified
channel. Publish in Studio (or `--privacy public`). Publish one per day to compare titles.

## 10. YouTube Shopping (optional)
- Product tags cannot be added via the API: add them in Studio → video → Products (or the YouTube app).
- Check the product exists in the Studio product search (paste the Coupang URL or search the title) BEFORE
  building a Short around it. E-books and many items are not taggable. Class101 courses are not taggable.
- Disclosure: on-screen "제품 포함 · 쇼핑 제휴" badge during the product part + first description line.
  Leave the bottom-right of the last shot clear for the product sticker. No Creator Music tracks.
- Story first (40+ s), product only in the last 6-8 s ("이 이야기로 시작하는 책").

## Files per episode
facts.md, script.txt, metadata.json, shots.json, narration.mp3, alignment.json, words.json, subtitles.json/.srt,
gen/PROMPTS.md, gen/NN.jpg(.mp4), build/, out/<slug>.mp4, out/thumb.png, out/frames/, out/qa.json, out/upload-result.json.
