# Narrated video recipe (full reference)

The full step-by-step for narrated videos on the video-studio core. Skills `narrated-video`, `daily-news-shorts`
and `product-shorts` point here. Shared rules: `core/rules/`.


Run commands from the repo root: `python -m studio <command> ...`
(Windows: `py -m studio ...`). Episodes go in `episodes/<slug>/`. `python -m studio --help` lists all commands.
Style deep-dives: `styles/<style>/NOTES.md` (motion also `CATALOG.md`). First time on a machine:
`pip install -r requirements.txt`, `npm install` (+ `npx playwright install chromium` if no Chromium), copy
`config.example.json` to `config.json`, then `python -m studio doctor`.

## Step 0. Ask two questions (always, before any work)
Exception: a saved routine or an explicit request that already names format and style (e.g. the daily AI-news
Short = `shorts` + `motion --preset ainews`, or `capture` when the routine asks for the capture look) — skip the questions and follow "AI-news Shorts" below.
**Question 1 — format.** Run `python -m studio formats` and ask:

| Format | Size | Length | Layout |
|---|---|---|---|
| `shorts` | 9:16, 1080x1920 | ≤ 60 s (target 42-48 s) | fixed title on top, 16:9 stage in the middle, subtitles below, footer |
| `landscape` | 16:9, 1920x1080 | about 3-10 min | full-frame visual, word-timed subtitles at the bottom (key words highlighted), chapter title top-left, small channel bug; 1280x720 thumbnail; YouTube chapters in the description |

Recommend: one surprising story, one number, one "왜 ~일까?" → **shorts**. Tutorials, how-to, explaining AI
tools or a work process, comparisons with several parts, anything that needs more than one minute → **landscape**.

**Question 2 — style.** Run `python -m studio styles --format <format>` and ask:

| Style | One line | Fits |
|---|---|---|
| `story` | A true story told with AI image/video shots + narration (cinematic) | an object with a true story behind it, people and events, mood. Images/clips: `GenerateImage` / `GenerateVideo` are first-party tools in the `cursor` namespace — find them with GetDynamicTools (namespace `cursor`, pattern `Generate`) and call via CallDynamicTool; if they are not listed in this session, pick motion/footage instead |
| `motion` | Animated diagrams, lines, numbers and dots on a dark blueprint (no AI images) | how something works, a process, before/after, cause → effect, things you should not show literally |
| `whiteboard` | Marker drawings and handwriting appear stroke by stroke on white paper, optional hand | concepts, tutorials, step-by-step processes, AI/work how-tos, calm explainers |
| `scrapbook` | Paper page with engraved cutouts, tape, stamps and typewriter text | history, inventions, people and events from the past, timelines, documentary tone |
| `chart` | Numbers as an animated chart; beat only, or narration + subtitles | rankings, growth, records, comparisons where the number is the star |
| `capture` | Real articles, company announcements, official statements and X posts re-typeset as clean light cards on a dark backdrop; the spoken sentence gets a yellow highlighter swipe while the camera zooms in, cards stack in, a source label is always on screen (no screenshots, no logos) | news, announcements, controversies — anything where "who said exactly what" builds trust (AI news, official responses, comparing reports) |
| `footage` | Real stock video per shot from Pexels/Pixabay by English keywords; AI stills fill what stock cannot show (hybrid) | modern everyday scenes, objects, cities, nature, office/work/AI-at-desk scenes. Weak for specific historical events or past eras (use AI fallback shots). Reuse-content risk: always original narration + subtitles + editing, mix in motion/AI shots |

