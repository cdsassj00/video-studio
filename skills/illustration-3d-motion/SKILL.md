---
name: illustration-3d-motion
description: >-
  Illustration + 3D art motion video (일러스트+3D 아트 모션): painted AI illustration layers combined with HTML/JS and
  Three.js in one continuous camera take, rendered frame by frame in headless Chromium, with one-take narration,
  ducked BGM and frame-synced SFX. Use for an art-piece explainer Short ("how a transformer works", "how X happens
  inside Y"), an ink/watercolor/gold-leaf story, or any request like "Claude made this with only HTML, make one like
  it", "일러스트랑 3D 섞어서 작품처럼", "수묵화 느낌 3D 모션". Not for slides, stock footage or plain icon motion.
---
# Illustration + 3D art motion (일러스트+3D 아트 모션)

> Inside the video-studio repo, any video request starts at `skills/start-here/SKILL.md`. This skill is its option
> "일러스트+3D 아트 모션". It also works on its own: copy this folder anywhere; paths below are relative to it.

**What it makes:** a 9:16 (or 16:9) narrated video, 30-60 s, that looks like a moving painting. Painted AI
illustrations (paper, sky, buildings, ink, ornaments) are layers. Three.js adds a 3D world with light, particles and a
camera that never cuts. HTML/SVG adds brush-drawn titles and subtitles. One hero moment, such as a shatter in slow
motion, is the climax.

**Why it works:** the pictures come from an image model, so they look hand-made. The motion comes from code, so it
is exact, repeatable and synced to the voice. Every frame is a pure function of time `t`. The same `t` always gives
the same picture, so you can render frame 812 alone, fix it, and render again.

Everything below is generic. Your channel's colours, fonts, voice and end card go in `channel.json` (see
`templates/starter/channel.example.json`), never in the code.

## Folder map
```
skills/illustration-3d-motion/
  SKILL.md                       this file (the whole method)
  references/pitfalls.md         rules learned the hard way, each with its fix and its check
  references/story-and-shots.md  shot-list template + a worked example (a 48 s transformer explainer)
  templates/starter/             minimal working piece: index.html, assets.example.json, channel.example.json
  scripts/                       gen_image.py, prep_assets.py, tts.py, music_gen.py, sfx_gen.py,
                                 render.mjs, check.mjs, mix.py, qa_check.py, frame_check.py, sheet.sh, make.sh
```

## Needs
Node 18+, Python 3.10+, ffmpeg, `pip install rembg pillow numpy requests fonttools brotli`, and
`cd scripts && npm install && npx playwright install chromium`. API keys in env vars: `OPENROUTER_API_KEY`
(illustrations), `ELEVENLABS_API_KEY` (voice, music, SFX). No GPU needed: about 0.2 s per 1080x1920 frame on 6 CPU
workers, so a 48 s Short renders in about 5 minutes.

## The method, step by step

### 1. Story and shot list (15 min, before any code)
Fill `references/story-and-shots.md`. One idea, told as a journey a viewer can picture:
- **Hook by 2 s:** a question on screen and in the voice ("이 한 글자가 답이 되기까지 AI 안에서는?"). Frame 0 already
  shows something moving. Never open on an empty background.
- **One metaphor carries the whole video** (a word becomes a glowing orb that travels up a tower). Every
  technical step maps to something visible: closeness = similarity, beam thickness = attention, floors = layers.
- **One hero moment** about 70-75 % of the way in (shatter, burst, transformation), with a slow-motion ramp.
- **Last line is a one-sentence takeaway**, narrated and drawn on screen. Then a 3 s end card.
- Plain words. At most 1-2 numbers. Explain a jargon word only once, the moment it appears.
- Write the script as one line per sentence, about 7 Korean characters per second. 300 characters is about 45 s.

The shot list has one row per beat: time, what we see, technique, camera, sound cue. Aim for a new on-screen event
every 1-2 s.

