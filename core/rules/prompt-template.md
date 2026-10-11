# Directed prompt template

Replace every <> with numbers. Adjectives are not allowed where a number fits ("fast" -> "8 frames", "soft" ->
"zeta 0.8"). Write this file before any code; it is receipt #1 in LOG.md.

```
GOAL: <one sentence: what moves, what it means, where it will be posted>. Feel: <3 words>.

OUTPUT: one self-contained HTML file, <three.js 0.160.0 via jsdelivr importmap | Canvas 2D, no libraries>.
?fmt=sq 1080x1080 and ?fmt=vt 1080x1920, composed separately: <what changes in vt: lens, scale, layout>.

TIME: <s> s x <fps> fps = <frames> frames, <seamless loop | one-shot>; frames 0..<N-1>, N-1 flows into 0.
window.renderAt(t) sets everything from t; with ?t= never start requestAnimationFrame; window.__ready after <fonts,
bakes, shadow maps>. No Date.now, timers or unseeded random.

LOOK: <hex> background, <hex> lines/type, ONE accent <hex> used only for <what>. <hex> is a state colour only (if any).
Type: <family weight size>, tracking <em>. Materials: <roughness, F0, metalness>.
MODEL (3D): <dimensions in units, bevel radius, segments, what each part is>.
LIGHT / CAMERA (3D): key <dir, intensity, colour>, fill <...>, rim <...>; lens <deg>; path <poses + times>,
never parks (min speed >= 15% of median).

MOTION (tokens from motion.js):
enter 0.16,1,0.3,1 / move 0.76,0,0.24,1 / exit 0.7,0,0.84,0 (exits 40-50% shorter) / pop 0.34,1.56,0.64,1.
Springs as damping ratio + frequency (zeta 0.7-0.85 UI settle, 0.3-0.5 rubber). Durations in frames.
Stagger: letters 1 frame, words 60-120 ms. Text holds still 0.3 s per word + 0.5 s.
<frame-by-frame beats: "f84-f131: ...">

SHOTS (one hero move each, secondary moves 50-70% travel, 100-200 ms later, handoff named):
S1 f<a>-f<b> <hero> ...

SOUND (code only): <hit per event>; each hit lands 1 frame after its visual event, cosine start; hits 3-6 dB over
the bed (K-weighted); bed <BPM>, <beats> = loop length.

BANNED: purple/blue gradients, glow, lens flares, decorative particles, everything fading in at once, fade-slide-up
on every element, centered-everything, text moving while read, <piece-specific>. Extend after every render.

QA: stills at <named frames>; contact sheet every 12th frame 4x3; onion skin over <range>; speed graph of <hero>;
audit: <planned frame == actual frame for every event>; seam f<N-1> -> f0.
```
