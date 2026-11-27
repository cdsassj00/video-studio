# Pitfalls (each one happened in a real render)

Format: **rule**. What went wrong → why → fix → how to check.

1. **Glow must not cover labels.** In the attention scene, the thick beam's bloom washed half of a word label away,
   and a candidate word's own halo blew out its middle character. Cause: labels were inside the bloom pass, and
   additive halos were drawn after them. Fix: draw labels in a separate `labelScene` after `UnrealBloomPass` (the
   starter does this). Keep halo diameter below about 3.4 units when labels sit 1.45 units under an orb, and dim the
   chosen candidate's halo to about 70 %. Check: full-size stills at every label moment; every character readable.

2. **The burst's first frames must not be mostly white.** The shatter frames came out as a white-gold blob
   (19-22 % of pixels near-white) for almost a second before the real flash. Cause: bloom .95, shard colours ×2.8,
   bright shockwave and sparks all at once. Fix: bloom strength .6, dipping to .3 during the burst; shard colour ×1.0-1.7;
   shockwave opacity .3; sparks .5; deliberate white flash at burst + 0.8 s or later. Check:
   `frame_check.py --white <burst>:0.5` (below 15 %; the window must end before the deliberate flash ramps up).

3. **Upscaled illustrations look soft.** 720x1280 images upscaled 1.5x looked soft next to crisp code-drawn text and
   particles. Fix: generate at 2K natively (`gen_image.py`, which refuses under 1080 px); `prep_assets.py` never upscales and
   warns. Check: the printed sizes.

4. **Faded labels must not drift.** Cluster labels faded to 35 % kept floating near the camera during the next scene:
   big ghost letters behind the title and over the orbs. Fix: fade to 0 (or ≤ 15 %) once a scene is over; cull with
   `visible = opacity > .01`; never place ghosts behind a title. Check: the frame sheet for any half-visible text.

5. **Edge-on 3D groups.** While the camera orbited 2.5 rad around the tower, the three-orb triangle (built in the
   z = 0 plane) turned edge-on and collapsed into a line. Fix: rotate the group with the camera (about 90 % of the camera
   angle) and put later objects in camera-relative positions (`rotY(offset, cameraAngle)`).

6. **Portrait framing.** Clusters spread ±9 units sideways fell off a 9:16 frame (visible half-width is about 5.5 units
   at 22 units distance, fov 50). Fix: stack vertically; check with a `--step 30` sheet before the full render.

7. **NaN turns bloom into black blocks.** `vector3.copy(color)` gives NaN (a Color has no x/y/z). One NaN pixel spreads
   through the bloom blur as stepped black rectangles. Fix: use a `THREE.Color` temp for colours. Check: any black
   blocky area in a burst frame.

8. **Dotted beams.** A strong flow pattern (`.55 + .45 sin(60x)`) made thick beams look like a dotted sausage. Fix:
   `.9 + .1 sin(14x)`.

9. **Hidden glow under multiply ink.** A glow drawn on a canvas *below* a `mix-blend-mode: multiply` ink splash vanished.
   Fix: put the glow canvas above the splash in the DOM.

10. **Hook too late.** The first title arrived at 1.7 s and frame 0 showed only a dot. Fix: first words by 0.25 s, the full
    question by 2.3 s.

11. **Images and fonts from file:// break WebGL and masks.** Fix: inline everything as data URIs (`prep_assets.py`).

12. **Syntax errors cost 3 minutes.** The renderer waits 180 s for `__ready`. Fix: `check.mjs` after every edit.

13. **Shared /tmp.** Another agent overwrote `/tmp/c.png` mid-review. Keep review images inside your piece folder.

14. **Dead pause in one-take narration.** A 2.3 s silence after a key line. Fix: `tts.py --cut A-B` (and shift the word
    times, which it does).

15. **Bloom on bright paintings.** A painting with a bright centre (the tower's light beam) + bloom = white-out. Fix:
    billboard opacity ≤ .5, background quad darkened, bloom threshold ≥ .75.
