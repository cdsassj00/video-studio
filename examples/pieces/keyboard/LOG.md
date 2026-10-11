# LOG — 02 Product shot: the desk keyboard

Receipts: every prompt and follow-up, verbatim, in order. Builder: the agent that wrote this kit.

## Prompt 1 (initial build)
Pasted verbatim from `prompt.md` (beat frames were pinned in the prompt before the build: W O R K f60 f75 f90 f105,
space f120, B Y f180 f195, space f210, A X f240 f255, Enter f330).

<!-- prompt.md verbatim -->
````text
# Directed prompt — 02 Product shot: "the desk" mechanical keyboard

```
GOAL: 8 s product loop for Work by AX: a compact 65% mechanical keyboard in ink and paper, one coral Enter key, types W-O-R-K-B-Y-A-X on the beat and hits Enter. Studio product film, not an ad. Seamless loop for X / Shorts.

OUTPUT: one self-contained HTML file, three.js 0.160.0 via jsdelivr importmap only (RoundedBoxGeometry from the same pinned examples/jsm). ?fmt=sq 1080x1080 and ?fmt=vt 1080x1920, composed separately (vt: closer, steeper camera, board fills 92% width, lower third keeps the typed line).

TIME: 8 s x 60 fps = 480 frames, seamless loop; frames 0..479, 479 flows into 0. window.renderAt(t) pure; ?t= never starts rAF; window.__ready after fonts, legend textures and shadow maps are built. No Date.now, timers or unseeded random.

LOOK: ink #0D0C0B case + keycaps (PBT, roughness 0.62), paper #EFEDE8 legends and sweep, ONE accent coral #FF4D2E: the Enter keycap only. Gold #D4AF69 only as the 1 px brass plate edge (not an accent). Legends: Inter 700, 34% of cap width, top-left aligned like a real keycap.
MODEL: 15 x 5 grid at 19.05 mm pitch scaled to 1 unit = 1 key; case = rounded box 15.6 x 5.6 x 0.55, radius 0.18, 7 degree typing angle; keycaps = RoundedBoxGeometry 0.86 x 0.86 x 0.42 radius 0.09, 2 segments, top 0.72 x 0.72; spacebar 6.25 u; Enter 2.25 u coral.
LIGHT: key softbox upper-left 45 degrees, intensity 3.2, 2400 K-ish warm white (FFF1E0); fill from camera-right, 0.6, cool white; rim from behind-right, 4.0, so the case top edge draws a 1 px line; ambient hemisphere 0.25 paper/ink. PCF soft shadows 2048, radius 4. ACES filmic, exposure 1.0. Paper sweep floor (no horizon line).
CAMERA: 28 degree lens (vt 36). Never parks: one continuous path, periodic in 8 s: low 3/4 front-left dolly along the row (0-2.7 s), crane up over the board (2.7-5.4 s), arc down to front-right hero 3/4 (5.4-8 s), ease move 0.76,0,0.24,1 per leg with the legs overlapping 0.25 s so speed never hits zero. Focus on the active key.

MOTION:
Key press = 4 mm travel (0.16 u): down 5 frames with exit 0.7,0,0.84,0 (bottom-out IS the visual event), hold 2 frames, release with spring zeta 0.42 f 9 Hz (overshoot ~23% then settle). Neighbours dip 6% of travel 3 frames later (overlap).
Typing on a 120 BPM grid (beat n at n*60/120 s, never accumulated): W O R K on eighths from beat 2 (f60 f75 f90 f105), space beat 4 (f120), B Y on eighths from beat 6 (f180 f195), space beat 7 (f210), A X beat 8 and 8.5 (f240 f255), Enter (coral) beat 11 (f330) with a bigger 6 mm press and a 0.06 u case nudge. Hold until beat 16 = 8 s.
Typed line: "WORK BY AX" appears in paper-on-ink 1 character per keypress, exactly on the bottom-out frame, left-aligned in a thin slab above the board (sq) / lower third (vt). No caret blink (banned motion with no cause); caret is a 2 px coral bar that moves with each character. On Enter a coral underline swipes under the line (enter ease, 18 frames, f330-f348) and the line holds 0.3 x 3 + 0.5 = 1.4 s minimum (we hold f348-f450 = 1.7 s), then clears with exit ease in 10 frames (f450-f460) before the loop.

SHOTS (one hero move each):
S1 f0-161 dolly along the row; hero = W O R K presses.
S2 f162-323 crane up; hero = B Y A X presses (camera is secondary, starts 150 ms after the first press of the shot).
S3 f324-479 arc to hero 3/4; hero = the coral Enter press and the underline swipe.

SOUND (code only): thock on each bottom-out, top-out tick on each release; Enter is a bigger thock; a soft sub on the downbeats; each hit lands 1 frame after its bottom-out frame, cosine start. Bed 120 BPM, 16 beats = 8 s.

BANNED: purple/blue gradients, glow, RGB backlighting, lens flares, decorative particles, floating keycaps exploding, everything fading in at once, fade-slide-up text, centered-everything, text moving while read, camera that stops, Dutch angles, depth-of-field so shallow the legends blur, dust.

QA: stills f0, f90, f150, f200, f300, f348, f400, f479; contact sheet every 12th frame 4x3; onion skin over the Enter press; speed graph of camera position and pressed-key depth; audit: every key bottom-out frame equals its beat-grid frame exactly; camera speed never below 15% of its median; seam f479 -> f0.
````

Audit before the first render: 23/23 (11 bottom-outs on their beat frames, 10 characters appear on their bottom-out
frame, camera min speed >= 15% of median, camera seam 0).

## Render r1 (540 px preview, 480 frames, 71 s on 4 workers)
Views: `out/sq_r1/sheets/contact_0[1-4]_*.png`, `onion_f320-f350.png`, `out/speed_sq.png`.

## Follow-up 2 (critique round 1, pasted verbatim)
> Senior motion designer, frames and the speed graph only. Ten notes, impact first:
> 1. Speed graph: the camera nearly parks at f300 (0.3 u/s) and whips to 24 u/s at f400. Per-leg easing on a spline does this. The audit passed only because the median is low too.
> 2. f060-f132: you never see a key go down. The camera frames the board, not the press. W at f060 is a speck top-left.
> 3. f330: the coral Enter, the hero of S3, is cut by the right edge. The one accent in the piece is off-frame on its own beat.
> 4. f084-f132: the brass plate reads as a thick gold band. Brief says 1 px edge, not an accent.
> 5. f000-f048: top-row caps go light grey at grazing angles. Ink keycaps must stay ink.
> 6. The tiny "WORK BY AX — TYPE" label is 20 px: decorative, fine.
> 7. f408-f420: the low pass puts the camera at key height; the board becomes a strip.
> 8. No contact shadow under the case reads; the board floats.
> 9. Typed slab and underline: good. Caret reads as a cursor: keep.
> 10. Underline swipe at f330-f348 lands; hold is long enough.
> Apply 1-5.

Changes: camera target now follows the pressed key (Gaussian weights, sigma 0.55 s, wrapped in time); camera = target +
closed uniform Catmull-Rom of 3 offsets (low 3/4 left, crane, 3/4 right), no per-leg easing; brass plate 15.12 x 5.12 x
0.04 at y 0 -> 15.02 x 5.02 x 0.03 at y -0.035; keycaps roughness 0.62 -> 0.74, envMapIntensity 0.6 -> 0.3. Audit 23/23.

## Render r2 (540 px preview)

## Follow-up 3 (critique round 2, pasted verbatim)
> Same views. Ten notes:
> 1. f060-f132: still can't see a key travel 4 mm. Camera is ~9 units out and the target averages five keys at once (sigma 0.55 s), so it sits between W and K. Come closer and let the target commit to the key being pressed, slightly ahead of it.
> 2. f096-f132: gold shows through every gap between caps: a gold grid, not a 1 px edge. Plate goes ink; brass only on the outer edge.
> 3. f324-f372: Enter is framed and pressed on its beat. Keep.
> 4. Speed graph: no collapse, no whip (max 12.8 u/s). Keep the uniform spline.
> 5. Probe the camera's 3D speed, not x/z only: the x/z trace dips at f330 while the crane is still moving.
> 6. f408-f420: low pass flattens the board to a strip; acceptable as the return leg.
> 7. Keycap legends are crisp. Keep.
> 8. Typed slab: 600 px is large next to a product shot; acceptable, it is the payoff.
> 9. Shadows between caps read. Keep.
> 10. f000-f048: approach with nothing pressed; it is the count-in (beats 0-2). Keep.
> Apply 1, 2, 5.

Changes: camera offsets x0.77 (low left (-4.3, 2.9, 5.0), crane (-0.6, 7.4, 3.2), right (4.1, 2.9, 4.9)); target sigma
0.55 -> 0.32 s with a 0.1 s lead; plate ink (metalness 0.6, roughness 0.5) + four 0.02-wide brass edge strips; probe
reports camSpeed3d.

## Render r3 (540 px preview)

## Follow-up 4 (critique round 3, pasted verbatim)
> Same views. Ten notes:
> 1. Overcorrected: the frame is wall-to-wall ink caps, the paper studio is gone, and at f060 W is still just off the left edge (target sits between O and R; half-width at 7 units with 28 degrees is 1.75 keys). Back off to x0.9 and open the lens to 32 (vt 40).
> 2. Target still averages three keys; tighten sigma to 0.25 s so it commits to the current pair.
> 3. f300-f360: the Enter press is the best shot in the piece. Keep.
> 4. Brass reads as an edge now, not a grid. Keep.
> 5. Caps stay ink at grazing angles. Keep.
> 6. f144-f168: between K and B the camera drifts over nothing for 50 frames; it's the bar of rest before beat 6. Keep.
> 7. f384-f420 return leg is darker; acceptable.
> 8. Typed slab sits over the caps in sq; it's on an ink slab so it stays legible. Keep.
> 9. Legends stay legible through the crane. Keep.
> 10. Ready for finals after 1-2; check vt in the final QA stills.
> Apply 1-2.

Changes: camera offsets (-5.0, 3.4, 5.9) / (-0.7, 8.6, 3.8) / (4.8, 3.4, 5.8); lens 28 -> 32 (vt 36 -> 40); target sigma 0.32 -> 0.25 s.

## Stills check r4s (sq + vt, f060 f090 f150 f200 f255 f330)

## Follow-up 5 (critique round 4, pasted verbatim)
> Stills only, sq over vt. Notes:
> 1. f060: W is still off the left edge. The word WORK spans 7 keys (W x -4.5, O x +2.5): no key-level camera can hold both. Frame the word, not the key: word-level target (sigma 0.45 s) and a per-word zoom: WORK wide, BY / AX close, Enter closest.
> 2-10. (After the change) f060 W in frame, f090 O-R-K in frame, f200 B-Y close, f255 A-X close, f330 Enter close and coral. vt holds the same keys with more board below. Keep. Go to finals.

Changes: target sigma 0.25 -> 0.45 s (word level), camera offset scaled per word by zoom (W O R K + space 1.55,
B Y space A X 0.95, Enter 0.85) blended with sigma 0.6 s. Audit 23/23.

## Final QA (blur 4 subframes, shutter 0.5, full res)

### sq: PASS
```
file        pieces/keyboard/out/keyboard_sq.mp4  (3.72 MB)
video       h264 High yuv420p 1080x1080 60/1 fps 480 frames
audio       aac 48000 Hz 2 ch 259 kb/s
loudness    -14.1 LUFS integrated, -1.4 dBTP true peak (decoded AAC)
hits        22 hits, onset after visual event [1.0, 1.0] frames, max err 0.0 ms
phone band  0.222 of mix energy in 200 Hz-6 kHz
video seam  last->first frame diff 5.348 vs median step 6.372 (ratio 0.84)
audio seam  jump 0.2602 <= max interior step 0.8619: True
```

### vt: PASS
```
file        pieces/keyboard/out/keyboard_vt.mp4  (4.44 MB)
video       h264 High yuv420p 1080x1920 60/1 fps 480 frames
audio       aac 48000 Hz 2 ch 259 kb/s
loudness    -14.1 LUFS integrated, -1.4 dBTP true peak (decoded AAC)
hits        22 hits, onset after visual event [1.0, 1.0] frames, max err 0.0 ms
phone band  0.222 of mix energy in 200 Hz-6 kHz
video seam  last->first frame diff 4.256 vs median step 4.82 (ratio 0.88)
audio seam  jump 0.2602 <= max interior step 0.8619: True
```

### Sound (synth report)
```
LUFS -14.03  TP -1.5 dBTP  hits 22
K-weighted hit-over-bed 4.5..4.5 dB
per-hit phone-band share min 0.394
```

GIF: pieces/keyboard/out/keyboard_sq.gif  640 px, 15 fps, 96 colours (bayer:bayer_scale=4), 13.94 MB, single palette.

### Known weak spots

- Camera frames whole words, not single keys: on fast pairs (B-Y, A-X) the pressed key is in frame but not centred.
- Return leg f384-f420 sits darker (camera faces away from the key light) and shows near-black keycap mass.
- Typed line is a 2D canvas overlay, not a mesh in the scene; it does not take scene lighting or DOF.
- f120: the caret jump on space smears into a double caret under motion blur (4 subframes).
- GIF had to step down to 640 px / 15 fps / 96 colours to stay under 15 MB: the orbiting camera changes every pixel every frame.
- Sound verified numerically only; not auditioned on a phone speaker.
- SwiftShader (no GPU): ~2-2.5 s per frame at blur 4; soft shadows are PCFSoft 2048, no SSAO.
