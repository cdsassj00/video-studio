# Recipe: clip shorts (licensed real footage → Korean 9:16 Short)

Skill: `skills/clip-shorts/SKILL.md`. Code: `core/clip/` (`python -m studio clip ...`). Proven on 2026-10-11 with two
private uploads (Reagan 1988 WHCD, Ken Clark at the Senate HELP AI hearing); both examples rebuild byte-identical
from their clip.json (`examples/clip-classic`, `examples/clip-hearing`).

## Folder
```
clips/<slug>/                 (gitignored; examples/clip-* keep config only)
├─ clip.json                  source, segments, crops, subtitles, title, closing, metadata (template: templates/clip/clip.json)
├─ license.json, licenses.md  written by `clip license --check` (evidence + verdict)
├─ media/                     the source file (never committed)
├─ stt/                       transcripts (faster-whisper / Scribe JSON, same shape)
├─ build/                     subs.ass, filter.txt, closing.mp3/.wav, crops.jpg
└─ out/                       <slug>.mp4, qa.json, frames/contact.png, metadata.json (private)
```

## Steps and numbers
| Step | Command | Rule / number |
|---|---|---|
| source | `clip new clips/x --like hearing` · `clip isvp help help072926 --download clips/x/media/help072926.mp4` | Senate ISVP = HLS, copied without re-encode (101-min hearing ≈ 520 MB, 1280x720 30 fps) |
| license | `clip license clips/x --check` | us-gov page must answer 200 and embed the same ISVP filename; Commons extmetadata PD / CC0 / CC BY; YouTube `status.license = creativeCommon` + uploader = `owner_channel_id` |
| scan | `clip transcribe clips/x --scan` | small.en, CPU int8: 101 min in 327 s (7 threads) |
| find | `clip find clips/x "career pathways"` / `--at 1755-1810` | read whole sentences around the hit |
| window | `clip transcribe clips/x --window 1762-1803` | medium.en ±10 s; sets clip.json `transcript` |
| cut | `clip cut clips/x --stills` | body 25–45 s; first subtitle ≤ 2.0 s; each cut ≥ 5 % tighter crop + `why`; crop 4:5; title 2 lines; closing present; description has source, 라이선스, 편집 note, 채널 … 해석, "댓글로 알려주세요"; quotes vs transcript ≥ 0.8 |
| voice | `clip voice clips/x` | Bin, eleven_multilingual_v2, speed 1.2; trimmed at -40 dB, -20 LUFS; ≥ 0.4 s left on the card after it |
| build | `clip build clips/x` | see layout below; QA 1080x1920, 30 fps, < 60 s, -14 ±1 LUFS, TP ≤ -1.5 dBFS |
| upload | `clip upload clips/x --confirm` | PRIVATE only, after the user's OK |

## Layout (1080x1920)
- Title: Black Han Sans 76 px white (top margin 42) + line 2 yellow #FFD700 (84–96 px, margin 128). Context line
  Pretendard Bold 32 px at 256. Stage 1080x1350 at y 330–1680 (bg #0B0B10). Attribution Pretendard 32 px, bottom 150.
- Subtitles: Korean Pretendard Bold 80 px (bottom margin 318, pop 1.06 over 90 ms), English 36 px #D0D0D0 (262).
  Key line = yellow. Reaction box "(객석 폭소)" 50 px.
- Video per segment: `crop` (4:5) → lanczos scale with push 1.00 → 1.03 over the segment → crop 1080x1350 anchored
  35 % from the top → CAS 0.45. A cut = next crop tighter (Clark 576x720 → 520x650 = +10.8 % zoom).
- Closing: `tpad` clone (frozen last frame), card 1080x1350 black at alpha &H50 fading in 250 ms, tag "채널 코멘트"
  (+0.15 s), line 1 (+0.25 s), line 2 yellow pops at voice start + `line2_at`; voice at body + 0.3 s.
- Audio: per segment fades (in 0.05–0.08 s, out 0.3–0.35 s; 1.2 s when a laugh runs out), highpass 70 Hz,
  compressor 3:1 @ -24 dB (+6 dB), limiter -6 dBFS, voice mixed (normalize=0), two-pass loudnorm -14 / TP -1.5 /
  LRA 11, limiter 0.79 (-2 dBFS) so the AAC stays ≤ -1.5 dBTP (Clark -14.0 LUFS / -1.8 dBTP, Reagan -14.0 / -1.9).

## Transcription notes (2026-10-11 tests)
- large-v3-turbo with word timestamps merged words ("said that" → "saidregation") and drifted up to 1.8 s (p90 0.38 s)
  against medium.en on the Reagan window → banned for subtitle timing.
- small.en is fine for scanning; medium.en for the final window. Still verify: medium.en dropped "master trades-"
  (Clark 1783 s, small.en had it) and put "Mike Deaver" 2 s early (Reagan 96 s, Scribe had it right). `clip cut`
  flags both; check by ear or with a second transcript (`clip find --stt other.json --at a-b`).
- Scribe (ElevenLabs) keeps audio events ("[audience laughing]") useful for `reactions`; it costs credits → fallback.
- One whisper job at a time: two parallel jobs on the box halve each other's speed (lock file in the temp dir).

## Hearing sources (research 2026-10-11)
| Committee | Hearing | ISVP | Notes |
|---|---|---|---|
| Senate HELP (Employment & Workplace Safety subc.) | The Impact of AI on the Workforce, 2026-07-29 | `help` / `help072926` (101 min) | used: Ken Clark (EmployIndy) 1762.95–1802.75 s |
| Senate HSGAC (Disaster Mgmt, DC & Census subc.) | Rogue AI: Securing the Homeland Against AI Agent Attacks, 2026-09-30 | `govtaff` / `govtaff093026` (146 min) | witnesses METR (Chris Painter), Apollo Research (Marius Hobbhahn); scanned to 132 min |
| Senate Commerce (full committee) | Winning the AI Race: Strengthening U.S. Capabilities in Computing and Innovation, 2025-05-08 | `commerce` / `commerce050825` (206 min) | downloaded, not transcribed yet |
| Senate Commerce (minority press) | "AI Presents Greater Risk to Children than Social Media", 2026-01-15 | press-office videos | check who uploaded the video (member office vs committee) before use |
- The ISVP player (www.senate.gov/isvp/?comm=..&filename=..) lists each committee's stream ids; `core/clip/isvp.py`
  reads that table live and tries the player's own URL order (the `hls/live/<id>/<comm>/<file>/master.m3u8` path
  answered for help072926). The stream also carries a captions track (`SUBTITLES="subs"`): a third quote check.
- whitehouse.gov: government-produced material is not copyrighted, but third-party content is CC BY 3.0 "except where
  otherwise noted" and not on the allowed list → `CHECK` (ask the user). Press-pool footage stays out unless shot by
  the White House itself (`source.pool_verified`).

## Fallback TTS
`docs/notes/tts-fallback.md` (Supertonic-3: optional, not default).
