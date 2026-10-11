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
