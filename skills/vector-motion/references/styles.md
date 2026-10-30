# vector-motion style library

All styles: flat vector on canvas 2D, no fake 3D lighting, no glow/blur on text, 1-3 accent colours max, Pretendard (Korean) + Geist Mono (labels).

## 1. Blueprint / line-art assembly (`templates/blueprint.html`)
- Palette: paper `#F3EEE3`, ink `#15171A`, copper `#C2662D`; grid minor 30 px at 7 % ink, major 150 px at 16 %.
- Devices: grid draw-on, frame + rulers, title block ("개념도 · 실제 사양 아님"), core ring with tick marks, modules drawn on as
  rectangles with header rule + corner marks + part IDs, numbered copper bubbles (overshoot), elbow connectors, dimension lines
  with knocked-out labels, PARTS / ASSEMBLY counters, packets on connectors once running, pulse ring, payoff replaces hook in place.
- Good for: "X는 무엇으로 이루어져 있나", architecture, components, a system that starts running.
- v2 fix: core callout runs through the gap between connectors and is right-aligned (was crossing the x=720 connector).

## 2. Isometric flow (`templates/isoflow.html`)
- Palette: off-white, ink, one warning colour for the bottleneck, one fix colour.
- Devices: 2:1 iso projection (`iso`, `isoBox`), stage blocks on a track, task cubes as packets, queue piling before a stage,
  fix block dropping in with overshoot, throughput counter, camera push-in (scale around a point).
- Good for: process, bottleneck -> fix, before/after workflow. Watch: labels clipped at zoom (keep labels inside 900 px safe width).

## 3. Kinetic typography + geometric morph (`templates/kinetic.html`)
- Palette: near-black background, white type, one accent.
- Devices: `circlePts` -> grid -> network -> single line via `morph()` with equal point counts, per-character overshoot text (`ktext`),
  match-cut on shape position, counter ticks. Keep a caption on screen in every second (no empty gaps).
- Good for: one message or concept, a slogan, abstract ideas.

## Ideas for new styles (add as templates/<name>.html)
- Circuit / schematic (traces, nodes lighting up), map route (path with waypoints and distance callouts),
  mechanical counter / split-flap, exploded view (parts slide apart along axes), timeline ruler.

## Ending (every style)
payoff line (big, replaces hook) -> `endCard(t, L(last), {ink, acc, bg, tag, cta})`: Work by AX wordmark in a double ruled frame,
tag line in mono, ONE CTA line. No invented logos; the wordmark is type only.


## champion (3D orbit + point clouds + flips) — `templates/champion.html`, helpers in `web/fx.js`
- Palette: paper `#F3EBDD`, night `#141518`, ink `#1E1F22`, copper accent `#B8693A`. Hard dark/light flips on hit syllables.
- Fonts: Pretendard 800-900 for hits, 300-400 for quiet lines, mono 15 px tracking 3-6 for English sub-labels, Nanum Pen for one handwritten title max.
- Devices: 3D boxes on a perspective floor with orbit rings and billboard labels; camera establish -> push-in -> swing -> pull-back;
  text <-> silhouette point-cloud morphs with curl-noise; glyphDrop payoffs; moire clock for time pressure; ink branches for people;
  flower of life backdrop; waveform from real narration loudness; section chrome (01 만남 ...) and two-tier screen-fixed captions.
- Human figure: only the clean modern silhouette (`silhouette()`); no stick figures, no Vitruvian/Da Vinci.
- Proven on: champion-message v3 (vertical) and champion-message-wide v2 (2:29, 16 lines, orbit camera).