Recommend from the topic; if no image generator is available (check GenerateImage/GenerateVideo first), steer away from story (footage needs none, but
past eras need AI fallback stills). footage needs env `PEXELS_API_KEY` and/or `PIXABAY_API_KEY`. For landscape, whiteboard
and motion are the easiest to sustain for minutes; chart in landscape needs a `_wide` chart design
(`speedrun_wide` exists). Then create the episode:
`python -m studio new episodes/<slug> --format <shorts|landscape> --style <style>` (writes both into
`episode.json`). Reuse narration for a second style: `new episodes/<slug>-wb --style whiteboard --from episodes/<slug>`.
Cut a short out of a long narration: `python -m studio excerpt episodes/<long> episodes/<short> --words 120-185 --format shorts`.

## Common steps (every narrated style)
1. **Topic**: `core/prompts/01_topic.md`. Offer 3-6 candidates and let the user choose. Shorts: title = an
   everyday object + "왜 ~일까?" (no event names, years or the answer). Landscape: a clear promise
   ("~ 한 번에 정리", "~하는 법 5단계") and a chapter plan of 3-6 parts.
2. **Facts**: research with web sources; `facts.md` = claim → source URL → wording caveat. Hedge disputed points
   ("~로 알려져 있습니다"). Never state a contested cause as fact.
3. **Script** (`script.txt`):
   - shorts (`core/prompts/02_script.md`): object opening → cold open → escalation → question → reveal → why it
     looks like this today → action line → quiet echo. 230-280 Korean characters, target 42-48 s.
   - landscape (`core/prompts/02_script_landscape.md`): hook in the first 15 s → intro → 3-6 chapters → summary
     → CTA. Chapter headings are lines `# 제목`; they are not spoken and become the on-screen chapter tag and the
     YouTube chapters. About 330-380 characters per minute.
4. **Metadata** (`metadata.json`, `core/prompts/04_metadata.md`): `title` (shorts: with #Shorts; landscape:
   without), `video_title_lines` (2 lines, `<y>…</y>` = key phrase; landscape shows them as an opening title card),
   `subtitle_keywords`, description with sources (landscape: put `{chapters}` where the chapter list goes), tags.
5. **Narration**: `python -m studio tts episodes/<slug>` — ElevenLabs, voice from config (`voice_id`), needs env
   `ELEVENLABS_API_KEY`. Shorts: the whole script in one `/with-timestamps` call, then **pause trimming** (config
   `tts_trim_pauses`, default shorts 0.3 s, landscape off): every silence between words/sentences is cut to 0.3 s,
   word timings re-synced exactly, originals kept as `narration.orig.mp3` + `alignment.orig.json` (`--trim 0.25`,
   `--no-trim`, `--trim-only` re-trims without a new API call). Speed 1.2 is ElevenLabs' maximum; trimming takes a
   49 s take to ~43 s. Landscape: one call per chapter
   (split further at sentences above `tts_chunk_chars`), same voice/settings/seed and request stitching for a
   consistent voice; chunks are joined with short gaps and word timings offset exactly. Writes narration.mp3,
   alignment.json, words.json, subtitles.json/.srt and, for landscape, chapters.json + the chapter block in the
   description. Ask the user for a voice if none is configured. Shorts over 50 s → cut and rerun.
6. **Chapters** (landscape): `python -m studio chapters episodes/<slug>` prints `00:00 제목` lines and checks
   YouTube's rules (≥ 3 chapters, first at 00:00, each ≥ 10 s); it rewrites the description block idempotently.
