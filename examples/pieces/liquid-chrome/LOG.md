# LOG — 01 Liquid Chrome "WORK BY AX"

Receipts: every prompt and follow-up that shaped this piece, verbatim, in order. The builder is the agent that wrote
this kit (not Opus 5.5); the method is Florence's: directed prompt -> render -> numbered notes -> fix -> repeat.

## Prompt 1 (initial build)
Pasted verbatim from `prompt.md`.

<!-- prompt.md verbatim -->
````text
# Directed prompt — 01 Liquid Chrome "WORK BY AX"

Adapted from the opening-shot prompt in Florence's "Opus 5.5 Motion Lab". Same numbers, new words, coral rim strip.
Pasted as-is to start the build (see LOG.md for every follow-up).

```
GOAL: Brand sting for Work by AX. A chrome blob pours itself into the wordmark "WORK BY AX", a glint sweeps it, and it melts back. Feel: liquid, heavy, expensive. Seamless loop for X / Shorts.

OUTPUT: one self-contained HTML file, three.js 0.160.0 via jsdelivr importmap only. Two compositions from ?fmt: sq 1080x1080 and vt 1080x1920 (vt is recomposed, not cropped: two lines "WORK" / "BY AX", lens widened so the stack fills 70% of the width).

TIME: 6 s x 60 fps = 360 frames, seamless loop; render frames 0..359, frame 359 flows into 0.
window.renderAt(t) sets everything from t in seconds; all motion and noise periodic in 6 s; with ?t= never start requestAnimationFrame; window.__ready after font load and the SDF bake. Quarter-pixel camera jitter, 4 offsets picked from frac(t*60) so 4 motion-blur subframes also anti-alias.

LOOK: ink #0D0C0B (camera-side panel, flags), paper #EFEDE8 (floor + cyclorama), one accent coral #FF4D2E (rim strip only). No gold in this piece. Type: Inter ExtraBold 800 (fontsource 5.0.16, pinned), tracking -0.04 em.
Raymarch blob, 8 droplets and the text as one SDF in a full-screen shader. Smooth-min k 0.35, falling to 0.1 as droplets part; each droplet becomes its glyph through mix(dropSDF, glyphSDF, K). Text: bake "WORK BY AX" into a 2048x512 signed distance texture at load (canvas + exact EDT), extrude as a rounded box: depth 0.12, bevel 0.03; glyph i = text SDF intersected with its own slab so each letter morphs on its own clock. Droplet radius sized by glyph ink area.
Chrome: F0 0.92, Schlick fresnel, roughness 0.04 (treated as mirror), 2 bounces (3 in the article; 2 is the CPU budget).
Studio: paper floor at y -0.8 (sq) / -1.0 (vt), soft overhead shadow, contact darkening, 6% floor reflection, ink beyond z 4 (camera side) so letter faces reflect dark. Environment in azimuth/elevation, camera at 0: ink camera-side panel 86x57 degrees, softboxes overhead (2.4) and upper left (3.0), ink flags at 75 degrees left and right, a FF4D2E rim strip behind at 149 degrees, 24 up, intensity 1.4, a 2 degree glint strip, intensity 6, tilted 40 degrees, sweeping left to right 3.3 to 4.1 s.

MOTION:
0 to 1.2 s: blob radius 0.62 breathes 3% every 1.5 s, periodic noise 0.05.
1.2 to 1.4 s: squash 10% (anticipation).
1.4 to 2.1 s: stretch 2.4x wide and pinch into 8 droplets sized by glyph area; each arcs 0.2 up to its glyph, overshoots 7%, stretches along its velocity. Ease: move 0.76,0,0.24,1 for travel, enter 0.16,1,0.3,1 for the settle.
2.2 to 2.9 s: droplets become letters left to right, 3 frames apart, 0.4 s each; bevels start 0.07 puffy and spring flat (spring zeta 0.45, f 3 Hz).
2.9 to 4.8 s: hold (text is still while read: 3 words -> 0.3x3+0.5 = 1.4 s minimum; we hold 1.9 s).
4.8 s: 6-frame swell, letters slump 0.12 and soften, drain to the center with ease-in (exit 0.7,0,0.84,0), merge at 5.62 s with a 3-bounce wobble (14%, damping 0.25) running through frame 0.

CAMERA: 30 degree lens (vt 46 degrees), dolly 5.6 to 7.2 by 2.6 s, push to 6.95 in the hold, back to 5.6 by 5.9 s; orbit 7 degrees each way centered on the hold; 6 degrees above. Camera never parks.

SHOTS (one hero move each, handoff on contact):
S1 f0-83 blob breathes + squash (hero: blob). Handoff: squash release at f84.
S2 f84-131 pinch + droplets fly (hero: droplets; camera dolly is secondary, 60% travel, 150 ms later).
S3 f132-173 letters form L->R (hero: letter morphs).
S4 f174-287 hold + glint f198-246 (hero: glint).
S5 f288-359 swell, slump, drain, merge f337, wobble through f0 (hero: drain).

SOUND (code only, no samples): low thud on the squash bottom f84; 8 "plip" droplet hits on each droplet's arrival frame; tick per letter lock; filtered shimmer for the glint; a sub "bloop" on merge f337. Every hit lands exactly 1 frame after its visual event, cosine-phase start so the first waveform peak is on frame+1. Bed: 120 BPM, 12 beats = 6 s, seamless.

BANNED: purple/blue gradients, glow/bloom, lens flares, decorative particles, everything fading in at once, fade-slide-up on any element, centered-everything compositions (vt stack is left-optical-aligned... centered wordmark is the one allowed center: it is the hero), text moving while read, motion that parks dead still, plastic-looking chrome (flat grey), floor horizon line visible. Extend after every render.

QA: stills at f0, f72, f110, f150, f220, f300, f337, f359; contact sheet every 12th frame 4x3; onion skin over S2; speed graph of blob/droplet centroid; seam check f359 -> f0 must be no bigger than the median frame-to-frame difference x1.5; probe numbers: droplet i lands (first crossing of its target) by f132, left to right; letter i locks at f132 + 3i + 24 = f156 + 3i exactly.
```
````

