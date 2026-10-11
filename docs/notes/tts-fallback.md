# TTS fallback: Supertonic-3 (tested 2026-10-11)

Default voice stays ElevenLabs "Bin" (config `voice_id`, `eleven_multilingual_v2`, speed 1.2) for narration and the
clip-shorts closing comment. Supertonic-3 is an **optional fallback** when ElevenLabs is unavailable (no key, quota,
outage), not a default.

| | Supertonic-3 (2026-10-11 test) |
|---|---|
| Runs | locally on CPU (ONNX), fast — no GPU, no API key, no per-character cost |
| Korean | yes |
| Voices | 7 built-in presets; **no voice cloning** (cannot sound like Bin) |
| License | OpenRAIL-M — check the use restrictions and attribution terms of the exact release before publishing with it |

How to use it with the clip kit: synthesize the closing line to a WAV with Supertonic, then
`python -m studio clip voice <dir> --from take.wav` (same trim + -20 LUFS leveling, then set `closing.line2_at` by
ear). Say "AI 음성(Supertonic)" instead of ElevenLabs in the description. Not wired into `core/tts.py`; add it there
only if it becomes a regular path.
