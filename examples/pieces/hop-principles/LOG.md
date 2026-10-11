# LOG — 03 Animation principles: the coral hopper

Receipts: every prompt and follow-up, verbatim, in order. Builder: the agent that wrote this kit.

## Prompt 1 (initial build)
Pasted verbatim from `prompt.md`.

<!-- prompt.md verbatim -->
````text
# Directed prompt — 03 Animation principles: the coral hopper

```
GOAL: Teach five animation principles in one 8 s loop. A coral ball character hops between keyframe diamonds on a scrolling timeline; each principle's label lights on the exact frame it happens. Feel: a clean motion-design lesson card, playful but exact. Seamless loop for X / Shorts.

OUTPUT: one self-contained HTML file, Canvas 2D only (no libraries). ?fmt=sq 1080x1080 and ?fmt=vt 1080x1920, composed separately: sq = labels as a left column top-left, timeline at y 820; vt = labels stacked top, character larger (radius 80 vs 64), timeline at y 1300, arc 420 px vs 300 px.

TIME: 8 s x 60 fps = 480 frames, seamless; two identical hops of 240 frames (8 beats at 120 BPM). frames 0..479, 479 flows into 0. window.renderAt(t) pure; ?t= never starts rAF; window.__ready after the Inter 800 and 500 fonts load. No Date.now, timers or unseeded random.

LOOK: paper #EFEDE8 ground, ink #0D0C0B lines and type, ONE accent coral #FF4D2E (the character, the playhead). Gold #D4AF69 is a state color only: a keyframe diamond turns gold on the exact frame the playhead crosses it. Type: Inter 800 labels 34 px (vt 44), Inter 500 frame numbers 18 px (vt 24). Ink at 22% for unlit labels, 100% when lit, with a 6 px coral dot. No gradients, no shadows except the character's floor contact ellipse.

TIMELINE: a ruler that scrolls left at a constant 2.4 px per frame (vt 2.0) under a fixed coral playhead at x 700 (vt 760). Ruler numbers are the loop's own frame numbers (mod 480), ticks every 5 frames, numbers every 30. Keyframe diamonds sit on the ruler at the key poses: f30/f270 anticipation, f60/f300 takeoff, f90/f330 apex, f120/f360 contact (large diamond, the one the character lands on). A counter above the playhead reads the current frame, e.g. "f 084".

MOTION (cycle u = frames since contact, 0..239; contact at f120 and f360):
u 0: contact on the big diamond: squash to sy 0.65 by u 2 (area-preserving sx = 1/sy), recover with spring zeta 0.32, f 2.2 Hz (follow-through overshoot to ~1.12).
u 0-150: rest, riding the ruler leftward with the world (it is on the diamond).
u 150-180: ANTICIPATION: crouch to sy 0.72 with move ease 0.76,0,0.24,1, lean back 10 px, eyes slide toward the target.
u 180: takeoff: sy 0.72 -> 1.30 in 4 frames (enter 0.16,1,0.3,1).
u 180-240: airborne 60 frames on a true parabola, height 300 px (vt 420), screen travel 432 px (vt 360) landing exactly on the playhead at u 240 = 0; stretch along velocity: 1.30 at takeoff, 1.0 at apex, 1.22 just before contact.
Antenna tuft (OVERLAPPING ACTION / FOLLOW-THROUGH): a stalk with a knob; angle is a sum of damped responses to the two events: takeoff kick (lags back, zeta 0.28, 2.5 Hz, starts 3 frames after takeoff) and contact kick (whips forward, zeta 0.25, 2.2 Hz). Every response is evaluated per event from t, never integrated.
Arc trace: ink 30% dots every 4 frames along the flown path; it exits with exit ease over 20 frames after contact.

LABELS (ordered top to bottom by when they light; they never move, only switch state; the frame number of the event appears next to the label when it lights):
ANTICIPATION u150 (f30, f270) / SQUASH & STRETCH u180 (f60, f300) / OVERLAPPING ACTION u184 (f64, f304) / ARCS u210 (f90, f330) / FOLLOW-THROUGH u4 (f124, f364).
All lit labels clear together at u 130 (f10, f250) with a 10-frame exit; the last lit label holds 126 frames = 2.1 s > 0.3 x 1 + 0.5.

SHOTS (one hero move each): S1 f0-f29 rest + clear (hero: label clear), S2 f30-f59 anticipation (hero: crouch), S3 f60-f119 flight (hero: the arc; tuft is secondary at 60% amplitude, 3 frames later), S4 f120-f239 contact + follow-through (hero: squash); S5-S8 repeat at +240.

SOUND (code only): soft tick when each label lights, rising "boing" on takeoff, contact thud on the big diamond, a bell when ARCS lights at the apex. Each hit 1 frame after its event, cosine start. Bed 120 BPM, 16 beats.

BANNED: purple/blue gradients, glow, lens flares, decorative particles or confetti, everything fading in at once, fade-slide-up labels, centered-everything, text moving while read, a playhead that jumps, linear (un-eased) squash, rotation of the whole character, emoji faces.

QA: stills f0, f30, f60, f64, f90, f120, f124, f150, f250, f479; contact sheet every 12th frame 4x3; onion skin over f60-f120 (must show a clean parabola with spacing tighter at the apex); speed graph of the character; audit: contact frames 120/360 exact (character bottom touches the diamond top within 0.5 px), label light frames exact, apex at f90/f330, seam f479 -> f0.
````

Build note: the first audit compared the label frames against the same formula that drew them (a tautology).
Rewrote it to scan the drawn lit-state frame by frame for false->true transitions. 19/19 pass.

## Render r1 (540 px preview, 480 frames, 17 s on 3 workers)
Views: `out/sq_r1/sheets/contact_0[1-4]_*.png`, `onion_f060-f120.png`, `out/speed_sq.png`.

## Follow-up 2 (critique round 1, pasted verbatim)
> Senior motion designer, frames only. Ten notes, impact first:
> 1. f000-f132: the frame numbers next to lit labels are float garbage ("f129.999999999", "f063.00000000003") and wrong (ANTICIPATION shows f123, it happened at f030). The whole lesson depends on these numbers.
> 2. The character is 128 px in a 1080 frame and the labels are 34 px: from a phone the card reads as empty paper. Bigger character, bigger labels.
> 3. f060-f132: OVERLAPPING ACTION and FOLLOW-THROUGH light but the antenna barely moves (about 19 degrees). The label claims a principle the frame doesn't show.
> 4. f048-f060: the crouch at sy 0.72 with area-preserving sx is a pill, not a character. Ease it to 0.78.
> 5. Arc trace dots are 4 px at 30%: invisible in the sheet. ARCS needs its evidence.
> 6. f024-f036: dead zone, all labels dim, character drifting. It is the reset beat; keep but watch it.
> 7. Ruler numbers 18 px: fine at 1080 but they fight the labels for nothing.
> 8. Contact shadow during rest is a flat smear, acceptable.
> 9. The playhead counter sits at the very top of a 560 px line: far from the action.
> 10. Gold diamonds left of the playhead read well: keep.
> Apply 1-5.

Changes: label frame = round(tf - (u - u_event) mod 240) as an integer; sq R 64 -> 84, labels 34 -> 40 px, ruler 18 -> 20 px,
vt R 80 -> 104, labels 44 -> 50 px; antenna response amplitudes 0.55/0.65 -> 1.0/1.1 rad and stalk 0.75R -> 0.95R;
crouch sy 0.72 -> 0.78; arc dots 4 px @30% -> 5.5 px @40%. Audit 19/19.

## Render r2 (540 px preview)

## Follow-up 3 (critique round 2, pasted verbatim)
> Same views. Ten notes:
> 1. f084-f108: the character flies through the label column; at the apex the antenna crosses ARCS / FOLLOW-THROUGH. Text is being covered while read. Lower the ruler, tighten the column, push the hop right.
> 2. Diamonds are 9 px half-height: the gold state change is too small to read on a phone.
> 3. The "f 000" counter is 28 px: it is the clock of the whole lesson, give it weight.
> 4. Antenna overlap now reads (f072 back, f132 forward). Keep.
> 5. Label numbers are correct now (f030 f060 f064 f090 f124 / f270 f300 f304 f330 f364). Keep.
> 6. f048: crouch still slightly pill-like; acceptable at 0.78.
> 7. Arc dots read. Keep.
> 8. Contact shadow fine.
> 9. f024-f036 reset beat still quiet; the clear is the move. Keep.
> 10. Check vt before calling it done.
> Apply 1-3, then render vt.

Changes (sq): ruler y 840 -> 900, playhead x 720 -> 760, arc 330 -> 300 px, labels y0 120 -> 96, row 64 -> 52 px,
36 px type; diamonds 9/16 -> 11/20 px; counter 28 -> 30 px. Audit 19/19.

## Render r3 (540 px preview, sq and vt)

## Follow-up 4 (critique round 3, pasted verbatim)
> sq and vt side by side. Ten notes:
> 1. vt: the bottom 30% under the ruler is empty paper and the character is a 208 px dot in a 1920 frame. vt is recomposed, not a tall sq. Ruler down to 1480, character to R 124.
> 2. vt: labels at 50 px read like footnotes on a phone; 56 px, starting higher (y 200) so the apex never reaches them.
> 3. vt: arc 440 -> 460 with the bigger body; check that the antenna tip at the apex clears the last label row.
> 4. sq: apex clears the label column now. Keep.
> 5. sq: labels light with the right frame numbers. Keep.
> 6. sq f048-f060: crouch, then takeoff stretch at f060: anticipation reads. Keep.
> 7. sq f132: follow-through antenna whip reads. Keep.
> 8. Counter reads at 30 px. Keep.
> 9. Gold diamonds stay gold for 240 frames after the crossing; reads as "played". Keep.
> 10. Both: no banned items found; add "character overlapping text" to BANNED for this piece.
> Apply 1-3 (vt only).

Changes (vt): R 104 -> 124, ruler y 1300 -> 1480, playhead x 760 -> 780, arc 440 -> 460, labels 50 -> 56 px from y 200
every 88 px, ruler numbers 26 px, counter 38 px. BANNED += "character overlapping text".

## Final QA (blur 4 subframes, shutter 0.5, full res)

### sq: PASS
```
file        pieces/hop-principles/out/hop-principles_sq.mp4  (0.96 MB)
video       h264 High yuv420p 1080x1080 60/1 fps 480 frames
audio       aac 48000 Hz 2 ch 249 kb/s
loudness    -14.0 LUFS integrated, -1.5 dBTP true peak (decoded AAC)
hits        12 hits, onset after visual event [0.996, 1.0] frames, max err 0.062 ms
phone band  0.216 of mix energy in 200 Hz-6 kHz
video seam  last->first frame diff 1.058 vs median step 0.989 (ratio 1.07)
audio seam  jump 0.1868 <= max interior step 0.7848: True
```

### vt: PASS
```
file        pieces/hop-principles/out/hop-principles_vt.mp4  (0.90 MB)
video       h264 High yuv420p 1080x1920 60/1 fps 480 frames
audio       aac 48000 Hz 2 ch 249 kb/s
loudness    -14.0 LUFS integrated, -1.5 dBTP true peak (decoded AAC)
hits        12 hits, onset after visual event [0.996, 1.0] frames, max err 0.062 ms
phone band  0.216 of mix energy in 200 Hz-6 kHz
video seam  last->first frame diff 0.784 vs median step 0.711 (ratio 1.1)
audio seam  jump 0.1868 <= max interior step 0.7848: True
```

### Sound (synth report)
```
LUFS -14.0  TP -1.5 dBTP  hits 12
K-weighted hit-over-bed 4.5..4.5 dB
per-hit phone-band share min 0.361
```

GIF: pieces/hop-principles/out/hop-principles_sq.gif  1200 px, 24 fps, 256 colours (sierra2_4a), 10.89 MB, single palette.

### Known weak spots

- Crouch at f048/f288 still slightly pill-like (squash 0.78); a stronger squash read more cartoon than intended.
- f000-f030 reset beat is quiet: the label clear is the only move.
- vt top 10% is empty paper above the label column.
- Sound verified numerically only (LUFS, K-weighted hit deltas, decoded onsets); not auditioned on a real phone speaker.
- Rendered on SwiftShader (no GPU); 2D canvas so no quality loss, only speed.