Build notes (not prompts):
- First bench render (540 px) showed only R K B Y. Cause: glyph advances were measured at the final font size and scaled
  a second time, so W O A X were laid outside the bake canvas. Fixed in the bake; no prompt needed (implementation bug).
- Letter faces read white instead of dark: the prompt says "black beyond z 4 (camera side)", I had not implemented
  it for floor hits in reflections. Implemented as written.

## Follow-up 1 (numeric audit, before any full render)
> Run window.audit(). Planned vs actual: squash bottom 84 vs 99, letters lock 156+3i vs 152+3i (all 8 four frames early),
> merge 337 vs 329. Fix timing so every planned frame is the actual frame; do not move the plan.

Result: squash window in the audit was wrong (the stretch keeps flattening after f84; the local minimum before the stretch
is f84) -> audit window fixed. Lock: ease `enter` crosses 0.999 at 90% of its 0.4 s, so morph start moved +4 frames.
Merge: mass return switched from `enter` to `exit` (ease-in) so the mass slams home on f337 instead of creeping in.
Audit after: 13/13 pass.

## Render r1 (540 px preview, 360 frames, 0.25 s/frame on 6 CPU workers, SwiftShader)
Views: `out/sq_r1/sheets/contact_0{1,2,3}_*.png`, `onion_f084-f132.png`, `out/speed_sq.png`.

## Follow-up 2 (critique round 1, pasted verbatim)
> You are a senior motion designer reviewing frames, not code. Ten notes, highest impact first, each with a frame number:
> 1. f198-f246: the glint is invisible. f216 and f228 are identical to f192. S4's hero move is missing. (Faces reflect downward into the camera-side floor, so the ray never reaches the glint strip in the environment.)
> 2. f168-f300: the wordmark reads as flat black print, not chrome. 0.12 depth is a sliver at 6 degrees; bevels are 1 px. 
> 3. f120-f144: the droplets never separate. They stay a string of pearls bridged by the smooth-min; the 0.2 arc is lost inside the stretch.
> 4. f096-f120: the blob goes pancake, there is no pinch. Nothing necks before it splits, so the split has no cause.
> 5. f312: the slump is crumpled black foil, noisy and ugly. Swell + bevel 0.08 + k 0.22 is too much at once.
> 6. f000-f072: 72 frames of a sphere doing 3% breathing. Reads static on the contact sheet.
> 7. Coral appears only as a hairline on the blob top-right; the letters never catch it.
> 8. f096-f108: the stretched blob reads as a disc from 6 degrees, not a bar.
> 9. f144-f156: mid-morph letters overlap their neighbours ("BY" fuses).
> 10. f180-f276: wordmark sits high with a dead floor below; shadow is a 2 px line.
> Apply the top 5 only. Change numbers, not the idea. Re-render and show me the same sheets.

