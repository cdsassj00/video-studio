# When an experiment breaks

| Symptom | Paste this fix |
|---|---|
| Flicker or jitter | Make every value a pure function of t. Replace Math.random with a seeded generator. Remove timers and CSS transitions. |
| Wrong or fallback font | Load the font with FontFace and wait for document.fonts.ready before setting __ready. |
| Hiccup at the loop seam | Render frames 0 to N-1 only. Drive the loop from phase = frame / N with whole cycles. Evaluate event responses with mod(t - t_event, D). |
| Audio drifts off the beat | Compute each beat as n x 60 / BPM and round per beat. Never add a rounded frame count. |
| Jank or dropped frames | Animate only transform and opacity (DOM). In canvas/WebGL, never depend on frame timing. |
| Banding in the GIF | No gradients. Flat colors only, or dither the palette (`qa.py gif` falls back to bayer). |
| Blurry or shimmering text | Snap resting text to whole pixels. Render at 2x and scale down, or use the jittered subframes. |
| Text moves before you can read it | Hold every text state 0.3 s per word plus 0.5 s before it moves. |
| Everything moves at once | One hero move at a time. Others start 150 ms later at 60% of its travel. |
| A planned frame is off by a few frames (audit) | The ease never reaches 1.0 exactly where you think: `enter` crosses 0.999 at ~90% of its duration. Shift the start, or use `exit` for impacts that must land on the last frame. |
| A specular "glint" is invisible | Flat faces are mirrors: they see one direction. Sweep only the angles the faces can see and widen the strip until each face is lit for 6+ frames. Measure white pixels per frame. |
| Camera nearly parks / whips | Don't ease each leg of a spline. Use a closed uniform Catmull-Rom and check min speed >= 15% of median on the speed graph. |
| Hero is off-frame on its own beat | Let the camera target follow the event (Gaussian weights around each event time, wrapped in time). |
| Mid-morph debris between two SDFs | Don't mix() distances. Erode one shape while the other grows and smooth-union them. |
| Hit is inaudible on a phone | Its energy is under 200 Hz. Add a 300-1500 Hz knock and a 1 kHz click; check phone-band share >= 0.25. |
| Decoded AAC peaks over -1 dBTP | Limit with 4x oversampled peak detection at -1.5 dBTP; measure the decoded file, not the WAV. |
| WAV says -14 LUFS, MP4 says -11 | A dual-mono stereo file is +3.01 dB louder than the mono you measured (BS.1770 sums channels). Measure the stereo array you will write. |
| GIF of a 3D camera move is 80+ MB | Every pixel changes every frame, so inter-frame GIF compression can't help. Step size and fps down (`qa.py gif` ladder) and record the chosen setting; flat 2D pieces fit at 1200 px x 24 fps. |
| Audio "seam jump" looks huge | A beat lands on sample 0 with a cosine-phase start, so the first sample is a peak by design. Compare the seam jump to the largest interior step, not the median. |
