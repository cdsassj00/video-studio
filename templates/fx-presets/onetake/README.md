# fx-presets / onetake — one-take narrated 9:16 motion (v2.8.0, generic)

One three.js scene, one camera that never cuts. ~5–9k glass shards morph from subject to subject while the camera glides
on a smooth path; narration word timestamps drive reactions; a finish pass and a synced SFX mix are on by default.
**No channel look is built in**: palette, font and logo come from `CFG.theme`; the sample uses a neutral graphite/ice-blue theme.

| # | upgrade | config key | what it does |
|---|---|---|---|
| 1 | One-take camera + morphs | `subjects:[{gen,o,at,dur,sz,lift,spread}]`, `camera:[{t,pos,look,fov,sfx}]` | Shards morph subject→subject (`at`=start, `dur`=length) with swirl + per-shard delay; camera is a C1 non-uniform Catmull-Rom path through keyframes (never stops), `frameY` shifts the framing, `sfx:'whoosh'` marks a camera move for the mixer |
| 2 | Narration-synced reactions | `reactions:[{match,nth,type,…}]` | `match` = exact word or RegExp tested on `words.json` (Whisper or ElevenLabs alignment); types: `pulse` (scale/bloom kick), `split` (burst), `roll` (`deg`,`dur`), `count` (count-up HUD `from,to,dec,suffix,dur,hold,y`), `highlight` (subtitle word turns accent + pops). Subtitles are word-level (spoken words light up); `wordMap(w,i,W)` rewrites spelled-out numbers (`~` glues to previous word) |
| 3 | Finish pass | `finish:{grain,bloom,vignette,reflections,shadows,motionBlur,shake}` | film grain, bloom/light bleed (reacts to pulses), env-map glass/chrome reflections + mirrored floor reflection, contact shadow that fades with lift, vignette, 2-sample motion blur. All default ON; set `0`/`false` to switch off |
| 4 | Sound design | `sfx/sfx_mix.py` + `events.json` | render writes `events.json` (whoosh on camera moves + morph starts, hit on morph end/pulse/roll, tick on counters, whoosh on split); mixer synthesises the three SFX, ducks music under narration (sidechain) and loudnorms to −14 LUFS / TP −1.5 |

Subjects (`window.GEN`): `car`, `arch`, `rocket`, `ring`, `text{lines,scale}`, `grid` (card wall), `sphere`, `cloud`.
Add your own: `window.GEN.mine=(n,o)=>[[x,y,z,colourSlot,nx,ny,nz],…n]` (slot 0 base / 1 accent / 2 accent2; normal orients each shard).

## Use
```bash
# narration first (studio tts) -> words.json
node templates/fx-presets/onetake/render.cjs my.cfg.js --words ep/words.json --still 1,5,12   # stills ≈ 1 s each
node templates/fx-presets/onetake/render.cjs my.cfg.js --words ep/words.json --out ep/out     # video.mp4 + events.json (≈ 1 s/frame CPU)
python3 templates/fx-presets/onetake/sfx/sfx_mix.py --events ep/out/events.json --narration ep/narration.mp3 --music ep/music.mp3 --video ep/out/video.mp4 --out ep/final.mp4
```
Start from `examples/roadster.cfg.js` (sample: new Tesla Roadster reveal, facts in `examples/roadster.facts.md`).
Rules: camera keys 2–3 s apart keep it a single take; morph `at` just before the keyword; never claim anything the sources don't (label `주장`/`announced`).
Known limits: shard morphs read best for bold silhouettes (car, ring, big text, cards), not fine detail; CPU SwiftShader render ≈ 15 min per 30 s.
