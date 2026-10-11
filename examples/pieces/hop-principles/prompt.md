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