7. **Music (BGM)**: on by default for shorts (config `"music": {"shorts": true, "landscape": false}`; episode.json
   `"music": false|true|{"prompt": "..."}`; `build --no-music` for one build; never for chart or without narration).
   `build` runs it automatically; run `python -m studio music episodes/<slug>` first to hear the track
   (`--force` = new take, `--prompt "..."` = one-off prompt, `--synth` = skip the API). ElevenLabs `/v1/music`
   (env `ELEVENLABS_API_KEY`), plain prompt + `force_instrumental`, length = narration + 1 s, cached as `music.mp3` +
   `music.json` (reused while prompt and length match). Mood: episode.json `music_mood` = `ainews` (tense tech-news
   pulse, 116 BPM; set by the ainews preset), `explainer`, `story`, `calm`, `documentary` (default per style).
   A take that goes silent early gets one retry, then the tail is filled by crossfading earlier bars; if the API
   fails, a synthesized bed in the same mood is used (the next build retries the API).
   Mix (`core/music.py`): sidechain ducking keyed on the narration — music ~22 dB under the voice while it speaks,
   rising to ~-12 dB in pauses and ~-6 dB after the last word, fading with the video; SFX stay; canvas styles
   mute their own musical beds (pad/drone/ostinato/warm/plucks/musicbox) while BGM is on. Measured levels →
   `build/music_mix.json` (check `music_under_voice_db` ≈ -20…-24). Then the master loudnorm (-14 LUFS / TP -1.5).

## Style branch
Canvas styles (motion, whiteboard, scrapbook, capture, chart) use the same stage units in both formats, so a storyboard
written for shorts also renders in landscape; in landscape keep key content inside stage y 80..440 and away from
the chapter tag (top-left).
### story
1. `python -m studio shots episodes/<slug> --init`, fill `shots.json` with `styles/story/prompts/03_shots.md`
   (schema `styles/story/SCHEMA.md`): shorts 12-16 shots; landscape about 10-14 shots per minute. Shot 1 = the
   object/hook, video shots at key moments, English prompts, no text/logos/real faces/gore.
2. `python -m studio shots episodes/<slug>` times cuts to the narration and writes `gen/PROMPTS.md`.
3. Generate 16:9 stills `gen/NN.jpg` and optional ~5 s image-to-video clips `gen/NN.mp4`. Check every image.
4. Preview: `python -m studio preview episodes/<slug> --at 1,10,20,30,40`.
### motion
0. Reusable components `MS.K` (formSubmit, cityPin, nightClock, envelopeIn, quoteBubble, senderReveal, browserGrid,
   recordFlash, versus, folderDrop/spamDrop, dateCounter, policeStamp, cableSnap, questionButton, commentPoll) and the
   PLAN builder (`scenes: (M) => M.planScenes(PLAN)`, time specs `'s3' 'e3' 'm3' 'w44' '단어' +0.2`): CATALOG.md
   "Components". Presets: `new ... --style motion --preset ainews` (`--preset list`).
1. Storyboard `scenes.js` (template from `new`; example `examples/motion-panicbar/`): one scene per spoken beat,
   start times from words (`M.w('단어')`), one idea per scene, a technique from `styles/motion/CATALOG.md`, a
   transition, impact moments as hits. Pure functions of time. People = dots; no injury.
2. `sound.json`: synthesized beds + hits keyed to words/scenes (`w:`, `s:`, `e:`, `k:<scene id>` = impact time; see `styles/motion/NOTES.md`).
3. Preview: `python -m studio preview episodes/<slug> --at 24`, then dense checks around transitions.
### whiteboard
1. `scenes.js` from `templates/whiteboard/`: inside each scene build the drawing with
   `WB.seq(g, lt, [[start, dur, (p) => WB.write/shape/arrow/...(g, ..., p)]])` timed to words; `WB.hand(g, tip)`
   for the marker hand. Handwriting ≤ 12 syllables per line. API and patterns: `styles/whiteboard/NOTES.md`.
2. `sound.json`: `pad` bed, `scribble` hits (one per drawn item), `marker` bed for long drawings, `pop`/`sparkle`.
3. Preview as for motion.
### scrapbook
1. `scenes.js` from `templates/scrapbook/`: 2-4 `SB.cutout` shapes + one text element per scene
   (`SB.typewriter`, `SB.label`, `SB.headline`, `SB.stamp`, `SB.photo`). API: `styles/scrapbook/NOTES.md`.