### 2. Illustration layers at native resolution
Plan 4-7 layers: a background for each world (paper, sky or cosmos), one or two hero objects (tower, gate,
creature), ink or ornament pieces (splash, clouds, brush ring). Generate them **at 2K natively**:
```
python scripts/gen_image.py raw/cosmos.png "Vertical painted ink-and-watercolor cosmos, deep indigo washes, gold leaf specks, warm gold haze in the centre, paper grain, no text" --ar 9:16 --size 2K
python scripts/gen_image.py raw/tower.png  "A tall translucent tower of stacked glass floors with gold rings, painted concept art, isolated on a pure white background, no text" --ar 9:16
python scripts/gen_image.py raw/ink.png    "One large black sumi ink splash with splatter, on pure white, no text" --ar 1:1
```
- 9:16 at 2K gives 1536x2752, enough for 1080x1920 plus camera moves. The script refuses images under 1080 px.
  **Never upscale a 720x1280 image**: it looks soft next to sharp code-drawn text and particles.
- Same medium and palette words in every prompt so layers match. Always write "no text".
- Anything you will cut out: "isolated on a pure white background". Backgrounds: "lots of empty space in the centre"
  so titles and 3D objects can sit on top.
- If your agent has its own image tool, use it with the same rules; check the pixel size before using the result.

### 3. Cut out and prepare
Copy `templates/starter/` to your piece folder and write `assets.json` (see `assets.example.json`):
- `"cut": "rembg"` for painted objects on white (tower, creature, clouds): AI matting keeps soft edges.
- `"cut": "white"` for black or coloured ink on white (splash, brush ring): white becomes transparent and the colour is
  un-premultiplied, so ink stays crisp and gold stays gold.
- `"fit"` sets the maximum size. Backgrounds used for parallax get about 1.33x the frame.
```
python scripts/prep_assets.py pieces/my-piece
```
It writes `layers/` and one `assets.js` holding every image, the subset fonts, the word timings and `channel.json`, all as
data URIs. File URLs would break WebGL textures and CSS masks in headless Chromium.

### 4. Narration first (it is the clock)
```
python scripts/tts.py pieces/my-piece --voice <voice_id>          # one call = one continuous take
python scripts/tts.py pieces/my-piece --voice <voice_id> --cut 25.95-27.15   # remove a dead pause it reported
```
- The whole script goes to ElevenLabs `/with-timestamps` in **one** request. Never stitch sentence files: the tone
  and breath change at every seam.
- It prints pauses longer than 0.8 s. Cut them so the pace stays brisk.
- `words.json` (each word with its start and end time) drives the timeline, the subtitles and the cues.
- In the video-studio repo, `python -m studio tts <episode>` is the same one-take call.

### 5. Build the scene (`index.html`): every frame = f(t)
Start from `templates/starter/index.html`. It already has every part below working.
1. **Timeline object `T`:** one entry per beat, copied from `words.json` times (`T.burst = time of the word "뽑혀요"`).
   Never guess times.
2. **Layers, back to front:** painted paper (DOM) → a 2D canvas for ripples and dust → a WebGL canvas (Three.js) →
   a second paper layer for the ending → SVG text → subtitles → a white flash div.
3. **Painted background inside Three.js:** a full-screen quad whose UV offset follows the camera. That gives cheap,
   seamless parallax. Darken it to about 45-80 % so glow reads on top.
4. **3D content:** point clouds (`pointCloud`, additive soft dots), orbs (sphere + additive halo sprite), beams (curved
   `TubeGeometry` rebuilt each frame, radius = strength), cut-out paintings as billboards far behind for parallax.
5. **Camera = one continuous take:** one function per segment (`camSeg`), joined with smoothstep blends over 0.8-1.2 s
   (`camAt`). Portrait frames are narrow: stack things vertically and keep the whole group inside about ±5 units
   at 20 units distance.
6. **Bloom:** `UnrealBloomPass(strength .6, radius .4, threshold .78)`. Start there; raise only with a reason.
   **Labels are drawn in `labelScene` after the bloom pass**, so glow never covers words.
7. **Hero shatter:** instanced shards + sparks + a shockwave sprite. Time inside the burst is `tau(t)`, the integral
   of a speed curve 1 → 0.12 → 1.6. That gives real slow motion and is still a pure function of t. Lower the bloom
   during the burst. The white flash comes about 0.8 s **after** the burst, never on its first frames.
8. **Ink and paper transitions:** an ink-splash image used as a growing CSS mask reveals the 3D world from the paper;
   multiply-blend ink on paper. Brush text is SVG `<text>` with `stroke-dasharray` drawn on, then filled.
9. **Determinism rules:** no `Date.now`, `performance.now`, `Math.random`, CSS transitions or timers inside `renderAt`.
   Use `hash()` / `rng(seed)`. No state carried from the previous frame.