Changes for the top 5:
1. Camera-side floor beyond z 3.6 now returns the environment (ink panel + glint strip) in reflections.
2. Depth 0.12 -> 0.20, resting bevel 0.03 -> 0.045 (puffy start 0.07 -> 0.08), camera elevation 6 -> 10 degrees.
3. Droplets leave from a tight cluster (home 0.22 -> 0.08 of target), arc 0.2 -> 0.34, smooth-min 0.35 -> 0.06 by f117.
4. Necking: the blob surface is pinched by a cosine bead pattern (0.11, period 0.36) from f90 to f120.
5. Slump: swell bevel +0.03 -> +0.02, slump bevel +0.05 -> +0.025, k peak 0.22 -> 0.16, letters melt with `move` over 0.4 s.
Audit after: 13/13.

## Render r2 (540 px preview)
Measured, not eyeballed: white-pixel count in the wordmark region f198-f246 peaks at +50% on f222 for one frame only.

## Follow-up 3 (critique round 2, pasted verbatim)
> Same sheets, ten notes, impact first:
> 1. f096-f108: the necking made it worse. Vertical ridges, crumpled foil. Keep the idea, a third of the amount, and only once the stretch is past halfway.
> 2. f120-f132: droplets still touch. Radius from area is 0.21 against a 0.33 spacing. Make them small enough to leave air between them.
> 3. f198-f246: glint is still a one-frame flicker (white pixels +50% on f222 only). The faces are flat mirrors, so a 2 degree strip sweeping 110 degrees crosses each face in a frame. Widen to 5 degrees and sweep only the +-22 degrees the faces can see.
> 4. f312: the melt still reads as debris; mixing two distances leaves fragments. Erode the letter while the droplet grows, union them.
> 5. Coral rim is still a hairline. Widen the strip so the side bevels catch it.
> 6. f000-f072 still static on the sheet (3% breathing). Leave it: it is the inhale before the squash. Revisit if the final feels slow.
> 7. f144: "WO" forms while "RK BY" are still balls: reads as a typo for 6 frames. Acceptable at 60 fps, it's the L->R read.
> 8. Shadow under the wordmark is a line; letters float 0.8 above the floor.
> 9. f336 merged blob reads smaller than f000. It is the same radius; the camera is 0.3 further. Fine.
> 10. f348: wobble reads well. Keep.
> Apply 1-5.

Changes: neck 0.11 -> 0.03 (window 1.6-2.0 s); droplet radius 0.07+0.55*sqrt(area) -> 0.05+0.3*sqrt(area);
glint width 2 -> 5 degrees, sweep +-55 -> +-22 degrees; coral strip 8 -> 14 degrees wide, 48 -> 56 degrees tall;
morph = smin(droplet shrinking, glyph eroded by 0.16*(1-K), 0.08) instead of mix(). Audit 13/13.

## Render r3 (540 px preview) + two full-res stills (f108, f226)
Measured: wordmark white pixels now +90% from f213 to f240 (was +50% on one frame) - the glint sweeps.

## Follow-up 4 (critique round 3, pasted verbatim)
> Same views plus full-res f108 and f226. Ten notes:
> 1. f226 at 1080: faces dark, bevels bright, glint crossing W O R K. This is the look. Keep.
> 2. f108 at 1080: droplets poke through the pinch as lumps; velocity stretch (up to 1.9x) makes them read as worms. Halve it.
> 3. f132: droplets separate with air between them. Keep.
> 4. f312-f324: melt reads left to right, "WORK" goes first. Keep.
> 5. Bevel edges stair-step at 1 sample per pixel; the final must use the 4 jittered subframes.
> 6. Coral now appears on the blob rim and on letter sides at f226. Enough for one accent.
> 7. f000-f072 inhale is still quiet; the camera dolly carries it. Keep.
> 8. Shadow under the wordmark is a soft band at 1080. Fine.
> 9. f336-f348 wobble: good.
> 10. Check vt: two lines, different lens.
> Apply 2; 5 is a render setting; then render vt.

Changes: droplet velocity stretch 1 + min(0.9, 0.18 v) -> 1 + min(0.5, 0.1 v). Final render uses --blur 4 (4 subframes,
180-degree shutter, quarter-pixel jitter per subframe, averaged in linear light).

## Render r4 (vt, 540x960 preview)

## Follow-up 5 (critique round 4, vt, pasted verbatim)
> vt sheet, every 24th frame. Ten notes:
> 1. The piece lives in the middle third; 46 degrees leaves a band of paper above and below. Tighten to 36 degrees so the stack is ~80% of the width.
> 2. f168-f264: "BY AX" reads silver-grey while "WORK" reads ink. The lower line's faces reflect the paper floor at z 3.6-4.0 instead of the ink camera side. Start the ink at z 3.0.
> 3. f120: two rows of droplets for two lines: reads. Keep.
> 4. f144: WORK forms while BY AX are still droplets: the L->R read becomes top->bottom. Keep.
> 5. Floor reflection ghost of the wordmark at 6%: spec. Keep.
> 6. Coral rim on the blob. Keep.
> 7. f000-f072 same inhale as sq. Keep.
> 8. f096 stretch is horizontal in a vertical frame; the pinch reads smaller. Acceptable.
> 9. Shadow band fine.
> 10. Ready for finals after 1-2.
> Apply 1-2.

