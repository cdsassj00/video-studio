# Critique log — export-demo
Threshold 8/10, max 2 passes, fix the top two defects per pass.

## Pass 1 — 2026-10-11T21:44:27
checkpoints 1s, 2.4s, 6.2s, 6.5s, 7s, 7.67s, 10.67s → `docs/articles/2026-10-11-beamnxw/critique_pass1.jpg`
- score 7/10 → **FIX**
  - correction 1 (fix): [info] f210 | on the reveal frame the opaque Export button overlaps the result row text (both drawn) | change: button exits in 2 f (f210-211) and the result row starts at f211 | keep: badge pop on f210, hit cue f210, row position
  - correction 2 (fix): [detail] f230 | cursor rests on the result row next to 'Exported' after the reveal | change: cursor fades out f214-222 (8 f, 0.27 s) | keep: card, result row, press f195, reveal f210
  - correction 3: [detail] f195 | pressed button colour #3A66D9 vs #4C7DFF is hard to see at phone size | change: keep (press scale 0.92 carries the press) | keep: everything
  - note: stage 1 (f0-149) stills 0,18,42,60,119 + range clip 0-149 reviewed and approved by the agent for this tool demo (no user approval was asked)

## Pass 2 — 2026-10-11T21:44:43
checkpoints 1s, 2.4s, 6.2s, 6.5s, 7s, 7.67s, 10.67s → `docs/articles/2026-10-11-beamnxw/critique_pass2.jpg`
- score 8/10 → **ACCEPT**
  - correction 1: [detail] f018-059 | opening holds still for 1.4 s with the lower two-thirds empty | change: keep (inside the 1.7 s reading window of the headline) | keep: everything
  - correction 2: [detail] f210 | badge starts at 0.6 scale on the reveal frame, reads small for one frame | change: keep (the hit lands f211; full size by f214) | keep: everything
  - note: both pass-1 fixes held: f210 shows only the button leaving + badge, f230 has no cursor