10. **`window.META.cues`:** `{t, kind, gain}` at every visual event (ink drop, beam, ping, shatter, stamp). The mixer
    places each sound 1 frame later.

After every edit, run `node scripts/check.mjs pieces/my-piece 0 5 12 20 30 40`. It catches errors in seconds;
a broken page otherwise costs a 3-minute render timeout.

### 6. Look before the full render
```
node scripts/render.mjs pieces/my-piece --fmt vt --scale 0.5 --step 30 --workers 6 --tag look
ffmpeg -pattern_type glob -i 'pieces/my-piece/out/vt_look/frames/*.png' -vf "scale=180:320,tile=10x5" -frames:v 1 look.png
```
That is one frame per second at half size, about 15 s. Open the sheet, write numbered notes with times, fix the top
ones, repeat. Then look at 4-5 key frames at full size; small problems hide in thumbnails.

### 7. Full render, sound, mux
```
node scripts/render.mjs pieces/my-piece --fmt vt --workers 6 --tag final                       # PNG per frame -> silent mp4
python scripts/music_gen.py pieces/my-piece/bgm.mp3 50 "<genre, instruments, BPM, no vocals, space for speech, gentle end>"
python scripts/sfx_gen.py pieces/my-piece/sfx
python scripts/mix.py pieces/my-piece --video pieces/my-piece/out/vt_final/my-piece_vt_silent.mp4 \
       --music pieces/my-piece/bgm.mp3 --sfx pieces/my-piece/sfx --out final/my.mp4              # also writes final/my_m720.mp4
```
The render resumes: delete only the frames you changed and rerun the same command. `mix.py` keeps the voice
untouched, so lines never overlap. Music sits about 18 dB under the voice and fades to silence over the last 3 s. It
normalises to -14 LUFS and true peak -2 dBTP at 48 kHz, and encodes H.264 Main with faststart. `make.sh` chains
prep → check → render → mix → QA.

### 8. QA gates (all must pass before anyone sees it)
1. **Delivered file:** `python scripts/qa_check.py final/my.mp4`: size, 30 fps, frames = duration x fps, < 60 s,
   H.264 Main yuv420p, AAC 48 kHz, **-14 ±1 LUFS, true peak ≤ -1.5 dBTP**, audio = video length, faststart.
   In video-studio: `core.qa.check_video` (same checks plus a contact sheet).
2. **Hero frames:** `python scripts/frame_check.py final/my.mp4 --white <burst_t>:0.5`: under 15 % near-white pixels
   in every burst frame (the window ends before the deliberate flash starts to ramp up).
3. **Anti-slideshow:** in video-studio, write a `scenes.js` manifest (one `{id, label, tech, kind:[events]}` per beat)
   and run `python -m studio scenecheck --strict scenes.js`. Every scene needs a technique and an on-screen event.
   Outside the repo, check the same rule by hand against the shot list.
4. **Critique ≥ 8/10:** `bash scripts/sheet.sh final/my.mp4 review`, then score against `references/pitfalls.md`
   plus hook (by 2 s?), readability (every label and subtitle readable on a phone?), density (an event every 1-2 s?),
   payoff (does the hero land, is the takeaway on screen?). Do numbered rounds: ten notes with times, fix the top
   five, re-render the touched frames. Stop at ≥ 8 or after 3 rounds and report what is still weak. In video-studio,
   `python -m studio critique <target> --score N --defect ...` records the round.
5. Show the `_m720` preview to the person who asked. Upload (private) or post only after their OK.

## Rules (short form; details, causes and checks in `references/pitfalls.md`)
- Native 2K art; never upscale. Short side ≥ 1080 px or regenerate.
- Glow never covers words: labels drawn after bloom, halo radius smaller than the gap to the label, no label inside
  a thick beam's path.
- A burst's first frames are not mostly white: lower bloom during the burst, keep the flash ≥ 0.8 s later, and run
  `frame_check --white`.
- Faded labels do not drift around: a label is either readable or gone (opacity 0). Never leave 10-35 % ghosts of
  near-camera labels floating over the next scene, and never put them behind a title.
- One idea per beat; text holds still while it is being read (0.3 s per word + 0.5 s).
- Subtitles inside the 90 px safe margin and above the bottom 300 px (platform UI). Hide them when the same words are
  drawn as calligraphy.
- Narration is one take; music fades out at the end; SFX 1 frame after the visual event.
