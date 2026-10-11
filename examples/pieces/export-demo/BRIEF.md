# BRIEF — export-demo (video-studio 2.2.0 worked example)

All frame numbers are GLOBAL and INCLUSIVE at 30 fps (frame = seconds x 30). Template: templates/brief/BRIEF.md.

## 1. GOAL
- Viewer: someone scrolling a feed on a phone; product = a video app's one-click export (fictional, no real brand).
- Opening copy (4 words): "Export in one click"  ·  Closing copy: "Ship your launch today."
- Remember: one press → the file is ready.

## 2. DELIVERY + ASSETS
- Composition 1080x1080, 30 fps, 360 frames (0 – 359), 12.0 s, loop: yes (frame 359 = frame 0 = empty background).
- Assets inspected: none supplied → no logo, no real product UI; the card is a generic drawn mock. Fonts: Inter
  500 / 700 / 800 (pinned CDN, cached in core/web/vendor). Samples: `sfx/click.wav`, `sfx/reveal.wav` (made by
  `sfx/make.py`, deliberately with 25 ms / 150 ms lead-in to exercise onset compensation).

## 3. LAYOUT (design px)
- Background #0E1116; panel #171B22; line #2A303B; text #F2F4F7; muted #8A93A3; accent #4C7DFF; ok #2FBF71.
- Margins left / right 96. Headline box x 96 y 112 w 888, 800 76px, line height 1.08 (82 px), max 2 lines, left.
- Label: 500 34px, 1 line, w 888, y = headline bottom + 22 px.
- Card x 156 y 420 w 768 h 420, radius 28, flat shadow (0, 16) 35% black; button 588, 684, 240x88 r 18; badge
  centre 860, 512 r 40. Closing box x 96 y 440 w 888, 800 76px, centred, max 2 lines.
- Layer order: bg → headline → label → card (shadow, panel, content, button / result, badge) → cursor → closing.
- Layout limits (copy fit, `python -m studio copyfit examples/pieces/export-demo`, all PASS): headline longest
  planned copy "Export every cut and caption in one click" = 2 lines, widest 777 / 888 px; the variant "… caption and
  thumbnail in one single click" = 4 lines → FAIL → copy shortened. Closing current copy fits one line with 10 px to
  spare (878 / 888). Full list in layout.json "limits".

## 4. SCENES
| Scene | Frames | Event | Offsets / opacity / easing | Incoming | Outgoing (carried) |
|---|---|---|---|---|---|
| S1 opening | 0 – 59 | headline in at f6, label at f9 (+0.1 s) | y +40 → 0 spring snappy; opacity 0 → 1 over 12 f; legible f17 | empty bg | headline + label at final positions |
| S2 product | 60 – 149 | card enters, lands, slow push | y +60 → 0, scale 0.96 → 1 spring snappy, opacity over 10 f, blur 6 → 0 px f60 – 67 only; settled ≤ 2 px at f66; push 1.00 → 1.03 linear f84 – 174 | headline | card landed, push running |
| S3 action | 150 – 209 | cursor travels to Export, press | cursor from (1180, 1160) → button f150 – 186 outCubic; press f195: scale 1.6 x (1 → 0.92 → 1), button #3A66D9 f195 – 209 | card | pressed button, cursor on it |
| S4 result | 210 – 269 | reveal + readable hold | f210 badge pops (0.6 → 1, snappy) + button out in 2 f; result row from f211 (y +12 → 0); cursor fades f214 – 222; shimmer f222 – 262 | button | result card, push held at 1.03 |
| S5 closing | 270 – 359 | exit, closing copy, out | exit f270 – 278 (8 f, inCubic, −24 px); closing in f280 (18 f, snappy); out f350 – 358 | result | empty bg (= frame 0) |

Sound cues (`python -m studio cues examples/pieces/export-demo`): f60 whoosh (card entrance, 14 f swell) · f195
click sample (align onset) · f210 reveal sample (align peak = strongest hit) · f280 tick (closing copy). Hits land
1 frame after the event (sfx-sync.md).

## 5. IMPLEMENTATION + REVIEW (what was run)
1. Direction stills f30 / f230 / f320 (`piece preview --list 30,230,320`).
2. Stage 1 (S1 + S2): stills 0, 18, 42, 60, 119 (`--list`) + moving preview `--range 0-149`. For this tool demo the
   agent reviewed and approved the stage itself; on a user job this is where you stop and wait.
3. S3 – S5 with check frames 186, 193, 195, 199 · 210, 216, 230 · 270, 290, 320, 359; boundary clip `--range 195-225`.
4. Critique (four-field corrections): pass 1 7/10 → two fixes (f210 overlap, f230 cursor); pass 2 8/10 → ACCEPT
   (critique/LOG.md).
5. Final: `piece render --fmt sq` → `piece probe` (audit 8/8) → `piece sound` → `piece qa --fmt sq` (pass) → `cues`.