2. `sound.json`: `musicbox` bed, `typing` bed under typed text, `thunk` when a cutout lands, `tape`, `paper`, `ding`.
3. Preview as for motion.
### capture
1. **Collect the sentences first** (`facts.md`): for every spoken beat, the exact source sentence that backs it —
   copy-paste from the article / company post / statement (keep ’ “ ” and punctuation), with outlet, author, date,
   link. Quotes are verbatim; skipped text becomes a separate `'[…]'` paragraph, never a silent cut. Prefer the
   primary source (company report, police statement) and use articles for the headline / reaction.
2. **X posts**: only real posts fetched with the `x` namespace (`search_posts_all` to find, `get_posts_by_id` with
   `tweet.fields: note_tweet,created_at,public_metrics,entities` for the full long text). Name, handle, text and date
   exactly as returned; metrics only as fetched + `metricsNote` with the fetch time (KST). Nothing verifiable → no
   tweet card. No profile pictures (the card draws an initial), no platform logo.
3. `scenes.js` from `templates/capture/` (example `examples/capture-ainews/`): `CARDS` = `article` (outlet as plain
   text, headline, deck, byline, date, body), `blog` (company announcement / report), `statement` (press release),
   `quote` (one official quote), `tweet`; then `scenes: (M) => CAP.scenes(M, [...])` with one item per beat:
   `{ start, source, card, cont, marks: [{ text, at, kr, en }] }`. `text` = exact substring on the card (highlighter +
   camera zoom); `kr` = Korean translation chip; `en` = the short original phrase kept under it; `cont: true` keeps
   the same card and scrolls on; a new card stacks in from below; finish with `{ fan: [cards...], kr }`. API: `styles/capture/NOTES.md`.
4. `sound.json`: `paper` + short `whoosh` when a card stacks in, `scribble` (0.5 s) at each highlight, a soft `pop`
   when the chip lands, beds like motion. Reusing an existing narration: `new <slug>-capture --style capture --from <slug>`.
5. Preview: `preview --at 24`, then full stills (`node core/web/render.mjs <ep>/build/web <dir> --stills t,..`):
   the highlight sits in the upper stage, chip and subtitles don't cover it, every card string matches facts.md.
### chart
1. **Data first**: fill `data.csv` (item, value, unit, date/period, source, note). Show the table to the user and
   get it confirmed BEFORE building. Only sourced numbers; never invent in-between values.
2. Agree the punchline (last 5 s comparison) and a question title for the first 2 s.
3. Edit `chart.html` (from `--chart speedrun|weekly|nvidia|context`; landscape picks `<name>_wide.html`, today
   `speedrun_wide`): pure `draw(ctx, t)`, honest scales, source footnote. Shorts: keep the bottom ~300 px and the
   right-hand button column free. Landscape: see "Landscape" in `styles/chart/NOTES.md`.
4. Mode in `episode.json`: `"narration": false` = beat only (default); `true` = narrated (run tts first),
   word-timed subtitles; `"stretch": true` maps the timeline onto the narration; `NARR.w('단어')` syncs to words.
5. Preview: `python -m studio preview episodes/<slug> --at 1,6,13,17,24` and fix overlaps before rendering.

### footage
1. `shots <ep> --init`, then per shot: English `query` (+ `alt_queries`), `require` words (relevance filter),
   `source` auto|stock|ai, `fallback_image` (+ `fallback_clip`) = AI still for scenes stock cannot show (past eras,
   specific events). Full schema and rules: `styles/footage/NOTES.md`. Then `shots <ep>` to time the cuts.
2. `python -m studio footage <ep>`: Pexels videos → Pixabay videos → photos → AI fallback; HD (not 4K), no clip
   reused, cached searches; writes `gen/stock_manifest.json` (site, id, author, page, license), the credits block
   in metadata.json description, and `out/stock_sheet.png`.
3. Open `out/stock_sheet.png` and reject every irrelevant pick (add `site:id` to `skip`, tighten `require`, or
   `source: "ai"`), rerun `footage` (only changed shots re-pick). No faces into the camera on the hook/ending,
   no text in frame, no era mismatch.
