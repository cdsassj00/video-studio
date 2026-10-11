# BRIEF — <name>

Staged-review brief (core/rules/harness.md, core/rules/scene-boundaries.md). Every frame number is GLOBAL and
INCLUSIVE at the delivery fps (narrated episodes: 30 fps, frame = seconds x 30; pieces: META.fps). Scene-local
frames are written `s<scene>+f<n>` and only when that is clearer. Measured values come from REFERENCE.md when there
is a reference video (`python -m studio reference`).

## 1. GOAL
- Viewer: <who, on what screen (phone feed / landing page / keynote)>
- Opening copy (≤ 8 words): "<...>"
- Closing copy: "<...>"  ·  One thing the viewer must remember: <...>

## 2. DELIVERY + ASSETS
- Composition: <1080x1080 | 1080x1920 | 1920x1080>, <30> fps, <N> frames total (0 – N-1), <D> s, loop: <yes/no>
- Assets inspected first (path, size, what is usable): <logo.svg 512x512 transparent ...> — none used without a look
- Missing assets: <list> → ask before building (never invent a logo / product UI)

## 3. LAYOUT (design px at the composition size)
- Background <#hex>; palette <#hex text, #hex accent, ...> (design-tokens.json when there is a reference screenshot)
- Margins: <left/right 96, top 120, bottom 120>; safe area for captions/UI: <...>
- Headline box: x <..> y <..> w <..>, font <800 76px Inter>, line height <1.08>, max lines <2>, align <left>
- Label / support copy box: x y w, font, line height, max lines
- Card / product rect: x <..> y <..> w <..> h <..>, radius <..>, fill <#..>, shadow <flat, offset 0,12, 28% black>
- Layer order (back → front): bg → card → headline → label → cursor → overlays
- Layout limits (recorded after the longest-copy check, `python -m studio copyfit`): headline width <..> px, max <2>
  lines with the longest expected copy "<...>"; logo space <..>; final positions of every element <...>

## 4. SCENES (frame ranges, global, inclusive)
One named technique + one on-screen event per scene; input slides/docs are content only, never animated as pages
(core/rules/no-slideshow.md).

| Scene | Frames | Technique (CATALOG id / MS.K component) | Event (start state → action → result → readable hold) | Exact offsets / opacity / easing | Incoming state | Outgoing state (carried) |
|---|---|---|---|---|---|---|
| S1 opening | 0 – 59 | MV-014 kinetic type | headline enters, label +3 f (0.1 s) | y +40 → 0, opacity 0 → 1 over 18 f, spring snappy | empty bg | headline at final pos |
| S2 product | 60 – 149 | `morphCard` / card entrance (spring) | card enters and lands | scale 0.96 → 1, y +60 → 0, 24 f, spring snappy; push 1.00 → 1.03 linear over 90 f | headline | card landed |
| S3 action | 150 – 209 | cursor press (`formSubmit`, `pressCursor`) | cursor travels to the button, press | cursor 150 → 186 outCubic; press scale 1 → 0.92 (f193 – 195) → 1 (f199) | card | pressed button |
| S4 result | 210 – 269 | reveal + `ping` | result reveal + readable hold | reveal at 210; legible from <f>, hold ≥ 0.3 s/word + 0.5 s from legibility | button | result card |
| S5 closing | 270 – N-1 | MV-037 stamp / exit | closing copy, exit | exits 40-50% shorter than entrances | result | end state (= frame 0 for loops) |

Sound cues (beside the visual events; `python -m studio cues`): <f60 whoosh (entrance), f195 click (press), f210 hit
(reveal, strongest), ...> — hits land 1 frame after the event (core/rules/sfx-sync.md); samples are onset-aligned.

## 5. IMPLEMENTATION + REVIEW (staged)
1. Three-still direction check first: opening <f30>, product result <f230>, closing <f320> — look, palette and
   layout only; no motion detail yet.
2. Build the FIRST stage only (S1 + S2). Render named stills <0, 18, 42, 60, 119> (`piece preview --list ...` /
   `preview --at <s>`) + a moving preview of the stage (`--range 0-149`). **Stop and wait for approval.**
3. After approval: later stages one at a time, each with its check frames: S3 <186, 193, 195, 199>, S4 <210, 216, 240>,
   S5 <270, 290, N-1>; boundary clips `--range <end-15>-<start+15>` across every scene change.
4. Corrections in the 4-field format (location | observed | the one change | what stays fixed), max 5, fix order:
   missing info / unreadable text → timing → detail (core/rules/critique-prompts.md #8).
5. Acceptance (core/rules/harness.md #5) + copy fit PASS + cue table checked → final render.
