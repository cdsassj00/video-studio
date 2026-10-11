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