4. Preview as for story; build. Footer says stock (+ AI when hybrid) automatically.

## AI-news Shorts (preset `ainews`, daily routine)
Look: `examples/motion-ainews` (dark blueprint, browser windows, AI chip + cursor, stamps; footer
"AI 뉴스 · Work by AX / ※ 그래픽은 이해를 돕기 위한 재구성입니다"). Steps:
1. **Pick**: the most surprising, genuinely new AI story of the last 24-48 h for a general Korean audience (web
   search + X news). Check the channel's recent uploads; avoid repeating a topic or the same scene structure twice in a row.
2. **Verify**: every fact, number and date against **at least two independent reputable sources** (primary source —
   company post, official statement, paper — first; articles quoting each other count once). Confirm the event date is
   current. Sources disagree → drop the number or hedge. Include the other side's explanation if there is one.
   `facts.md` (preset template has source-1 / source-2 columns).
3. **Script** (230-300 chars, ~42-48 s after trimming): a dramatic, slightly exaggerated hook in the first 2 s
   ("AI가, 경찰에 가짜 살인 제보를 보냈습니다.") — dramatic wording, true facts. Then when/where → what happened (1-2
   details) → twist (who/what) → why / their explanation → result + one number → response → a question to the
   viewer + "댓글로 알려주세요.".
4. **Metadata**: title short and curiosity-driven, no answer, with #Shorts ("AI가 한밤중에 경찰에 보낸 것 #Shorts");
   description **starts with the sources: name, link, date**, then the summary, the question, the graphics notice.
