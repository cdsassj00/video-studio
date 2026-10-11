# SFX sync: 1 frame late, on purpose

The eye registers a visual event on the frame it happens; a sound starting on that same frame reads as early.
Every hit therefore starts exactly ONE video frame after its visual event, with a cosine-phase (peak-first) attack.

| | How | Measured by |
|---|---|---|
| Motion pieces | `META.cues[].f` = the VISUAL frame; `piece sound` places the hit at f+1 | `piece qa`: hit onsets 1.00 ± 0.06 frames after the visual frame (decoded AAC, cross-correlation) |
| Narrated canvas episodes | `sound.json` `"hitOffsetFrames": 1` shifts every hit by 1/fps; cue times stay on the visual event (`k:`/`s:`/`w:`) | contact sheet + listen; (todo: automated offset check for episodes) |
| Story / footage | hits are placed on cut times by `styles/story/sfx.py` (not yet offset) | — |

Other numbers: hits 3-6 dB over the bed (K-weighted), phone-band (200 Hz-6 kHz) share >= 0.25 per hit, -14 LUFS
integrated, decoded true peak < -1 dBTP (limit at -1.5).
Old episodes without `hitOffsetFrames` keep 0 so they rebuild identically.
