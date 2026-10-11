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

## Cue list beside the visual events
Write the sound cues next to the visual events they belong to (BRIEF §4): the click transient on the press frame,
the reveal's strongest hit on the reveal frame, whooshes on entrances. `python -m studio cues <episode|piece>` prints
the table: event frame (global, plus scene-local `s<id>+f<n>` for episodes), sound, alignment, measured leading
quiet part (onset ms) and the frame where the sound becomes audible (= event + hitOffsetFrames). Pieces also show
the onset measured in the delivered MP4 (`piece qa`).

## Onset compensation (samples)
Recorded / library samples start with a few ms of room tone or a soft swell; placed at sample 0 they land late by
that much (25 ms = 0.75 frame at 30 fps). Sample cues are moved earlier by the measured amount (`core/onset.py`):
- `"align": "onset"` (default for samples): first sample where the causal 1 ms envelope reaches -20 dB of its max;
- `"align": "peak"`: the strongest sample (a reveal's hit after a swell — the swell plays BEFORE the frame);
- `"align": "start"`: no compensation (old behaviour; synthesized hits default to this — they are peak-first).
Narrated: sound.json hit `{"type": "sample", "file": "sfx/click.wav", "at": "w:12", "align": "onset"}`.
Pieces: `META.cues` `{f: 195, kind: 'sample', file: 'sfx/click.wav', align: 'onset'}`.
Keep sounds on separate tracks while designing (each hit its own stem: `piece sound` keeps them in
`out/audio/hits.npz`; narrated hits are summed into one hits bus before ducking) so one cue can move without the others.