5. `new episodes/<slug> --style motion --preset ainews` → `tts` (pause trim automatic) → `music` (tense news pulse,
   automatic in build) → edit `TEXT` + `PLAN` in
   scenes.js (swap components to fit the story, one idea per scene, 12-16 scenes) → `preview --at 24` (check text
   lengths, nothing under the subtitles) → `build` → QA → upload **private** (the routine's saved instruction or the
   user's OK covers private uploads only) and send the link; the user publishes in Studio. Never make it public.
6. **Capture variant** (`--style capture`, example `examples/capture-ainews`): same pick/verify/script/metadata steps;
   the sources ARE the visuals — follow "### capture" (verbatim sentences, X posts only via the x tools). Footer in
   `episode.json`: `["AI 뉴스 · Work by AX", "※ 출처 문장을 그대로 옮겨 재구성한 화면입니다 (캡처 아님)"]`.

## Common render → QA → review → upload
1. `python -m studio build episodes/<slug>` → `out/<slug>.mp4`, thumbnail (`out/thumb.png` 1080x1920 for shorts,
   `out/thumb.jpg` 1280x720 for landscape), `out/frames/contact.png`, `out/qa.json`. Music (step 7, shorts default)
   is mixed in before the master; two-pass loudnorm to -14 LUFS / TP -1.5 (re-run with a lower TP target if AAC
   pushes the true peak over), H.264 Main yuv420p 30 fps, AAC 48 kHz, +faststart. Remix audio only (new music or
   levels, no re-render): `python -m studio step episodes/<slug> mux` then `qa`. Canvas styles render with 2 browser
   pages by default (`--workers N`); run at most two builds at once. Motion-type renders run at roughly 12 fps
   (about 2.5 min per minute of video in landscape) — preview first.
2. QA runs automatically (`python -m studio qa`): resolution for the format, codec/profile, 30 fps, duration vs the
   intended length (60 s maximum only for shorts), decoded frame count, audio = video length, loudness, true
   peak, faststart, thumbnail size, chapters (landscape). Any `[!!]` = fix and rebuild. Open `contact.png`: title /
   chapter tag not cut, subtitles readable and not covering key content, first frame shows the hook, last line is
   the action line / CTA, ends with a fade.
3. Show the MP4 to the user. Upload only after they approve: `python -m studio upload episodes/<slug>` uploads
   **private** and aborts if the logged-in channel differs from `youtube.channel_id` in config.json. The user
   publishes in Studio.
4. Optional cross-post: `python -m studio crosspost episodes/<slug>` writes `out/crosspost.json`. Posting through
   a scheduler is public and immediate: confirm accounts and the exact caption with the user first.

## Rules that apply to every format and style
- One idea per moment; the question/hook first (2 s in shorts, 15 s in landscape); payoff/action line at the end.
- Honest wording and numbers: hedge what is disputed; sources in the description (and on screen for charts).
- Mark reconstructions: the notice line (`notices` in config) says AI images / explanatory graphics / stock footage.
- Capture style: re-typeset text only — no screenshots, no logos or brand marks (outlet/company names as plain text),
  quotes verbatim, X posts only when verified with the x tools, metrics only as fetched (with time).
- Stock footage: credit the sources in the description (footage does it), never let stock clips alone carry a video.
- Never upload or post without the user's explicit OK; uploads are private by default.
- A new cut of an already uploaded video = a NEW private upload (YouTube can't replace the file); leave the old
  video as it is (never delete or change its privacy without the user's OK) and send the new link.
- Keep secrets and personal data out of shared files: API keys (ElevenLabs, Pexels, Pixabay) are env vars, OAuth files live in
  `~/.shorts_studio/` (or `~/.youtube`), channel names/ids only in config.json (never in templates, NOTES or examples). One
  deliberate exception: the `ainews` preset footer "AI 뉴스 · Work by AX" (set by the channel owner); another channel
  changes it in `templates/motion/presets/ainews/preset.json` (`episode.footer`) and in its capture episodes' `episode.json`.

## Extending
**Add a style** (e.g. `neon`):
1. `styles/neon/build.py`. For a canvas look, reuse the motion engine:
   `STYLE = Canvas("neon", {"neon.js": HERE / "neon.js"})` (from `styles.motion.build`) and expose
   `build, preview, step, prepare = STYLE.build, ...` (copy `styles/whiteboard/build.py`). `neon.js` sets `MS.theme`
   (frameBg, stageBg, grain, overlay colors) and defines helpers on `window.NEON`. A non-canvas look implements
   `build(ep, args)`, `preview(ep, args)`, `step(ep, name, args)` itself (see `styles/story`).
2. Register it: an entry in `styles/__init__.py` (name, one_line, fits, needs, formats_note, narrated), the name in
   `core/config.py` STYLES and a line in `notices`.
3. `templates/neon/` (scenes.js, sound.json) is copied by `new`; new sound types go in `styles/motion/sound.py`.
4. `styles/neon/NOTES.md` (API, patterns, pitfalls), a row in the Step 0 table here and in README.md.
5. Must work in every format: test `new --format shorts` and `--format landscape`, preview, build, QA.

**Add a preset** (a reusable look for one style, e.g. `motion` `explainer`): a folder
`templates/<style>/presets/<name>/` with `preset.json` (`name`, `one_line`, `episode` = keys merged into episode.json
such as `footer`, `next` = hint printed by `new`) plus any files that override the style template (scenes.js,
sound.json, metadata.json, facts.md, script.txt). Build scenes from `MS.K` components + a PLAN so only TEXT and times
change per episode; add a finished example under `examples/` and test `new --preset <name>` → preview → build.

**Add a format** (e.g. `square` 1080x1080): an entry in `core/formats.py` (size, thumb, max_duration, target,
chapters, one_line, fits); a layout in `core/web/overlay.js` (`L.<format>`: title, subtitle, chapter tag
positions) and in `styles/motion/engine/motion.js` LAYOUT (stage rectangle, scale); story's
`styles/story/render.py` `_init_<format>`; optional `templates/<format>/` (script/metadata); then build one
episode per style and QA it.

**Mix styles in one video** (canvas styles only): `episode.json` `"mix": ["capture", "whiteboard"]` loads those
styles' component libraries (CAP.*, WB.*, SB.*) next to the primary style, so a motion episode can show a capture
card or a whiteboard sketch in one scene. The backdrop and overlay theme stay the primary style's; per-scene theme
switching, and mixing story/footage/chart renderers into a canvas episode, are not supported yet.

**Shared rules** (`core/rules/`): numeric scene briefs, motion numbers, critique rounds, hits 1 frame late
(`sound.json` `"hitOffsetFrames": 1`, set in every new template), banned moves. A new article that teaches something
general updates those files, not this recipe (see skill `ingest-article`).

## Harness, tokens, beat grid, checkpoint critique (2.1.0)
- **Storyboard gate** (`core/rules/harness.md`): show beats with times, one idea each, hero move and cue before any
  scene code; routines with fixed format/style are pre-approved but still write the storyboard into scenes.js.
- **Design tokens**: `python -m studio tokens ref.png -o episodes/<slug>/design-tokens.json` → fix roles, measure radius /
  padding / type scale by hand → `episode.json` `"tokens": "design-tokens.json"` (`MS.T`).
- **Beat grid**: `episode.json` `"beat": {"bpm": 120, "offset": 0}`; `'b12'` specs, PLAN `snap: true`, sound.json `"b:12"`.
- **Checkpoint critique** after `preview` (`core/rules/critique-prompts.md` #7):
  `python -m studio critique episodes/<slug> --at 1.5,4,7.5,10,13` → read `critique/pass1/sheet.png` → record
  `--score N --defect "..." --defect "..."`. 8+ = ACCEPT; below 8 fix ONLY the top two and run again; at most two
  passes; a repeated defect trips the circuit breaker (STOP, ship with the weak spots logged or ask the user).
  Log: `critique/LOG.md`, state `critique/state.json`.
- **Acceptance** before showing the MP4: QA all OK, duration as planned, critique ACCEPT or STOP-with-notes.

## Reference, brief, copy fit, range preview, cues, corrections (2.2.0)
- `python -m studio reference <video>` → REFERENCE.md skeleton (measured vs visual estimate vs proposal).
- `python -m studio brief <ep>` → BRIEF.md + layout.json; `python -m studio copyfit <ep>` checks the layout boxes in the
  episode's own fonts (`build/web`, run `preview` once first); `preview` re-runs it when layout.json exists.
- `python -m studio preview <ep> --range 285-315` → `out/frames/range_285-315.mp4` around a scene boundary (with
  `build/mix.wav` audio when present).
- sound.json hits can be samples: `{"at": "w:10", "type": "sample", "file": "sfx/click.wav", "align": "onset"}`;
  synth hits accept `"align"` too. Old hits are unchanged. `python -m studio cues <ep>` → cue table (`s3+f12` labels).
- `K.formSubmit` / `K.questionButton` take `pressCursor: true` for the 1 → 0.92 → 1 cursor press (default off).
- Corrections: `critique <ep> --correction "[info] s3+f12 | observed | change | keep"`.

## No slideshow, brief first (2.4.0)
- Entry: `skills/start-here/SKILL.md` routes input × goal → skill + style. Slides / PDFs / docs are content only.
- Brief first: `python -m studio brief <ep>` → BRIEF.md scene table (frames, technique, event, numbers) → three
  direction stills (`preview --at t1,t2,t3`) → first scenes → approval → the rest.
- `python -m studio scenecheck <ep> [--strict] [-v]` (also in `preview` / `qa`): every scene needs one technique
  (component / `tech:` tag / technique helper) + one on-screen event; a transition alone is not motion; max 1
  text-only scene in a row (core/rules/no-slideshow.md). Bad fixture: `tests/slideshow_scenes.js`.
