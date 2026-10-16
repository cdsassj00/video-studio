# fx-presets — premium 9:16 motion presets (three.js + GLSL raymarch)

One engine (`engine.html`) renders 1080×1920 frames as a pure function of `t`; scenes come from a config file.
Post: 2-sample temporal motion blur (`mb`, default on) + half-res depth-of-field with a sharp focus band
(`dof` 0–1.6 strength, `focus` 0–1 band height), plus a white flash + 0.25 s shake on scene cuts and pop/blur word
entrances. Contact sheet: `stills/contact.png`.

| fx | preset | what it does | `p` meaning | example |
|---|---|---|---|---|
| `melt` | SDF chrome melt | 10 chrome slabs orbit, smooth-union (`smin`) into one glowing lime core; softbox env lighting, glossy floor | 0→1 melt | `examples/melt.js` |
| `swarm` | glass shard swarm | 7k instanced glass shards fly between point sets: text → vortex cloud → new text | stage index | `examples/swarm-text.js` |
| `mito` | cell division | refracting glass sphere with RGB chromatic fringe splits in two, tint lime / orange; put labels under halves | 0→1 split | `examples/mito.js` |
| `cascade` | card cascade → wall | thumbnail cards fly through a tunnel, then assemble into a 4-column wall (needs `--list`) | 0–1 tunnel, 1–2 wall | `examples/cascade.js` |
| `swarm` + `line:true` | cells → scatter + regression | spreadsheet grid → `#N/A` → cloud → scatter plot, regression line grows | stage index | `examples/scatter.js` |
| `chrome`, `rays` | liquid chrome drip / end-card ray background | | 0→1 | used by `endcard`, `cta` |

Swarm point builders in `swarm.stages(tp,gp,sp,cp,N)`: `tp(['line1','line2'],N)` text, `gp(N)` spreadsheet grid,
`sp(N)` scatter, `cp(N,radius)` cloud. Per stage: `sz` size, `shape:[w,h]` shard aspect, `calm:1` no vortex.

## Config
```js
window.CFG={duration:10, beats:[0,3,6],        // beats only when no subtitles.json (silent preview)
 disclosure:'',                                 // optional bottom line (ad disclosure etc.)
 subMap:[[/챗지피티/g,'ChatGPT']],              // TTS spelling -> on-screen spelling for subtitles
 swarm:{N:7000,stages:(tp,gp,sp,cp,N)=>[...]},  // only for fx 'swarm'
 build(S){ /* S(i)=start of subtitle i */ return [{start:S(0),fx:'melt',p:(f,lt,t)=>..., dof:.6, focus:.45, mb:1,
   texts:[{at,until,html,y:%,size:px,stag}|{at,raw,y,size}]}, ...] }};
```
Helpers (`presets.js`): `kf([[t,v],...])` eased keyframes in global time (drive `p` from it so the motion runs across
scene cuts), `takeaway`, `question`, `cta(S,i,j,k,line,brandHtml,action,box)`, `endcard(S,i,{a,b,tag,box})` (hold ≥3 s),
`prompt(at,txt)` typed AI-prompt card. Classes: `.l` lime `.o` orange `.g` grey `.tag` `.otag` `.box` `.meta`.

## Render
```bash
node templates/fx-presets/render.cjs examples/melt.js --still 1,6.5            # stills -> out-melt/
node templates/fx-presets/render.cjs my.js --subs ep/subtitles.json --out ep/out # full 30 fps video.mp4
node templates/fx-presets/render.cjs examples/cascade.js --list examples/cards.json --range 0 90
```
SwiftShader CPU ≈ 0.3–1 s/frame; 45 s Short ≈ 15–40 min. Mix narration/music afterwards (narrated-video recipe).
Copy the folder into the episode before editing. Copy rules still apply: no claims the creator can't back up;
opinions labelled. Known limits: `melt`'s first second is sparse (start `p` at ~0.1 if it looks empty); long
lines auto-shrink but check edges.


## v2.8.0 — onetake (one-take camera, narration-synced reactions, finish pass, SFX)
See `onetake/README.md`. `node templates/fx-presets/onetake/render.cjs <cfg> --words words.json` + `onetake/sfx/sfx_mix.py`. Theme (palette/font/logo) is config; no channel look in the skill.
