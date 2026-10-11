# Beat grid: visuals and sound read the same clock

One timing source for picture and sound, so moving a transition moves its sound with it.

- 120 BPM = 0.5 s per beat = 30 frames per beat at 60 fps (pieces) or 15 frames at 30 fps (narrated videos).
  Beat n is `offset + n * 60 / BPM`, computed per beat (`Timing.beatTime`), never accumulated.
- Narrated canvas episodes (opt-in): `episode.json` `"beat": {"bpm": 120, "offset": 0, "snap": false, "div": 1, "mode": "round"}`.
  - scenes.js: `MS.beat(n)` seconds, time spec `'b12'` / `'b12+0.1'` anywhere a spec is accepted (PLAN start/key/t* opts);
    PLAN `snap: true` snaps that scene's start to the grid (`"snap": true` in episode.json snaps every scene; `snap: false` opts out).
    Word-timed impact events (`tClick: 'w44'`) stay on the words — the narration wins over the grid.
  - sound.json: `"b:12"`, `"b:12-0.1"`; `"s:<id>"` / `"k:<id>"` follow the snapped scene starts via timeline.json.
- Pieces: `META.bpm` + `Motion.beatFrame(n, bpm, fps)`; cues carry visual frames; `piece sound` uses the same BPM.
- Defaults: no `"beat"` key → nothing changes (old episodes render byte-identical).
