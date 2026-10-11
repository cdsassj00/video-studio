# examples/clip-hearing — Ken Clark, Senate HELP AI hearing (2026-07-29)

Config only (no media). Uploaded PRIVATE on 2026-10-11 as `clark_career_ladder_short_v2.mp4`; `clip build` from this
clip.json reproduces that file byte for byte (md5 e7cb11d0475919a838fd01db0ef4e9c3, 41.3 s, -14.0 LUFS, TP -1.8).

To rebuild:
1. `python -m studio clip isvp help help072926 --download examples/clip-hearing/media/help072926.mp4` (~520 MB)
2. `python -m studio clip voice examples/clip-hearing` (ElevenLabs Bin → build/closing.wav; a new take differs
   slightly from the uploaded one, so the file will not be byte-identical; re-check `closing.line2_at`)
3. `python -m studio clip license examples/clip-hearing --check` → `clip cut` → `clip build`

Flagged by `clip cut`: "master tradesperson" — medium.en heard "person", small.en heard "master trades person";
the subtitle is right.
