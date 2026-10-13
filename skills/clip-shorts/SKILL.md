---
name: clip-shorts
description: >-
  Use when cutting a 9:16 YouTube Short from real footage someone else filmed (a Senate/House hearing, a presidential
  speech, NASA/NARA archive, a Commons or CC BY video): license gate, local transcript, hook window, 4:5 reframe,
  Korean phrase subtitles, a spoken closing channel comment, -14 LUFS QA, private upload after the user's OK.
---
# Clip Shorts (licensed real footage → Korean Short)

> **처음이면 먼저 / New here?** If you came here directly and the user hasn't chosen a video type yet, run the
> 3 questions in `skills/start-here/SKILL.md` first (skip any the request already answers), then come back.
> 사용자가 영상 종류를 아직 고르지 않았다면 start-here의 질문부터 하세요.

Repo root = two folders up (agent box: `/workspace/video-studio`). Every step is `python -m studio clip ...` on one
folder with `clip.json` (`clips/<slug>/`, gitignored). Details, numbers and the hearing source notes: `docs/recipes/clip.md`.
Examples: `examples/clip-hearing` (Senate HELP, Ken Clark, closing comment), `examples/clip-classic` (Reagan 1988).

1. **Source + license gate** — `clip new clips/<slug> [--like hearing]`, fill `source`, then `clip license <dir> --check`
   (writes `license.json` + `licenses.md`; `build` refuses anything not ALLOWED).
   Allowed: US federal government works from the producing office's own feed (committee video on senate.gov / house.gov
   — Senate ISVP: `clip isvp <comm> <filename> --download media/x.mp4`; presidential libraries, NASA, NARA);
   Wikimedia Commons PD / CC0 / CC BY; YouTube CC BY **only from the original owner's channel** (`status.license` via
   the Data API + `owner_channel_id`). Not allowed: a YouTube CC / "remix" tag alone, C-SPAN files, re-upload or
   compilation channels, press-pool footage not verified as government-shot, TV-news captures.
   YouTube downloads are blocked on the box: the user gets the file on their PC (or use a Commons copy) and copies it into the work folder (any file transfer; `CopyToBox` in Cursor).
2. **Transcribe locally** — `clip transcribe <dir> --scan` (small.en, whole source) → `clip find <dir> "phrase"` /
   `--at a-b` → `clip transcribe <dir> --window a-b` (medium.en, final window). large-v3-turbo is banned with word
   timestamps; one long job at a time (lock); ElevenLabs Scribe only as fallback (`--engine scribe`).
3. **Hook window 25–45 s** — strongest line within the first 2 s, payoff at the end. Cut only to remove asides; every
   cut gets a tighter crop (zoom jump ≥ 5 %, `segments[].why`) and a note in the description. `clip cut <dir>`
   checks all of this and compares every English line with the transcript: read each flagged quote against a second
   transcript or by ear before you trust it.
4. **Reframe** — 4:5 crop (`segments[].crop` w:h = 4:5) filling y 330–1680 under the title; fixed crop per
   single-shot segment (`clip cut --stills` draws the boxes; face tracking = future), lanczos + CAS 0.45, push
   1.00 → 1.03 per segment, tighter crop after a cut.
5. **Text** — Korean phrase-level subtitles + small English line (times = SOURCE seconds), key lines yellow, role
   notes in parentheses ("래리(전 대변인)"); title 2 lines (line 2 yellow); context line (date · event · speaker);
   attribution at the bottom; reactions like "(객석 폭소)" as `reactions`.
6. **Closing takeaway (required)** — last frame frozen + dimmed, '채널 코멘트' card, one line spoken by Bin:
   `clip voice <dir>` (ElevenLabs; prints `line2_at`). The description labels it as the channel's interpretation and
   says the voice is AI. Original audio fades out under the card.
7. **Build + QA** — `clip build <dir>` (gate + lint + render + QA: 1080x1920, 30 fps, < 60 s, -14 LUFS, TP ≤ -1.5 +
   `out/frames/contact.png` + `out/metadata.json`, private). Description: sources, license, cut note, interpretation
   label, and a question line "…? 댓글로 알려주세요". Show the video, contact sheet and metadata to the user;
   `clip upload <dir> --confirm` (PRIVATE) only after they say OK.

## Optional clip.json options (v2.5.1; omit them and old clips render unchanged)
- `"layout": {"stage": [1080, 1920], "stage_y": 0, "anchor_y": 0.5}` — full 9:16 fill instead of the 4:5 stage
  (crops w:h = 9:16); soft dark bands keep title and attribution readable.
- `"narration": [{"at": 0.15, "audio": "build/vo/n0.wav"}, ...]` — voice-over lines over the footage (`at` = OUTPUT
  seconds). Good for B-roll with no speech (see `examples/clip-ls3`).
- `"audio": {"src_db": -10}` — lower the original audio under narration.
- `"music": {"file": "build/music.mp3", "db": -17}` — BGM, 0.5 s fade in / 1.5 s fade out, sidechain-ducked under
  every voice line (narration + closing).

## Upload note
`clip upload <dir> --confirm` needs a YouTube OAuth client secret. On the box, if it is missing, use the fallback
`python /workspace/shorts/tools/upload_private.py` (private only; checks the channel id).