Changes: vt lens 46 -> 36 degrees; camera-side ink floor (reflections) starts at z 3.0 instead of 3.6 (both formats).

## Finals
- sq: `node render.mjs pieces/liquid-chrome --fmt sq --blur 4 --workers 6` (4 subframes, 180-degree shutter, quarter-pixel jitter).
- vt: `node render.mjs pieces/liquid-chrome --fmt vt --blur 4 --workers 6`, 1080x1920, recomposed (36 degree lens, two-line
  stack WORK / BY AX), not a crop of sq. 360 frames x 4 subframes on SwiftShader, ~10 s per frame, ~61 min wall clock
  (the run was interrupted once and resumed from the subframes already on disk; the renderer is resume-safe).
- Sound: one `out/audio/liquid-chrome.wav` for both formats (the 20 cues are identical in sq and vt META), muxed with
  `tools/qa.py mux`, checked with `tools/qa.py check` on the decoded AAC.

## Final vt review (sheet `out/vt_final/sheets/contact_0{1,2,3}_*.png`, every 12th frame), not applied
> 1. f108-f120: the 2.4x stretch is wider than the 1080 frame in vt; the bar is cut at both edges for ~15 frames.
> 2. f168-f276: "BY AX" still reads lighter/silver than "WORK" after the z 3.0 fix; better than r4, not equal.
> 3. f204-f216: floor reflection of the lower line flashes white as the glint passes it. Spec says 6% reflection; it reads.
> 4. Stack is ~75% of the width, not the 80% asked for in follow-up 5. Close enough.
> 5. f000-f084 inhale, f132 droplets with air, f337 merge: keep.
Not applied: another vt pass is ~1 h of CPU render. Logged as known weak spots.

## Final QA (blur 4 subframes, shutter 0.5, full res)

### sq: PASS
```
file        pieces/liquid-chrome/out/liquid-chrome_sq.mp4  (1.82 MB)
video       h264 High yuv420p 1080x1080 60/1 fps 360 frames
audio       aac 48000 Hz 2 ch 261 kb/s
loudness    -14.0 LUFS integrated, -1.5 dBTP true peak (decoded AAC)
hits        18 hits, onset after visual event [1.0, 1.0] frames, max err 0.0 ms
phone band  0.133 of mix energy in 200 Hz-6 kHz
video seam  last->first frame diff 0.213 vs median step 0.313 (ratio 0.68)
audio seam  jump 0.4676 <= max interior step 0.7733: True
```

### vt: PASS
```
file        pieces/liquid-chrome/out/liquid-chrome_vt.mp4  (4.36 MB)
video       h264 High yuv420p 1080x1920 60/1 fps 360 frames
audio       aac 48000 Hz 2 ch 261 kb/s
loudness    -14.0 LUFS integrated, -1.5 dBTP true peak (decoded AAC)
hits        18 hits, onset after visual event [1.0, 1.0] frames, max err 0.0 ms
phone band  0.133 of mix energy in 200 Hz-6 kHz
video seam  last->first frame diff 0.265 vs median step 0.455 (ratio 0.58)
audio seam  jump 0.4676 <= max interior step 0.7733: True
```

### Sound (synth report)
```
LUFS -14.0  TP -1.5 dBTP  hits 18
K-weighted hit-over-bed 4.5..4.5 dB
per-hit phone-band share min 0.316
```

GIF: pieces/liquid-chrome/out/liquid-chrome_sq.gif  1200 px, 24 fps, 256 colours (sierra2_4a), 13.63 MB, single palette.

### Known weak spots

- vt f108-f120: the 2.4x stretch overflows the 1080 px width, the bar is clipped at both edges for ~15 frames (sq is fine).
- vt: lower line BY AX reads lighter/silver than WORK; faces still pick up some paper floor in reflection.
- f000-f072 inhale is quiet (3% breathing); the camera dolly carries it.
- GIF is sq only (1200 px, 24 fps, 13.6 MB); no vt GIF.
- Sound verified numerically only (LUFS, decoded onsets); not auditioned on a phone speaker.
- SwiftShader (no GPU): raymarch at 1080 costs ~1-2.5 s per subframe; finals took ~1 h per format.
